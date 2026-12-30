import { computeCalibrationPoints, type CalibrationPoint } from '@/engine/calibration';
import type { BucketStat, Direction } from '@/types';

import {
  chartRead,
  chartReadTitle,
  chartTakeaway,
  chartVerdict,
  closeToSaid,
  headlineRange,
  naturalFrequency,
  pooledAnswers,
  recordRead,
} from './chartTakeaway';

function bucket(
  low: number,
  n: number,
  yes: number,
  direction: Direction,
  error = 0,
): BucketStat {
  return {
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
  };
}

describe('naturalFrequency', () => {
  // D76: the chart subtitle's voice.
  it('counts in plain words', () => {
    expect(naturalFrequency(bucket(80, 12, 7, 'overconfident'))).toBe(
      'You called 12 things 80–100% likely. 7 happened.',
    );
    expect(naturalFrequency(bucket(60, 3, 3, 'underconfident'))).toBe(
      'You called 3 things 60–80% likely. All 3 happened.',
    );
    expect(naturalFrequency(bucket(40, 1, 0, 'calibrated'))).toBe(
      "You called 1 thing 40–60% likely. It didn’t happen.",
    );
    expect(naturalFrequency(bucket(40, 1, 1, 'calibrated'))).toBe(
      'You called 1 thing 40–60% likely. It happened.',
    );
  });

  // The same sentence goes on to an expected count, which is grouped.
  it('groups a count past a thousand', () => {
    expect(naturalFrequency(bucket(60, 1310, 1204, 'underconfident'))).toBe(
      'You called 1,310 things 60–80% likely. 1,204 happened.',
    );
    expect(naturalFrequency(bucket(80, 1310, 1310, 'underconfident'))).toMatch(/ All 1,310 happened\.$/);
  });
});

describe('chartTakeaway', () => {
  it('has no subtitle with nothing resolved', () => {
    expect(chartTakeaway([], true)).toEqual({
      title: 'Your calibration chart',
      subtitle: null,
      lean: null,
    });
  });

  // CLAUDE.md: never present a verdict built on noise.
  it('gives no verdict while the rating is provisional', () => {
    const t = chartTakeaway([bucket(80, 15, 5, 'overconfident', 0.5)], true);
    expect(t.title).toBe('Your chart so far');
    expect(t.subtitle).toBe('You called 15 things 80–100% likely. 5 happened.');
  });

  it('gives no verdict from thin buckets even once unlocked', () => {
    const t = chartTakeaway(
      [bucket(80, 9, 2, 'overconfident', 0.6), bucket(60, 9, 6, 'calibrated')],
      false,
    );
    expect(t.title).toBe('Your chart so far');
  });

  it('names the worst well-evidenced bucket', () => {
    const t = chartTakeaway(
      [
        bucket(80, 12, 7, 'overconfident', 0.3),
        // Both sides would name both (D37); one side names its worst.
        bucket(40, 10, 5, 'calibrated', 0.04),
        bucket(20, 3, 3, 'underconfident', 0.7), // too thin to headline
      ],
      false,
    );
    expect(t.title).toBe('You’re overconfident at 80–100%');
    // Roadmap D57: what would have matched, as the category line says it.
    expect(t.subtitle).toBe(
      'You called 12 things 80–100% likely. 7 happened. You said about\u00A090%; about\u00A060% would have matched.',
    );
  });

  it('says calibrated when the worst solid bucket is on the line', () => {
    const t = chartTakeaway(
      [bucket(60, 12, 8, 'calibrated', 0.03), bucket(80, 10, 9, 'calibrated', 0.02)],
      false,
    );
    expect(t.title).toBe('You’re well calibrated overall');
  });
});

