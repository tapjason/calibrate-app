import { computeCalibrationPoints } from '@/engine/calibration';
import { chanceRange } from '@/engine/chance';
import { classifyDirection } from '@/engine/direction';
import type { BucketStat } from '@/types';

import { percentOf, percentOfShare } from './percentOf';
import { rangeFigures } from './rangeFigures';
import { rangeLean } from './rangeLean';

/** One range from its answers, by the engine. */
const range = (confidence: number, n: number, yes: number) =>
  computeCalibrationPoints(Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }))).buckets[0];
const figures = (b: BucketStat) => rangeFigures(b, rangeLean(b));

/** One range from groups of [confidence, answers], `yes` of them having happened. */
const mixed = (groups: Array<[number, number]>, yes: number) => {
  const confidences = groups.flatMap(([confidence, n]) => Array.from({ length: n }, () => confidence));
  return computeCalibrationPoints(confidences.map((confidence, i) => ({ confidence, yes: i < yes }))).buckets[0];
};

describe('percentOf', () => {
  // As shares × 100 these are 28.499999999999996 and 57.49999999999999.
  it('keeps an exact half a half, at whole percents and at one decimal', () => {
    expect([percentOf(57, 200), percentOf(23, 40), percentOf(46, 160)]).toEqual([28.5, 57.5, 28.75]);
    expect([Math.round((57 / 200) * 100), Math.round(percentOf(57, 200))]).toEqual([28, 29]);
  });

  /** `value` rounded to 1 / `places` of a percent from whole numbers alone, halves up. */
  const roundedCount = (count: number, n: number, places: number) =>
    Math.floor((200 * count * places + n) / (2 * n)) / places;

  it('rounds every share of up to 300 answers as whole numbers do, an edge of the chance range too', () => {
    const wrong: unknown[] = [];
    for (let n = 1; n <= 300; n += 1) {
      for (let count = 0; count <= n; count += 1) {
        for (const percent of [percentOf(count, n), percentOfShare(count / n, n)]) {
          if (Math.round(percent) !== roundedCount(count, n, 1)) wrong.push(['whole', count, n]);
          if (Math.round(percent * 10) / 10 !== roundedCount(count, n, 10)) wrong.push(['tenths', count, n]);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  // Why what was said needs no such step. A mean of whole confidences sits on
  // a half of a tenth only at x.x5, which is a 20th: all 2,001 of them.
  it('has nothing to fix in a mean of whole confidences', () => {
    for (let sum = 0; sum <= 2000; sum += 1) {
      const mean = sum / 20;
      expect([sum, Math.round(mean), Math.round(mean * 10)]).toEqual([
        sum,
        Math.floor((sum + 10) / 20),
        Math.floor((sum + 1) / 2),
      ]);
    }
  });
});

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

  // 57 of 200 is 28.5% and printed as 28%: 6 points from "said 34%", beside a
  // green dot whose gap is exactly 5.
  it('rounds an exact half up, whole and to one decimal', () => {
    const five = mixed([[33, 100], [34, 100]], 57);
    expect([five.stated_confidence_mean, five.direction]).toEqual([33.5, 'calibrated']);
    expect(figures(five)).toMatch(/^said 34%, happened 29%, /);
    // 46 of 160 is 28.75%, and printed as 28.7%.
    const near = range(34, 160, 46);
    expect(near.direction).toBe('overconfident');
    expect(figures(near)).toMatch(/^said 34%, happened 28\.8%, /);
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
            resolved_yes: yes,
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
