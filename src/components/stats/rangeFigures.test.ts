import { computeCalibrationPoints } from '@/engine/calibration';
import { chanceRange } from '@/engine/chance';
import { classifyDirection } from '@/engine/direction';
import type { BucketStat } from '@/types';

import { rangeFigures } from './rangeFigures';
import { rangeLean } from './rangeLean';

/** One range from its answers, by the engine. */
const range = (confidence: number, n: number, yes: number) =>
  computeCalibrationPoints(Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }))).buckets[0];
const figures = (b: BucketStat) => rangeFigures(b, rangeLean(b));

describe('rangeFigures', () => {
  it('prints whole percents where they show the lean', () => {
    expect(figures(range(90, 12, 4))).toBe('said 90%, happened 33%, chance 75–100%');
    // 32.8% against 80%: decimals would add nothing.
    expect(figures(range(80, 61, 20))).toBe('said 80%, happened 33%, chance 74–87%');
  });

  // "too sure" stood over "happened 13%, chance 13–23%".
  it('prints one decimal where whole percents put what happened on its chance range', () => {
    expect(figures(range(18, 120, 15))).toBe('said 18%, happened 12.5%, chance 13.3–22.5%');
    expect(figures(range(19, 102, 26))).toBe('said 19%, happened 25.5%, chance 13.7–24.5%');
  });

  // 5 points off is "no clear lean" by the key's own words.
  it('prints one decimal where whole percents say no more than 5 points', () => {
    expect(figures(range(100, 75, 71))).toBe('said 100%, happened 94.7%, chance 100–100%');
  });

  it('drops only the decimal of a whole figure', () => {
    for (const text of [figures(range(18, 120, 15)), figures(range(100, 75, 71))]) {
      expect(text).not.toMatch(/\.0/);
    }
  });

  it('keeps whole percents where no lean is named, however close the edge', () => {
    // Held back while the rating calibrates.
    expect(rangeFigures(range(18, 120, 15), null)).toBe('said 18%, happened 13%, chance 13–23%');
    // Inside luck, and past it by no more than 5 points.
    expect(figures(range(70, 11, 7))).toBe('said 70%, happened 64%, chance 55–91%');
    const near = range(90, 200, 171);
    expect([near.direction, near.actual_rate < near.chance_low]).toEqual(['calibrated', true]);
    expect(figures(near)).toBe('said 90%, happened 86%, chance 87–93%');
  });

  // Every count from 10 to 300, at each step of the slider alone and half and
  // half with the next (so what was said has decimals too): each lean near an
  // edge, where the figures can hide it.
  it('never prints a leaning range on or inside its chance range, nor under 5 points off', () => {
    /** The figures as a reader takes them. */
    const read = (text: string) => {
      const [said, happened, low, high] = text.match(/[\d.]+/g)!.map(Number);
      const apart = Math.round(Math.abs(said - happened) * 10) / 10;
      return { inside: happened >= low && happened <= high, apart };
    };
    let hiddenByWhole = 0;
    let printedFive = 0;
    const wrong: unknown[] = [];
    for (let n = 10; n <= 300; n += 1) {
      const means: number[] = [];
      for (let c = 0; c <= 100; c += 5) {
        means.push(c);
        if (c < 100) means.push(c + (5 * Math.floor(n / 2)) / n);
      }
      for (const mean of means) {
        const { low, high } = chanceRange(n, mean / 100);
        for (let yes = 0; yes <= n; yes += 1) {
          const rate = yes / n;
          const gap = Math.abs(mean - rate * 100);
          const toEdge = Math.min(Math.abs(rate - low), Math.abs(rate - high)) * 100;
          if (gap <= 5 || (gap > 6.1 && toEdge > 1.1)) continue;
          const direction = classifyDirection(mean, rate, n);
          if (direction === 'calibrated') continue;
          const b = {
            total_resolved: n,
            stated_confidence_mean: mean,
            actual_rate: rate,
            chance_low: low,
            chance_high: high,
          } as BucketStat;
          const before = read(rangeFigures(b, null));
          if (before.inside || before.apart <= 5) hiddenByWhole += 1;
          const { inside, apart } = read(rangeFigures(b, direction));
          if (inside || apart < 5) wrong.push([n, mean, yes]);
          // What one decimal leaves: a gap less than a tenth over 5 can print
          // as 5, though always off the chance range.
          if (apart === 5) {
            printedFive += 1;
            if (gap >= 5.1) wrong.push([n, mean, yes]);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
    // Under a tenth of the ones whole percents hid.
    expect(hiddenByWhole).toBeGreaterThan(0);
    expect(printedFive / hiddenByWhole).toBeLessThan(0.1);
  });
});
