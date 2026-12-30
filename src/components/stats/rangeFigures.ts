// Presentation helper: a range's figures in "Show the counts" (DESIGN_SYSTEM
// §7.2), rounded for reading. The engine's numbers; nothing is computed here.

import type { BucketStat } from '@/types';

import type { RangeLean } from './rangeLean';

const whole = (percent: number) => Math.round(percent);
/** To one decimal, and "18" for 18.0: String never prints the zero. */
const tenths = (percent: number) => Math.round(percent * 10) / 10;

type Rounding = (percent: number) => number;
type Printed = ReturnType<typeof printed>;

const printed = (b: BucketStat, round: Rounding) => ({
  said: round(b.stated_confidence_mean),
  happened: round(b.actual_rate * 100),
  low: round(b.chance_low * 100),
  high: round(b.chance_high * 100),
});

/**
 * Whether the figures as printed argue with a lean named over them, which
 * needs what happened outside the chance range and more than 5 points from
 * what was said (`classifyDirection`): inside the range, on its edge, or 5
 * points off or fewer.
 */
const hidesLean = ({ said, happened, low, high }: Printed) =>
  (happened >= low && happened <= high) || Math.abs(said - happened) <= 5;

/**
 * "said 87%, happened 66%, chance 82–92%". Under a lean's words whose whole
 * percents would hide it, every figure to one decimal: "too sure" stood over
 * "happened 13%, chance 13–23%", now "said 18%, happened 12.5%, chance
 * 13.3–22.5%". The decimals only from the lean: with none named there is
 * nothing for the figures to argue with.
 */
export function rangeFigures(b: BucketStat, lean: RangeLean | null): string {
  const percents = printed(b, whole);
  const { said, happened, low, high } =
    lean && hidesLean(percents) ? printed(b, tenths) : percents;
  return `said ${said}%, happened ${happened}%, chance ${low}–${high}%`;
}
