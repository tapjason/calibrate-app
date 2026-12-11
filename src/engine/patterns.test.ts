import type { Prediction } from '@/types';

import { perfectReference, perfectReferenceUncached } from './calibration';
import { __setTimeZoneForTests } from './localTime';
import {
  categoryCounts,
  categoryDrift,
  citableCategoryDrift,
  citableWeakestDay,
  classifyDirection,
  coachCategoryLean,
  compareMisses,
  dayOfWeekAccuracy,
  driftClearsLuck,
  furthestOffCategory,
  missRange,
  overallCounts,
  weakestDayOfWeek,
  weekChange,
} from './patterns';

const p = (overrides: Partial<Prediction> = {}): Prediction => ({
  id: 'p',
  user_id: 'u1',
  title: 't',
  category: 'work',
  confidence: 90,
  created_at: '2026-01-01T00:00:00.000Z',
  due_date: '2026-02-01T00:00:00.000Z',
  status: 'resolved_yes',
  resolved_at: '2026-02-01T00:00:00.000Z',
  reflection: null,
  integrity_bonus: false,
  ...overrides,
});

describe('classifyDirection (one rule since roadmap D35)', () => {
  it('calls a large positive gap overconfident', () => {
    expect(classifyDirection(90, 0.5, 20)).toBe('overconfident');
  });

  it('calls a large negative gap underconfident', () => {
    expect(classifyDirection(60, 0.9, 20)).toBe('underconfident');
  });

  it('calls a matched confidence/rate calibrated', () => {
    expect(classifyDirection(70, 0.7, 20)).toBe('calibrated');
  });

  it('treats an exactly-threshold gap (0.05) as calibrated (float-safe)', () => {
    // 0.75 − 0.7 = 0.05000000000000004; must not tip into a verdict.
    expect(classifyDirection(75, 0.7, 1000)).toBe('calibrated');
  });

  // The 5-point rule alone called these leans; luck gives them a fifth of
  // the time or more at this count (blind playtest 2026-11-01, run 6).
  it('calls no lean on a gap luck explains at that count', () => {
    expect(classifyDirection(80, 0.6, 5)).toBe('calibrated');
    expect(classifyDirection(70, 0.6, 10)).toBe('calibrated');
    // The same 10-point gap over 200 answers is no luck.
    expect(classifyDirection(70, 0.6, 200)).toBe('overconfident');
  });

  it('needs answers to call anything', () => {
    expect(classifyDirection(90, 0, 0)).toBe('calibrated');
  });
});

describe('dayOfWeekAccuracy', () => {
  // 2026-02-02 is a Monday. Jest runs in UTC (jest.globalSetup.js). Sun=0 … Mon=1.
  const MON = '2026-02-02T12:00:00.000Z';
  const TUE = '2026-02-03T12:00:00.000Z';

  it('ignores non-yes/no and rows without resolved_at', () => {
    const stats = dayOfWeekAccuracy([
      p({ status: 'pending', resolved_at: null }),
      p({ status: 'skipped', resolved_at: MON }),
    ]);
    expect(stats).toEqual([]);
  });

  it('groups by weekday with hit rate and calibration score', () => {
    const stats = dayOfWeekAccuracy([
      p({ id: 'm1', resolved_at: MON, confidence: 90, status: 'resolved_yes' }),
      p({ id: 'm2', resolved_at: MON, confidence: 90, status: 'resolved_no' }),
      p({ id: 't1', resolved_at: TUE, confidence: 90, status: 'resolved_yes' }),
    ]);

    const mon = stats.find((s) => s.day === 1)!;
    expect(mon.resolved).toBe(2);
    expect(mon.hit_rate).toBe(0.5);
    expect(mon.score).toBeCloseTo(60, 4); // |0.9 − 0.5| = 0.40 → 60

    const tue = stats.find((s) => s.day === 2)!;
    expect(tue.hit_rate).toBe(1);
    expect(tue.score).toBeCloseTo(90, 4); // stated 0.9 vs actual 1.0 → |0.1| → 90
  });

  it('sorts days Sunday→Saturday', () => {
    const stats = dayOfWeekAccuracy([
      p({ id: 'a', resolved_at: TUE }),
      p({ id: 'b', resolved_at: MON }),
    ]);
    expect(stats.map((s) => s.day)).toEqual([1, 2]);
  });
});

