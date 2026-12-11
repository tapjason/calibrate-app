import { computeRatingRange } from './calibration';
import { __setTimeZoneForTests } from './localTime';
import { furthestOffCategory } from './patterns';
import { MIN_N_OVERALL, type Category, type Prediction } from '@/types';

import {
  MIN_N_HALF,
  MIN_N_PERIOD,
  buildTrendSummary,
  categoryTrends,
  confidenceCoverage,
  correctionLead,
  correctionTable,
  horizonFor,
  horizonTrends,
  monthlyTrend,
  overallDelta,
} from './trends';

let seq = 0;

function p(
  confidence: number,
  yes: boolean,
  resolvedAt: string,
  category: Category = 'work',
): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: 'x',
    category,
    confidence,
    created_at: resolvedAt,
    due_date: resolvedAt,
    status: yes ? 'resolved_yes' : 'resolved_no',
    resolved_at: resolvedAt,
    reflection: null,
    integrity_bonus: confidence >= 35 && confidence <= 65,
  };
}

/** n resolutions in one month, `hits` of them correct. */
function month(
  ym: string,
  n: number,
  hits: number,
  confidence = 90,
  category: Category = 'work',
): Prediction[] {
  return Array.from({ length: n }, (_, i) =>
    p(confidence, i < hits, `${ym}-1${(i % 9) + 1}T12:00:00.000Z`, category),
  );
}

describe('monthlyTrend', () => {
  it('groups by month, oldest first', () => {
    const rows = [...month('2026-03', 2, 2), ...month('2026-01', 3, 3)];
    expect(monthlyTrend(rows).map((m) => m.period)).toEqual(['2026-01', '2026-03']);
  });

  // A month with no resolutions is a gap, not a month scoring zero. Zero-filling
  // would draw a cliff where nothing happened.
  it('omits months with no resolutions rather than zero-filling', () => {
    const rows = [...month('2026-01', 2, 2), ...month('2026-04', 2, 2)];
    expect(monthlyTrend(rows)).toHaveLength(2);
  });

  it('scores each month independently', () => {
    // 90% stated, 90% actual → 100. 90% stated, 50% actual → 60.
    const rows = [...month('2026-01', 10, 9), ...month('2026-02', 10, 5)];
    const [jan, feb] = monthlyTrend(rows);
    expect(jan.score).toBeCloseTo(100, 5);
    expect(feb.score).toBeCloseTo(60, 5);
    expect(jan.direction).toBe('calibrated');
    expect(feb.direction).toBe('overconfident');
  });

  // Never present a number built on noise (CLAUDE.md).
  it('flags a thin month as provisional', () => {
    const [thin] = monthlyTrend(month('2026-01', MIN_N_PERIOD - 1, 1));
    expect(thin.provisional).toBe(true);

    const [thick] = monthlyTrend(month('2026-02', MIN_N_PERIOD, 4));
    expect(thick.provisional).toBe(false);
  });

  // D35 (record audit of 1.2.0, round 3): a score shows how far luck could
  // move it. The rating's own bootstrap over the month's answers, seeded.
  it('gives a scored month its give-or-take, and a thin one none', () => {
    const rows = [...month('2026-01', 20, 16, 80), ...month('2026-02', 19, 15, 80)];
    const [jan, feb] = monthlyTrend(rows);
    expect(jan.give_or_take).toBe(computeRatingRange(month('2026-01', 20, 16, 80))!.giveOrTake);
    expect(jan.give_or_take).toBeGreaterThan(0);
    expect(monthlyTrend(rows)[0].give_or_take).toBe(jan.give_or_take); // same answers, same number
    expect(feb.provisional).toBe(true);
    expect(feb.give_or_take).toBeNull();
  });

  // Record audit of 1.2.0: a month scored from 8 answers while every other
  // score needs 20 (R2).
  it('holds a month to the rating’s own floor of 20', () => {
    expect(MIN_N_PERIOD).toBe(MIN_N_OVERALL);
    expect(MIN_N_PERIOD).toBe(20);
    const [month19] = monthlyTrend(month('2026-03', 19, 17));
    expect(month19.provisional).toBe(true);
  });

  it('ignores skipped and pending predictions', () => {
    const rows = month('2026-01', 4, 4);
    const skipped: Prediction = { ...rows[0], id: 'skip', status: 'skipped' };
    const pending: Prediction = {
      ...rows[0],
      id: 'pend',
      status: 'pending',
      resolved_at: null,
    };
    expect(monthlyTrend([...rows, skipped, pending])[0].resolved).toBe(4);
  });

  it('returns nothing for no data', () => {
    expect(monthlyTrend([])).toEqual([]);
  });
});

