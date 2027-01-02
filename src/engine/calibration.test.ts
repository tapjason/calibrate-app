import { expectedPhrase } from '@/constants/expectedPhrase';
import { MIN_N_CATEGORY, type Prediction } from '@/types';

import {
  brierEdge,
  BRIER_EDGE_MIN,
  bucketLowFor,
  computeBrier,
  computeBrierBaseline,
  computeCalibration,
  evaluateBadge,
  isRatingProvisional,
  isScoreProvisional,
  badgeChangesBetween,
  badgeChangesSince,
  expectedCount,
  nextBadge,
  perfectReference,
} from './calibration';
import { buildWrapped } from './wrapped';

const p = (overrides: Partial<Prediction> = {}): Prediction => ({
  id: 'p',
  user_id: 'u1',
  title: 't',
  category: 'work',
  confidence: 50,
  created_at: '2026-01-01T00:00:00.000Z',
  due_date: '2026-02-01T00:00:00.000Z',
  status: 'resolved_yes',
  resolved_at: '2026-02-01T00:00:00.000Z',
  reflection: null,
  integrity_bonus: false,
  ...overrides,
});

/** `total` scored answers at a fixed confidence, `yes` of them resolved_yes. */
const bucketPreds = (confidence: number, total: number, yes: number): Prediction[] =>
  Array.from({ length: total }, (_, i) =>
    p({
      id: `c${confidence}-${i}`,
      confidence,
      status: i < yes ? 'resolved_yes' : 'resolved_no',
    }),
  );