describe('weakestDayOfWeek', () => {
  const MON = '2026-02-02T12:00:00.000Z'; // Monday
  const TUE = '2026-02-03T12:00:00.000Z'; // Tuesday

  it('returns null when no weekday clears minResolved', () => {
    expect(weakestDayOfWeek([p({ resolved_at: MON })], 5)).toBeNull();
  });

  it('picks the lowest-scoring eligible weekday', () => {
    const preds = [
      // Monday: 6 preds @90, 3 yes → overconfident, score 60
      ...Array.from({ length: 6 }, (_, i) =>
        p({
          id: `m${i}`,
          resolved_at: MON,
          confidence: 90,
          status: i < 3 ? 'resolved_yes' : 'resolved_no',
        }),
      ),
      // Tuesday: 6 preds @90, all yes → score 100
      ...Array.from({ length: 6 }, (_, i) =>
        p({ id: `t${i}`, resolved_at: TUE, confidence: 90, status: 'resolved_yes' }),
      ),
    ];
    const worst = weakestDayOfWeek(preds, 5);
    expect(worst?.day).toBe(1); // Monday
    expect(worst?.score).toBeCloseTo(60, 4);
  });
});

describe('categoryDrift', () => {
  it('returns null below the minimum resolution count', () => {
    expect(categoryDrift([p({ id: 'a' }), p({ id: 'b' }), p({ id: 'c' })])).toBeNull();
  });

  it('reports improvement when the recent half is better calibrated', () => {
    // Older half: 2 @90 with 1 yes → |0.9−0.5| → score 60.
    // Newer half: 2 @90 all yes → |0.9−1.0| → score 90.
    const drift = categoryDrift([
      p({ id: 'o1', resolved_at: '2026-01-01T00:00:00.000Z', confidence: 90, status: 'resolved_yes' }),
      p({ id: 'o2', resolved_at: '2026-01-02T00:00:00.000Z', confidence: 90, status: 'resolved_no' }),
      p({ id: 'n1', resolved_at: '2026-03-01T00:00:00.000Z', confidence: 90, status: 'resolved_yes' }),
      p({ id: 'n2', resolved_at: '2026-03-02T00:00:00.000Z', confidence: 90, status: 'resolved_yes' }),
    ]);
    expect(drift?.earlier_score).toBeCloseTo(60, 4);
    expect(drift?.recent_score).toBeCloseTo(90, 4);
    expect(drift?.delta).toBeCloseTo(30, 4);
  });

  it('orders by resolved_at regardless of input order', () => {
    const drift = categoryDrift([
      p({ id: 'n2', resolved_at: '2026-03-02T00:00:00.000Z', confidence: 90, status: 'resolved_yes' }),
      p({ id: 'o1', resolved_at: '2026-01-01T00:00:00.000Z', confidence: 90, status: 'resolved_no' }),
      p({ id: 'n1', resolved_at: '2026-03-01T00:00:00.000Z', confidence: 90, status: 'resolved_yes' }),
      p({ id: 'o2', resolved_at: '2026-01-02T00:00:00.000Z', confidence: 90, status: 'resolved_no' }),
    ]);
    // Older half (both no) scores 0-ish vs newer half (both yes) 100 → positive delta.
    expect(drift!.delta).toBeGreaterThan(0);
  });
});