describe('categoryTrends', () => {
  it('sorts worst score first', () => {
    const rows = [
      ...month('2026-01', 20, 20, 90, 'health'), // well calibrated
      ...month('2026-01', 20, 10, 90, 'finance'), // badly overconfident
    ];
    expect(categoryTrends(rows).map((c) => c.category)).toEqual([
      'finance',
      'health',
    ]);
  });

  // "Your worst domain" must never be a category with four resolutions — that
  // is the exact mistake the min-N rule exists to prevent.
  it('sorts provisional categories last however bad they look', () => {
    const rows = [
      ...month('2026-01', 20, 12, 90, 'health'), // real, mediocre
      ...month('2026-01', 3, 0, 90, 'finance'), // thin, looks terrible
    ];
    const [first, second] = categoryTrends(rows);
    expect(first.category).toBe('health');
    expect(second.category).toBe('finance');
    expect(second.provisional).toBe(true);
  });

  // Record audit of 1.2.0 (BLOCKER): a row read its lean off pooled averages,
  // where opposite leans cancel. The ranges travel with the row for its read.
  it('carries each range’s own lean, which the pooled answers cancel', () => {
    const rows = [
      ...month('2026-01', 15, 7, 85, 'finance'), // 47% happened: too sure
      ...month('2026-01', 20, 18, 65, 'finance'), // 90% happened: too cautious
    ];
    const [finance] = categoryTrends(rows);
    expect(Math.round(finance.score)).toBe(69);
    // Pooled: about 74% said, 71% happened, inside luck.
    expect(finance.direction).toBe('calibrated');
    expect(finance.buckets.map((b) => [b.low, b.total_resolved, b.direction])).toEqual([
      [60, 20, 'underconfident'],
      [80, 15, 'overconfident'],
    ]);
  });
});

describe('confidenceCoverage', () => {
  it('reports which parts of the range are unused', () => {
    const rows = month('2026-01', 5, 5, 90); // only the [80,100] bucket
    const coverage = confidenceCoverage(rows);
    expect(coverage.buckets_used).toBe(1);
    expect(coverage.coverage).toBeCloseTo(0.2, 5);
    expect(coverage.empty_buckets).toEqual([0, 20, 40, 60]);
  });

  it('counts full coverage across all five buckets', () => {
    const rows = [10, 30, 50, 70, 95].map((c) =>
      p(c, true, '2026-01-10T12:00:00.000Z'),
    );
    const coverage = confidenceCoverage(rows);
    expect(coverage.buckets_used).toBe(5);
    expect(coverage.empty_buckets).toEqual([]);
  });

  it('puts 100 in the top bucket, not a sixth one', () => {
    expect(confidenceCoverage([p(100, true, '2026-01-10T12:00:00.000Z')]))
      .toMatchObject({ buckets_used: 1, empty_buckets: [0, 20, 40, 60] });
  });

  // Whether the integrity bonus is actually pulling people toward honest
  // uncertainty, rather than just existing.
  it('measures the share in the 35–65 honest-uncertainty band', () => {
    const rows = [
      p(40, true, '2026-01-10T12:00:00.000Z'),
      p(60, false, '2026-01-11T12:00:00.000Z'),
      p(95, true, '2026-01-12T12:00:00.000Z'),
      p(90, true, '2026-01-13T12:00:00.000Z'),
    ];
    expect(confidenceCoverage(rows).middle_share).toBeCloseTo(0.5, 5);
  });

  it('reports zeroes for no data instead of dividing by zero', () => {
    expect(confidenceCoverage([])).toEqual({
      buckets_used: 0,
      coverage: 0,
      empty_buckets: [0, 20, 40, 60, 80],
      middle_share: 0,
    });
  });
});