describe('computeCalibration', () => {
  it('returns rating=0 and empty buckets for no input', () => {
    expect(computeCalibration([])).toEqual({ rating: 0, buckets: [] });
  });

  it('ignores predictions that are not resolved yes/no', () => {
    const r = computeCalibration([
      p({ id: 'a', status: 'pending', resolved_at: null }),
      p({ id: 'b', status: 'skipped' }),
    ]);
    expect(r.buckets).toEqual([]);
    expect(r.rating).toBe(0);
  });

  // The worked-example table in CLAUDE.md is a required fixture set. Each single
  // bucket case: stated_mean vs actual_rate → |diff| → rating = 100 − |diff|×100.
  describe('CLAUDE.md worked examples (mean absolute error)', () => {
    it.each([
      // label,                       conf, total, yes, statedMean, actualRate, error, rating
      ['perfect',                       90,    10,   9,       0.9,       0.9,    0.0,   100],
      ['slightly off',                  90,    20,  17,       0.9,      0.85,   0.05,    95],
      ['moderately overconfident',      80,    10,   6,       0.8,       0.6,    0.2,    80],
      ['badly overconfident',           90,    10,   5,       0.9,       0.5,    0.4,    60],
      ['underconfident',                60,    20,  17,       0.6,      0.85,   0.25,    75],
    ])(
      '%s → rating %d',
      (_label, conf, total, yes, statedMean, actualRate, error, rating) => {
        const r = computeCalibration(bucketPreds(conf, total, yes));
        expect(r.buckets).toHaveLength(1);
        expect(r.buckets[0].stated_confidence_mean).toBeCloseTo(statedMean * 100, 4);
        expect(r.buckets[0].actual_rate).toBeCloseTo(actualRate, 4);
        expect(r.buckets[0].bucket_error).toBeCloseTo(error, 4);
        expect(r.rating).toBeCloseTo(rating, 4);
      },
    );

    // CLAUDE.md "Weighting matters" (roadmap D24): the mean is weighted by each
    // bucket's count, so one stray answer can't move the score like fifty.
    it('weights bucket errors by count: 0.05 (n=50) and 0.45 (n=1) → 94.2, not 75', () => {
      const r = computeCalibration([
        ...bucketPreds(95, 50, 45), // [80,100]  stated 0.95 actual 0.90 err 0.05
        p({ id: 'stray', confidence: 45, status: 'resolved_no' }), // [40,60) err 0.45
      ]);
      expect(r.buckets).toHaveLength(2);
      expect(r.buckets[0].bucket_error).toBeCloseTo(0.45, 10);
      expect(r.buckets[1].bucket_error).toBeCloseTo(0.05, 10);
      expect(r.rating).toBeCloseTo(100 - ((50 * 0.05 + 0.45) / 51) * 100, 10);
      expect(r.rating).toBeCloseTo(94.2, 1);
    });

    // Equal-sized here (20, 10, 20 → weights 0.4, 0.2, 0.4), so the weighted
    // mean is 0.2 like the old unweighted one: the CLAUDE.md fixture holds.
    it('averages bucket errors 0.05, 0.20, 0.35 → mean 0.20 → rating 80', () => {
      const r = computeCalibration([
        ...bucketPreds(90, 20, 17), // [80,100]  stated 0.9 actual 0.85 err 0.05
        ...bucketPreds(60, 10, 4), //  [60,80)   stated 0.6 actual 0.40 err 0.20
        ...bucketPreds(50, 20, 17), // [40,60)   stated 0.5 actual 0.85 err 0.35
      ]);
      expect(r.buckets).toHaveLength(3);
      expect(r.rating).toBeCloseTo(80, 4);
    });
  });

  it('penalizes over- and under-confidence symmetrically', () => {
    // conf=90 half yes: |0.9−0.5| = 0.40 → 60. conf=10 with 0.6 rate: |0.1−0.6| = 0.50.
    const over = computeCalibration(bucketPreds(90, 10, 5));
    const under = computeCalibration(bucketPreds(10, 10, 6));
    expect(over.rating).toBeCloseTo(60, 4);
    expect(under.rating).toBeCloseTo(50, 4);
  });

  it('clamps rating to [0,100] and never goes negative', () => {
    // conf=100 all no: |1.0−0.0| = 1.0 → rating exactly 0, not below.
    const r = computeCalibration(bucketPreds(100, 5, 0));
    expect(r.rating).toBe(0);
  });

  it('routes confidences into the right buckets at boundaries', () => {
    const preds = [
      p({ id: '0', confidence: 0, status: 'resolved_no' }), // [0,20)
      p({ id: '19', confidence: 19, status: 'resolved_no' }), // [0,20)
      p({ id: '20', confidence: 20, status: 'resolved_no' }), // [20,40)
      p({ id: '50', confidence: 50, status: 'resolved_yes' }), // [40,60)
      p({ id: '80', confidence: 80, status: 'resolved_yes' }), // [80,100]
      p({ id: '100', confidence: 100, status: 'resolved_yes' }), // [80,100]
    ];
    const r = computeCalibration(preds);
    expect(r.buckets.map((b) => b.low)).toEqual([0, 20, 40, 80]);

    const top = r.buckets.find((b) => b.low === 80)!;
    expect(top.total_resolved).toBe(2);
    expect(top.stated_confidence_mean).toBe(90);
    expect(top.actual_rate).toBe(1);
  });

  it('returns buckets sorted by low bound ascending', () => {
    const preds = [
      p({ id: 'a', confidence: 90, status: 'resolved_yes' }),
      p({ id: 'b', confidence: 10, status: 'resolved_no' }),
      p({ id: 'c', confidence: 50, status: 'resolved_yes' }),
    ];
    const lows = computeCalibration(preds).buckets.map((b) => b.low);
    expect(lows).toEqual([...lows].sort((a, b) => a - b));
  });
});

describe('provisional gating', () => {
  it('flags the overall rating provisional below MIN_N_OVERALL (20)', () => {
    expect(isRatingProvisional(0)).toBe(true);
    expect(isRatingProvisional(19)).toBe(true);
    expect(isRatingProvisional(20)).toBe(false);
    expect(isRatingProvisional(50)).toBe(false);
  });

  // Roadmap D46: 20, the same as a category's first badge (15 until then).
  it('unlocks a category score with its first badge, never before (D46)', () => {
    expect(nextBadge(0, 0)).toMatchObject({ badge: 'tracker', needResolved: MIN_N_CATEGORY });
    expect(evaluateBadge(MIN_N_CATEGORY, 0)).toBe('tracker');
    expect(isScoreProvisional(MIN_N_CATEGORY)).toBe(false);
  });

  it('flags a category score provisional below MIN_N_CATEGORY (20)', () => {
    expect(isScoreProvisional(0)).toBe(true);
    expect(isScoreProvisional(15)).toBe(true);
    expect(isScoreProvisional(19)).toBe(true);
    expect(isScoreProvisional(20)).toBe(false);
    expect(isScoreProvisional(40)).toBe(false);
  });
});