describe('dayOfWeekAccuracy — local weekdays', () => {
  afterEach(() => __setTimeZoneForTests(null));

  // This value reaches the Coach as "weakest_day_of_week". In UTC, a US
  // user's Monday-evening resolutions would be reported as Tuesday's.
  it('files a Monday-evening Pacific resolution under Monday', () => {
    __setTimeZoneForTests('America/Los_Angeles');
    const stats = dayOfWeekAccuracy([
      // Tue 03:00 UTC = Mon 19:00 PST
      p({ id: 'eve', resolved_at: '2026-02-03T03:00:00.000Z', status: 'resolved_yes' }),
    ]);
    expect(stats.map((s) => s.day)).toEqual([1]);
  });
});

// Roadmap D37: the area furthest off, in plain counts. Read range by range
// since 1.3.0 (D89, design §3.2, audit ruling N-8).
describe('furthestOffCategory', () => {
  const calls = (category: Prediction['category'], n: number, yes: number, confidence: number) =>
    Array.from({ length: n }, (_, i) =>
      p({ category, confidence, status: i < yes ? 'resolved_yes' : 'resolved_no' }),
    );
  /** One category's answers from [confidence, n, yes] groups. */
  const record = (category: Prediction['category'], ...groups: Array<[number, number, number]>) =>
    groups.flatMap(([confidence, n, yes]) => calls(category, n, yes, confidence));

  it('names the category furthest from what was said, past the count gate', () => {
    const miss = furthestOffCategory([
      ...calls('finance', 22, 10, 85), // said 85, 45% happened
      ...calls('work', 30, 24, 80), // on the line
      ...calls('social', 5, 0, 95), // far off, but too few to say
    ]);
    expect(miss).toMatchObject({
      kind: 'range',
      category: 'finance',
      resolved: 22,
      direction: 'overconfident',
      range: { low: 80, total_resolved: 22, resolved_yes: 10, stated_confidence_mean: 85 },
    });
  });

  // Roadmap D46: past the count gate means 20, not 15.
  it('waits for 20 in a category', () => {
    expect(furthestOffCategory([...calls('finance', 19, 8, 85)])).toBeNull();
    expect(furthestOffCategory([...calls('finance', 20, 8, 85)])?.category).toBe('finance');
  });

  it('names nothing when every category is inside what luck gives', () => {
    expect(furthestOffCategory([...calls('work', 20, 15, 80), ...calls('health', 16, 9, 60)])).toBeNull();
  });

  // Design §4's fixtures, one category each.
  it('F1: names a category whose ranges lean both ways, which the pooled answers hid', () => {
    const miss = furthestOffCategory(record('finance', [85, 15, 7], [65, 20, 18]));
    expect(miss).toMatchObject({ kind: 'both', category: 'finance', resolved: 35, sure: { low: 80 }, cautious: { low: 60 } });
    // The gap is the larger side's: 85 against 47% before 65 against 90%.
    expect(missRange(miss!)?.low).toBe(80);
  });

  it('F2 (band edge): names the range that leans though the pooled answers are close', () => {
    expect(furthestOffCategory(record('finance', [90, 12, 7], [65, 10, 8], [50, 8, 6]))).toMatchObject({
      kind: 'range',
      resolved: 30,
      range: { low: 80, total_resolved: 12, resolved_yes: 7 },
    });
  });

  it('F2b: names the range, not the pooled counts', () => {
    expect(furthestOffCategory(record('finance', [90, 16, 9], [70, 10, 7]))).toMatchObject({
      kind: 'range',
      resolved: 26,
      range: { low: 80, total_resolved: 16, resolved_yes: 9 },
    });
  });

  it('F4: with no range at 10, the pooled lean', () => {
    const miss = furthestOffCategory(record('finance', [90, 9, 5], [70, 9, 4], [50, 4, 2]));
    expect(miss).toMatchObject({ kind: 'pooled', resolved: 22, happened: 11, actual_rate: 0.5, direction: 'overconfident' });
    if (miss?.kind !== 'pooled') return;
    expect(Math.round(miss.mean_stated)).toBe(75);
    expect(missRange(miss)).toBeNull();
  });

  it('F3, F5, F6, F7, F8: names nothing where the read names no lean', () => {
    expect(furthestOffCategory(record('finance', [70, 14, 8], [90, 14, 11]))).toBeNull(); // F3 (band edge)
    expect(furthestOffCategory(record('finance', [90, 9, 8], [70, 9, 6], [50, 4, 2]))).toBeNull(); // F5
    expect(furthestOffCategory(record('finance', [70, 20, 14], [90, 12, 11], [30, 9, 8]))).toBeNull(); // F6
    expect(furthestOffCategory(record('finance', [70, 20, 14], [90, 12, 11]))).toBeNull(); // F7
    expect(furthestOffCategory(record('finance', [70, 20, 13], [90, 20, 18]))).toBeNull(); // F8
  });

  // Ruling N-8: a leaning range outranks any pooled lean.
  it('ranks a category with a leaning range before any pooled lean', () => {
    // Health: a 10-answer range off 40 points. Finance: no range has 10,
    // pooled 75% said and 50% happened, 25 points.
    const health = record('health', [90, 10, 5], [70, 10, 7]);
    const finance = record('finance', [90, 9, 5], [70, 9, 4], [50, 4, 2]);
    expect(furthestOffCategory([...finance, ...health])).toMatchObject({ kind: 'range', category: 'health' });
    // Still when the pooled gap is the larger: 75% said, 18% happened.
    const wide = record('finance', [90, 9, 2], [70, 9, 2], [50, 4, 0]);
    const nearer = record('health', [90, 10, 6], [70, 10, 7]); // 90 against 60%: 30 points
    expect(furthestOffCategory([...wide, ...nearer])).toMatchObject({ kind: 'range', category: 'health' });
    expect(furthestOffCategory(wide)).toMatchObject({ kind: 'pooled', category: 'finance' });
  });

  it('within a group, ranks by the gap the line shows, then the answers behind it', () => {
    const work = record('work', [90, 10, 5], [70, 10, 7]); // range of 10, 40 points off
    const finance = record('finance', [90, 20, 12]); // range of 20, 30 points off
    expect(furthestOffCategory([...finance, ...work])?.category).toBe('work');
    // The same 40-point gap over 20 answers outranks it over 10.
    const finance20 = record('finance', [90, 20, 10]);
    expect(furthestOffCategory([...work, ...finance20])).toMatchObject({
      category: 'finance',
      range: { total_resolved: 20 },
    });
  });

  it('breaks a full tie by the app’s category order', () => {
    const same = (c: Prediction['category']) => record(c, [90, 20, 10]);
    expect(furthestOffCategory([...same('finance'), ...same('health')])?.category).toBe('health');
    expect(furthestOffCategory([...same('social'), ...same('work')])?.category).toBe('work');
  });

  it('ranks a both-ways category by its larger side', () => {
    const both = record('finance', [85, 15, 7], [65, 20, 18]); // larger side 38 points
    const range = record('work', [90, 20, 13]); // 25 points
    expect(furthestOffCategory([...range, ...both])?.category).toBe('finance');
  });

  it('is deterministic', () => {
    const all = [...record('finance', [85, 15, 7], [65, 20, 18]), ...record('work', [90, 20, 13])];
    expect(furthestOffCategory(all)).toEqual(furthestOffCategory(all));
  });
});