describe('overallDelta', () => {
  it('is positive when the recent half is better calibrated', () => {
    const rows = [
      ...month('2026-01', 20, 10, 90), // early: overconfident
      ...month('2026-06', 20, 18, 90), // later: on the money
    ];
    expect(overallDelta(rows)!).toBeGreaterThan(0);
  });

  it('is negative when calibration is getting worse', () => {
    const rows = [...month('2026-01', 20, 18, 90), ...month('2026-06', 20, 10, 90)];
    expect(overallDelta(rows)!).toBeLessThan(0);
  });

  it('is null below the minimum sample', () => {
    expect(overallDelta(month('2026-01', 4, 2))).toBeNull();
  });

  // Record audit of 1.2.0: halves of 6 told about two perfectly calibrated
  // people in three of a 5-point change. Each half needs 20 scored answers,
  // the Coach's drift floor; the older half is the smaller on an odd count.
  it('waits for 20 scored answers in each half', () => {
    expect(MIN_N_HALF).toBe(20);
    const at = (n: number, ym: string) => month(ym, n, Math.round(n * 0.9), 90);
    // 39 answers: halves of 19 and 20.
    expect(overallDelta([...at(19, '2026-01'), ...at(20, '2026-06')])).toBeNull();
    // 40 answers: halves of 20.
    expect(overallDelta([...at(20, '2026-01'), ...at(20, '2026-06')])).not.toBeNull();
  });

  it('counts only scored yes/no answers toward each half', () => {
    const rows = [...month('2026-01', 20, 18, 90), ...month('2026-06', 19, 17, 90)];
    const skipped = { ...rows[0], id: 'skip', status: 'skipped' as const };
    expect(overallDelta([...rows, skipped])).toBeNull();
  });
});

describe('buildTrendSummary', () => {
  it('assembles every section in one call', () => {
    const summary = buildTrendSummary([
      ...month('2026-01', 20, 18, 90, 'work'),
      ...month('2026-02', 20, 10, 70, 'finance'),
    ]);
    expect(summary.periods).toHaveLength(2);
    expect(summary.categories).toHaveLength(2);
    expect(summary.coverage.buckets_used).toBe(2);
    expect(summary.delta_recent).not.toBeNull();
  });

  // How long the record runs comes from the first answer, not a count of
  // calendar months touched (blind playtest 2026-11-01).
  it('carries when the first yes/no answer came, whatever the order', () => {
    const summary = buildTrendSummary([
      p(70, true, '2026-05-20T12:00:00.000Z'),
      p(70, false, '2026-05-09T12:00:00.000Z'),
      { ...p(70, false, '2026-04-01T12:00:00.000Z'), status: 'skipped' },
    ]);
    expect(summary.first_resolved_at).toBe('2026-05-09T12:00:00.000Z');
  });

  it('is safe on an empty history', () => {
    expect(buildTrendSummary([])).toEqual({
      periods: [],
      first_resolved_at: null,
      categories: [],
      coverage: {
        buckets_used: 0,
        coverage: 0,
        empty_buckets: [0, 20, 40, 60, 80],
        middle_share: 0,
      },
      delta_recent: null,
      horizons: [],
      corrections: [],
      correction_progress: null,
      correction_lead: null,
    });
  });
});