describe('evaluateBadge', () => {
  it('returns guesser below every threshold', () => {
    expect(evaluateBadge(0, 0)).toBe('guesser');
    expect(evaluateBadge(4, 50)).toBe('guesser');
    expect(evaluateBadge(19, 95)).toBe('guesser');
  });

  it('never awards a badge above guesser on too few resolutions (min-N)', () => {
    // High score but under the resolution gates → capped at guesser/tracker.
    expect(evaluateBadge(10, 100)).toBe('guesser'); // <20 answered
    expect(evaluateBadge(49, 100)).toBe('forecaster'); // ≥20 but <50 → not sharp
  });

  it('returns tracker when ≥20 answered but score ≤70', () => {
    expect(evaluateBadge(20, 0)).toBe('tracker');
    expect(evaluateBadge(30, 70)).toBe('tracker'); // 70 is not > 70
    expect(evaluateBadge(99, 70)).toBe('tracker');
  });

  it('returns forecaster when score > 70 AND ≥20 answered', () => {
    expect(evaluateBadge(20, 71)).toBe('forecaster');
    expect(evaluateBadge(30, 86)).toBe('forecaster'); // score high, but <50 answered
  });

  it('returns sharp when score > 85 AND ≥50 answered', () => {
    expect(evaluateBadge(50, 86)).toBe('sharp');
    expect(evaluateBadge(99, 95)).toBe('sharp'); // <100 answered → not oracle
  });

  it('returns oracle only when score > 90 AND ≥100 answered', () => {
    expect(evaluateBadge(100, 91)).toBe('oracle');
    expect(evaluateBadge(500, 99)).toBe('oracle');
    expect(evaluateBadge(100, 90)).toBe('sharp'); // 90 is not > 90
  });
});

describe('nextBadge', () => {
  it('points a guesser at tracker with its resolution threshold', () => {
    expect(nextBadge(0, 0)).toEqual({
      badge: 'tracker',
      needResolved: 20,
      needScore: null,
    });
  });

  it('points a tracker at forecaster with both thresholds', () => {
    expect(nextBadge(25, 50)).toEqual({
      badge: 'forecaster',
      needResolved: 20,
      needScore: 70,
    });
  });

  it('points a forecaster at sharp with both thresholds', () => {
    expect(nextBadge(30, 75)).toEqual({
      badge: 'sharp',
      needResolved: 50,
      needScore: 85,
    });
  });

  it('points a sharp at oracle with both thresholds', () => {
    expect(nextBadge(60, 88)).toEqual({
      badge: 'oracle',
      needResolved: 100,
      needScore: 90,
    });
  });

  it('returns null when the user is already an oracle', () => {
    expect(nextBadge(120, 95)).toBeNull();
  });

  it('a high score with too few resolutions is still a guesser aiming at tracker', () => {
    // Under min-N gates, few resolutions can't skip ahead — next is tracker.
    expect(nextBadge(5, 95)?.badge).toBe('tracker');
  });
});

describe('bucket direction', () => {
  // Same 5-point band as classifyDirection everywhere else in the app.
  it('labels each bucket by its side of the diagonal', () => {
    const { buckets } = computeCalibration([
      ...bucketPreds(90, 10, 5), // said 90, 50% → over
      ...bucketPreds(30, 10, 7), // said 30, 70% → under
      ...bucketPreds(70, 10, 7), // said 70, 70% → on the line
    ]);
    const byLow = Object.fromEntries(buckets.map((b) => [b.low, b.direction]));
    expect(byLow).toEqual({ 20: 'underconfident', 60: 'calibrated', 80: 'overconfident' });
  });
});

describe('bucketLowFor', () => {
  // CLAUDE.md: lower bound inclusive, top bucket closed.
  it('follows the fixed bucket convention', () => {
    expect([0, 19, 20, 39, 40, 60, 79, 80, 100].map(bucketLowFor)).toEqual([
      0, 0, 20, 20, 40, 60, 60, 80, 80,
    ]);
  });
});

// Roadmap D24, docs/CALIBRATION.md §4: the Brier score, secondary and quiet.
describe('computeBrier', () => {
  it('is null with nothing resolved, and ignores open and skipped ones', () => {
    expect(computeBrier([])).toBeNull();
    expect(
      computeBrier([p({ status: 'pending' }), p({ id: 's', status: 'skipped' })]),
    ).toBeNull();
  });

  it('scores 10 at 90% with 9 yes as 0.09', () => {
    expect(computeBrier(bucketPreds(90, 10, 9))).toBeCloseTo(0.09, 10);
  });

  it('scores 50% as 0.25 whatever happens', () => {
    expect(computeBrier(bucketPreds(50, 10, 3))).toBeCloseTo(0.25, 10);
    expect(computeBrier(bucketPreds(50, 4, 4))).toBeCloseTo(0.25, 10);
  });

  it('scores 100% on something that did not happen as 1', () => {
    expect(computeBrier([p({ confidence: 100, status: 'resolved_no' })])).toBe(1);
  });
});

