import type { BucketStat } from '@/types';

import { percentOf, percentOfShare } from './percentOf';

// The engine's tolerance at the band's edges (direction.ts), so a dot exactly
// on an edge reads as inside, as the lean rule treats it.
const EPSILON = 1e-9;

/** The whole percents the words say, as "Show the counts" prints them (`rangeFigures`). */
const percents = (b: BucketStat) => ({
  happened: Math.round(percentOf(b.resolved_yes, b.total_resolved)),
  low: Math.round(percentOfShare(b.chance_low, b.total_resolved)),
  high: Math.round(percentOfShare(b.chance_high, b.total_resolved)),
});

/**
 * Which side of its grey bar the dot is on, by the same numbers the bar is
 * drawn from, or null inside it. `tied` when the whole percents hide it (a
 * share and an edge a fraction of a point apart, past about 100 answers).
 */
function offBar(b: BucketStat): { side: 'below' | 'above'; tied: boolean } | null {
  const { happened, low, high } = percents(b);
  if (b.actual_rate < b.chance_low - EPSILON) return { side: 'below', tied: happened >= low };
  if (b.actual_rate > b.chance_high + EPSILON) return { side: 'above', tied: happened <= high };
  return null;
}

/**
 * Where the dot sits against its grey bar. "Just" when the percents tie, so
 * the words never read "75% … between 75 and 88%. 75% is below that range."
 */
function position(b: BucketStat): string {
  const { happened, low, high } = percents(b);
  const share = `${happened}%`;
  const oneValue = low === high;
  const off = offBar(b);
  if (!off) return oneValue ? `${share} matches it.` : `${share} is inside that range.`;
  return `${share} is ${off.tied ? 'just ' : ''}${off.side} ${oneValue ? 'that' : 'that range'}.`;
}

/**
 * What the calibration chart says, in words — the chart's accessibility label.
 * An SVG is silent to VoiceOver, and this chart is the app's core insight, so
 * a screen-reader user gets the same numbers the dots show, range by range.
 *
 * Numbers and where each dot sits against its grey bar, no verdict: the
 * verdict lives in the text around the chart, and restating it here would
 * read it twice. Where the dot sits is what a sighted person reads off the
 * plot (and its colour), and without it the label gave the numbers but never
 * said inside, below or above (web check, blind playtest 2026-11-10). Words
 * for position, not "overconfident": a range under 10 answers gets no lean
 * word anywhere (How scoring works).
 */
export function describeCalibrationCurve(buckets: readonly BucketStat[]): string {
  if (buckets.length === 0) {
    return 'Calibration chart. No scored answers yet.';
  }
  const ranges = [...buckets]
    .sort((a, b) => a.low - b.low)
    .map((b) => {
      const said = Math.round(b.stated_confidence_mean);
      const n = b.total_resolved;
      // The grey capsule, in words (roadmap D4).
      const { happened: right, low: lo, high: hi } = percents(b);
      const chance =
        lo === hi
          ? `Perfectly calibrated, that would be ${lo}%.`
          : `Perfectly calibrated, at least 8 times in 10 that would land between ${lo} and ${hi}%.`;
      return (
        `When you said ${b.low} to ${b.high}%, averaging ${said}%, ` +
        `${right}% of them happened, over ${n} ${n === 1 ? 'prediction' : 'predictions'}. ` +
        `${chance} ${position(b)}`
      );
    });
  return ['Calibration chart.', ...ranges].join(' ');
}
