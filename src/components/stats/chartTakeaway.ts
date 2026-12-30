// Presentation helper: the sentence above the calibration chart.
//
// DESIGN_SYSTEM §7.2: the chart's title is its takeaway ("You’re
// overconfident at 80–100%"), and the subtitle says it in natural frequencies
// ("You called 12 things 80–100% likely. 7 happened.", worded for D76). People
// read a sentence before they read a plot.
//
// A verdict is only drawn from a bucket with enough in it to mean something.
// Direction comes from the engine (`BucketStat.direction`), and since 1.3.0
// which read applies does too (`chartRead`, `recordRead`: src/engine/read.ts,
// D89, reached through src/store/read.ts); this file words it.

import { localCount } from '@/components/ui/count';
import { chartRead, type ChartRead, type PooledAnswers } from '@/store/read';
import { MIN_N_BAND, type BucketStat, type Direction } from '@/types';

import { expectedPhrase } from './expectedPhrase';
import { percentOf } from './percentOf';

// Moved to the engine in 1.3.0 (design §3.1) so Furthest off and the Coach's
// context read a lean the same way; re-exported so no caller changes.
export { chartRead, closeToSaid, headlineRange, pooledAnswers, recordRead } from '@/store/read';
export type { RecordRead } from '@/store/read';

/**
 * Resolutions a single bucket needs before its direction is named. The
 * overall rating must also be unlocked (MIN_N_OVERALL) before any verdict.
 * One number app-wide (MIN_N_BAND), shared with the engine's correction table.
 */
export const MIN_BUCKET_N_FOR_VERDICT = MIN_N_BAND;

export interface ChartTakeaway {
  title: string;
  subtitle: string | null;
  /**
   * What the title reads, for a mark beside it: a direction, 'both' for a
   * range too sure and one too cautious (no single hue says that), or null
   * for the fallback title, which reads nothing. Today's dot uses it rather
   * than guessing from the words, which gave a two-sided read the green
   * "on the line" dot (code review 2026-11-10).
   */
  lean: Direction | 'both' | null;
}

export function rangeLabel(b: Pick<BucketStat, 'low' | 'high'>): string {
  return `${b.low}–${b.high}%`;
}

/**
 * "Of 12 things you called 80–100% likely, 7 happened", without the stop. The
 * both-sides subtitle's form, which says what would have matched for each
 * side (D57) and keeps its words.
 */
function counted(b: BucketStat): string {
  const n = b.total_resolved;
  const things = n === 1 ? 'thing' : 'things';
  const happened = b.resolved_yes === n && n > 1 ? `all ${localCount(n)}` : localCount(b.resolved_yes);
  return `Of ${localCount(n)} ${things} you called ${rangeLabel(b)} likely, ${happened} happened`;
}

/** "You called 12 things 80–100% likely." (D76) */
function called(b: BucketStat): string {
  const n = b.total_resolved;
  return `You called ${localCount(n)} ${n === 1 ? 'thing' : 'things'} ${rangeLabel(b)} likely.`;
}

/** "7 happened", "All 3 happened", and for one, "It happened" or "It didn’t happen". */
function happenedWords(b: BucketStat): string {
  const n = b.total_resolved;
  if (n === 1) return b.resolved_yes === 1 ? 'It happened' : 'It didn’t happen';
  return b.resolved_yes === n ? `All ${localCount(n)} happened` : `${localCount(b.resolved_yes)} happened`;
}

/** "You called 12 things 80–100% likely. 7 happened." (D76) */
export function naturalFrequency(b: BucketStat): string {
  return `${called(b)} ${happenedWords(b)}.`;
}

/**
 * The number that would have matched: what happened, to the nearest 5, as the
 * category line says it (roadmap D37, `furthestOffLine`). From the counts, so
 * 23 of 40, halfway between 55 and 60, reads as 60 (`percentOf`).
 */
export function matchedPercent(happened: number, answers: number): number {
  return Math.round(percentOf(happened, answers) / 5) * 5;
}

// No-break spaces hold "about" to its number, as expectedPhrase does.
const matched = (b: BucketStat) => `about\u00A0${matchedPercent(b.resolved_yes, b.total_resolved)}% would have matched`;

/**
 * "Of 15 things you called 80\u2013100% likely, 7 happened; about 45% would have
 * matched. Of 20 at 60\u201380%, 18 happened; about 90% would have matched." The
 * both-sides subtitle (roadmap D57), one figure per side. Furthest off's
 * detail for a category that leans both ways says it in these words (1.3.0,
 * A1), so the two can't part.
 */
