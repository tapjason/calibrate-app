// D89 (1.3.0, A1): one read, range by range. The fixtures are the design's §4
// (design-1.3.0-leans-coach-2026-12.md) and the record auditor's round 2
// cases for the Coach (design-1.3.0-audit-rulings-2026-12.md).

import { computeCalibrationPoints, type CalibrationPoint } from './calibration';
import { classifyDirection } from './direction';
import { chartRead, coachLean, pooledAnswers, recordRead, type RecordRead } from './read';

/** `n` answers at `confidence`, the first `yes` of them happened. */
const calls = (confidence: number, n: number, yes: number): CalibrationPoint[] =>
  Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));

const bucketsOf = (...groups: CalibrationPoint[][]) => computeCalibrationPoints(groups.flat()).buckets;
const readOf = (...groups: CalibrationPoint[][]) => recordRead(bucketsOf(...groups));
const rangeAt = (groups: CalibrationPoint[][], low: number) => bucketsOf(...groups).find((b) => b.low === low)!;

// One category's scored answers each (design §4).
const F1 = [calls(85, 15, 7), calls(65, 20, 18)];
const F2 = [calls(90, 12, 7), calls(65, 10, 8), calls(50, 8, 6)];
const F2b = [calls(90, 16, 9), calls(70, 10, 7)];
const F3 = [calls(70, 14, 8), calls(90, 14, 11)];
const F4 = [calls(90, 9, 5), calls(70, 9, 4), calls(50, 4, 2)];
const F5 = [calls(90, 9, 8), calls(70, 9, 6), calls(50, 4, 2)];
const F6 = [calls(70, 20, 14), calls(90, 12, 11), calls(30, 9, 8)];
const F7 = [calls(70, 20, 14), calls(90, 12, 11)];
const F8 = [calls(70, 20, 13), calls(90, 20, 18)];