// Roadmap D35: above Tracker, the score minus its give-or-take must clear the
// bar, so a score that only luck put over the line doesn't earn the badge.
describe('evaluateBadge with a give-or-take (D35)', () => {
  it('awards a tier only when the low end of the score clears its bar', () => {
    expect(evaluateBadge(50, 88)).toBe('sharp');
    expect(evaluateBadge(50, 88, 2)).toBe('sharp');
    expect(evaluateBadge(50, 88, 3)).toBe('forecaster'); // 85 is not above 85
    expect(evaluateBadge(20, 74, 6)).toBe('tracker');
    expect(evaluateBadge(100, 95, 4)).toBe('oracle');
    expect(evaluateBadge(100, 95, 6)).toBe('sharp');
  });

  it('never takes away what the counts alone give', () => {
    expect(evaluateBadge(20, 40, 30)).toBe('tracker');
    expect(evaluateBadge(5, 100, 0)).toBe('guesser');
  });

  it('names the next tier from the same low end', () => {
    expect(nextBadge(50, 88, 3)?.badge).toBe('sharp');
    expect(nextBadge(50, 88, 0)?.badge).toBe('oracle');
  });
});

// Roadmap D35: the Brier score's yardstick is the person's own base rate.
describe('computeBrierBaseline', () => {
  it('is what saying the base rate every time would score', () => {
    const rows = [
      ...Array.from({ length: 16 }, () => p({ status: 'resolved_yes' })),
      ...Array.from({ length: 9 }, () => p({ status: 'resolved_no' })),
      p({ status: 'skipped' }),
      p({ status: 'pending', resolved_at: null }),
    ];
    const baseline = computeBrierBaseline(rows)!;
    expect(baseline.rate).toBeCloseTo(0.64, 10);
    expect(baseline.score).toBeCloseTo(0.2304, 10);
    // Saying 64% on every one of them scores exactly that.
    expect(computeBrier(rows.map((r) => ({ ...r, confidence: 64 })))).toBeCloseTo(0.2304, 10);
  });

  it('is null with nothing answered', () => {
    expect(computeBrierBaseline([p({ status: 'skipped' })])).toBeNull();
  });
});

// Step 173: whether the Brier score beats the base rate by more than luck.
describe('brierEdge', () => {
  it('is null with nothing scored', () => {
    expect(brierEdge([])).toBeNull();
    expect(brierEdge([p({ status: 'skipped' })])).toBeNull();
  });

  it('calls a gap under a hundredth alike, whatever the count', () => {
    // 50% every time scores exactly the base rate's 0.25 at a 50% rate.
    expect(BRIER_EDGE_MIN).toBe(0.01);
    expect(brierEdge(bucketPreds(50, 200, 100))).toBe('alike');
    // −0.00999…: just under the floor.
    expect(brierEdge([...bucketPreds(80, 10, 8), ...bucketPreds(60, 10, 6)])).toBe('alike');
  });

  it('calls a gap past a hundredth on 20 answers about the same when luck could give it', () => {
    // D = −0.0175: past the floor, so this rests on the bootstrap.
    expect(brierEdge([...bucketPreds(75, 10, 9), ...bucketPreds(65, 10, 5)])).toBe('about_same');
  });

  it('calls a large, steady gap better or worse', () => {
    // Decisive and right: 90% calls that happen, 10% calls that don't.
    const sharp = [...bucketPreds(90, 50, 46), ...bucketPreds(10, 50, 4)];
    expect(brierEdge(sharp)).toBe('better');
    // Sure and wrong both ways.
    const wild = [...bucketPreds(90, 50, 10), ...bucketPreds(10, 50, 40)];
    expect(brierEdge(wild)).toBe('worse');
  });

  it('is the same every time (seeded)', () => {
    const mixed = [...bucketPreds(85, 30, 22), ...bucketPreds(55, 20, 9)];
    expect(brierEdge(mixed)).toBe(brierEdge(mixed));
  });
});