// Roadmap D37: both sides at once, the compression pattern.
describe('chartTakeaway, both sides', () => {
  it('names a range too sure and a range too cautious together', () => {
    const t = chartTakeaway(
      [
        bucket(60, 55, 42, 'underconfident', 0.08),
        bucket(80, 20, 8, 'overconfident', 0.45),
      ],
      false,
    );
    expect(t).toEqual({
      title: 'You’re too sure at 80–100% and too cautious at 60–80%',
      subtitle:
        'Of 20 things you called 80–100% likely, 8 happened; about\u00A040% would have matched. ' +
        'Of 55 at 60–80%, 42 happened; about\u00A075% would have matched.',
      lean: 'both',
    });
  });

  it('groups counts past a thousand', () => {
    const { subtitle } = chartTakeaway(
      [bucket(60, 1420, 1207, 'underconfident', 0.15), bucket(80, 1310, 1048, 'overconfident', 0.1)],
      false,
    );
    expect(subtitle).toBe(
      'Of 1,310 things you called 80–100% likely, 1,048 happened; about\u00A080% would have matched. ' +
        'Of 1,420 at 60–80%, 1,207 happened; about\u00A085% would have matched.',
    );
    const all = chartTakeaway(
      [bucket(60, 1420, 1207, 'underconfident', 0.15), bucket(80, 1310, 1310, 'overconfident', 0.1)],
      false,
    );
    expect(all.subtitle).toMatch(/^Of 1,310 things you called 80–100% likely, all 1,310 happened;/);
  });
});

// Record audit 2026-11-10: the title took the largest gap among solid ranges
// whatever its direction, so a 10-answer range inside luck outranked a
// 60-answer range that leaned and the title said "well calibrated" over an
// orange dot. Built through the engine, not hand-set directions, so the luck
// rule (D35) decides what leans.
describe('chartTakeaway, a lean outranks a bigger gap inside luck', () => {
  /** `n` answers at `confidence`, the first `yes` of them happened. */
  const calls = (confidence: number, n: number, yes: number): CalibrationPoint[] =>
    Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));

  it('names the range that leans, not the bigger gap inside luck', () => {
    const { buckets } = computeCalibrationPoints([
      ...calls(70, 10, 5), // 50% against 70%: a 20-point gap, inside luck at 10
      ...calls(88, 60, 45), // 75% against 88%: 13 points, outside luck at 60
    ]);
    const mid = buckets.find((b) => b.low === 60)!;
    const top = buckets.find((b) => b.low === 80)!;
    expect(mid.direction).toBe('calibrated');
    expect(top.direction).toBe('overconfident');
    expect(mid.bucket_error).toBeGreaterThan(top.bucket_error);

    expect(chartTakeaway(buckets, false)).toEqual({
      title: 'You’re overconfident at 80–100%',
      subtitle:
        'You called 60 things 80–100% likely. 45 happened. You said about\u00A088%; about\u00A075% would have matched.',
      lean: 'overconfident',
    });
    expect(headlineRange(buckets.filter((b) => b.total_resolved >= 10))).toBe(top);
  });

  // The rule itself, over many records: a title that names no lean means no
  // range with enough answers leans.
  it('never names no lean while a solid range leans', () => {
    let seed = 20261110;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const leanWords = /overconfident|underconfident|too sure|too cautious/;
    for (let trial = 0; trial < 400; trial++) {
      const points: CalibrationPoint[] = [];
      for (const low of [0, 20, 40, 60, 80]) {
        if (rnd() < 0.4) continue;
        const n = 1 + Math.floor(rnd() * 40);
        const confidence = Math.min(100, low + Math.floor(rnd() * 20));
        const rate = rnd();
        for (let i = 0; i < n; i++) points.push({ confidence, yes: rnd() < rate });
      }
      if (points.length === 0) continue;
      const { buckets } = computeCalibrationPoints(points);
      const t = chartTakeaway(buckets, false);
      const solidLeans = buckets.some(
        (b) => b.total_resolved >= 10 && b.direction !== 'calibrated',
      );
      if (solidLeans) expect(t.title).toMatch(leanWords);
      else expect(t.title).not.toMatch(leanWords);
    }
  });
});