describe('recordRead: the D89 decision table (design §4 fixtures)', () => {
  it('F1, cancelling: both ways, though the pooled answers are close', () => {
    const read = readOf(...F1);
    expect(read).toMatchObject({ kind: 'both', sure: { low: 80 }, cautious: { low: 60 } });
    expect(read.pooled).toMatchObject({ answers: 35, happened: 25, direction: 'calibrated', close: true });
    expect(read.pooled.statedPercent).toBeCloseTo(73.571, 3);
  });

  // Boundary test: the 60–80% range's share (8 of 10, 80%) sits exactly on
  // the top edge of its luck band at 65%, so it does not lean.
  it('F2 (band edge): one range leans while the pooled answers hide it', () => {
    const edge = rangeAt(F2, 60);
    expect(edge.actual_rate).toBe(edge.chance_high);
    expect(edge.direction).toBe('calibrated');
    const read = readOf(...F2);
    expect(read).toMatchObject({ kind: 'lean', direction: 'overconfident', range: { low: 80, total_resolved: 12, resolved_yes: 7 } });
    expect(read.pooled).toMatchObject({ statedPercent: 71, happened: 21, answers: 30, direction: 'calibrated', close: true });
  });

  it('F2b: the range and the pooled answers agree', () => {
    const read = readOf(...F2b);
    expect(read).toMatchObject({ kind: 'lean', direction: 'overconfident', range: { low: 80, resolved_yes: 9, total_resolved: 16 } });
    expect(read.pooled.direction).toBe('overconfident');
  });

  // Boundary test: each range's share sits exactly on the bottom edge of its
  // luck band (8 of 14 at 70%, 11 of 14 at 90%), so neither leans, while the
  // 28 pooled (80% said, 68% happened) do. D89's cost, named in design §2.
  it('F3 (band edge): a same-way tilt no range shows reads no clear lean', () => {
    for (const low of [60, 80]) {
      const edge = rangeAt(F3, low);
      expect(edge.actual_rate).toBe(edge.chance_low);
      expect(edge.direction).toBe('calibrated');
    }
    const read = readOf(...F3);
    expect(read).toMatchObject({ kind: 'no_lean', rangesClose: false, one: false });
    expect(read.pooled).toMatchObject({ statedPercent: 80, happened: 19, direction: 'overconfident', close: false });
  });

  it('F4: no range has 10, the pooled answers lean: a pooled lean', () => {
    const read = readOf(...F4);
    expect(read).toEqual({ kind: 'pooled_lean', direction: 'overconfident', pooled: read.pooled });
    expect(read.pooled).toMatchObject({ answers: 22, happened: 11, happenedPercent: 50 });
    expect(Math.round(read.pooled.statedPercent)).toBe(75);
  });

  it('F5: no range has 10, the pooled answers close: no clear lean, never close', () => {
    const read = readOf(...F5);
    expect(read).toEqual({ kind: 'pooled_no_lean', pooled: read.pooled });
    expect(read.pooled).toMatchObject({ direction: 'calibrated', close: true });
  });

  it('F6: close ranges, a thin range far off: no clear lean (the pooled answers are apart)', () => {
    expect(rangeAt(F6, 20).total_resolved).toBe(9);
    const read = readOf(...F6);
    expect(read).toMatchObject({ kind: 'no_lean', rangesClose: true, one: false });
    expect(read.pooled).toMatchObject({ direction: 'underconfident', close: false, happened: 33, answers: 41 });
  });

  it('F7: everything close: the only row that says well calibrated', () => {
    const read = readOf(...F7);
    expect(read).toMatchObject({ kind: 'close', one: false });
    // 77.5% said against 78.125% happened: 78 and 78 in whole percents.
    expect(read.pooled.statedPercent).toBe(77.5);
    expect(read.pooled.close).toBe(true);
  });

  it('F8: exactly 5 apart in a range is not close (and not a lean)', () => {
    const off = rangeAt(F8, 60);
    expect(off.direction).toBe('calibrated');
    const read = readOf(...F8);
    expect(read).toMatchObject({ kind: 'no_lean', rangesClose: false, shown: { low: 60 } });
    // 80% said against 77.5% (78) happened: the pooled answers alone are close.
    expect(read.pooled.close).toBe(true);
  });

  it('names one range when only one has 10', () => {
    expect(readOf(calls(70, 20, 14), calls(30, 4, 1))).toMatchObject({ kind: 'close', one: true, shown: { low: 60 } });
  });

  it('reads nothing as a lean with no answers', () => {
    expect(recordRead([])).toEqual({
      kind: 'pooled_no_lean',
      pooled: {
        answers: 0,
        happened: 0,
        statedPercent: 0,
        happenedPercent: 0,
        direction: 'calibrated',
        close: true,
        beyondLuck: false,
      },
    });
  });
});