describe('perfectReference (D62)', () => {
  it('puts perfect calibration well under 100 at 20 answers', () => {
    // Round 21, run 6's mix: 2 at 30%, 1 at 50%, 12 at 70%, 5 at 90%.
    const mix = [
      ...bucketPreds(30, 2, 1),
      ...bucketPreds(50, 1, 1),
      ...bucketPreds(70, 12, 8),
      ...bucketPreds(90, 5, 4),
    ];
    const ref = perfectReference(mix)!;
    expect(ref.typical).toBeGreaterThanOrEqual(82);
    expect(ref.typical).toBeLessThanOrEqual(88);
    expect(ref.low).toBeLessThan(ref.typical);
    expect(ref.high).toBeGreaterThan(ref.typical);
    expect(ref.high).toBeLessThanOrEqual(100);
  });

  it('climbs toward 100 as answers grow, and ignores the outcomes', () => {
    const small = perfectReference([...bucketPreds(70, 10, 7), ...bucketPreds(90, 10, 9)])!;
    const large = perfectReference([...bucketPreds(70, 100, 0), ...bucketPreds(90, 100, 0)])!;
    expect(large.typical).toBeGreaterThan(small.typical);
    expect(large.typical).toBeGreaterThanOrEqual(94);
  });

  it('is the same for the same answers, and null with none scored', () => {
    const mix = [...bucketPreds(60, 15, 9), ...bucketPreds(85, 10, 8)];
    expect(perfectReference(mix)).toEqual(perfectReference(mix));
    expect(perfectReference([])).toBeNull();
    expect(perfectReference([p({ status: 'skipped' })])).toBeNull();
  });
});

describe('badgeChangesSince (D62)', () => {
  const at = (iso: string) => ({ resolved_at: iso });
  it('names a badge gained since the span began, by the stats store rule', () => {
    // 19 answered before the week, the 20th inside it: Tracker or higher now.
    const before = bucketPreds(70, 19, 13).map((x) => ({ ...x, ...at('2026-11-01T12:00:00.000Z') }));
    const inside = { ...bucketPreds(70, 1, 1)[0]!, id: 'new', ...at('2026-11-12T12:00:00.000Z') };
    const changes = badgeChangesSince([...before, inside], '2026-11-06T00:00:00.000Z');
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ category: 'work', from: 'guesser' });
    expect(changes[0]!.to).not.toBe('guesser');
  });

  it('names a badge lost, after any gains, and nothing when nothing changed', () => {
    const before = bucketPreds(70, 20, 14).map((x) => ({ ...x, ...at('2026-11-01T12:00:00.000Z') }));
    expect(badgeChangesSince(before, '2026-11-06T00:00:00.000Z')).toEqual([]);
    expect(badgeChangesSince(before, 'not a date')).toEqual([]);
  });
});

// 1.3.0 B1 (audit ruling round 2): every "You expected" is one sum.
describe('expectedCount', () => {
  it('sums the Yes / No confidences and divides once; skips and open ones add nothing', () => {
    expect(
      expectedCount([
        p({ confidence: 70 }),
        p({ confidence: 35, status: 'resolved_no' }),
        p({ confidence: 70 }),
        p({ confidence: 90, status: 'skipped' }),
        p({ confidence: 90, status: 'pending', resolved_at: null }),
      ]),
    ).toBe(1.75);
    expect(expectedCount([])).toBe(0);
  });

  // The mean times the count lands a hair under 4.25 here, which
  // expectedPhrase rounds to "about 4" where the sum says "4 or 5".
  it('is never the mean times the count', () => {
    const confidences = [80, 10, 40, 10, 51, 6, 93, 8, 97, 27, 3];
    const answers = confidences.map((confidence) => p({ confidence }));
    const mean = confidences.reduce((s, c) => s + c, 0) / confidences.length;
    expect(expectedCount(answers)).toBe(4.25);
    expect((mean * confidences.length) / 100).not.toBe(4.25);
  });

  // The review of 2026-12-24: a range's own count was the mean times the
  // count, 17.499999999999996 here, so Insights said "about 17" where the
  // yearly recap said "about 18".
  it('is each range’s expected count too, so Insights and the recap say the same', () => {
    const answers = [...bucketPreds(65, 26, 15), ...bucketPreds(60, 1, 1)];
    const [range] = computeCalibration(answers).buckets;
    expect(range.total_resolved).toBe(27);
    expect(range.expected_yes).toBe(17.5);

    const recap = buildWrapped(answers, 'year', new Date('2026-12-24T12:00:00.000Z'));
    expect(recap.resolved).toBe(27);
    expect(recap.expected).toBe(range.expected_yes);
    expect(expectedPhrase(range.expected_yes)).toBe('about\u00A018');
    expect(expectedPhrase(recap.expected)).toBe(expectedPhrase(range.expected_yes));
  });
});