// 1.3.0 (audit rulings N-8, round 2; round 3, item 6): the table's lead names
// the category Insights' Furthest off names, with its 20-answer gate.
describe('correctionLead', () => {
  const T = '2026-03-01T12:00:00.000Z';
  const calls = (n: number, hits: number, confidence: number, category: Category) =>
    Array.from({ length: n }, (_, i) => p(confidence, i < hits, T, category));

  it('skips a top row that belongs to a category under 20', () => {
    const resolved = [
      ...calls(12, 5, 90, 'finance'), // 90 against 42%: the top row, but 12 in the category
      ...calls(20, 12, 90, 'work'), // 90 against 60%: leans, 20 in the category
    ];
    expect(correctionTable(resolved).rows[0]).toMatchObject({ category: 'finance', direction: 'overconfident' });
    expect(correctionLead(resolved)).toMatchObject({
      category: 'work',
      low: 80,
      high: 100,
      resolved: 20,
      happened: 12,
      direction: 'overconfident',
    });
    expect(correctionLead(resolved)?.category).toBe(furthestOffCategory(resolved)?.category);
  });

  it('names nothing when only a category under 20 has a row that leans', () => {
    const resolved = [...calls(12, 5, 90, 'finance'), ...calls(20, 16, 80, 'work')];
    expect(correctionTable(resolved).rows.some((r) => r.direction !== 'calibrated')).toBe(true);
    expect(correctionLead(resolved)).toBeNull();
  });

  it('names nothing when Furthest off is a pooled lean, which has no range with 10', () => {
    const resolved = [...calls(9, 5, 90, 'finance'), ...calls(9, 4, 70, 'finance'), ...calls(4, 2, 50, 'finance')];
    expect(furthestOffCategory(resolved)).toMatchObject({ kind: 'pooled' });
    expect(correctionLead(resolved)).toBeNull();
  });

  it('leads a category that leans both ways with its larger side', () => {
    const resolved = [...calls(15, 7, 85, 'finance'), ...calls(20, 18, 65, 'finance')];
    expect(correctionLead(resolved)).toMatchObject({ category: 'finance', low: 80, resolved: 15, happened: 7 });
  });

  it('follows Furthest off’s order: a leaning range before a pooled lean with a larger gap', () => {
    const resolved = [
      ...calls(9, 2, 90, 'health'), // health: no range has 10, pooled 75% said, 18% happened
      ...calls(9, 2, 70, 'health'),
      ...calls(4, 0, 50, 'health'),
      ...calls(10, 6, 90, 'social'), // social: 90 against 60% over 10
      ...calls(10, 7, 70, 'social'),
    ];
    expect(correctionLead(resolved)).toMatchObject({ category: 'social', low: 80 });
  });

  it('is carried on the summary', () => {
    const resolved = calls(20, 12, 90, 'work');
    expect(buildTrendSummary(resolved).correction_lead).toEqual(correctionLead(resolved));
  });
});

describe('correctionTable (roadmap step 20)', () => {
  const T = '2026-03-01T12:00:00.000Z';
  /** n calls at a confidence in one category, `hits` of them happening. */
  const calls = (n: number, hits: number, confidence: number, category: Category) =>
    Array.from({ length: n }, (_, i) => p(confidence, i < hits, T, category));

  it('gives one row per category and band with ten or more, worst first', () => {
    const rows = correctionTable([
      ...calls(17, 8, 90, 'finance'), // 90 said, 47% happened: error 0.43
      ...calls(20, 16, 90, 'health'), // 90 said, 80% happened: error 0.10
      ...calls(12, 8, 70, 'work'), // 70 said, 67% happened: error 0.03
    ]).rows;

    expect(rows.map((r) => `${r.category} ${r.low}`)).toEqual([
      'finance 80',
      'health 80',
      'work 60',
    ]);
    expect(rows[0]).toMatchObject({
      high: 100,
      stated_mean: 90,
      resolved: 17,
      happened: 8,
      direction: 'overconfident',
    });
    expect(rows[0].actual_rate).toBeCloseTo(8 / 17, 5);
    expect(rows[2].direction).toBe('calibrated');
  });

  // CLAUDE.md: never a number built on noise. Nine in a band is still counts.
  it('leaves out bands below ten, and says which band is closest', () => {
    const { rows, progress } = correctionTable([
      ...calls(9, 2, 90, 'finance'),
      ...calls(4, 4, 30, 'social'),
    ]);
    expect(rows).toEqual([]);
    expect(progress).toEqual({ category: 'finance', low: 80, high: 100, resolved: 9 });
  });

  it('caps the table at five rows', () => {
    const many = (['work', 'health', 'finance', 'social', 'personal'] as const).flatMap(
      (c) => [...calls(10, 5, 90, c), ...calls(10, 5, 10, c)],
    );
    expect(correctionTable(many).rows).toHaveLength(5);
  });

  // Code review 2026-11-10 (step 167): sorted on the gap alone, five small
  // rows inside luck pushed a 60-answer row that leaned off the table.
  it('puts rows that lean before rows inside luck, even with a smaller gap', () => {
    const insideLuck = (['work', 'health', 'finance', 'social', 'personal'] as const).flatMap(
      (c) => calls(10, 5, 70, c), // 50% against 70%: a 20-point gap, inside luck at 10
    );
    const leaning = calls(60, 45, 88, 'work'); // 75% against 88%: 13 points, outside luck
    const { rows } = correctionTable([...insideLuck, ...leaning]);

    expect(rows).toHaveLength(5);
    expect(rows[0]).toMatchObject({ category: 'work', low: 80, direction: 'overconfident' });
    expect(rows.slice(1).every((r) => r.direction === 'calibrated')).toBe(true);
    expect(rows[1].error).toBeGreaterThan(rows[0].error);
  });

  it('ignores skipped predictions', () => {
    const skipped = calls(12, 0, 90, 'work').map((x) => ({ ...x, status: 'skipped' as const }));
    expect(correctionTable(skipped)).toEqual({ rows: [], progress: null });
  });
});