describe('compareMisses', () => {
  const bucket = (low: number, n: number, yes: number, error: number, direction: 'overconfident' | 'underconfident') => ({
    low,
    high: low + 20,
    total_resolved: n,
    resolved_yes: yes,
    stated_confidence_mean: low + 10,
    actual_rate: yes / n,
    bucket_error: error,
    direction,
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
  });

  it('puts a range before a pooled lean whatever the gaps', () => {
    const range = { kind: 'range' as const, category: 'work' as const, resolved: 20, range: bucket(80, 10, 6, 0.3, 'overconfident'), direction: 'overconfident' as const };
    const pooled = { kind: 'pooled' as const, category: 'finance' as const, resolved: 22, happened: 2, mean_stated: 90, actual_rate: 0.1, direction: 'overconfident' as const };
    expect(compareMisses(range, pooled)).toBeLessThan(0);
    expect(compareMisses(pooled, range)).toBeGreaterThan(0);
  });

  it('ties a both-ways miss on its larger side, then its answers', () => {
    const sure = bucket(80, 12, 5, 0.3, 'overconfident');
    const cautious = bucket(60, 20, 19, 0.3, 'underconfident');
    const both = { kind: 'both' as const, category: 'work' as const, resolved: 32, sure, cautious };
    // Equal gaps: the side with more answers.
    expect(missRange(both)).toBe(cautious);
  });
});