// Roadmap D57 (blind playtest 2026-11-10, runs 6 and 7): "You're well
// calibrated" over 12 of 21 at about 66% read as a contradiction. Inside
// luck, "well calibrated" only within 5 points, else "no clear lean", and the
// expected count says how far.
describe('chartTakeaway, inside luck (roadmap D57)', () => {
  const calls = (confidence: number, n: number, yes: number): CalibrationPoint[] =>
    Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
  const read = (points: CalibrationPoint[]) =>
    chartTakeaway(computeCalibrationPoints(points).buckets, false);

  it('says "no clear lean" for a gap luck allows of 5 points or more', () => {
    const t = read(calls(66, 21, 12)); // 57% against 66%, inside 52–81%
    expect(t).toEqual({
      title: 'No clear lean at 60–80%',
      subtitle: "You called 21 things 60–80% likely. 12 happened, and you’d expect about\u00A014.",
      lean: 'calibrated',
    });
  });

  it('keeps "well calibrated" within 5 points', () => {
    expect(read(calls(70, 20, 14))).toEqual({
      title: 'You’re well calibrated at 60–80%',
      subtitle: "You called 20 things 60–80% likely. 14 happened, and you’d expect about\u00A014.",
      lean: 'calibrated',
    });
  });

  // D76: the shorter subtitle never claims a lean, nor "well calibrated":
  // the title alone says which (D57).
  it('names no lean and no verdict in the subtitle', () => {
    for (const t of [read(calls(66, 21, 12)), read(calls(70, 20, 14))]) {
      expect(t.subtitle).not.toMatch(/too sure|too cautious|overconfident|underconfident|calibrated/);
    }
  });

  it('speaks for every range when there are several and none leans', () => {
    expect(read([...calls(70, 20, 14), ...calls(88, 20, 18)]).title).toBe('You’re well calibrated overall');
    expect(read([...calls(66, 21, 12), ...calls(88, 20, 18)]).title).toBe(
      'No clear lean overall yet',
    );
  });

  // Record audit 2026-11-10: judged on the widest raw gap alone, a range a
  // smaller raw gap away but 5 whole points off still read "well calibrated".
  it('needs every range within 5 whole points to say "well calibrated"', () => {
    const mixed = (a: number, na: number, b: number, nb: number, yes: number) => [
      ...calls(a, na, 0),
      ...calls(b, nb, 0),
    ].map((p, i) => ({ ...p, yes: i < yes }));
    const points = [
      ...mixed(70, 16, 71, 13, 19), // mean 70.45, 19 of 29 (66%): 4 whole points, raw 4.9
      ...mixed(80, 25, 81, 25, 38), // mean 80.5, 38 of 50 (76%): 5 whole points, raw 4.5
    ];
    const { buckets } = computeCalibrationPoints(points);
    expect(buckets.every((b) => b.direction === 'calibrated')).toBe(true);
    expect(chartTakeaway(buckets, false)).toEqual({
      title: 'No clear lean overall yet',
      subtitle: "You called 50 things 80–100% likely. 38 happened, and you’d expect about\u00A040.",
      lean: 'calibrated',
    });
  });

  it('draws the 5-point line on whole percents, as the recaps do', () => {
    expect(closeToSaid(70, 65.4)).toBe(false); // 70 against 65: 5 apart
    expect(closeToSaid(70, 65.6)).toBe(true); // 70 against 66
    expect(closeToSaid(69.6, 65.4)).toBe(false);
  });
});

// Record audit 2026-11-23: the chart title's read, before its words, shared
// with practice's headline so the two follow one rule.
describe('chartRead', () => {
  it('reads nothing while no range has 10 answers', () => {
    expect(chartRead([bucket(60, 9, 2, 'overconfident', 0.5)])).toBeNull();
  });

  it('names both sides, then the leaning range, then luck', () => {
    const sure = bucket(80, 10, 0, 'overconfident', 0.9);
    const cautious = bucket(0, 10, 10, 'underconfident', 0.9);
    expect(chartRead([sure, cautious])).toEqual({ kind: 'both', sure, cautious });
    const onLine = bucket(60, 20, 14, 'calibrated', 0);
    expect(chartRead([sure, onLine])).toEqual({ kind: 'lean', range: sure, direction: 'overconfident' });
    expect(chartRead([onLine])).toEqual({
      kind: 'calibrated',
      close: true,
      pooledApart: false,
      pooled: pooledAnswers([onLine]),
      shown: onLine,
      one: true,
    });
  });

  it('is not close when a range inside luck is 5 points or more off', () => {
    // 70% said, 55% happened, inside luck at 20.
    const off = { ...bucket(60, 20, 11, 'calibrated', 0.15), stated_confidence_mean: 70 };
    const onLine = bucket(20, 10, 3, 'calibrated', 0);
    expect(chartRead([off, onLine])).toEqual({
      kind: 'calibrated',
      close: false,
      pooledApart: false,
      pooled: pooledAnswers([off, onLine]),
      shown: off,
      one: false,
    });
  });
});

