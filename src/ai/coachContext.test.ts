import {
  categoryDrift,
  citableCategoryDrift,
  citableWeakestDay,
  classifyDirection,
  coachCategoryLean,
  driftClearsLuck,
  weekdayClearsLuck,
} from '@/engine/patterns';
import {
  MIN_N_CATEGORY,
  MIN_N_OVERALL,
  type Category,
  type Prediction,
  type UserStat,
} from '@/types';

import { parseContext, withoutUngatedPatterns } from '../../supabase/functions/coach/contract';

import { asShown, buildCoachContext, shownRate, shownWhole } from './coachContext';

const USER_STAT: UserStat = {
  user_id: 'u1',
  calibration_rating: 72,
  total_predictions: 50,
  total_resolved: 40,
  current_streak: 2,
  rating_is_provisional: false,
};

let seq = 0;

function prediction(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Secret plan ${seq}`,
    category: 'work',
    confidence: 80,
    created_at: '2026-08-01T00:00:00.000Z',
    due_date: '2026-08-10T00:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: `2026-08-${String(10 + seq).padStart(2, '0')}T00:00:00.000Z`,
    reflection: 'Something personal I wrote',
    integrity_bonus: false,
    ...over,
  };
}

function run(n: number, yes: number, over: Partial<Prediction> = {}): Prediction[] {
  return Array.from({ length: n }, (_, i) =>
    prediction({ status: i < yes ? 'resolved_yes' : 'resolved_no', ...over }),
  );
}

beforeEach(() => {
  seq = 0;
});

describe('buildCoachContext', () => {
  it('carries the overall figures through unchanged', () => {
    const ctx = buildCoachContext(USER_STAT, run(4, 2));
    expect(ctx.overall).toEqual({ calibration_rating: 72, total_resolved: 40 });
  });

  // COACH_AGENT.md §4 freetext rule — the cheapest safeguard is not sending it.
  it('sends no freetext: no titles and no reflections anywhere in the payload', () => {
    const ctx = buildCoachContext(
      USER_STAT,
      run(4, 2, { title: 'Leave my job', reflection: 'I felt awful about it' }),
    );
    const serialized = JSON.stringify(ctx);
    expect(serialized).not.toMatch(/Leave my job/);
    expect(serialized).not.toMatch(/felt awful/);
    expect(serialized).not.toMatch(/Secret plan/);
  });

  it('aggregates each category into stated confidence vs. reality', () => {
    const ctx = buildCoachContext(
      USER_STAT,
      run(10, 5, { category: 'finance' as Category, confidence: 80 }),
    );
    const finance = ctx.by_category.find((c) => c.category === 'finance');
    expect(finance).toMatchObject({
      resolved: 10,
      mean_stated_confidence: 80,
      actual_rate: 0.5,
      direction: 'overconfident',
    });
  });

  it('excludes pending and skipped predictions', () => {
    const ctx = buildCoachContext(USER_STAT, [
      prediction({ status: 'pending', resolved_at: null }),
      prediction({ status: 'skipped' }),
      prediction({ status: 'resolved_yes' }),
    ]);
    expect(ctx.by_category).toHaveLength(1);
    expect(ctx.by_category[0].resolved).toBe(1);
  });

  // Roadmap D41: an answer the day it was logged isn't scored, Coach included.
  it('excludes answers given the day they were logged', () => {
    const ctx = buildCoachContext(USER_STAT, [
      prediction({
        created_at: new Date(2026, 7, 5, 9).toISOString(),
        resolved_at: new Date(2026, 7, 5, 20).toISOString(),
      }),
      prediction({ status: 'resolved_yes' }),
    ]);
    expect(ctx.by_category[0].resolved).toBe(1);
  });

  // Thin categories are included ON PURPOSE: the Coach has to be able to see
  // that a category is thin in order to say "keep logging" instead of guessing.
  it('includes a thin category with its real resolution count', () => {
    const ctx = buildCoachContext(USER_STAT, [
      ...run(2, 1, { category: 'health' as Category }),
      ...run(20, 10, { category: 'finance' as Category }),
    ]);
    const health = ctx.by_category.find((c) => c.category === 'health');
    expect(health?.resolved).toBe(2);
  });

  it('orders categories deterministically', () => {
    const ctx = buildCoachContext(USER_STAT, [
      ...run(2, 1, { category: 'work' as Category }),
      ...run(2, 1, { category: 'finance' as Category }),
      ...run(2, 1, { category: 'health' as Category }),
    ]);
    expect(ctx.by_category.map((c) => c.category)).toEqual([
      'finance',
      'health',
      'work',
    ]);
  });

  it('produces the same payload twice for the same input', () => {
    const preds = run(8, 5, { category: 'work' as Category });
    expect(buildCoachContext(USER_STAT, preds)).toEqual(
      buildCoachContext(USER_STAT, preds),
    );
  });

  /** n answers on one weekday (Mondays from 2026-08-03), a week apart. */
  function sameWeekday(n: number, category: Category = 'work'): Prediction[] {
    return Array.from({ length: n }, (_, i) =>
      prediction({
        category,
        status: i % 2 === 0 ? 'resolved_yes' : 'resolved_no',
        resolved_at: new Date(Date.UTC(2026, 7, 3 + i * 7)).toISOString(),
      }),
    );
  }

  /**
   * The weekday past the luck gate (1.3.0): 20 Monday answers at 90%, 2
   * happening (a score of 20, 52 under the rating of 72), and 20 on Tuesdays,
   * all happening, so the other days hold 20 too.
   */
  function weakMondays(): Prediction[] {
    return [
      ...Array.from({ length: MIN_N_CATEGORY }, (_, i) =>
        prediction({ confidence: 90, status: i < 2 ? 'resolved_yes' : 'resolved_no', resolved_at: new Date(Date.UTC(2026, 7, 3 + i * 7)).toISOString() }),
      ),
      ...Array.from({ length: MIN_N_CATEGORY }, (_, i) =>
        prediction({ confidence: 90, status: 'resolved_yes', resolved_at: new Date(Date.UTC(2026, 7, 4 + i * 7)).toISOString() }),
      ),
    ];
  }

  // The weekday ran from 5 answers on a day, with no overall floor, until
  // 2026-11-18 (security review, finding 1); this test then asserted 6 were
  // enough, and from then MIN_N_BAND (10). No figure the Coach cites comes
  // from fewer than 20 answers (2026-11-19): it now needs MIN_N_CATEGORY on
  // the day, and MIN_N_OVERALL scored; and since 1.3.0 the luck gate too.
  it('emits deterministic patterns as plain kind/value pairs', () => {
    const ctx = buildCoachContext(USER_STAT, weakMondays());

    for (const p of ctx.patterns) {
      expect(typeof p.kind).toBe('string');
      expect(Number.isFinite(p.value)).toBe(true);
    }
    expect(ctx.patterns).toEqual(
      expect.arrayContaining([
        { kind: 'weakest_day_of_week', value: 1 },
        { kind: 'weakest_day_score', value: expect.any(Number) },
        { kind: 'weakest_day_answers', value: MIN_N_CATEGORY },
      ]),
    );
  });

  it('leaves out a weekday with fewer than MIN_N_CATEGORY answers on it', () => {
    const ctx = buildCoachContext(USER_STAT, sameWeekday(MIN_N_CATEGORY - 1));
    expect(ctx.patterns.filter((p) => p.kind.startsWith('weakest_day'))).toEqual([]);
  });

  it('leaves out the weekday while the overall rating is provisional', () => {
    const ctx = buildCoachContext(
      { ...USER_STAT, total_resolved: MIN_N_OVERALL - 1 },
      sameWeekday(MIN_N_CATEGORY),
    );
    expect(ctx.patterns.filter((p) => p.kind.startsWith('weakest_day'))).toEqual([]);
  });

  /** n health answers, `yes` of them happening, one a day from 2026-08-10. */
  function daily(n: number, yes: number): Prediction[] {
    return Array.from({ length: n }, (_, i) =>
      prediction({
        category: 'health',
        status: i < yes ? 'resolved_yes' : 'resolved_no',
        resolved_at: new Date(Date.UTC(2026, 7, 10 + i, 12)).toISOString(),
      }),
    );
  }

  // A category's drift ran from 4 answers (finding 1): a 50-point "fall"
  // between two halves of 2. From 2026-11-18 it needed 20 in the category
  // (halves of 10); from 2026-11-19, MIN_N_CATEGORY in each half, so 40.
  it('sends a category’s drift only with MIN_N_CATEGORY answers in each half', () => {
    const halfOf19 = buildCoachContext(USER_STAT, daily(2 * MIN_N_CATEGORY - 1, 20));
    expect(halfOf19.patterns.filter((p) => p.kind.startsWith('drift_'))).toEqual([]);
    // Still carried as a category, with its count, so "keep logging" can be said.
    expect(halfOf19.by_category[0]).toMatchObject({ category: 'health', resolved: 2 * MIN_N_CATEGORY - 1 });

    const halvesOf20 = buildCoachContext(USER_STAT, daily(2 * MIN_N_CATEGORY, 20));
    expect(halvesOf20.patterns).toEqual(
      expect.arrayContaining([
        { kind: 'drift_health', value: expect.any(Number) },
        { kind: 'drift_half_answers_health', value: MIN_N_CATEGORY },
      ]),
    );
  });

  // The halves' count follows categoryDrift's own split: the answers with a
  // resolved_at, the older half taking floor(n / 2). An answer without one
  // counts in the category but in neither half.
  it('counts the halves the way categoryDrift splits them', () => {
    const list = daily(2 * MIN_N_CATEGORY + 1, 20);
    const withGap = list.map((p, i) => (i === 0 ? { ...p, resolved_at: null } : p));
    const ctx = buildCoachContext(USER_STAT, withGap);
    expect(ctx.by_category[0].resolved).toBe(2 * MIN_N_CATEGORY + 1);
    expect(ctx.patterns).toEqual(
      expect.arrayContaining([{ kind: 'drift_half_answers_health', value: MIN_N_CATEGORY }]),
    );
    const drift = categoryDrift(withGap);
    expect(drift).not.toBeNull();
    expect(ctx.patterns.find((p) => p.kind === 'drift_health')?.value).toBe(shownWhole(drift?.delta ?? NaN));

    // Two without one: 39 split, a half of 19, and no drift sent.
    const twoGaps = list.map((p, i) => (i < 2 ? { ...p, resolved_at: null } : p));
    expect(buildCoachContext(USER_STAT, twoGaps).patterns.filter((p) => p.kind.startsWith('drift_'))).toEqual([]);
  });

  it('never sends a pattern for a category the person added', () => {
    const ctx = buildCoachContext(USER_STAT, run(30, 15, { category: 'c-abcd1234' as Category }));
    expect(JSON.stringify(ctx)).not.toMatch(/c-abcd1234/);
  });

  // 1.1.2: the demo account's cards read "84.76%", "47.62%" and "71.43"
  // where every screen says 85%, 48% and 71, because the prompt says to copy
  // each figure as given and the context sent them unrounded.
  describe('every figure as the app shows it (1.1.2)', () => {
    /** 21 finance answers: 20 at 85% and one at 80% (84.76… on average), 10 happening (0.4761…). */
    function demoFinance(): Prediction[] {
      return Array.from({ length: 21 }, (_, i) =>
        prediction({
          category: 'finance',
          confidence: i === 0 ? 80 : 85,
          status: i < 10 ? 'resolved_yes' : 'resolved_no',
          resolved_at: new Date(Date.UTC(2026, 7, 3 + i * 7)).toISOString(),
        }),
      );
    }

    it('sends the rating, each score and each stated confidence as whole numbers', () => {
      const ctx = buildCoachContext({ ...USER_STAT, calibration_rating: 71.42857142857143 }, demoFinance());
      expect(ctx.overall.calibration_rating).toBe(71);
      const finance = ctx.by_category.find((c) => c.category === 'finance');
      expect(finance?.mean_stated_confidence).toBe(85);
      expect(Number.isInteger(finance?.calibration_score)).toBe(true);
      expect(finance?.resolved).toBe(21);
    });

    it('sends each share of what happened to two decimals, the whole percent the card shows', () => {
      const finance = buildCoachContext(USER_STAT, demoFinance()).by_category[0];
      expect(finance.actual_rate).toBe(0.48);
      expect(Math.round(finance.actual_rate * 100)).toBe(Math.round((10 / 21) * 100));
    });

    it('reads each lean on the unrounded figures, as the chart does', () => {
      const finance = buildCoachContext(USER_STAT, demoFinance()).by_category[0];
      expect(finance.direction).toBe(classifyDirection(1780 / 21, 10 / 21, 21));
    });

    // Health's 20 older answers on Mondays (7 at 65%, 1 happening; 13 at 95%,
    // 2 happening: a score of 30.5), its 20 newer on Tuesdays (5 of 7 and 11
    // of 13: 91), so the drift is 60.5 and Monday's score 30.5, each past the
    // 1.3.0 luck gate, and neither whole until shown.
    it('sends the weekday’s score and every drift as whole numbers', () => {
      const half = (resolvedDay: (i: number) => number, yesAt65: number, yesAt95: number) =>
        Array.from({ length: MIN_N_CATEGORY }, (_, i) =>
          prediction({
            category: 'health',
            confidence: i < 7 ? 65 : 95,
            status: (i < 7 ? i < yesAt65 : i - 7 < yesAt95) ? 'resolved_yes' : 'resolved_no',
            resolved_at: new Date(Date.UTC(2026, 7, resolvedDay(i))).toISOString(),
          }),
        );
      const list = [...half((i) => 3 + i * 7, 1, 2), ...half((i) => 4 + (MIN_N_CATEGORY + i) * 7, 5, 11)];
      expect(categoryDrift(list)?.delta).toBeCloseTo(60.5, 9);
      const ctx = buildCoachContext(USER_STAT, list);
      expect(ctx.patterns).toEqual([
        { kind: 'weakest_day_of_week', value: 1 },
        { kind: 'weakest_day_score', value: 31 },
        { kind: 'weakest_day_answers', value: MIN_N_CATEGORY },
        { kind: 'drift_health', value: 61 },
        { kind: 'drift_half_answers_health', value: MIN_N_CATEGORY },
      ]);
      for (const p of ctx.patterns) expect(Number.isInteger(p.value)).toBe(true);
    });

    it('rounds as Math.round does, a share by its percent, and never sends "-0"', () => {
      expect([shownWhole(82.5), shownWhole(-6.5), shownWhole(61.49)]).toEqual([83, -6, 61]);
      expect(Object.is(shownWhole(-0.4), 0)).toBe(true);
      // 0.575 × 100 is 57.49999999999999, shown as 57 (coachReceipt).
      expect([shownRate(0.575), shownRate(0.125), shownRate(10 / 21), shownRate(1)]).toEqual([0.57, 0.13, 0.48, 1]);
    });

    it('adds nothing and changes nothing already shown: rounding twice is rounding once', () => {
      const raw = {
        overall: { calibration_rating: 71.43, total_resolved: 160 },
        by_category: [
          { category: 'health' as const, resolved: 41, calibration_score: 84.76, mean_stated_confidence: 77.5, actual_rate: 0.4762, direction: 'calibrated' as const },
        ],
        patterns: [
          { kind: 'weakest_day_of_week', value: 1 },
          { kind: 'weakest_day_score', value: 47.62 },
          { kind: 'weakest_day_answers', value: 24 },
          { kind: 'drift_health', value: -0.4 },
          { kind: 'drift_half_answers_health', value: 20 },
        ],
      };
      const shown = asShown(raw);
      expect(shown).toEqual({
        overall: { calibration_rating: 71, total_resolved: 160 },
        by_category: [
          { category: 'health', resolved: 41, calibration_score: 85, mean_stated_confidence: 78, actual_rate: 0.48, direction: 'calibrated' },
        ],
        patterns: [
          { kind: 'weakest_day_of_week', value: 1 },
          { kind: 'weakest_day_score', value: 48 },
          { kind: 'weakest_day_answers', value: 24 },
          { kind: 'drift_health', value: 0 },
          { kind: 'drift_half_answers_health', value: 20 },
        ],
      });
      expect(asShown(shown)).toEqual(shown);
      expect(JSON.stringify(shown)).not.toMatch(/\d\.\d{3}|-0\b/);
    });
  });

  // 1.3.0, A1 (design §3.3, the audit rulings): each category's lean as the
  // Coach context carries it, from its read range by range. The design's
  // fixtures F1 to F8 and the audit's C2, C3b and C6, one category each.
  describe('each category’s direction and read (1.3.0, A1)', () => {
    /** n finance answers at `confidence`, `yes` of them happening, one a day from `start`. */
    function at(confidence: number, n: number, yes: number, start: number): Prediction[] {
      return Array.from({ length: n }, (_, i) =>
        prediction({
          category: 'finance',
          confidence,
          status: i < yes ? 'resolved_yes' : 'resolved_no',
          resolved_at: new Date(Date.UTC(2026, 7, 10 + start + i, 12)).toISOString(),
        }),
      );
    }
    /** Ranges as [confidence, answers, happened], laid one after another. */
    function ranges(...spec: Array<[number, number, number]>): Prediction[] {
      let start = 0;
      return spec.flatMap(([confidence, n, yes]) => {
        const out = at(confidence, n, yes, start);
        start += n;
        return out;
      });
    }
    const entry = (list: Prediction[]) => {
      const ctx = buildCoachContext({ ...USER_STAT, total_resolved: list.length }, list);
      const { direction, read } = ctx.by_category[0];
      return read === undefined ? { direction } : { direction, read };
    };

    it.each<[string, Array<[number, number, number]>, { direction: string; read?: string }]>([
      ['F1, ranges leaning opposite ways cancel in the pooled answers', [[85, 15, 7], [65, 20, 18]], { direction: 'calibrated', read: 'mixed' }],
      ['F2, one range leans and the pooled answers hide it', [[90, 12, 7], [65, 10, 8], [50, 8, 6]], { direction: 'calibrated', read: 'mixed' }],
      ['F2b, a range and the pooled answers agree', [[90, 16, 9], [70, 10, 7]], { direction: 'overconfident' }],
      ['F3, a same-way tilt no range clears', [[70, 14, 8], [90, 14, 11]], { direction: 'calibrated', read: 'no_lean' }],
      ['F4, no range has 10 and the pooled answers lean', [[90, 9, 5], [70, 9, 4], [50, 4, 2]], { direction: 'overconfident' }],
      ['F5, no range has 10 and the pooled answers don’t lean', [[90, 9, 8], [70, 9, 6], [50, 4, 2]], { direction: 'calibrated', read: 'no_lean' }],
      ['F6, close ranges and a thin one far off', [[70, 20, 14], [90, 12, 11], [30, 9, 8]], { direction: 'calibrated', read: 'no_lean' }],
      ['F7, all close', [[70, 20, 14], [90, 12, 11]], { direction: 'calibrated', read: 'close' }],
      ['F8, a range exactly 5 off', [[70, 20, 13], [90, 20, 18]], { direction: 'calibrated', read: 'no_lean' }],
      ['C2, a range over and the pooled answers under', [[90, 10, 5], [10, 9, 9], [30, 9, 9], [50, 9, 9]], { direction: 'calibrated', read: 'mixed' }],
      ['C3b, ranges both ways and the pooled answers over', [[90, 30, 18], [30, 10, 7]], { direction: 'calibrated', read: 'mixed' }],
      ['R1, the round 1 example', [[90, 12, 7], [60, 20, 14]], { direction: 'calibrated', read: 'mixed' }],
    ])('%s', (_name, spec, want) => {
      expect(entry(ranges(...spec))).toEqual(want);
    });

    // Ruling N-3: no read under 20 scored answers in the category.
    it('sends no read under 20 scored answers, only the direction (C6)', () => {
      const list = ranges([90, 12, 5], [60, 6, 3]);
      expect(list).toHaveLength(18);
      expect(entry(list)).toEqual({ direction: coachCategoryLean(list).direction });
      expect(entry(list)).not.toHaveProperty('read');
    });

    it('sends the engine’s lean for the same list its entry is built from', () => {
      const list = ranges([85, 15, 7], [65, 20, 18]);
      expect(entry(list)).toEqual(coachCategoryLean(list));
    });

    it('never sends a read beside a lean', () => {
      for (const spec of [[[90, 16, 9], [70, 10, 7]], [[90, 9, 5], [70, 9, 4], [50, 4, 2]]] as Array<Array<[number, number, number]>>) {
        const got = entry(ranges(...spec));
        expect(got.direction).not.toBe('calibrated');
        expect(got).not.toHaveProperty('read');
      }
    });

    // The same-day rule (D41) holds for the read too: an answer given the
    // day it was logged counts toward nothing calibrated.
    it('reads the category without its same-day answers', () => {
      const list = ranges([70, 20, 14], [90, 12, 11]);
      const sameDay = prediction({
        category: 'finance',
        confidence: 90,
        status: 'resolved_no',
        created_at: new Date(2026, 7, 5, 9).toISOString(),
        resolved_at: new Date(2026, 7, 5, 20).toISOString(),
      });
      expect(entry([...list, sameDay])).toEqual(entry(list));
    });

    // The server takes what this build sends (contract.ts parseContext).
    it('builds a read the server takes', () => {
      const list = ranges([85, 15, 7], [65, 20, 18]);
      const ctx = buildCoachContext({ ...USER_STAT, total_resolved: list.length }, list);
      expect(parseContext(ctx)).toEqual(ctx);
    });
  });

  // 1.3.0, A2: a drift or the weekday only past the luck gate, and the
  // mix-adjusted check on the phone for the drift (audit round 3, ruling 4).
  describe('the patterns past the luck gate (1.3.0, A2)', () => {
    it('sends a drift exactly when the engine says it may be cited, with its half count', () => {
      const cases = [daily(2 * MIN_N_CATEGORY, 20), daily(2 * MIN_N_CATEGORY, 30), daily(2 * MIN_N_CATEGORY + 6, 23)];
      for (const list of cases) {
        seq = 0;
        const ctx = buildCoachContext(USER_STAT, list);
        const drift = citableCategoryDrift(list);
        const sent = ctx.patterns.filter((p) => p.kind.startsWith('drift_'));
        expect(sent).toEqual(
          drift
            ? [
                { kind: 'drift_health', value: shownWhole(drift.delta) },
                { kind: 'drift_half_answers_health', value: drift.half },
              ]
            : [],
        );
      }
    });

    // 40 health answers at 80%, alternating yes and no: both halves score
    // the same, a drift of 0, which luck explains.
    it('withholds a drift luck explains, and its half count with it', () => {
      const list = Array.from({ length: 2 * MIN_N_CATEGORY }, (_, i) =>
        prediction({
          category: 'health',
          status: i % 2 === 0 ? 'resolved_yes' : 'resolved_no',
          resolved_at: new Date(Date.UTC(2026, 7, 10 + i, 12)).toISOString(),
        }),
      );
      expect(citableCategoryDrift(list)).toBeNull();
      expect(buildCoachContext(USER_STAT, list).patterns.filter((p) => p.kind.startsWith('drift_'))).toEqual([]);
    });

    // 20 Monday answers scoring 70, 2 under the rating of 72: luck.
    it('withholds the weekday luck explains, its three entries together', () => {
      const list = sameWeekday(MIN_N_CATEGORY);
      expect(citableWeakestDay(list, USER_STAT.calibration_rating, USER_STAT.total_resolved)).toBeNull();
      expect(buildCoachContext(USER_STAT, list).patterns.filter((p) => p.kind.startsWith('weakest_day'))).toEqual([]);
    });

    it('sends the weekday exactly when the engine says it may be cited', () => {
      const list = weakMondays();
      const day = citableWeakestDay(list, USER_STAT.calibration_rating, USER_STAT.total_resolved);
      expect(day).not.toBeNull();
      expect(buildCoachContext(USER_STAT, list).patterns.filter((p) => p.kind.startsWith('weakest_day'))).toEqual([
        { kind: 'weakest_day_of_week', value: day!.day },
        { kind: 'weakest_day_score', value: shownWhole(day!.score) },
        { kind: 'weakest_day_answers', value: day!.resolved },
      ]);
    });

    // What the phone sends passes the server's closed-form gate, so the
    // server's filter leaves it as it is (contract.ts withoutUngatedPatterns).
    it('sends only patterns the server’s closed-form gate keeps', () => {
      for (const list of [weakMondays(), daily(2 * MIN_N_CATEGORY, 20), daily(2 * MIN_N_CATEGORY + 6, 23)]) {
        const ctx = buildCoachContext({ ...USER_STAT, total_resolved: list.length }, list);
        expect(withoutUngatedPatterns(ctx)).toEqual(ctx);
        const health = ctx.by_category.find((c) => c.category === 'health');
        const drift = ctx.patterns.find((p) => p.kind === 'drift_health');
        const half = ctx.patterns.find((p) => p.kind === 'drift_half_answers_health');
        if (drift && half && health) {
          expect(driftClearsLuck(drift.value, half.value, health.mean_stated_confidence, health.actual_rate)).toBe(true);
        }
        const score = ctx.patterns.find((p) => p.kind === 'weakest_day_score');
        const answers = ctx.patterns.find((p) => p.kind === 'weakest_day_answers');
        if (score && answers) {
          expect(weekdayClearsLuck(score.value, answers.value, ctx.overall.calibration_rating, ctx.overall.total_resolved)).toBe(true);
        }
      }
    });

    // The mix adjustment (ruling S-4), on the engine's own fixture
    // (patterns.test.ts): a calibrated person who narrows from 15–95% to
    // 85–95% scores higher by luck alone. The closed-form gate the server and
    // both validators apply would let that drift through; the phone, which
    // sees the halves, withholds it, so the server never has to.
    it('withholds a drift whose halves’ confidence mix moved, which the closed-form gate alone would send', () => {
      let tick = 0;
      const timed = (...groups: Array<[number, number, number]>) =>
        groups.flatMap(([confidence, n, yes]) =>
          Array.from({ length: n }, (_, i) =>
            prediction({
              category: 'health',
              confidence,
              status: i < yes ? 'resolved_yes' : 'resolved_no',
              resolved_at: new Date(Date.UTC(2026, 7, 10, 12) + 60_000 * tick++).toISOString(),
            }),
          ),
        );
      const list = [
        ...timed([15, 10, 3], [25, 5, 1], [35, 5, 0], [45, 5, 3], [55, 5, 3], [65, 5, 3], [75, 5, 3], [85, 5, 4], [95, 5, 4]),
        ...timed([85, 25, 21], [95, 25, 24]),
      ];
      const ctx = buildCoachContext({ ...USER_STAT, total_resolved: list.length }, list);
      const health = ctx.by_category[0];
      const raw = shownWhole(categoryDrift(list)!.delta);
      expect(driftClearsLuck(raw, 50, health.mean_stated_confidence, health.actual_rate)).toBe(true);
      expect(citableCategoryDrift(list)).toBeNull();
      expect(ctx.patterns.filter((p) => p.kind.startsWith('drift_'))).toEqual([]);
      // Sent as a build before 1.3.0 would (the raw drift with its half
      // count), the server's closed-form gate keeps it: the phone's check is
      // the stricter one, as ruling 4 says.
      const older = { ...ctx, patterns: [{ kind: 'drift_health', value: raw }, { kind: 'drift_half_answers_health', value: 50 }] };
      expect(withoutUngatedPatterns(older).patterns).toEqual(older.patterns);
    });
  });

  it('handles a user with nothing resolved', () => {
    const ctx = buildCoachContext(
      { ...USER_STAT, total_resolved: 0, calibration_rating: 0 },
      [],
    );
    expect(ctx.by_category).toEqual([]);
    expect(ctx.patterns).toEqual([]);
  });
});
