// The words for naming the pattern on Insights (roadmap D37). Pure, so tests
// hold the words to the numbers; the numbers come from the engine.

import { bothSidesSubtitle, matchedPercent, rangeLabel } from '@/components/stats/chartTakeaway';
import { expectedPhrase } from '@/components/stats/expectedPhrase';
import { percentOf } from '@/components/stats/percentOf';
import { localCount } from '@/components/ui/count';
import type { CategoryMiss, WeekChange } from '@/store/statsStore';
import { BADGE_META, BADGE_SCORE_BAR } from '@/constants/badges';
import type { BadgeLevel, BucketStat } from '@/types';
import { categoryLabel, categoryTitle } from '@/store/categoryStore';

/**
 * The line Insights shows (roadmap D37), one shape per read that names a lean
 * (D89, 1.3.0; the engine's `CategoryMiss`):
 *  - one range leans: "Furthest off: Finance. Of 16 finance calls at
 *    80–100%, 9 happened."
 *  - both ways: "Furthest off: Finance. There, too sure at 80–100% and too
 *    cautious at 60–80%."
 *  - no range has 10: "Furthest off: Finance. On average you said about 75%,
 *    and 11 of 22 happened."
 * The range is tied to the category inside the sentence (audit ruling S-3):
 * under a chart title that reads every category ("You’re well calibrated at
 * 80–100%"), "You called 16 things 80–100% likely" read as the same range.
 * What would have matched and how it fits the badge sit behind a tap on it
 * since D76 (`furthestOffDetail`).
 */
export function furthestOffLine(
  miss: CategoryMiss,
  /** The name the line leads with; its title. */
  name: string = categoryTitle(miss.category),
): string {
  // The name inside the sentence, as a sentence has it ("finance").
  const word = categoryLabel(miss.category);
  const lead = `Furthest off: ${name}.`;
  switch (miss.kind) {
    case 'range': {
      const { range } = miss;
      const n = range.total_resolved;
      // "all 12", as the chart's both-sides subtitle counts it.
      const happened = range.resolved_yes === n && n > 1 ? `all ${localCount(n)}` : localCount(range.resolved_yes);
      return `${lead} Of ${localCount(n)} ${word} ${n === 1 ? 'call' : 'calls'} at ${rangeLabel(range)}, ${happened} happened.`;
    }
    case 'both':
      return `${lead} There, too sure at ${rangeLabel(miss.sure)} and too cautious at ${rangeLabel(miss.cautious)}.`;
    case 'pooled':
      return `${lead} On average you said about ${Math.round(miss.mean_stated)}%, and ${localCount(miss.happened)} of ${localCount(miss.resolved)} happened.`;
  }
}

/**
 * Behind a tap on the furthest-off line (D76): "About 45% would have
 * matched." for a range or the pooled answers, or for both ways the chart's
 * both-sides subtitle for the category's two ranges; then, beside a badge,
 * how the two fit. The number that would have matched is what happened, to
 * the nearest 5, said about the past: a power user wanted it plainly with a
 * number to aim for (blind playtest 2026-11-01, run 3).
 */
export function furthestOffDetail(miss: CategoryMiss, badge?: FurthestOffBadge | null): string {
  const line =
    miss.kind === 'both'
      ? bothSidesSubtitle(miss.sure, miss.cautious)
      : `About ${
          miss.kind === 'range'
            ? matchedPercent(miss.range.resolved_yes, miss.range.total_resolved)
            : matchedPercent(miss.happened, miss.resolved)
        }% would have matched.`;
  return badge ? `${line} ${badgeClause(badge, miss.kind === 'both')}` : line;
}

/** The category's badge and score, as its badge row prints them. */
export interface FurthestOffBadge {
  level: BadgeLevel;
  /** The category score, rounded as the badge row rounds it. */
  score: number;
  giveOrTake: number;
}

/**
 * How the miss and the category's badge fit together (step 173): Insights
 * said "Forecaster in health" (Silver since D80) and "Furthest off: health" about the same 22
 * walks, and read as contradicting itself (blind playtest 2026-11-12f,
 * finding 5). The gap is already inside the score, which checks each range
 * and is never kinder than pooling (record audit 2026-11-12); the badge only
 * asks the score's low end to clear its bar. Every category here has 20
 * scored answers, so it holds Bronze at least. Both ways, "Those gaps are".
 */
