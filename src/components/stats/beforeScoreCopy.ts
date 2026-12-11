// The words for what shows before a score unlocks (roadmap D53). Pure, so
// tests hold the words to the numbers; the numbers come from the engine.

import { expectedPhrase } from '@/components/stats/expectedPhrase';
import { localDate } from '@/components/ui/dates';
import { TRACK_RECORD_MIN_N } from '@/constants/app';
import {
  MIN_N_BAND,
  MIN_N_OVERALL,
  type CategoryCounts,
  type OverallCounts,
  type UnlockEstimate,
} from '@/types';

/**
 * "You said about 85%, and 7 of 9 scored predictions happened. Too early to
 * read." A category's plain counts before its score unlocks:
 * what was said and what happened, with no verdict on the gap (D35).
 * "Scored", because History's summary for the category counts every answer,
 * same-day ones included (record audit, 2026-11-09); "too few to read yet",
 * because counts this small sit inside what luck gives (the Warmup's D36).
 */
export function plainCountsLine(counts: CategoryCounts): string | null {
  if (counts.resolved <= 0) return null;
  const said = Math.round(counts.mean_stated);
  if (counts.resolved === 1) {
    return (
      `Its one scored prediction: you said ${said}%, and ` +
      `${counts.happened === 1 ? 'it happened' : 'it didn’t happen'}. Too early to read.`
    );
  }
  return (
    `You said about ${said}%, and ${counts.happened} of ` +
    `${counts.resolved} scored predictions happened. Too early to read.`
  );
}

/**
 * "First look: you said about 75%, and 6 of your 12 scored predictions
 * happened. Too early to rate." (D62, blind playtest 2026-11-13d, finding 4:
 * twenty answers with the first a week out left the competitive and the
 * curious nothing for weeks; worded for D76). From MIN_N_BAND scored answers,
 * the floor where Log's track record shows a range's counts, until the rating
 * unlocks. The line says "scored" itself (record audit 2026-11-23): the "12
 * of 20 scored" it once sat under left the page with D76, and a same-day
 * answer isn't counted here. "Predictions" happen; answers don't (code review
 * 2026-11-23, round 2). Counts only, never a lean (D35), as a category's
 * plain counts are. Null outside that span.
 */
export function firstLookLine(counts: CategoryCounts | null): string | null {
  if (!counts || counts.resolved < MIN_N_BAND || counts.resolved >= MIN_N_OVERALL) return null;
  return (
    `First look: you said about ${Math.round(counts.mean_stated)}%, and ` +
    `${counts.happened} of your ${counts.resolved} scored predictions happened. Too early to rate.`
  );
}

/** A number held to the word after it, so "6 scored" never splits at 320 pt (DESIGN_SYSTEM §7.9). */
const held = (n: number, word: string) => `${n} ${word}`;

/**
 * "So far: 6 scored, 4 happened. You expected about 5. Early days." What has
 * landed, in the provisional block's own line on Today, from 5 to 9 scored
 * answers (1.3.0 B1; the owner's words, 2026-12-10, after the record audit's
 * S-1). One template whatever happened (R8): numerals always ("0 happened"),
 * and "happened" never without what was expected beside it, a sum of the
 * stated numbers as the week card counts it (`expectedPhrase`: "4 or 5",
 * "less than 1", "none"). "Early days." always closes it. No percentage, range
 * or lean under 10 (D62 (c)). Nothing new from 1 to 4 (a comparison from a
 * handful, D18); from 10 the first look has the slot. Null outside 5 to 9.
 */
export function soFarLine(counts: OverallCounts | null): string | null {
  if (!counts || counts.resolved < TRACK_RECORD_MIN_N || counts.resolved >= MIN_N_BAND) return null;
  return (
    `So far: ${held(counts.resolved, 'scored')}, ${held(counts.happened, 'happened')}. ` +
    `You expected ${expectedPhrase(counts.expected)}. Early days.`
  );
}

/**
 * The provisional block's own line on Today, above the bar (1.3.0 B1): "So
 * far" from 5 to 9 scored answers, the first look (D62 (c), its words
 * unchanged) from 10 to 19, else null (before 5, and once the rating unlocks).
 */
export function todayOwnLine(counts: OverallCounts | null): string | null {
  return soFarLine(counts) ?? firstLookLine(counts);
}

/** The step Today names under the bar from 1 to 9 scored answers (1.3.0 B1). */
export const FIRST_LOOK_STEP = `A first look comes at ${MIN_N_BAND}.`;

/**
 * Under Today's bar, after the count to go, from 1 to 9 scored answers: the
 * one step where something appears on Today, in place of when the next one
 * comes due, which the list under it says (1.3.0 B1). Null otherwise: at 0 the
 * lead says when the first lands, and from 10 the next due date is back.
 */
export function firstLookStep(scored: number): string | null {
  return scored >= 1 && scored < MIN_N_BAND ? FIRST_LOOK_STEP : null;
}

/** The own line's hint, as a button (1.3.0 B1): where the chevron goes. */
export const SO_FAR_HINT = 'Shows your chart and categories so far';

/**
 * "about 9 days", "about 3 weeks", "about 4 months", "more than a year":
 * rounded, since it's an estimate, and no false precision past a year.
 */
export function paceSpan(days: number): string {
  if (days < 14) return `about ${days} ${days === 1 ? 'day' : 'days'}`;
  if (days < 63) return `about ${Math.round(days / 7)} weeks`;
  if (days < 365) return `about ${Math.round(days / 30)} months`;
  return 'more than a year';
}

/** How far off the unlock can be for Today to say when: three weeks. */
export const TODAY_PACE_MAX_DAYS = 21;

/**
 * The pace line on Today, only when the unlock is near (step 181): "about 6
 * weeks (around Dec 22)" right after a first-week answer was the round's
 * lowest mood, twice (blind playtest 2026-11-14, runs 7 and 8). Insights
 * always says when.
 */
export function todayEstimateLine(estimate: UnlockEstimate, now: Date): string | null {
  return estimate.days > TODAY_PACE_MAX_DAYS ? null : unlockEstimateLine(estimate, now);
}

/**
 * "At your recent pace, about 3 weeks (around Nov 30)." When the rating
 * could unlock (roadmap D53): a tester asked "how many days at my pace?"
 * and found nothing (blind playtest 2026-11-09b, finding 2).
 */
export function unlockEstimateLine(estimate: UnlockEstimate, now: Date): string {
  // No date past a year: it would put back the precision the span leaves out.
  if (estimate.days >= 365) return `At your recent pace, ${paceSpan(estimate.days)}.`;
  const around = localDate(estimate.at, { day: 'numeric', month: 'short' }, now);
  // Month and day held together; a year after the comma may wrap.
  return `At your recent pace, ${paceSpan(estimate.days)} (around ${around.replace(' ', '\u00A0')}).`;
}