describe('monthlyTrend — local months', () => {
  afterEach(() => __setTimeZoneForTests(null));

  // 20:00 on Jan 31 in California is Feb 1 in UTC. It's January's.
  it("files a resolution on the evening of the 31st under that month", () => {
    __setTimeZoneForTests('America/Los_Angeles');
    const rows = [p(90, true, '2026-02-01T04:00:00.000Z')];
    expect(monthlyTrend(rows).map((m) => m.period)).toEqual(['2026-01']);
  });
});

describe('horizonTrends (roadmap step 21)', () => {
  afterEach(() => __setTimeZoneForTests(null));

  /** n calls logged `daysAhead` local days before they came due. */
  const ahead = (n: number, hits: number, daysAhead: number, confidence = 80) =>
    Array.from({ length: n }, (_, i) => {
      const due = new Date(Date.UTC(2026, 5, 20, 18));
      const created = new Date(due.getTime() - daysAhead * 86_400_000);
      return {
        ...p(confidence, i < hits, due.toISOString()),
        created_at: created.toISOString(),
        due_date: due.toISOString(),
      };
    });

  it('draws the lines at a day, a week and a month', () => {
    expect([0, 1, 2, 7, 8, 31, 32].map(horizonFor)).toEqual([
      'next_day',
      'next_day',
      'week',
      'week',
      'month',
      'month',
      'longer',
    ]);
  });

  it('scores each horizon on its own, nearest first, leaving out empty ones', () => {
    const rows = horizonTrends([
      ...ahead(20, 16, 40), // 80% said, 80% happened
      ...ahead(20, 20, 1, 80), // 80% said, all happened: underconfident
    ]);
    expect(rows.map((r) => r.horizon)).toEqual(['next_day', 'longer']);
    expect(rows[0]).toMatchObject({ resolved: 20, direction: 'underconfident', provisional: false });
    expect(rows[1]).toMatchObject({ resolved: 20, direction: 'calibrated', provisional: false });
  });

  // As a category's (record audit of 1.2.0): the ranges, for the row's read.
  it('carries each horizon’s ranges with their own leans', () => {
    const [week] = horizonTrends([...ahead(15, 7, 3, 85), ...ahead(20, 18, 3, 65)]);
    expect(week.direction).toBe('calibrated');
    expect(week.buckets.map((b) => [b.low, b.direction])).toEqual([
      [60, 'underconfident'],
      [80, 'overconfident'],
    ]);
  });

  // Same rule as a category: under 20 is counts, not a score (D46).
  it('marks a thin horizon provisional', () => {
    expect(horizonTrends(ahead(19, 9, 5))[0]).toMatchObject({
      horizon: 'week',
      resolved: 19,
      provisional: true,
      give_or_take: null,
    });
  });

  // D35: a horizon's score carries its own give-or-take, as a category's does.
  it('gives a scored horizon its give-or-take from its own answers', () => {
    const calls = ahead(20, 16, 3);
    const [week] = horizonTrends([...calls, ...ahead(5, 5, 40)]);
    expect(week.give_or_take).toBe(computeRatingRange(calls)!.giveOrTake);
    expect(week.give_or_take).toBeGreaterThan(0);
  });

  it('counts calendar days in local time', () => {
    __setTimeZoneForTests('America/Los_Angeles');
    // Logged 23:30 on Monday, due 08:00 on Wednesday (Pacific): two days, so
    // "within a week", although under 33 hours have passed.
    const row = {
      ...p(70, true, '2026-06-17T15:00:00.000Z'),
      created_at: '2026-06-16T06:30:00.000Z',
      due_date: '2026-06-17T15:00:00.000Z',
    };
    expect(horizonTrends([row])[0].horizon).toBe('week');
  });

  it('leaves out a due date before the log date', () => {
    const backwards = {
      ...p(70, true, '2026-06-10T12:00:00.000Z'),
      created_at: '2026-06-12T12:00:00.000Z',
      due_date: '2026-06-10T12:00:00.000Z',
    };
    expect(horizonTrends([backwards])).toEqual([]);
  });
});
