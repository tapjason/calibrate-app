// Presentation helper for the streak line on Home (roadmap D2). Pure and
// testable, like ratingHeadline.ts. The counting is the engine's
// (src/engine/streak.ts, through predictionStore.streakNow); this only words it.
//
// Tone (DESIGN_SYSTEM §7.9, "No guilt"): the line says what today adds, never
// what it would cost. "One prediction today makes it 13", not "don't lose your
// streak". Since D17 one prediction keeps the streak and three is the day's
// goal: the dots fill toward it, and the line says when it's met.
//
// Checkpoints (decided 2026-10-06): 7, 30, 100 and 365 days, then each further
// year, are named on the day they're reached; the engine says which day that
// is and what comes next.
//
// Rest days (decided 2026-10-07, roadmap step 87) get their own quiet line:
// what's saved, the day one was spent, or when the next one comes. A spent
// rest day is said plainly and as a relief ("Yesterday was a rest day"),
// never as something missed.

import { localCount } from '@/components/ui/count';
import { localDate } from '@/components/ui/dates';
import { DAILY_GOAL, type StreakStatus } from '@/types';

export interface StreakCopy {
  /**
   * "12-day streak": the spoken sentence's start, and every caller's but the
   * row's, which draws `count` as its own figure before `unit` (step 193).
   */
  headline: string;
  /** The streak's length, grouped ("1,001"): the row's figure (step 193). */
  count: string;
  /** What follows the figure on the row: "day streak", so it reads "149 day streak". */
  unit: string;
  /**
   * Today has counted (D17: one logged or answered), so the row's flame is
   * filled; an outline until then (step 193). False for a streak that ended.
   */
  counted: boolean;
  /** What today adds, or that it already counts. */
  detail: string | null;
  /** Today's progress toward the day's goal, 0..DAILY_GOAL, for the pips. */
  filled: number;
  /** One sentence for a screen reader. */
  spoken: string;
  /** Today reached a checkpoint, so the row is marked. */
  checkpoint: boolean;
  /** The rest-day line, or null with no streak running. */
  rest: string | null;
  /** A streak that ended lately, said with no streak running (D60 (e)): no goal dots. */
  ended?: boolean;
}

/**
 * After the row's figure (step 193): "149 day streak" on screen, where the
 * spoken sentence keeps "149-day streak".
 */
const STREAK_UNIT = 'day streak';

const YEAR_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** What a checkpoint streak is called: "A full week", "Triple digits", "Two full years". */
export function checkpointName(days: number): string {
  if (days === 7) return 'A full week';
  if (days === 30) return 'A full month';
  if (days === 100) return 'Triple digits';
  if (days === 365) return 'A full year';
  const years = Math.round(days / 365);
  const word = YEAR_WORDS[years] ?? String(years);
  return `${word.charAt(0).toUpperCase()}${word.slice(1)} full years`;
}

/**
 * "Next milestone: 30 days", with "30 days" held by a no-break space. In the
 * streak row it starts a line of its own, so "Next" can't end the line before
 * it (roadmap step 70, which held "Next milestone:" whole instead: at large
 * text sizes that unit outgrew the row and broke mid-word, "Next mileston /
 * e", blind playtest 2026-11-01).
 */
function nextLine(next: number): string {
  return `Next milestone: ${localCount(next)}\u00A0days`;
}

/** "Goal: 2 of 3", held together with no-break spaces like nextLine. */
function goalLine(filled: number): string {
  return `Goal:\u00A0${filled}\u00A0of\u00A0${DAILY_GOAL}`;
}

/**
 * The card Resolve shows when an answer reached a checkpoint. The number is
 * the card's figure, so the title is the name and the body stays one short
 * line (a three-digit figure leaves little room at 320pt); the spoken label
 * says the number, which a screen reader would otherwise never hear.
 */
export function checkpointCopy(
  days: number,
  next: number,
): { title: string; body: string; spoken: string } {
  const title = checkpointName(days);
  const body = `${nextLine(next)}.`;
  return { title, body, spoken: `${localCount(days)}-day streak. ${title}. ${body}` };
}

/** The streak's length from which "A rest day comes with day 7" is said (D76). */
const REST_LINE_FROM = 3;

/**
 * What the reserve says today: a rest day just spent comes first (that's the
 * one the person needs to hear), then one just saved, then what's saved, then
 * when the next one comes. "day\u00A07" keeps the number with its word.
 */