// Record audit of 1.2.0: Trends worded its rows off pooled averages, so
// opposite leans cancelled. recordRead is chartRead with the pooled answers
// beside it, shared by Trends' rows, the recaps and trivia's headline. Since
// 1.3.0 it lives in the engine (src/engine/read.ts, D89), which derives the
// pooled answers from the ranges itself; its rows are tested there
// (read.test.ts). Here, that the re-export still reads.
describe('recordRead (re-exported from the engine)', () => {
  it('reads the ranges before the pooled answers, which can cancel', () => {
    // 15 at 85% (7 happened) and 20 at 65% (18 happened): 74% said, 71%
    // happened pooled, "close", while each range leans its own way.
    const points: CalibrationPoint[] = [
      ...Array.from({ length: 15 }, (_, i) => ({ confidence: 85, yes: i < 7 })),
      ...Array.from({ length: 20 }, (_, i) => ({ confidence: 65, yes: i < 18 })),
    ];
    const { buckets } = computeCalibrationPoints(points);
    const read = recordRead(buckets);
    expect(read.kind).toBe('both');
    if (read.kind !== 'both') return;
    expect([read.sure.low, read.cautious.low]).toEqual([80, 60]);
    expect(read.pooled.close).toBe(true);
  });

  it('passes a lean through as the chart reads it', () => {
    const sure = bucket(80, 10, 0, 'overconfident', 0.9);
    const onLine = bucket(60, 20, 14, 'calibrated', 0);
    expect(recordRead([sure, onLine])).toMatchObject(chartRead([sure, onLine])!);
  });
});

// Audit ruling N-6 (round 2, 1.3.0): two ranges on the line beside a thin
// range far off average 67% said against 80% happened (design fixture F6).
// The chart, Today's read, the recap's whole-record line and the share card
// word `chartRead`, so none of them may say "well calibrated" there.
describe('chartRead’s wordings, ranges close but the pooled answers apart (N-6)', () => {
  const calls = (confidence: number, n: number, yes: number): CalibrationPoint[] =>
    Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
  const f6 = computeCalibrationPoints([...calls(70, 20, 14), ...calls(90, 12, 11), ...calls(30, 9, 8)]).buckets;

  it('never says well calibrated', () => {
    const read = chartRead(f6)!;
    expect(read).toMatchObject({ kind: 'calibrated', close: false, pooledApart: true });
    expect(chartTakeaway(f6, false).title).not.toMatch(/well calibrated/i);
    expect(chartVerdict(f6, false)?.title).not.toMatch(/well calibrated/i);
    expect(chartReadTitle(read, 'me')).not.toMatch(/well calibrated/i);
    expect(chartVerdict(f6, false)?.lean).toBe('calibrated');
  });

  it('still says it when the pooled answers are close too (F7)', () => {
    const f7 = computeCalibrationPoints([...calls(70, 20, 14), ...calls(90, 12, 11)]).buckets;
    expect(chartTakeaway(f7, false).title).toBe('You’re well calibrated overall');
  });

  // The words (1.3.0, A1): no clear lean, and the pooled figures in the
  // recap's approved words, not the range that matched.
  it('F6: "No clear lean overall yet", with what was said and what happened', () => {
    expect(chartVerdict(f6, false)).toEqual({
      title: 'No clear lean overall yet',
      subtitle: 'You said about 67%, and 80% happened.',
      lean: 'calibrated',
    });
    expect(chartTakeaway(f6, false)).toEqual(chartVerdict(f6, false));
    expect(chartReadTitle(chartRead(f6)!, 'me')).toBe('No clear lean overall yet');
  });

  it('with one range at 10: "No clear lean yet", naming no range', () => {
    // 20 at 70% (14) on the line beside 9 at 30% (8): 58% said, 76% happened.
    const one = computeCalibrationPoints([...calls(70, 20, 14), ...calls(30, 9, 8)]).buckets;
    expect(chartVerdict(one, false)).toEqual({
      title: 'No clear lean yet',
      subtitle: 'You said about 58%, and 76% happened.',
      lean: 'calibrated',
    });
    expect(chartReadTitle(chartRead(one)!, 'me')).toBe('No clear lean yet');
  });

  // Every other title is unchanged: a range 5 off still names its range.
  it('keeps naming the range that kept it from close (F8)', () => {
    const f8 = computeCalibrationPoints([...calls(70, 20, 13), ...calls(90, 20, 18)]).buckets;
    expect(chartVerdict(f8, false)).toEqual({
      title: 'No clear lean overall yet',
      subtitle: 'You called 20 things 60–80% likely. 13 happened, and you’d expect about 14.',
      lean: 'calibrated',
    });
    const one = computeCalibrationPoints(calls(70, 20, 13)).buckets;
    expect(chartVerdict(one, false)?.title).toBe('No clear lean at 60–80%');
  });
});