export function bothSidesSubtitle(sure: BucketStat, cautious: BucketStat): string {
  return (
    `${counted(sure)}; ${matched(sure)}. ` +
    `Of ${localCount(cautious.total_resolved)} at ${rangeLabel(cautious)}, ${localCount(cautious.resolved_yes)} happened; ${matched(cautious)}.`
  );
}

/**
 * "You said about 67%, and 80% happened." The pooled answers in the recap's
 * words (D76), for a read whose ranges are close while the answers taken
 * together are 5 or more points apart (audit ruling N-6, round 2): the range
 * that matched would hide what kept it from "well calibrated".
 */
function pooledSaid(pooled: PooledAnswers): string {
  return `You said about\u00A0${Math.round(pooled.statedPercent)}%, and ${Math.round(pooled.happenedPercent)}% happened.`;
}

function busiest(buckets: readonly BucketStat[]): BucketStat {
  return buckets.reduce((best, b) =>
    b.total_resolved > best.total_resolved ||
    (b.total_resolved === best.total_resolved && b.low > best.low)
      ? b
      : best,
  );
}

/** Who a read speaks for: Insights' chart to the person, a share card as them. */
export type ReadVoice = 'you' | 'me';

/**
 * The chart's title for a read, without a stop: "You’re too sure at 80–100%
 * and too cautious at 60–80%", or as the person on their share card, "I’m too
 * sure at …" (the owner's note #61, which took the card's strip off for this
 * sentence). One wording for both, so the card can't say what Insights doesn't.
 */
export function chartReadTitle(read: ChartRead, voice: ReadVoice = 'you'): string {
  const subject = voice === 'you' ? 'You’re' : 'I’m';
  if (read.kind === 'both') {
    return `${subject} too sure at ${rangeLabel(read.sure)} and too cautious at ${rangeLabel(read.cautious)}`;
  }
  if (read.kind === 'calibrated') {
    // "Overall" (D62): beside Furthest off naming a category that leans, a
    // bare "no clear lean" read as a contradiction (record audit of step
    // 173). The chart is every category together; a category can still lean.
    const { close, pooledApart, shown, one } = read;
    if (close) {
      return one ? `${subject} well calibrated at ${rangeLabel(shown)}` : `${subject} well calibrated overall`;
    }
    // The ranges are close and the pooled answers aren't (ruling N-6): no
    // range to name, since the one with 10 matched.
    if (pooledApart) return one ? 'No clear lean yet' : 'No clear lean overall yet';
    return one ? `No clear lean at ${rangeLabel(shown)}` : 'No clear lean overall yet';
  }
  return `${subject} ${read.direction} at ${rangeLabel(read.range)}`;
}

/**
 * The chart's read when it has one ("You’re too sure at 80–100%"), or null
 * while the rating is provisional or no band has enough in it. The week's
 * recap sets its own read beside this one (2026-11-03).
 */
export function chartVerdict(
  buckets: readonly BucketStat[],
  ratingProvisional: boolean,
): ChartTakeaway | null {
  if (ratingProvisional || buckets.length === 0) return null;
  const read = chartRead(buckets);
  if (!read) return null;

  const title = chartReadTitle(read);

  if (read.kind === 'both') {
    // What would have matched, one figure per side (roadmap D57).
    return { title, lean: 'both', subtitle: bothSidesSubtitle(read.sure, read.cautious) };
  }

  if (read.kind === 'calibrated') {
    const { shown } = read;
    // The pooled figures, not the range that matched (ruling N-6).
    if (read.pooledApart) return { title, subtitle: pooledSaid(read.pooled), lean: 'calibrated' };
    return {
      title,
      // "You called 21 things 60–80% likely. 12 happened, and you’d expect
      // about 14." (D76)
      subtitle: `${called(shown)} ${happenedWords(shown)}, and you’d expect ${expectedPhrase(shown.expected_yes)}.`,
      lean: 'calibrated',
    };
  }

  // A lean, and what would have matched (roadmap D57, the category line's
  // sentence for a range).
  const worst = read.range;
  return {
    title,
    subtitle: `${naturalFrequency(worst)} You said about\u00A0${Math.round(worst.stated_confidence_mean)}%; ${matched(worst)}.`,
    lean: read.direction,
  };
}

export function chartTakeaway(
  buckets: readonly BucketStat[],
  ratingProvisional: boolean,
): ChartTakeaway {
  if (buckets.length === 0) {
    return { title: 'Your calibration chart', subtitle: null, lean: null };
  }
  return (
    chartVerdict(buckets, ratingProvisional) ?? {
      title: 'Your chart so far',
      subtitle: naturalFrequency(busiest(buckets)),
      lean: null,
    }
  );
}