function restLine(status: StreakStatus): string | null {
  const { streak, restDays, restUsed, restEarnedToday, nextRestAt } = status;
  if (streak === 0) return null;
  const saved = (n: number) => `${n} rest ${n === 1 ? 'day' : 'days'} saved`;
  if (restUsed > 0) {
    const spent =
      restUsed === 1 ? 'Yesterday was a rest day' : `The last ${restUsed} days were rest days`;
    if (restDays > 0) return `${spent}. ${restDays} more saved`;
    // Say the reserve is empty, plainly: two were spent without a word and a
    // five-month streak had no cushion left, unsaid (blind playtest
    // 2026-11-13b, run 3).
    return nextRestAt === null
      ? `${spent}. None saved now`
      : `${spent}. None saved now; the next comes with day\u00A0${localCount(nextRestAt)}`;
  }
  if (restEarnedToday) {
    return restDays > 1 ? 'Today saved a second rest day' : 'Today saved a rest day';
  }
  if (restDays > 0) return saved(restDays);
  // Not before day 3 (D76; the text-load run, 2026-11-22): on a first day
  // the promise of a rest day at day 7 was one more line before it mattered.
  if (streak < REST_LINE_FROM) return null;
  return nextRestAt === null ? null : `A rest day comes with day\u00A0${localCount(nextRestAt)}`;
}

/**
 * A streak that ended in the last week, said once there's none running
 * (roadmap D60 (e)): plainly and as a fresh start, the welcome back's words
 * (D51), never as a loss. A 151-day streak ended without a word, and on the
 * next visit the row had simply gone (blind playtest 2026-11-13b, run 3).
 */
function endedCopy(ended: NonNullable<StreakStatus['ended']>): StreakCopy {
  const when =
    ended.ago === 1
      ? 'yesterday'
      : `on ${localDate(new Date(ended.on), { weekday: 'long' })}`;
  const headline = `Your ${localCount(ended.days)}-day streak ended ${when}`;
  // Why it ended (no rest day left) is said under Your streak in How
  // scoring works (D76): here, only the fresh start.
  const detail = 'One prediction today starts a new one';
  return {
    headline,
    // The streak that ended: the row keeps its sentence and draws no figure.
    count: localCount(ended.days),
    unit: STREAK_UNIT,
    counted: false,
    detail,
    filled: 0,
    spoken: `${headline}. ${detail}.`,
    checkpoint: false,
    rest: null,
    ended: true,
  };
}

/**
 * Null when there is nothing yet: no streak and nothing done today. Since D17
 * one prediction starts or extends a streak, so anything done today means a
 * streak of at least one; the old "2 more today starts a streak" is gone.
 */
export function streakCopy(status: StreakStatus): StreakCopy | null {
  const { streak, today, todayCounts, checkpoint, nextCheckpoint } = status;
  if (streak === 0) return status.ended ? endedCopy(status.ended) : null;

  // The dots are the day's goal (D17), not the streak's price.
  const filled = Math.min(today, DAILY_GOAL);
  const toGoal = DAILY_GOAL - filled;

  const headline = `${localCount(streak)}-day streak`;
  // The day before one says so, as a gain: "makes it 7: a full week".
  const eve = streak + 1 === nextCheckpoint;
  const name = checkpointName(nextCheckpoint);
  const reaches = `${localCount(streak + 1)}: ${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  let detail: string;
  // The figure held to the word before it, as "day 7" is: where the line
  // wraps, it was left alone under it ("…makes it / 150", the review of
  // 1.2.0). Only "it 150": all of "makes it 1,000" could be wider than the
  // line at the largest text on a 375pt phone, and iOS then breaks a word.
  if (checkpoint !== null) {
    detail = `${checkpointName(checkpoint)}.\n${nextLine(nextCheckpoint)}`;
  } else if (!todayCounts) {
    detail = `One prediction today makes it\u00A0${eve ? reaches : localCount(streak + 1)}`;
  } else if (eve) {
    detail = `Today counts. Tomorrow can make it\u00A0${reaches}`;
  } else if (toGoal > 0) {
    // Short enough for one line at 375pt; the pips show the same count. At
    // 320pt it wraps after "Today counts.", never inside "Goal: 2 of 3"
    // (roadmap step 95).
    detail = `Today counts. ${goalLine(filled)}`;
  } else {
    detail = `Today’s goal met.\n${nextLine(nextCheckpoint)}`;
  }
  const rest = restLine(status);
  // One sentence after another when spoken; the line break is for the eye.
  const said = detail.replace('\n', ' ');
  return {
    headline,
    count: localCount(streak),
    unit: STREAK_UNIT,
    counted: todayCounts,
    detail,
    filled,
    spoken: rest ? `${headline}. ${said}. ${rest}.` : `${headline}. ${said}.`,
    checkpoint: checkpoint !== null,
    rest,
  };
}