// 1.3.0 B2 (audit rulings round 2 and round 3, item 6): the announced week's
// badge news compares badges as of its start with badges as of its end.
describe('badgeChangesBetween', () => {
  const START = '2026-11-29T18:00:00.000Z';
  const END = '2026-12-06T18:00:00.000Z';
  /** `n` answers in a category at 70%, 70% of them happening, given at `iso`. */
  const answers = (category: Prediction['category'], n: number, iso: string, tag: string) =>
    bucketPreds(70, n, Math.round(n * 0.7)).map((x, i) => ({
      ...x,
      id: `${tag}-${i}`,
      category,
      resolved_at: iso,
    }));

  it('names a badge earned inside the week and ignores one earned after it', () => {
    const resolved = [
      // Health: 19 before the week, the 20th inside it.
      ...answers('health', 19, '2026-11-20T12:00:00.000Z', 'h'),
      { ...p({ id: 'h-in', category: 'health', confidence: 70 }), resolved_at: '2026-12-02T12:00:00.000Z' },
      // Work: 18 before, one inside, the 20th after the week ended.
      ...answers('work', 18, '2026-11-20T12:00:00.000Z', 'w'),
      { ...p({ id: 'w-in', confidence: 70 }), resolved_at: '2026-12-03T12:00:00.000Z' },
      { ...p({ id: 'w-after', confidence: 70, status: 'resolved_no' }), resolved_at: '2026-12-07T12:00:00.000Z' },
    ];
    const changes = badgeChangesBetween(resolved, START, END);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ category: 'health', from: 'guesser' });
    expect(changes[0]!.to).not.toBe('guesser');
    // Against the badges now (the rolling recap's rule), work's would show.
    expect(badgeChangesSince(resolved, START).map((c) => c.category).sort()).toEqual(['health', 'work']);
  });

  it('counts the 20th answer at exactly the start, and leaves one at exactly the end to the next week', () => {
    const at20 = (iso: string) => [
      ...answers('health', 19, '2026-11-20T12:00:00.000Z', 'h'),
      { ...p({ id: 'h-20', category: 'health', confidence: 70 }), resolved_at: iso },
    ];
    expect(badgeChangesBetween(at20(START), START, END)).toHaveLength(1);
    expect(badgeChangesBetween(at20(END), START, END)).toEqual([]);
  });

  // D34: a correction keeps the first answer's time.
  it('places a corrected answer by when it was first given', () => {
    // Given inside the week, switched to No after it ended: counted inside,
    // as the No it is now.
    const switchedLater = [
      ...answers('health', 19, '2026-11-20T12:00:00.000Z', 'h'),
      {
        ...p({ id: 'h-switched', category: 'health', confidence: 70, status: 'resolved_no' }),
        resolved_at: '2026-12-06T17:00:00.000Z',
      },
    ];
    expect(badgeChangesBetween(switchedLater, START, END)[0]).toMatchObject({
      category: 'health',
      from: 'guesser',
    });
    // The 20th given just before the week and switched inside it: the badge
    // came before the week, so the week has no news.
    const switchedInside = [
      ...answers('health', 19, '2026-11-20T12:00:00.000Z', 'h'),
      {
        ...p({ id: 'h-before', category: 'health', confidence: 70, status: 'resolved_no' }),
        resolved_at: '2026-11-29T17:59:00.000Z',
      },
    ];
    expect(badgeChangesBetween(switchedInside, START, END)).toEqual([]);
  });

  it('is empty for an unreadable or empty week', () => {
    const some = answers('health', 20, '2026-12-01T12:00:00.000Z', 'h');
    expect(badgeChangesBetween(some, 'not a date', END)).toEqual([]);
    expect(badgeChangesBetween(some, END, START)).toEqual([]);
    expect(badgeChangesBetween(some, START, START)).toEqual([]);
  });
});