// 1.3.0, a loose end from A1: the recap's "On N answers, luck often moves it
// that far." must not be said of pooled answers exactly 5 whole points apart
// and outside luck, which the lean rule's 5-point floor keeps calibrated.
describe('pooledAnswers.beyondLuck: outside luck, whatever the 5-point floor says', () => {
  it('400 answers at 70% with 65% happening: calibrated by the floor, beyond luck', () => {
    const read = readOf(calls(70, 400, 260));
    expect(read.pooled).toMatchObject({
      answers: 400,
      happened: 260,
      statedPercent: 70,
      happenedPercent: 65,
      direction: 'calibrated',
      close: false,
      beyondLuck: true,
    });
    // The read itself is unchanged: exactly 5 apart is no clear lean.
    expect(read).toMatchObject({ kind: 'no_lean', rangesClose: false });
  });

  it('a small record 5 apart is inside luck', () => {
    const pooled = pooledAnswers(bucketsOf(calls(70, 20, 13)));
    expect(pooled).toMatchObject({ statedPercent: 70, happenedPercent: 65, direction: 'calibrated', close: false });
    expect(pooled.beyondLuck).toBe(false);
  });

  it('every pooled lean is beyond luck (F3, F4, F6, C3b)', () => {
    for (const groups of [F3, F4, F6, [calls(90, 30, 18), calls(30, 10, 7)]]) {
      const { pooled } = readOf(...groups);
      expect(pooled.direction).not.toBe('calibrated');
      expect(pooled.beyondLuck).toBe(true);
    }
  });

  it('pooled answers close to what was said are inside luck (F1, F5, F7)', () => {
    for (const groups of [F1, F5, F7]) expect(readOf(...groups).pooled.beyondLuck).toBe(false);
  });

  // 300 seeded records, some ranges in the hundreds so the floor-only case
  // comes up. The kinds were recorded from `recordRead` before the flag was
  // added (2026-12-11); the flag changes no read. B both, L lean, C close,
  // N no_lean, P pooled_lean, Q pooled_no_lean.
  const KINDS_BEFORE_THE_FLAG =
    'CLCBNCLCLLNQLLNNBLLLLLNLNCLNLNNLNNLNLNLNLNNNNLBLLLNNLLLNLNLNNCQBLLNCNLCNLCLBLNLCCLBNBCLLLBNNLLCNNN' +
    'LNLNNLCNLNNBNNLLNLCNNNQNLNCLNNLLNLLLNLNLLNNLBCLLLCBLLBNNNCNLLLLCNCNLLLLNBCNCLNNCLCNNNLNLLBCQNQNLBL' +
    'NNNNNNLCNNCLLLBLLNLBLNNLLNBLNLLLLLCNLCLBBLLLNNCLLBLNCNNNBLLLLNNLNLBNNLNNQNLQBNNNLLNBLCNNLLQLNLLNNC' +
    'LNNLBQ';
  const LETTER: Record<RecordRead['kind'], string> = {
    both: 'B',
    lean: 'L',
    close: 'C',
    no_lean: 'N',
    pooled_lean: 'P',
    pooled_no_lean: 'Q',
  };

  it('keeps every read’s kind, and a pooled lean always comes with beyondLuck, over 300 records', () => {
    let seed = 20261211;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let kinds = '';
    let floorOnly = 0;
    for (let trial = 0; trial < 300; trial++) {
      const groups: CalibrationPoint[][] = [];
      for (const low of [0, 20, 40, 60, 80]) {
        if (rnd() < 0.35) continue;
        const big = rnd() < 0.25;
        const n = 1 + Math.floor(rnd() * (big ? 400 : 30));
        const confidence = Math.min(100, low + Math.floor(rnd() * 20));
        const rate = Math.min(1, Math.max(0, confidence / 100 + (rnd() - 0.5) * 0.3));
        groups.push(calls(confidence, n, Math.round(n * rate)));
      }
      const read = recordRead(bucketsOf(...groups));
      kinds += LETTER[read.kind];
      const { pooled } = read;
      if (pooled.direction !== 'calibrated') expect(pooled.beyondLuck).toBe(true);
      if (read.kind === 'pooled_lean') expect(pooled.beyondLuck).toBe(true);
      if (pooled.answers === 0) expect(pooled.beyondLuck).toBe(false);
      if (pooled.beyondLuck && pooled.direction === 'calibrated') floorOnly += 1;
    }
    expect(kinds).toBe(KINDS_BEFORE_THE_FLAG);
    // The new case is exercised, not only the implication.
    expect(floorOnly).toBeGreaterThan(0);
  });
});