// The Coach's per-category read (1.3.0, A1; read.test.ts has the rule's cases).
describe('coachCategoryLean', () => {
  const answers = (category: Prediction['category'], ...groups: Array<[number, number, number]>) =>
    groups.flatMap(([confidence, n, yes]) =>
      Array.from({ length: n }, (_, i) => p({ category, confidence, status: i < yes ? 'resolved_yes' : 'resolved_no' })),
    );

  it('reads the category’s scored answers range by range', () => {
    expect(coachCategoryLean(answers('finance', [85, 15, 7], [65, 20, 18]))).toEqual({ direction: 'calibrated', read: 'mixed' });
    expect(coachCategoryLean(answers('finance', [90, 16, 9], [70, 10, 7]))).toEqual({ direction: 'overconfident' });
    expect(coachCategoryLean(answers('finance', [70, 20, 14], [90, 12, 11]))).toEqual({ direction: 'calibrated', read: 'close' });
  });

  it('leaves out what isn’t a yes or a no', () => {
    const list = [...answers('finance', [70, 20, 14], [90, 12, 11]), p({ status: 'skipped', confidence: 10 }), p({ status: 'pending', resolved_at: null })];
    expect(coachCategoryLean(list)).toEqual({ direction: 'calibrated', read: 'close' });
  });

  it('keeps today’s direction where it names a lean', () => {
    const list = answers('finance', [90, 9, 5], [70, 9, 4], [50, 4, 2]);
    const mean = list.reduce((s, x) => s + x.confidence, 0) / list.length;
    const rate = list.filter((x) => x.status === 'resolved_yes').length / list.length;
    expect(coachCategoryLean(list).direction).toBe(classifyDirection(mean, rate, list.length));
  });
});