function badgeClause({ level, score, giveOrTake }: FurthestOffBadge, gaps = false): string {
  const bar = BADGE_SCORE_BAR[level];
  if (bar !== undefined) {
    return `${gaps ? 'Those gaps are' : 'That gap is'} already in its score, ${score}, which still clears ${BADGE_META[level].label}’s ${bar} at its low end.`;
  }
  const next = BADGE_SCORE_BAR.forecaster;
  const spread = giveOrTake > 0 ? `, give or take ${giveOrTake},` : ',';
  return `Its score, ${score}${spread} isn’t above ${next} at its low end yet, so it has the ${BADGE_META.tracker.label} badge, which counts answers only.`;
}

/**
 * "Up 2 since last week, from 6 answers, within its give-or-take." Nothing free
 * showed change over time; the give-or-take beside it says when a change is
 * no more than luck could make. In How scoring works since D76; Insights'
 * page shows the news alone (`weekChangeShortLine`).
 */
export function weekChangeLine(change: WeekChange, giveOrTake: number): string {
  const delta = change.now - change.before;
  // "given since then": after two months away, seven answers given that
  // morning to old predictions read as a week of new ones (blind playtest
  // 2026-11-09b, finding 4).
  const answers = `${change.answered} ${change.answered === 1 ? 'answer' : 'answers'} given since then`;
  const lead =
    delta > 0
      ? `Up ${delta} since last week, from ${answers}`
      : delta < 0
        ? `Down ${-delta} since last week, from ${answers}`
        : `No change since last week, from ${answers}`;
  return delta !== 0 && weekChangeWithinGiveOrTake(change, giveOrTake)
    ? `${lead}, within its ${GIVE_OR_TAKE}.`
    : `${lead}.`;
}

/**
 * Whether the week's change is no more than the rating's give-or-take: what
 * `weekChangeLine` says "within its give-or-take" for, and what Insights'
 * short line reads as "About the same as last week." (record audit
 * 2026-11-23). A change of 0 is within it too.
 */
export function weekChangeWithinGiveOrTake(change: WeekChange, giveOrTake: number): boolean {
  return Math.abs(change.now - change.before) <= giveOrTake;
}

// "give-or-take" held whole with word joiners: at 375pt it broke at a hyphen.
const GIVE_OR_TAKE = 'give\u2060-\u2060or\u2060-\u2060take';

/**
 * Whether what happened sits inside the range's grey bar. A range is
 * "calibrated" there, or within 5 points outside it with many answers
 * (direction.ts), and only the first is luck (code review 2026-11-10).
 */
function insideLuck(b: BucketStat): boolean {
  return b.actual_rate >= b.chance_low - 1e-9 && b.actual_rate <= b.chance_high + 1e-9;
}

/** A sample Coach card, written by the app from the person's own record (D37). */
export interface CoachSample {
  figure: string;
  label: string;
  message: string;
}

/**
 * One Coach card on the person's own numbers, for the Plus card (roadmap
 * D37): a power user wouldn't pay for Coach unseen. Written by the app, not
 * the model, from the range used most (with enough answers to read), and
 * labelled as a sample on screen; Coach itself needs Plus and a sign-in.
 */
export function coachSample(buckets: readonly BucketStat[], minN: number): CoachSample | null {
  const solid = buckets.filter((b) => b.total_resolved >= minN);
  if (solid.length === 0) return null;
  const most = solid.reduce((a, b) => (b.total_resolved > a.total_resolved ? b : a));
  const range = `${most.low}–${most.high}%`;
  // Inside luck, the counts against what the numbers expected, not "about as
  // often as you said" (roadmap D57: 12 of 21 at about 66% isn't that).
  const counts = `${localCount(most.resolved_yes)} of ${localCount(most.total_resolved)}`;
  const how =
    most.direction === 'overconfident'
      ? `less often than you said: ${counts}`
      : most.direction === 'underconfident'
        ? `more often than you said: ${counts}`
        : `${counts}, against ${expectedPhrase(most.expected_yes)} your numbers expected, ${
            insideLuck(most) ? 'within what luck moves' : 'within 5 points of what you said'
          }`;
  // The same either way (record audit of 1.2.0): "holds your rating up" was
  // false where a range with no lean still carries most of the rating's miss.
  // The most-used range weighs most in a count-weighted rating, whatever it reads.
  const so = 'It’s the range you use most, so it weighs most in your rating.';
  return {
    figure: `${Math.round(percentOf(most.resolved_yes, most.total_resolved))}%`,
    label: `came true at ${range}`,
    message: `Your ${range} calls came true ${how}. ${so}`,
  };
}