// Audit ruling N-6 (round 2): "well calibrated" on the chart, Today, the
// recap's whole-record line and the share card, which word `chartRead`, also
// needs the pooled answers of every range within 5 whole points.
describe('chartRead: close needs the pooled answers close too (ruling N-6)', () => {
  const chartOf = (...groups: CalibrationPoint[][]) => chartRead(bucketsOf(...groups));

  it('F6: two close ranges and a thin one far off are not close, marked pooled apart', () => {
    const read = chartOf(...F6);
    expect(read).toMatchObject({ kind: 'calibrated', close: false, pooledApart: true, one: false, shown: { low: 80 } });
    if (read?.kind !== 'calibrated') return;
    expect(read.pooled).toEqual(pooledAnswers(bucketsOf(...F6)));
    expect(read.pooled).toMatchObject({ answers: 41, happened: 33, close: false });
    expect(Math.round(read.pooled.statedPercent)).toBe(67);
  });

  it('F7: ranges and pooled answers all close stay close', () => {
    expect(chartOf(...F7)).toMatchObject({ kind: 'calibrated', close: true, pooledApart: false, one: false });
  });

  it('F8: a range 5 off is not close, and not marked pooled apart', () => {
    expect(chartOf(...F8)).toMatchObject({ kind: 'calibrated', close: false, pooledApart: false, shown: { low: 60 } });
  });

  it('follows the same rule when only one range has 10', () => {
    // 20 at 70% (14 happened) beside 9 at 30% (8): 58% said, 76% happened.
    expect(chartOf(calls(70, 20, 14), calls(30, 9, 8))).toMatchObject({
      kind: 'calibrated',
      close: false,
      pooledApart: true,
      one: true,
      shown: { low: 60 },
    });
    // Beside 4 at 30% (1): 63% said, 63% happened.
    expect(chartOf(calls(70, 20, 14), calls(30, 4, 1))).toMatchObject({
      kind: 'calibrated',
      close: true,
      pooledApart: false,
      one: true,
    });
  });

  it('agrees with recordRead on close, for any record', () => {
    let seed = 6;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let calibrated = 0;
    for (let trial = 0; trial < 300; trial++) {
      const groups: CalibrationPoint[][] = [];
      for (const low of [0, 20, 40, 60, 80]) {
        if (rnd() < 0.3) continue;
        const n = 1 + Math.floor(rnd() * 30);
        const confidence = Math.min(100, low + Math.floor(rnd() * 20));
        // Mostly near what was said, so close reads come up often.
        const rate = Math.min(1, Math.max(0, confidence / 100 + (rnd() - 0.5) * 0.3));
        groups.push(calls(confidence, n, Math.round(n * rate)));
      }
      const buckets = bucketsOf(...groups);
      const chart = chartRead(buckets);
      const record = recordRead(buckets);
      if (record.kind === 'close') expect(chart).toMatchObject({ kind: 'calibrated', close: true });
      if (chart?.kind === 'calibrated') {
        calibrated += 1;
        expect(record.kind === 'close').toBe(chart.close);
        expect(chart.pooled).toEqual(record.pooled);
        if (record.kind === 'no_lean') expect(record.rangesClose).toBe(chart.pooledApart);
      }
    }
    expect(calibrated).toBeGreaterThan(50);
  });
});

describe('pooledAnswers: derived from the ranges, the same as summing the answers', () => {
  // Design §7, risk 2: pooled figures derived two ways must not part at the
  // 5-point line or the lean rule's floor.
  it('equals the direct mean, share and lean, bit for bit', () => {
    let seed = 20261210;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 300; trial++) {
      const points: CalibrationPoint[] = [];
      const n = 1 + Math.floor(rnd() * 120);
      for (let i = 0; i < n; i++) points.push({ confidence: Math.floor(rnd() * 101), yes: rnd() < 0.7 });
      const pooled = pooledAnswers(computeCalibrationPoints(points).buckets);
      const mean = points.reduce((s, p) => s + p.confidence, 0) / points.length;
      const yes = points.filter((p) => p.yes).length;
      expect(pooled.statedPercent).toBe(mean);
      expect(pooled.happenedPercent).toBe((yes / points.length) * 100);
      expect(pooled.direction).toBe(classifyDirection(mean, yes / points.length, points.length));
    }
  });
});

describe('recordRead is deterministic', () => {
  it('gives the same read for the same answers, twice', () => {
    for (const f of [F1, F2, F2b, F3, F4, F5, F6, F7, F8]) {
      expect(readOf(...f)).toEqual(readOf(...f));
    }
  });
});