// The Coach's luck gate (1.3.0, A2): audit ruling round 3, item 4, and the
// design's §4.
describe('citableCategoryDrift', () => {
  const T0 = Date.parse('2026-01-01T12:00:00.000Z');
  let tick = 0;
  /** Answers in time order from [confidence, n, yes] groups, each a minute after the last. */
  const timed = (...groups: Array<[number, number, number]>) =>
    groups.flatMap(([confidence, n, yes]) =>
      Array.from({ length: n }, (_, i) =>
        p({
          id: `d${tick}`,
          category: 'health',
          confidence,
          status: i < yes ? 'resolved_yes' : 'resolved_no',
          resolved_at: new Date(T0 + 60_000 * tick++).toISOString(),
        }),
      ),
    );

  // An older half overconfident by 22 points and a newer half on the line,
  // on the same mix of confidences: a real change of 20 points.
  const improved = () => [
    ...timed([70, 25, 12], [90, 25, 17]), // 78
    ...timed([70, 25, 17], [90, 25, 22]), // 98
  ];

  it('cites an unchanged mix with a real 20-point improvement at halves of 50', () => {
    const drift = citableCategoryDrift(improved());
    expect(drift).not.toBeNull();
    expect(drift!.half).toBe(50);
    expect(drift!.earlier_score).toBeCloseTo(78, 6);
    expect(drift!.recent_score).toBeCloseTo(98, 6);
    expect(drift!.delta).toBeCloseTo(20, 6);
  });

  // Ruling S-4: a calibrated person who narrows to sure things scores higher
  // by luck alone; the typical score of each half's mix takes that out.
  it('withholds a narrowing from 15–95% to 85–95% with calibrated outcomes', () => {
    const list = [
      // Older half: ten in each range, each a little off, inside luck: 87.
      ...timed([15, 10, 3], [25, 5, 1], [35, 5, 0], [45, 5, 3], [55, 5, 3], [65, 5, 3], [75, 5, 3], [85, 5, 4], [95, 5, 4]),
      // Newer half: all at 85–95%, 45 of 50 happened, on the line: 100.
      ...timed([85, 25, 21], [95, 25, 24]),
    ];
    const raw = categoryDrift(list)!;
    expect(raw.recent_score - raw.earlier_score).toBeGreaterThan(5);
    // The closed-form gate alone (what the server and the validators apply)
    // would let it through; the mix adjustment does not.
    const yesNo = list.length;
    const said = Math.round(list.reduce((s, x) => s + x.confidence, 0) / yesNo);
    const rate = Math.round((list.filter((x) => x.status === 'resolved_yes').length / yesNo) * 100) / 100;
    expect(driftClearsLuck(Math.round(raw.delta), 50, said, rate)).toBe(true);
    expect(citableCategoryDrift(list)).toBeNull();
  });

  it('withholds a drift the closed-form gate withholds', () => {
    // 70% and 90% calls, 88 then 98: a 10-point change at halves of 50,
    // under the 11.2 points luck allows there (80% said, 73% happened).
    const list = [...timed([70, 25, 14], [90, 25, 20]), ...timed([70, 25, 17], [90, 25, 22])];
    expect(categoryDrift(list)!.delta).toBeCloseTo(10, 6);
    expect(driftClearsLuck(10, 50, 80, 0.73)).toBe(false);
    expect(driftClearsLuck(12, 50, 80, 0.73)).toBe(true);
    expect(citableCategoryDrift(list)).toBeNull();
  });

  it('needs 20 in each half', () => {
    // 39 answers: the older half holds 19.
    const list = [...timed([70, 19, 4]), ...timed([70, 20, 14])];
    expect(categoryDrift(list)).not.toBeNull();
    expect(citableCategoryDrift(list)).toBeNull();
  });

  it('is deterministic', () => {
    const list = improved();
    expect(citableCategoryDrift(list)).toEqual(citableCategoryDrift(list));
  });

  // Ruling round 2: the halves use a call that keeps perfectReference's one
  // cached entry, the whole record's, which Insights reads on every write.
  it('leaves perfectReference’s cached entry for the whole record in place', () => {
    const all = [...improved(), ...timed([60, 30, 18])];
    const first = perfectReference(all);
    expect(first).not.toBeNull();
    expect(citableCategoryDrift(improved())).not.toBeNull();
    expect(perfectReference(all)).toBe(first);
    // The check would see an eviction: another record's entry replaces it.
    perfectReference(improved());
    expect(perfectReference(all)).not.toBe(first);
    expect(perfectReference(all)).toEqual(first);
  });

  it('gives the cached and uncached calls the same answer', () => {
    const list = improved();
    expect(perfectReferenceUncached(list)).toEqual(perfectReference(list));
  });
});

