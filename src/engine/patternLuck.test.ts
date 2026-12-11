// The Coach's luck gate (1.3.0, A2; design-1.3.0-leans-coach-2026-12.md §4):
// the thresholds at the counts the design tabulates.

import { chanceRange } from './chance';
import { LEAN_MASS } from './direction';
import {
  DRIFT_LUCK_K,
  driftBeyondLuck,
  driftClearsLuck,
  PATTERN_MIN_GAP,
  PATTERN_MIN_N,
  WEEKDAY_LUCK_K,
  weekdayClearsLuck,
} from './patternLuck';

describe('the constants and their derivation', () => {
  it('DRIFT_LUCK_K is 2 × (100 × z₀.₉)², the central 80% of a difference of two halves', () => {
    expect(DRIFT_LUCK_K).toBe(32_850);
    expect(Math.abs(2 * (100 * 1.2816) ** 2 - DRIFT_LUCK_K)).toBeLessThan(1);
  });

  it('WEEKDAY_LUCK_K is (2.17 × 50)², the worst of seven days at the widest luck', () => {
    expect(WEEKDAY_LUCK_K).toBe(11_772);
    expect(Math.abs((2.17 * 50) ** 2 - WEEKDAY_LUCK_K)).toBeLessThan(1);
    // 2.17 is the one-sided point for 1 − 0.9^(1/7), about 1.49%.
    expect(1 - 0.9 ** (1 / 7)).toBeCloseTo(0.0149, 4);
  });

  it('keeps the lean rule’s 5-point floor and the Coach’s floor of 20', () => {
    expect(PATTERN_MIN_GAP).toBe(5);
    expect(PATTERN_MIN_N).toBe(20);
  });
});

describe('driftClearsLuck (design §4)', () => {
  // [half, last drift that fails, first that clears]: design §4 gives
  // 17.5, 15.7, 11.1, 7.8 points at 75% said and 20.3, 18.1, 12.8, 9.1 at 50%.
  const at75: Array<[number, number, number]> = [
    [20, 17, 18],
    [25, 15, 16],
    [50, 11, 12],
    [100, 7, 8],
  ];
  const at50: Array<[number, number, number]> = [
    [20, 20, 21],
    [25, 18, 19],
    [50, 12, 13],
    [100, 9, 10],
  ];

  it.each(at75)('at 75%% said and happened, halves of %i: %i fails, %i clears', (half, fails, clears) => {
    expect(driftClearsLuck(fails, half, 75, 0.75)).toBe(false);
    expect(driftClearsLuck(clears, half, 75, 0.75)).toBe(true);
    // A drift down is judged the same way.
    expect(driftClearsLuck(-fails, half, 75, 0.75)).toBe(false);
    expect(driftClearsLuck(-clears, half, 75, 0.75)).toBe(true);
  });

  it.each(at50)('at 50%% said and happened (the widest), halves of %i: %i fails, %i clears', (half, fails, clears) => {
    expect(driftClearsLuck(fails, half, 50, 0.5)).toBe(false);
    expect(driftClearsLuck(clears, half, 50, 0.5)).toBe(true);
  });

  it('never clears at 5 points or less, however many answers', () => {
    // At halves of 250 a 5-point drift passes the squared test alone.
    expect(driftBeyondLuck(5, 250, 75, 0.75)).toBe(true);
    expect(driftClearsLuck(5, 250, 75, 0.75)).toBe(false);
    expect(driftClearsLuck(-5, 250, 75, 0.75)).toBe(false);
    expect(driftClearsLuck(6, 250, 75, 0.75)).toBe(true);
  });

  it('needs 20 in each half', () => {
    expect(driftClearsLuck(60, 19, 75, 0.75)).toBe(false);
    expect(driftClearsLuck(60, 20, 75, 0.75)).toBe(true);
  });

  it('takes the wider of what was said and what happened', () => {
    // 90% said is narrow (900); 50% happened is the widest (2,500).
    expect(driftClearsLuck(18, 20, 90, 0.9)).toBe(true);
    expect(driftClearsLuck(18, 20, 90, 0.5)).toBe(false);
    expect(driftClearsLuck(18, 20, 50, 0.9)).toBe(false);
  });

  it('reads the figures as the context shows them, integers only', () => {
    // 0.57 × 100 is 56.99999999999999; read as 57, as the card shows it.
    const v = Math.max(80 * 20, 57 * 43);
    for (let d = 0; d <= 40; d++) {
      expect(driftBeyondLuck(d, 30, 80, 0.57)).toBe(d * d * 30 * 10_000 > DRIFT_LUCK_K * v);
    }
    // Unrounded figures are judged as their rounded selves.
    expect(driftClearsLuck(17.6, 20, 75.4, 0.7549)).toBe(driftClearsLuck(18, 20, 75, 0.75));
  });

  // Design §3: √2 × chanceRange's half-width, the same central 80% the
  // lean rule uses, lands within 2 points of the closed form.
  it('agrees with √2 × chanceRange’s half-width within 2 points', () => {
    for (const half of [20, 50, 100]) {
      const band = chanceRange(half, 0.75, LEAN_MASS);
      const fromBand = Math.SQRT2 * ((band.high - band.low) / 2) * 100;
      const closedForm = Math.sqrt((DRIFT_LUCK_K * 0.1875) / half);
      expect(Math.abs(fromBand - closedForm)).toBeLessThan(2);
    }
  });
});

describe('weekdayClearsLuck (design §4)', () => {
  // [day answers, last gap that fails, first that clears]: design §4 gives
  // 24.3 points at 20, 15.3 at 50 and 10.9 at 100.
  const table: Array<[number, number, number]> = [
    [20, 24, 25],
    [50, 15, 16],
    [100, 10, 11],
  ];

  it.each(table)('with %i on the day: %i points under the rating fails, %i clears', (n, fails, clears) => {
    expect(weekdayClearsLuck(85 - fails, n, 85, n + 40)).toBe(false);
    expect(weekdayClearsLuck(85 - clears, n, 85, n + 40)).toBe(true);
  });

  it('never clears at 5 points or less under the rating', () => {
    // At 500 on the day, 5 points passes the squared test alone (12,500).
    expect(5 * 5 * 500).toBeGreaterThan(WEEKDAY_LUCK_K);
    expect(weekdayClearsLuck(80, 500, 85, 600)).toBe(false);
    expect(weekdayClearsLuck(79, 500, 85, 600)).toBe(true);
  });

  it('needs 20 on the day and 20 on the other days together', () => {
    expect(weekdayClearsLuck(50, 20, 90, 40)).toBe(true);
    expect(weekdayClearsLuck(50, 20, 90, 39)).toBe(false);
    expect(weekdayClearsLuck(50, 19, 90, 60)).toBe(false);
  });

  it('never clears a day that scores at or above the rating', () => {
    expect(weekdayClearsLuck(90, 100, 85, 200)).toBe(false);
    expect(weekdayClearsLuck(85, 100, 85, 200)).toBe(false);
  });

  it('reads the scores as the context shows them', () => {
    expect(weekdayClearsLuck(60.4, 20, 84.6, 40)).toBe(weekdayClearsLuck(60, 20, 85, 40));
  });
});