// The Coach's `direction` and `read` (design §3.3 as revised: rulings B-1,
// N-3, and round 2's "both ways is always mixed").
describe('coachLean', () => {
  const lean = (...groups: CalibrationPoint[][]) => coachLean(readOf(...groups));

  it('R1 (round 1, B-1): a range leans, the pooled answers do not: mixed', () => {
    expect(lean(calls(90, 12, 7), calls(60, 20, 14))).toEqual({ direction: 'calibrated', read: 'mixed' });
  });

  it('C1 (F2b): the range and the pooled answers agree: that lean, no read', () => {
    const got = lean(...F2b);
    expect(got).toEqual({ direction: 'overconfident' });
    expect('read' in got).toBe(false);
  });

  it('C2: the range leans over, the pooled answers under: mixed', () => {
    const groups = [calls(90, 10, 5), calls(10, 9, 9), calls(30, 9, 9), calls(50, 9, 9)];
    expect(readOf(...groups)).toMatchObject({ kind: 'lean', direction: 'overconfident' });
    expect(readOf(...groups).pooled.direction).toBe('underconfident');
    expect(lean(...groups)).toEqual({ direction: 'calibrated', read: 'mixed' });
  });

  it('C3a (F1): ranges both ways, the pooled answers none: mixed', () => {
    expect(lean(...F1)).toEqual({ direction: 'calibrated', read: 'mixed' });
  });

  it('C3b: ranges both ways is mixed even when the pooled answers lean', () => {
    const groups = [calls(90, 30, 18), calls(30, 10, 7)];
    const read = readOf(...groups);
    expect(read.kind).toBe('both');
    expect(read.pooled.direction).toBe('overconfident');
    expect(lean(...groups)).toEqual({ direction: 'calibrated', read: 'mixed' });
  });

  it('C4 (F4): no range has 10, the pooled answers lean: that lean, no read', () => {
    expect(lean(...F4)).toEqual({ direction: 'overconfident' });
  });

  it('C5 (F5): no range has 10, the pooled answers do not lean: no_lean', () => {
    expect(lean(...F5)).toEqual({ direction: 'calibrated', read: 'no_lean' });
  });

  it('C6: under 20 scored answers, no read at all', () => {
    const got = lean(calls(90, 12, 5), calls(60, 6, 3));
    expect(got).toEqual({ direction: 'overconfident' });
    expect('read' in got).toBe(false);
    // Under 20 a mixed read becomes a plain calibrated, never a lean.
    expect(lean(calls(90, 10, 5), calls(10, 9, 9))).toEqual({ direction: 'calibrated' });
  });

  it('C7 (F3): a same-way tilt no range shows: no_lean', () => {
    expect(lean(...F3)).toEqual({ direction: 'calibrated', read: 'no_lean' });
  });

  it('C8 (F8): exactly 5 apart in a range: no_lean', () => {
    expect(lean(...F8)).toEqual({ direction: 'calibrated', read: 'no_lean' });
  });

  it('F2, F6 and F7', () => {
    expect(lean(...F2)).toEqual({ direction: 'calibrated', read: 'mixed' });
    expect(lean(...F6)).toEqual({ direction: 'calibrated', read: 'no_lean' });
    expect(lean(...F7)).toEqual({ direction: 'calibrated', read: 'close' });
  });

  // Ruling B-1: the Coach's lean cards after A1 are a subset of today's.
  it('names a lean only where the pooled answers show it by today’s rule', () => {
    let seed = 91;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 400; trial++) {
      const groups: CalibrationPoint[][] = [];
      for (const low of [0, 20, 40, 60, 80]) {
        if (rnd() < 0.4) continue;
        const n = 1 + Math.floor(rnd() * 30);
        groups.push(calls(Math.min(100, low + Math.floor(rnd() * 20)), n, Math.floor(rnd() * (n + 1))));
      }
      if (groups.length === 0) continue;
      const read: RecordRead = readOf(...groups);
      const got = coachLean(read);
      const points = groups.flat();
      const today = classifyDirection(
        points.reduce((s, p) => s + p.confidence, 0) / points.length,
        points.filter((p) => p.yes).length / points.length,
        points.length,
      );
      if (got.direction !== 'calibrated') expect(got.direction).toBe(today);
      if (got.read !== undefined) expect(got.direction).toBe('calibrated');
      if (points.length < 20) expect(got.read).toBeUndefined();
      if (read.kind === 'both') expect(got.direction).toBe('calibrated');
    }
  });
});