describe('citableWeakestDay', () => {
  const MON = '2026-02-02T12:00:00.000Z';
  const TUE = '2026-02-03T12:00:00.000Z';
  const WED = '2026-02-04T12:00:00.000Z';
  const day = (at: string, n: number, yes: number, confidence = 90) =>
    Array.from({ length: n }, (_, i) =>
      p({ id: `${at}-${i}`, resolved_at: at, confidence, status: i < yes ? 'resolved_yes' : 'resolved_no' }),
    );

  it('cites the weakest day only beyond what the worst of seven gives by luck', () => {
    // Monday 20 at 90% with 10 happening: 60. Tuesday 20 on the line: 100.
    const list = [...day(MON, 20, 10), ...day(TUE, 20, 18)];
    expect(citableWeakestDay(list, 85, 40)).toMatchObject({ day: 1, resolved: 20 }); // 25 under
    expect(citableWeakestDay(list, 84, 40)).toBeNull(); // 24 under
  });

  it('needs 20 on the other days together', () => {
    const list = [...day(MON, 20, 10), ...day(TUE, 19, 17)];
    expect(citableWeakestDay(list, 90, 39)).toBeNull();
  });

  it('tests only the weakest day: another that would clear is not “the weakest”', () => {
    // Monday 20 at 65; Wednesday 60 at 70, which would clear on its own.
    const list = [...day(MON, 20, 11), ...day(WED, 60, 36)];
    expect(citableWeakestDay(list, 89, 80)).toBeNull();
    expect(citableWeakestDay(list, 90, 80)).toMatchObject({ day: 1 });
  });

  it('needs a day with 20 and a record of 20', () => {
    expect(citableWeakestDay(day(MON, 19, 0), 95, 19)).toBeNull();
  });
});

describe('weekChange', () => {
  const NOW = new Date('2026-11-01T12:00:00.000Z');
  const at = (daysAgo: number) => new Date(NOW.getTime() - daysAgo * 86400000).toISOString();
  const answered = (n: number, daysAgo: number, yes: number, confidence = 70) =>
    Array.from({ length: n }, (_, i) =>
      p({ confidence, resolved_at: at(daysAgo), status: i < yes ? 'resolved_yes' : 'resolved_no' }),
    );

  it('compares the rating now with the rating a week ago', () => {
    const change = weekChange([...answered(20, 10, 10), ...answered(10, 2, 7)], NOW);
    // Before: 10 of 20 at 70% (80). Now: 17 of 30 at 70%, 56.7% (87).
    expect(change).toEqual({ before: 80, now: 87, answered: 10 });
  });

  it('says nothing without an answer this week, or before the rating unlocks at both ends', () => {
    expect(weekChange(answered(25, 10, 18), NOW)).toBeNull();
    expect(weekChange([...answered(10, 10, 7), ...answered(15, 2, 10)], NOW)).toBeNull();
  });
});

// Roadmap D53 (blind playtest 2026-11-09b, finding 2).
describe('categoryCounts', () => {
  it('counts Yes and No per category, with the mean said', () => {
    const got = categoryCounts([
      p({ category: 'health', confidence: 90 }),
      p({ category: 'health', confidence: 80, status: 'resolved_no' }),
      p({ category: 'work', confidence: 60, status: 'resolved_no' }),
      p({ category: 'work', confidence: 99, status: 'skipped' }),
    ]);
    expect(got.health).toEqual({ resolved: 2, happened: 1, mean_stated: 85 });
    expect(got.work).toEqual({ resolved: 1, happened: 0, mean_stated: 60 });
    expect(got.finance).toBeUndefined();
  });
});

describe('overallCounts (D62)', () => {
  it('counts every scored yes or no across categories', () => {
    const counts = overallCounts([
      p({ category: 'work', confidence: 60, status: 'resolved_yes' }),
      p({ category: 'health', confidence: 80, status: 'resolved_no' }),
      p({ category: 'health', confidence: 90, status: 'skipped' }),
    ]);
    // Expected is a sum (60 + 80) / 100, as the week card counts it (1.3.0 B1).
    expect(counts).toEqual({ resolved: 2, happened: 1, mean_stated: 70, expected: 1.4 });
    expect(overallCounts([])).toBeNull();
  });
});
