// ============================================================================
// Shared domain types. Per CLAUDE.md conventions, this file is the single
// source of truth — never redefine Prediction, UserStat, or CategoryStat
// elsewhere.
//
// Structure:
//   1. Data shapes  — what flows through the app (records, unions)
//   2. Contracts    — function-type aliases L2 (db) and L3 (engine) implement
// ============================================================================

// ----------------------------------------------------------------------------
// 1. Data shapes
// ----------------------------------------------------------------------------

// ---- Calibration constants ----
// Runtime values, not just types. Kept in L1 so both the engine (L3, which may
// import only from @/types) and the stores read the same source of truth.

/**
 * Minimum scored answers before the overall rating stops being
 * provisional. Below this, a bucket's actual_rate is too noisy to headline.
 */
export const MIN_N_OVERALL = 20;

/**
 * Minimum scored answers in a single category before its score stops
 * being provisional and badges above `tracker` may be awarded. 20, the same
 * as its first badge (roadmap D46, step 157; 15 until then): a score at 15
 * beside "Getting started" read as a second number for the same thing
 * (blind playtest 2026-11-10, finding 10).
 */
export const MIN_N_CATEGORY = 20;

/**
 * Minimum scored answers in one confidence band before anything is said
 * about that band: the chart's verdict, the Log screen's track record, the
 * correction table. Ten is where a band's rate stops jumping in 10-point
 * steps; below it, counts only.
 */
export const MIN_N_BAND = 10;

/**
 * The Brier line waits for this many scored answers (D62), not the rating's
 * 20: at 20 both numbers are mostly luck (perfect calibration itself scores
 * about 85–88 there), and its loss branch read as a put-down to three
 * testers (blind playtest 2026-11-13d, finding 6).
 */
export const BRIER_MIN_N = 50;

/**
 * Predictions logged or answered yes/no in one local day for it to count
 * toward the streak. Three when the streak was decided (2026-10-05, UI_ROADMAP
 * D2); one since D17 (2026-10-07): Duolingo's A/B test of letting a single
 * lesson extend a streak, instead of the daily goal, raised day-14 retention
 * 3.3% (research/retention-2026-10.md §2.1).
 */
export const STREAK_DAY_MIN = 1;

/**
 * The day's goal (D17): three logged or answered fill today's dots on the
 * streak row. A goal, not a gate: the streak doesn't need it.
 */
export const DAILY_GOAL = 3;

/**
 * Streak lengths that are milestones (decided 2026-10-06): a week, a month, a
 * hundred days, a year. Past the last one, every further year (730, 1095…).
 * The streak climbs every day; only these days are marked.
 */
export const STREAK_CHECKPOINTS = [7, 30, 100, 365] as const;

/**
 * Rest days (decided 2026-10-07, BUILT_LOG step 87): every REST_DAY_EVERY
 * counted days in a streak save one, up to REST_DAYS_MAX. A past day that
 * didn't count spends one and the streak carries on without adding that day;
 * with none saved, it ends. An emergency reserve in Sharif & Shu's sense:
 * finite, earned, and spent automatically (research/retention-2026-10.md §2.2).
 */
export const REST_DAY_EVERY = 7;
export const REST_DAYS_MAX = 2;

/**
 * What a set of answers came to, in counts (roadmap step 65): the end of a
 * run says it. `expected` is the sum of stated confidences as a count, like
 * Wrapped's: three answers at 70% expect 2.1. `resolved`, `happened` and
 * `expected` are over the same scored answers, since the line sets one
 * against the other (R11).
 */
export interface AnswerTally {
  /** Answered yes or no, and scored: same-day answers are in `notScored`. */
  resolved: number;
  /** Of those, how many happened. */
  happened: number;
  /** How many the stated numbers of those expected to happen. */
  expected: number;
  /** Marked "can't tell", which count for nothing. */
  skipped: number;
  /**
   * Answered yes or no on the day they were logged, so kept and not scored
   * (D41): in none of the counts above. Left out when there are none.
   */
  notScored?: number;
}

/**
 * How the predictions already answered under one title came out (roadmap
 * D32): the Log form's line under the title. Outcomes only, by design: no
 * confidence travels with them, so the old number can't reach the screen and
 * anchor the new one.
 */
export interface PastOutcomes {
  /** Answered yes or no; skips and open ones aren't counted. */
  answered: number;
  /** Of those, how many happened. */
  happened: number;
}

/** When the rating could unlock at the recent pace (roadmap D53). */
export interface UnlockEstimate {
  /** Scored answers still to go. */
  remaining: number;
  /** Days the rest would take at the recent pace, at least 1. */
  days: number;
  /** That many days from now. */
  at: Date;
}

/** A category's plain counts: scored answers, how many happened, the mean said (D53). */
export interface CategoryCounts {
  resolved: number;
  happened: number;
  /** Mean stated confidence, 0–100. */
  mean_stated: number;
}

/**
 * The plain counts over every category (D62), with what the stated numbers
 * expected (1.3.0 B1, audit ruling round 2): the sum of confidence / 100 over
 * the same scored answers, as the week card and the end of a run count it
 * (`expectedCount`), never the mean times the count, which can round the
 * other way in `expectedPhrase`.
 */
export interface OverallCounts extends CategoryCounts {
  expected: number;
}

/**
 * When the weekly digest falls (roadmap D38): settings' `digestDay` (0 =
 * Sunday … 6 = Saturday, as `Date#getDay`) and `digestTime`, a local time. The
 * moment exists whether or not the digest or notifications are on.
 */
export interface DigestSchedule {
  weekday: number;
  hour: number;
  minute: number;
}

/**
 * A digest's week (1.3.0 B2; audit rulings round 2 and round 3, item 5): the
 * seven local calendar days ending at a digest moment, half-open,
 * `[weekStart, weekEnd)`, both ISO instants. `weekEnd` is the moment;
 * `weekStart` is the same local wall-clock time seven calendar days earlier,
 * so a week across a clock change is 167 or 169 hours and consecutive weeks
 * tile. Instants only, never words.
 */
export interface DigestWeek {
  weekStart: string;
  weekEnd: string;
}

/**
 * The two digest weeks the phone keeps (audit ruling round 3, item 5), in the
 * settings record, device-local: the *announced* week (of the digest moment
 * that has most recently passed, replaced only once the next one passes) and
 * the *next* one (of the moment still to come, which a plan writes). Each is
 * null until known: the announced one until the first moment after install,
 * Erase or account deletion has passed.
 */
export interface DigestWeeks {
  announced: DigestWeek | null;
  next: DigestWeek | null;
}

/**
 * A fixed week's counts (1.3.0 B2): scored Yes / No answers with
 * `resolved_at` in `[weekStart, weekEnd)` (same-day answers and "Can't tell"
 * out, a correction keeping the first answer's time), how many of them
 * happened, and the sum of their confidence / 100.
 */
export interface WeekTally {
  scored: number;
  happened: number;
  expected: number;
}

/** A digest week with its counts: what the "Your week" row, the week card and the digest read. */
export interface WeekRecap extends DigestWeek, WeekTally {}

/** A return after a gap: how long, since when, and the streak it ended. */
export interface ReturnAfterGap {
  /** Local days from the last activity before today to today. */
  awayDays: number;
  /** The last log or answer (Can't tell included) before today. */
  lastActiveAt: string;
  /** The streak as it stood at the end of that day; 0 if there was none. */
  endedStreak: number;
}

/** Where today stands for the streak, as the engine reports it. */
export interface StreakStatus {
  /** Consecutive counted days, through today if it counts, else yesterday. */
  streak: number;
  /** Predictions logged or answered so far today. */
  today: number;
  /** Whether today has reached STREAK_DAY_MIN. */
  todayCounts: boolean;
  /**
   * The checkpoint today reached, or null. Set only on the day itself, once
   * it counts: a 7-day streak is a milestone on day 7, not on day 8.
   */
  checkpoint: number | null;
  /** The smallest checkpoint above the streak: what it's climbing toward. */
  nextCheckpoint: number;
  /** Rest days saved now, 0..REST_DAYS_MAX. */
  restDays: number;
  /**
   * How many days just before today were covered by a rest day (0 when
   * yesterday counted or the streak has ended): "Yesterday was a rest day".
   */
  restUsed: number;
  /** Today counted and brought a rest day (day 7, 14, 21… with room to save it). */
  restEarnedToday: boolean;
  /** The streak length that saves the next rest day, or null while the reserve is full. */
  nextRestAt: number | null;
  /**
   * A streak of 2 days or more that ended in the last week, while none runs
   * (roadmap D60 (e)): its length, and the local day it ended, the first day
   * that neither counted nor had a rest day to cover it (local midnight), and
   * how many days ago that was (1 = yesterday).
   * Null or absent otherwise.
   */
  ended?: { days: number; on: string; ago: number } | null;
}

/** The five categories every install starts with. */
export type BuiltInCategory = 'work' | 'health' | 'finance' | 'social' | 'personal';

/**
 * A built-in category, or one the person added (roadmap D39, decided
 * 2026-11-01): "c-" and a random id, never the name, so a rename changes no
 * prediction and no name is ever stored on one. Names, renames of the
 * built-ins and hiding live in the local `categories` table (CategoryDef).
 */
export type Category = BuiltInCategory | `c-${string}`;

/**
 * The built-in categories, in the one order the app lists them: Log's chips,
 * History's filters, Stats' badges, with any the person added after them.
 * Stats loaded its badges alphabetically at launch and in this order after a
 * recompute, so the rows changed places after the session's first log or
 * answer.
 */
export const CATEGORIES: readonly BuiltInCategory[] = ['work', 'health', 'finance', 'social', 'personal'];

/** Whether a category is one of the five built-ins (roadmap D39). */
export function isBuiltInCategory(value: string): value is BuiltInCategory {
  return (CATEGORIES as readonly string[]).includes(value);
}

/** A category the person added: "c-" and 4–24 lowercase letters or digits. */
const CUSTOM_CATEGORY_ID = /^c-[a-z0-9]{4,24}$/;

/** Whether a value is a category id the app accepts, built-in or added. */
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (isBuiltInCategory(value) || CUSTOM_CATEGORY_ID.test(value));
}

/**
 * How the person has named, hidden and ordered a category (roadmap D39). A
 * built-in has a row only once renamed or hidden; one they added always has
 * one. Device-local, like the settings: not synced yet.
 */
/**
 * A category's own icon (roadmap D40): one emoji, or a small square image the
 * person picked, as a PNG data URI. Device-local like the name; never on a
 * share card.
 */
export type CategoryIconChoice =
  | { kind: 'emoji'; emoji: string }
  | { kind: 'image'; uri: string };

export interface CategoryDef {
  id: Category;
  user_id: string;
  /** The name shown; null for a built-in under its own name. */
  name: string | null;
  /** The person's own icon; null for the category's default symbol (D40). */
  icon: CategoryIconChoice | null;
  /** Off Log's choices; its predictions and record stay. */
  hidden: boolean;
  /** Order among the added ones (built-ins keep CATEGORIES order). */
  position: number;
  created_at: string;
}

/**
 * Why a category can't be deleted (1.2.0's You page, decided 2026-12-04,
 * docs/design/YOU_REDESIGN.md "Decided" 4). Only a category the person added,
 * with nothing filed under it, that isn't the last one Log still shows, is
 * deleted; deleting removes only its device-local row (name and icon).
 *
 *   built-in    one of the five: it can be hidden, never deleted
 *   not-found   no row for it on this phone (already deleted, or an id that
 *               only reached the phone on a synced prediction)
 *   filed       a prediction on this phone carries its id, whatever its
 *               status: open, Yes, No, Can't tell
 *   last-shown  it is the last category Log still offers (D29: logging needs one)
 */
export type CategoryDeleteRefusal = 'built-in' | 'not-found' | 'filed' | 'last-shown';

export type PredictionStatus =
  | 'pending'
  | 'resolved_yes'
  | 'resolved_no'
  | 'skipped';

/** Status values that represent a resolved (no longer pending) prediction. */
export type ResolvedStatus = Exclude<PredictionStatus, 'pending'>;

/**
 * A category's badge, by its stored id. Shown as Getting started, Bronze,
 * Silver, Gold and Platinum since roadmap D80 (BADGE_META's labels); the ids
 * are stored, synced and checked by the schema, so they stay.
 */
export type BadgeLevel =
  | 'guesser'
  | 'tracker'
  | 'forecaster'
  | 'sharp'
  | 'oracle';

export interface Prediction {
  id: string;
  user_id: string;
  title: string;
  category: Category;
  confidence: number;       // 0–100 integer
  created_at: string;       // ISO timestamp
  due_date: string;         // ISO timestamp
  status: PredictionStatus;
  resolved_at: string | null;
  reflection: string | null;
  integrity_bonus: boolean; // true if confidence was 35–65%
  /**
   * When the words were last changed (roadmap D45), or absent if never. A
   * reworded prediction counts as one logged then: an answer that day isn't
   * scored and it can't be due before the next day. `created_at` stays, so
   * the streak's days don't move.
   */
  title_edited_at?: string | null;
  /**
   * The UTC offset, in minutes east of UTC (`-getTimezoneOffset()`), the
   * phone was in when it was logged (owner decision 2026-11-19, D69 (f)).
   * Same-day answers (D41) are judged in the zone the prediction was made in
   * (owner decision 2026-11-19, round 6): the day it was made and the day of
   * the answer are both read in this offset, or in the rewording's when the
   * words are the later moment (D45), never in the zone the answer was given
   * in, so moving the phone to another zone neither re-scores the past nor
   * scores a same-day answer. Absent or null on rows written before SQLite
   * migration 018, and on rows from another phone on an older build: then
   * both days are read in the phone's current zone, as every row was before.
   * Range −840…840 (`UTC_OFFSET_LIMIT_MIN`).
   */
  created_utc_offset_min?: number | null;
  /**
   * The offset when `title_edited_at` was set (D45): when the words are the
   * later moment, the same-day rule reads both days in this one.
   *
   * There is no answer offset. Round 5 stored one and read the answer's day
   * in it, which scored 20 answers logged in New York and answered at once
   * after the phone was set to UTC+14 (record audit 2026-11-19); round 6
   * stopped writing and reading it. The SQLite column
   * (`resolved_utc_offset_min`, migration 018) stays, unused.
   */
  title_edited_utc_offset_min?: number | null;
}

/**
 * The widest UTC offset a stored offset may hold, in minutes (UTC−14:00 to
 * UTC+14:00, the extremes in use). A value outside it, or not a whole
 * number, reads as missing.
 */
export const UTC_OFFSET_LIMIT_MIN = 840;

/** Whether `value` is a usable stored UTC offset in minutes. */
export function isUtcOffsetMinutes(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= -UTC_OFFSET_LIMIT_MIN &&
    value <= UTC_OFFSET_LIMIT_MIN
  );
}

/**
 * The one shape a stored instant must have to be compared with another or
 * sent in a server filter: an ISO 8601 date and time carrying its own offset
 * ('Z' or '±hh:mm'), to at most microseconds (Postgres's precision), that
 * the engine can read. This phone writes '…T19:00:00.000Z'; a row pulled
 * from the server keeps the server's '…T19:00:00+00:00' or
 * '…T19:00:00.123456+00:00'. Carrying its own offset, no time zone can move
 * it, and it holds no character that could leave a quoted filter value.
 *
 * One rule for both halves of a deletion's sync (2026-11-19, re-review of
 * round 7): `tombstoneCovers` (src/db/predictions.ts) never counts a time
 * that fails it as a match, and sync's delete filter never sends one, so the
 * two never disagree about whether a server row is covered. Moved here
 * unchanged from sync.ts's `isFilterInstant`, which the UTC offset backfill
 * used first. Accepts any value, so a nullable field can be checked as it is.
 */
const STORED_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;

export function isStoredInstant(s: unknown): s is string {
  if (typeof s !== 'string' || !STORED_INSTANT.test(s)) return false;
  // Parsed on its milliseconds alone: an engine may read no more than three digits.
  return !Number.isNaN(Date.parse(s.replace(/(\.\d{3})\d+/, '$1')));
}

/**
 * A deletion as this phone keeps it (roadmap D25, D45): the tombstone sync
 * pushes, kept after the push so Insights can count deleted calls.
 */
export interface PredictionDeletion {
  id: string;
  user_id: string;
  deleted_at: string;
  /** When the server got the deletion, or null while it waits. */
  pushed_at: string | null;
  /**
   * Whether Insights counts it (D45): a scored Yes or No, or an open one or
   * a Can't tell deleted on any day after the day it was logged, or already
   * due (owner decisions 2026-11-19, `deletionCounts`). Decided at delete
   * time by the engine.
   */
  counted: boolean;
}

/**
 * The category an open prediction had when it was first moved to another
 * one after the day it was logged (owner decision 2026-11-19, review round 6,
 * widening D69 (e); "logged", not "made": a rewording doesn't move that day,
 * round 7). It is the category it had at the end of the day it was logged. A
 * scored answer sitting in a category other than this one is counted with
 * the moved answers (D65), whenever the move happened, unless a category
 * change on it was already counted as a late change and it sits where it was
 * answered; back in this one, it isn't counted there. Worked out from where
 * the answer is, never from the path it took (`answerCountedAsMoved`, round
 * 7). The same row holds where it was answered (`answered_category`, SQLite
 * migration 022), read through `getAnsweredCategory`, not this type.
 * Device-local and never synced (SQLite migration 019); kept by sign-out
 * with the other counts, cleared by Erase and account deletion. No words: an
 * id, category ids and dates.
 */
export interface CategoryOrigin {
  prediction_id: string;
  user_id: string;
  /** The category before that first move. */
  from_category: Category;
  /** When that first move was saved. */
  changed_at: string;
  /**
   * Whether a category change on this prediction was counted as a late
   * change (from the eve of its due day, D69 (e)). Then its answer is never
   * counted as moved as well: the late-changes line already holds it.
   */
  counted_late: boolean;
}

export interface UserStat {
  user_id: string;
  calibration_rating: number; // rolling 0–100
  total_predictions: number;
  total_resolved: number;
  current_streak: number; // days with ≥ 1 logged or answered, in a row but for saved rest days
  rating_is_provisional: boolean; // true while total_resolved < MIN_N_OVERALL
}

export interface CategoryStat {
  user_id: string;
  category: Category;
  predictions_made: number;
  predictions_resolved: number;
  calibration_score: number;
  score_is_provisional: boolean; // true while predictions_resolved < MIN_N_CATEGORY
  badge_level: BadgeLevel;
}

/** Where a Plus entitlement came from. `none` = free tier. */
export type EntitlementSource =
  | 'none'
  | 'trial'
  | 'monthly'
  | 'annual'
  | 'lifetime';

/**
 * Plus entitlement. Source of truth is RevenueCat server-side; SQLite holds a
 * local mirror for offline gating. Absence or any error must default to FREE
 * (`is_plus: false`), never to Plus — see CLAUDE.md.
 */
export interface Entitlement {
  is_plus: boolean;
  source: EntitlementSource;
  expires_at: string | null;
}

/**
 * The safe default. Every read that finds no row or errors resolves to this —
 * the app fails to FREE, never to Plus.
 */
export const FREE_ENTITLEMENT: Entitlement = {
  is_plus: false,
  source: 'none',
  expires_at: null,
};

/**
 * The only age fact the app keeps: the bounds from Apple's Declared Age
 * Range API. Null on a side means that side was open. Nothing else from the
 * response is stored, and the band is never synced. Absence means we have
 * no band — the app does not treat that as any particular age.
 *
 * One thing reads it (roadmap D70, 2026-11-19): a band that includes ages
 * under `LOCAL_ONLY_BELOW_AGE` (`isUnder13Band`, src/engine/ageBand.ts) makes
 * the phone local-only: no sign-in, sync, usage counts, Coach or purchases,
 * and everything else as usual (`useAgeStore.localOnly`,
 * docs/design/research/under-13-2026-11.md). Any other band, and no band,
 * changes nothing.
 */
export interface AgeBucket {
  lowerBound: number | null;
  upperBound: number | null;
}

/**
 * The age below which nothing leaves the phone (roadmap D70): COPPA's 13.
 * A band that may include someone younger is treated as under it.
 */
export const LOCAL_ONLY_BELOW_AGE = 13;

// ---- The app lock's "Lock after" (roadmap D75) ----

/**
 * How long the app may be away before coming back locks it, in minutes, as
 * the "Lock after" choice under the lock switch in You offers it (roadmap D75,
 * the owner, 2026-11-23: "users should not have to unlock the phone if they
 * are already opening the app ... Only if they step away"). 0 is Immediately:
 * every trip to the background locks, as before D75. In the order You lists
 * them.
 */
export const LOCK_GRACE_MINUTES = [0, 1, 5, 15] as const;

/** One of the "Lock after" choices, in minutes. */
export type LockGraceMinutes = (typeof LOCK_GRACE_MINUTES)[number];

/**
 * The "Lock after" choice until the person picks one: 5 minutes away. Also for
 * someone who turned the lock on before D75, whose stored settings have none.
 */
export const DEFAULT_LOCK_GRACE_MINUTES: LockGraceMinutes = 5;

/** Whether `value` is one of the "Lock after" choices. Anything else is not. */
export function isLockGraceMinutes(value: unknown): value is LockGraceMinutes {
  return (LOCK_GRACE_MINUTES as readonly unknown[]).includes(value);
}

/** What decides whether a return to the app, or a launch, opens on the lock (D75). */
export interface LockReturnInput {
  /** The "Lock after" choice. */
  graceMinutes: LockGraceMinutes;
  /**
   * When the app last went to the background while the lock was on and open,
   * as an ISO instant (`isStoredInstant`), or null for none.
   */
  awaySince: string | null;
  /** The wall clock now, in milliseconds since the epoch (`Date.now()`). */
  now: number;
  /** Whether the lock is already up. */
  alreadyLocked: boolean;
}

// ---- Appearance (roadmap D84, the owner, 2026-12-04) ----

/**
 * The app's appearance, as You's Appearance page offers it, in its order:
 * System first and the default, then Light and Dark. Kept on the phone only
 * (`useSettingsStore.appearance`), never synced. Share cards keep their own
 * palettes whatever it is.
 */
export const APPEARANCE_CHOICES = ['system', 'light', 'dark'] as const;

/** One of the appearance choices. */
export type AppearanceChoice = (typeof APPEARANCE_CHOICES)[number];

/** The appearance until the person picks one: follow the phone. */
export const DEFAULT_APPEARANCE: AppearanceChoice = 'system';

/** Whether `value` is one of the appearance choices. Anything else is not. */
export function isAppearanceChoice(value: unknown): value is AppearanceChoice {
  return (APPEARANCE_CHOICES as readonly unknown[]).includes(value);
}

// ---- Coach agent (Plus). Authoritative shapes: COACH_AGENT.md §4 and §6. ----

/**
 * The minimal, aggregated snapshot the Coach sees. Numbers only — raw
 * prediction titles / reflections are NOT included by default (freetext rule,
 * COACH_AGENT.md §4). The app computes every figure here; the model only
 * interprets them.
 */
export interface CoachContext {
  overall: { calibration_rating: number; total_resolved: number };
  by_category: Array<{
    category: Category;
    resolved: number;
    calibration_score: number;
    mean_stated_confidence: number;
    actual_rate: number;
    /**
     * A lean only where a range with 10 answers leans that way and the
     * category's pooled answers lean the same way, or no range has 10 and the
     * pooled answers lean (D89, 1.3.0; `coachLean` in src/engine/read.ts).
     */
    direction: Direction;
    /**
     * Beside `direction: 'calibrated'` only, from 20 scored answers in the
     * category (1.3.0, A1): `close` (every range with 10 and the pooled answers
     * fewer than 5 whole points off), `no_lean` (no clear lean), `mixed`
     * (ranges lean different ways, or a range leans and the pooled answers
     * don't agree). Absent: a build before 1.3.0, a lean, or under 20.
     */
    read?: 'close' | 'no_lean' | 'mixed';
  }>;
  /** Deterministic patterns from the L3 engine (e.g. day-of-week accuracy). */
  patterns: Array<{ kind: string; value: number }>;
}

export type CoachInsightType =
  | 'overconfidence'
  | 'underconfidence'
  | 'strength'
  | 'pattern'
  | 'encouragement';

export interface CoachInsight {
  type: CoachInsightType;
  category: Category | 'overall';
  message: string; // <= 240 chars, framed around the data
  evidence: number; // must match a value in CoachContext, or the insight is dropped
  suggestion?: string; // optional, calibration-focused only
  /**
   * Which CoachContext figure `evidence` matched. Set by the client validator,
   * never read from the model's output, and left out when the number matches
   * more than one kind of figure — the card then shows no receipt rather
   * than a guessed one (COACH_AGENT.md §6, DESIGN_SYSTEM §7.13).
   */
  evidence_source?: CoachEvidenceSource;
}

export type CoachEvidenceField =
  | 'calibration_rating'
  | 'total_resolved'
  | 'resolved'
  | 'calibration_score'
  | 'mean_stated_confidence'
  | 'actual_rate'
  | 'pattern';

export interface CoachEvidenceSource {
  field: CoachEvidenceField;
  /** The category the figure belongs to, or 'overall'. */
  scope: Category | 'overall';
  /** The figure as the app computed it (actual_rate stays 0–1). */
  value: number;
  /** Pattern key, when field is 'pattern' (e.g. 'weakest_day_of_week'). */
  kind?: string;
}

/**
 * Coach response. `insights` is 0–3 items; 0 is valid (e.g. insufficient
 * data). `safe` stays in the wire contract, which the server shares: an
 * answer marked `safe: false` carries no insights, and the app shows it as
 * one with nothing to say (D73: no support surface, and no scan of the
 * person's words, since 2026-11-20).
 */
export interface CoachOutput {
  insights: CoachInsight[];
  safe: boolean;
}

/**
 * Wire-shape of a prediction crossing the Supabase boundary. Same fields as
 * Prediction plus `updated_at` (the last-write-wins timestamp). The local
 * `dirty` flag is NOT included — it lives only in SQLite and is meaningless
 * to Postgres.
 *
 * Intentionally not surfaced into the UI. The L4 stores still hand out
 * Prediction objects; only L5 sync code reaches for this shape.
 */
export interface PredictionWireRow {
  id: string;
  user_id: string;
  title: string;
  category: Category;
  confidence: number;
  created_at: string;
  due_date: string;
  status: PredictionStatus;
  resolved_at: string | null;
  reflection: string | null;
  integrity_bonus: boolean;
  /**
   * Roadmap D45: when the words were last changed. Travels with the words it
   * belongs to: every row pushed states it, null included (a batch upsert
   * writes NULL for a key a row leaves out), and a pulled row that wins
   * brings its own, null included. A row read without the key (only a server
   * without Supabase migration 008, which is live) counts as null. Optional
   * so rows built without it still type-check.
   */
  title_edited_at?: string | null;
  /**
   * The two UTC offsets (owner decision 2026-11-19), each with the moment it
   * belongs to: the logging's and the rewording's. Only while
   * `UTC_OFFSET_SYNC` is on (it waits for the Supabase migration that adds
   * the columns): then every row pushed carries both, null included. A
   * pulled row that wins brings its offset when it has one; when it has none
   * (null or no key: an older build's row, or one pushed before the flag),
   * this phone keeps its own for a moment the pulled row shares (the same
   * instant, however the server wrote it) and has none for a moment the
   * pulled row changed: a null from the server never erases a known zone.
   * An answered row this phone keeps against a stale open copy keeps its own
   * offsets with it (`upsertPredictionFromRemote`). While it's off, no row
   * pushed names them and a pulled row's are ignored, this phone keeping its
   * own for a shared moment as above. Offsets pushed before the flag go up
   * once on their own (`OffsetBackfillRow`). There is no answer offset (round
   * 6): the same-day rule reads the answer's day in the logging's.
   */
  created_utc_offset_min?: number | null;
  title_edited_utc_offset_min?: number | null;
  updated_at: string;
}

/**
 * One row of the one-time UTC offset backfill (review round 6, 2026-11-19;
 * `listOffsetBackfill` in src/db/predictions.ts, sent by sync once per
 * account when `UTC_OFFSET_SYNC` is on). Rows pushed while the flag was off
 * reached the server without their offsets. This carries only a
 * prediction's two offsets, each beside the moment it belongs to, so the
 * server can fill one it lacks for the same instant it holds; no other
 * column goes up, so no prediction deleted on another phone comes back and
 * no newer answer given there is overwritten.
 *
 * An offset is null when this phone doesn't know it or it isn't usable
 * (`isUtcOffsetMinutes`); the rewording's is null whenever `title_edited_at`
 * is. At least one of the two is set.
 */
export interface OffsetBackfillRow {
  id: string;
  created_at: string;
  created_utc_offset_min: number | null;
  title_edited_at: string | null;
  title_edited_utc_offset_min: number | null;
}

/**
 * A deletion this phone hasn't pushed yet, with what it deleted (review round
 * 7, 2026-11-19; SQLite migration 021; `listPendingTombstonesSettled` in
 * src/db/predictions.ts, read by sync's deletion push).
 *
 * A stale phone could delete its open copy of a prediction another phone had
 * already answered, and the deletion took that answer off the server. So the
 * tombstone remembers the row as this phone held it when it was deleted, and
 * a deletion only ever removes what it saw (`tombstoneCovers`): an open row,
 * or the very answer it deleted (the same status and the same `resolved_at`
 * instant). Anything else on the server is an answer it never saw, which
 * outranks it (`reconcileTombstoneWithRemote` restores it here).
 *
 *   deleted_status      — the status this phone's copy had when deleted. Null
 *                         for a tombstone from before migration 021 (or one
 *                         holding a value that isn't a status): read as
 *                         "deleted open", so it never removes an answer.
 *   deleted_resolved_at — that copy's `resolved_at`, as stored (null for an
 *                         open one, and on every tombstone before 021).
 *
 * **And the version the server held, as this phone last knew it** (SQLite
 * migration 023, 2026-11-19, re-review of round 7): an answer pushed from
 * here and then changed here ("Change answer" keeps `resolved_at`; a pushed
 * Can't tell answered later) and deleted before the next sync left the
 * server on the old version and the tombstone on the new one, so nothing
 * matched and the old answer came back with the counted deletion gone. Both
 * are versions this phone held, so either may be removed:
 *
 *   synced_status       — the status of the version this phone last pushed
 *                         (once the push's mark landed) or pulled, copied
 *                         from the row when it was deleted. Null when this
 *                         phone never synced the row, on every tombstone
 *                         from before 023, and when the row had changed
 *                         since the caller read it (a pull wrote it): then
 *                         what the caller knew of the server is unknown.
 *   synced_resolved_at  — that version's `resolved_at`, as stored (null for
 *                         an open one, and whenever `synced_status` is null).
 *
 * A server row is covered (`tombstoneCovers`) when it is open, or when it is
 * an answer (Yes, No or Can't tell) with the status and the `resolved_at`
 * instant of either copy, each time a valid `isStoredInstant`. A tombstone
 * with neither copy reads as "deleted open".
 */
export interface PendingTombstone {
  id: string;
  deleted_at: string;
  deleted_status: PredictionStatus | null;
  deleted_resolved_at: string | null;
  synced_status: PredictionStatus | null;
  synced_resolved_at: string | null;
}

/** Per-bucket result produced by the calibration engine. */
export interface BucketStat {
  low: number;                    // bucket lower bound (inclusive), e.g. 60
  high: number;                   // bucket upper bound (exclusive), e.g. 80
  total_resolved: number;
  resolved_yes: number;
  stated_confidence_mean: number; // mean user-stated confidence in this bucket
  actual_rate: number;            // resolved_yes / total_resolved
  bucket_error: number;           // | stated_confidence_mean/100 − actual_rate |
  direction: Direction;           // a lean only outside the chance range and by more than 5 points (D35)
  /**
   * Where actual_rate would land at least 8 times in 10 for a perfectly
   * calibrated forecaster at this bucket's stated mean and n: the central 80%
   * of the binomial outcomes, as shares 0–1 (roadmap D4; the central half
   * until D35).
   * Small buckets get wide ranges.
   */
  chance_low: number;
  chance_high: number;
  /** How many the stated confidences expected to happen: the sum of the confidences / 100. */
  expected_yes: number;
}

/**
 * A line crossed by the last recompute, worth one of the design system's few
 * celebrations (DESIGN_SYSTEM §6.2). Upward crossings only.
 */
export type Milestone =
  /**
   * `badge`: a badge earned on the same answer (D62 follow-up): the 20th
   * answer in a category often unlocks the rating too, and only one card
   * shows, so the unlock names it (blind playtest 2026-11-13e, run 3).
   */
  | { kind: 'rating_unlocked'; rating: number; badge?: { category: Category; badge: BadgeLevel } }
  /** `from` is the tier before, so the tier-up can flip from it (a jump can skip a rung). */
  | { kind: 'tier_up'; category: Category; badge: BadgeLevel; from: BadgeLevel };
// A category score unlocking had its own kind until D62: the 20th answer in a
// category is always its step up to Tracker, which won, so it never fired.

/**
 * A category whose badge fell with the last recompute (roadmap D60 (a); blind
 * playtest 2026-11-13b, run 7). Said, never celebrated.
 */
export interface TierDrop {
  category: Category;
  from: BadgeLevel;
  to: BadgeLevel;
}

/**
 * A category's badge then and now, over a recap's span (D62): gained, or
 * lost, since the span began. Derived from the scored answers on each read.
 */
export interface BadgeChange {
  category: Category;
  from: BadgeLevel;
  to: BadgeLevel;
}

/** Aggregate result of running the calibration engine on a set of predictions. */
export interface CalibrationResult {
  rating: number;        // 0–100 calibration score
  buckets: BucketStat[]; // one entry per non-empty bucket
}

/**
 * How much the rating could move on the same habits with different luck
 * (roadmap D4): half the spread of the middle 80% of bootstrap scores, set
 * either side of the rating itself. Whole points, clamped to 0–100.
 */
export interface RatingRange {
  /** "give or take" this many points. */
  giveOrTake: number;
  low: number;
  high: number;
}

/**
 * What a perfectly calibrated person would score on the same answers (D62):
 * the same confidences, each coming true exactly as often as it says, many
 * times over. With few answers luck alone keeps that well under 100 (about
 * 85–88 at 20), so the rating's gap isn't all the person's. Whole points.
 */
export interface PerfectReference {
  /** The middle of the simulated scores: "would typically score about 87". */
  typical: number;
  /** The middle 80% of them, the same mass as the give-or-take. */
  low: number;
  high: number;
}

/**
 * Whether stated confidence ran ahead of, behind, or in line with reality.
 * One shared definition for per-category Coach direction and any other
 * over/under read — see engine/patterns.ts `classifyDirection`. The Warmup uses
 * the same three values but decides them from the chance range (warmup.ts).
 */
export type Direction = 'overconfident' | 'underconfident' | 'calibrated';

// ---- Warmup (onboarding quiz) ----
//
// The Day-0 aha: a short estimation quiz scored by the SAME calibration engine.
// Warmup data is stored separately and NEVER mixed into real UserStat /
// CategoryStat (CLAUDE.md Warmup Module).

/**
 * The coin flip on a two-choice question: 50%, no idea which is right. What an
 * unreadable Warm-up or practice number falls back to, and where an unset
 * ConfidenceControl rests on every screen, Log's too (it reads this constant,
 * D49). No longer the floor:
 * the owner, 2026-11-23 ("The minimum should never be 50%"), the two-choice
 * control runs 0–100 like Log's.
 */
export const TWO_CHOICE_COIN_FLIP = 50;

/**
 * One answered Warmup question: a two-choice item and the stated chance, 0–100,
 * that the pick is right. A number under 50 says the pick is probably wrong; it
 * is kept and scored as said, against whether the pick was right, and never
 * flipped to the other option. Answers stored before 2026-11-23 run 50–100.
 */
export interface WarmupAnswer {
  confidence: number; // 0–100, the stated chance the pick is right (50 = coin flip)
  correct: boolean;   // whether the user's pick was right
}

/**
 * A Warmup quiz item. Two options, one right; the confidence given with a pick
 * is the chance that pick is right (WarmupAnswer).
 */
export interface WarmupQuestion {
  id: string;
  prompt: string;
  options: readonly [string, string];
  correctIndex: 0 | 1;
  /** Shown after answering — the "oh, really?" beat that makes the quiz stick. */
  fact: string;
}

// ---- Share cards ----
//
// The growth engine. Per CLAUDE.md nothing that produces a shareable artifact
// is ever paywalled, and the per-category contrast ("Gold in health, Bronze
// in money") is the thing that actually travels.

/** One category as it appears on a share card. */
export interface ShareCardCategory {
  category: Category;
  badge_level: BadgeLevel;
}

/**
 * Everything a share card needs to render and export. Data only — the copy is
 * built from it by components/share/cardCopy.ts.
 *
 * `rating` is null while the overall rating is provisional. A card is the most
 * public thing this app produces, so it is the last place a number built on
 * noise belongs; the card shows progress toward the threshold instead.
 */
export interface ShareCard {
  /** Best badge first, worst last — the contrast is the point. */
  categories: ShareCardCategory[];
  rating: number | null;
  total_resolved: number;
  /**
   * The rating's give-or-take, as Insights shows it (D35), printed beside it
   * so a card can't claim more precision than the record has (decided
   * 2026-11-03). Absent or 0, nothing is printed.
   */
  give_or_take?: number;
  /**
   * Categories on file that the person left off this card. The card says so,
   * so a curated card can't pass for the whole record (decided 2026-11-03).
   */
  hidden_count?: number;
}

/**
 * A completed Warmup, as persisted. Only the raw answers are stored: the
 * scored WarmupResult is derived by the engine (L3) on read, so a scoring
 * change can never leave a stale verdict on disk. `completed_at` doubles as
 * the "has this user finished onboarding?" flag.
 */
export interface WarmupRecord {
  completed_at: string; // ISO timestamp
  answers: WarmupAnswer[];
  /**
   * The questions answered, in order (step 173). Absent for a result saved
   * before the ten were reordered: it reads in the order asked then.
   */
  question_ids?: string[];
}

/**
 * Scored Warmup result. `direction` is the headline verdict ("you run
 * overconfident") from overall stated confidence vs. actual accuracy;
 * `mini_score` and `buckets` drive the mini calibration chart, using the same
 * MAE engine as real predictions.
 */
export interface WarmupResult {
  answered: number;         // questions answered
  mean_confidence: number;  // mean stated confidence, 0–100
  accuracy: number;         // fraction correct, 0–1
  mini_score: number;       // 0–100 calibration score
  direction: Direction;
  buckets: BucketStat[];    // non-empty confidence buckets, for the chart
}

// ---- Daily practice (roadmap step 88) ----
//
// Three two-choice questions a day, the same three for everyone on the same
// local day, drawn at random from reference tables rather than picked to be
// tricky (research/retention-2026-10.md §2.5). Practice is practice: like the
// Warmup it is stored on its own and never mixed into UserStat/CategoryStat,
// the streak, or anything else that describes the user's real predictions.

/** Questions a day. */
export const PRACTICE_PER_DAY = 3;

/**
 * Answers before the practice record says which way someone leans, or draws
 * its chart: the same floor as the real rating (MIN_N_OVERALL), for the same
 * reason. Below it, counts only.
 */
export const PRACTICE_MIN_N = 20;

/** What a practice question compares. */
export type PracticeKind =
  | 'north' // city latitudes
  | 'east' // city longitudes (pairs less than 90° apart, so "east" is unambiguous)
  | 'area' // country areas
  | 'height' // mountain heights
  | 'size' // diameters of solar-system bodies
  | 'first' // years of events
  | 'born' // birth years
  | 'element'; // atomic numbers

export const PRACTICE_KINDS: readonly PracticeKind[] = [
  'north',
  'east',
  'area',
  'height',
  'size',
  'first',
  'born',
  'element',
];

export interface PracticePlace {
  name: string;
  /** Degrees, north positive. */
  lat: number;
  /** Degrees, east positive. */
  lon: number;
}

/** A named quantity: a country's area in km², a mountain's height in m, a diameter in km. */
export interface PracticeMeasure {
  name: string;
  value: number;
  /** The option's label when the name alone may not say what it is ("Titan (Saturn's moon)"). */
  label?: string;
}

export interface PracticeEvent {
  /** The option: "The Eiffel Tower opens". */
  name: string;
  /** The answer key's sentence: "The Eiffel Tower opened in 1889". */
  said: string;
  year: number;
}

export interface PracticePerson {
  name: string;
  born: number;
}

export interface PracticeElement {
  name: string;
  /** Atomic number. */
  z: number;
}

/** The reference tables questions are drawn from (constants/practiceFacts.ts). */
export interface PracticeFacts {
  places: readonly PracticePlace[];
  countries: readonly PracticeMeasure[];
  mountains: readonly PracticeMeasure[];
  bodies: readonly PracticeMeasure[];
  events: readonly PracticeEvent[];
  people: readonly PracticePerson[];
  elements: readonly PracticeElement[];
}

/** One day's question: the Warmup's shape, plus what it compares. */
export interface PracticeQuestion extends WarmupQuestion {
  kind: PracticeKind;
}

/**
 * One answered practice question, as stored. The question itself is kept with
 * the answer, so a later change to the tables never rewrites what was asked.
 */
export interface PracticeAnswer {
  /** The local day it was asked for (engine/localTime localDayNumber). */
  day: number;
  /** 0..PRACTICE_PER_DAY-1 within the day. */
  slot: number;
  question: PracticeQuestion;
  picked: 0 | 1;
  correct: boolean;
  /**
   * 0–100, as in the Warmup: the stated chance the pick is right, scored as
   * said. Answers stored before 2026-11-23 run 50–100.
   */
  confidence: number;
  answered_at: string;
}

/** One day's practice in counts: "2 of 3 right. You expected about 2.4." */
export interface PracticeDayTally {
  answered: number;
  correct: number;
  /** The sum of stated confidences as a count, like Wrapped's expected. */
  expected: number;
}

/** Everything practised so far, as the practice sheet shows it. */
export interface PracticeRecord {
  answered: number;
  correct: number;
  /** Distinct days with at least one answer. */
  days: number;
  /** Mean stated confidence, 0–100 (0 with no answers). */
  mean_confidence: number;
  /** Fraction correct, 0–1. */
  accuracy: number;
  /** Which way the answers lean, or null below PRACTICE_MIN_N. */
  direction: Direction | null;
  /** Non-empty confidence bands, for the chart (drawn only from PRACTICE_MIN_N). */
  buckets: BucketStat[];
}

// ----------------------------------------------------------------------------
// 2. Contracts — function-type aliases
//
// These are the signatures L2 (data access) and L3 (engine) modules must
// satisfy. Implementations declare `const fn: AliasName = (...) => ...` so the
// compiler enforces the shape from one place.
// ----------------------------------------------------------------------------

// ---- Engine (L3) ----

/** Compute calibration buckets and rolling score from scored answers. */
export type ComputeCalibration = (resolved: Prediction[]) => CalibrationResult;

/**
 * Decide the badge level for a category given its rolled-up stats. Above
 * Bronze (tracker) the score minus its give-or-take must clear the bar (roadmap D35);
 * the give-or-take defaults to 0 for callers that have none.
 */
export type EvaluateBadge = (
  predictionsResolved: number,
  calibrationScore: number,
  giveOrTake?: number,
) => BadgeLevel;

/**
 * The next badge above the user's current one, with the absolute thresholds
 * required to reach it. `null` fields mean that dimension isn't a gate for
 * this badge. The whole result is `null` when the user is already at the top
 * (oracle).
 */
export interface NextBadgeTarget {
  badge: BadgeLevel;
  needResolved: number | null; // total resolutions required (≥)
  needScore: number | null; // calibration score must exceed this (>)
}

/** Look up the next badge up the ladder and what it takes to get there. */
export type NextBadge = (
  predictionsResolved: number,
  calibrationScore: number,
  giveOrTake?: number,
) => NextBadgeTarget | null;

/**
 * Local calendar days with at least STREAK_DAY_MIN (1) prediction logged or
 * answered yes/no that day (UI_ROADMAP D2, lowered by D17), in a row except
 * where a saved rest day covers a day that didn't count (step 87). Pass every
 * prediction, open ones included: logging counts. With `now`, today counts
 * once it reaches the minimum, the streak otherwise runs through yesterday,
 * and one with an uncovered day since its last counted day reads 0.
 */
export type ComputeStreak = (predictions: Prediction[], opts?: { now?: Date }) => number;

/**
 * The digest's two weeks brought up to `now` (1.3.0 B2, audit ruling round 3,
 * item 5): one function for a read and for a plan, idempotent. The announced
 * week changes only once the stored next one has passed (then to the latest
 * moment passed, so missed weeks catch up); the next one is always the
 * schedule's next moment after `now`.
 */
export type RollDigestWeeks = (
  weeks: DigestWeeks,
  schedule: DigestSchedule,
  now: Date,
) => DigestWeeks;

/**
 * A fixed week's counts over the answers given (any status; only scored Yes
 * / No count), by `resolved_at` in `[weekStart, weekEnd)`.
 */
export type TallyWeek = (answers: readonly Prediction[], week: DigestWeek) => WeekTally;

/**
 * Whether the app should be locked when it comes back to the front, or at
 * launch (roadmap D75). True to lock. Fails closed: anything it can't read
 * locks.
 */
export type LockOnReturn = (input: LockReturnInput) => boolean;

// ---- DB: predictions (L2) ----

export type InsertPrediction = (p: Prediction) => Promise<void>;
export type GetPrediction = (id: string) => Promise<Prediction | null>;
export type ListPendingPredictions = (userId: string) => Promise<Prediction[]>;
export type ListResolvedPredictions = (userId: string) => Promise<Prediction[]>;
/**
 * Record an answer on an open prediction; a no-op on one already answered.
 * `at` is when it was answered (now when omitted). No offset is stored with
 * it (round 6): the same-day rule reads its day in the logging's.
 */
export type ResolvePrediction = (
  id: string,
  outcome: ResolvedStatus,
  reflection?: string,
  opts?: { at?: string },
) => Promise<void>;
/**
 * Answer a "Can't tell" with a Yes or No (D45) in one statement; a no-op on a
 * row that isn't a "Can't tell". `at` as for ResolvePrediction.
 */
export type AnswerSkippedPrediction = (
  id: string,
  outcome: 'resolved_yes' | 'resolved_no',
  reflection?: string,
  opts?: { at?: string },
) => Promise<void>;
/**
 * Delete and leave a tombstone (D25). `counted` is the engine's call on
 * whether Insights counts the deletion (D45); false when omitted. `seen` is
 * the prediction as the caller held it when it decided to delete (review
 * round 7): the tombstone records its status and `resolved_at`, and sync's
 * delete removes only that from the server (`PendingTombstone`). The row as
 * read at the start of the delete when omitted. The tombstone also keeps the
 * version this phone last synced (SQLite migration 023), unless the row no
 * longer matches `seen`.
 */
export type DeletePrediction = (
  id: string,
  opts?: { counted?: boolean; seen?: Pick<Prediction, 'status' | 'resolved_at'> },
) => Promise<void>;
/**
 * What an open prediction's details let you change (roadmap D25): never the
 * confidence, which is the record (FUTURE_UI A7), and never an outcome.
 */
export interface PredictionEdit {
  title: string;
  category: Category;
  due_date: string;
}
/**
 * Edit an open prediction; a no-op on one that has been answered. With
 * `rewordedAt`, the words changed (D45) and `title_edited_at` is set to it,
 * with `rewordedUtcOffsetMin` as its offset (the device's at `rewordedAt`
 * when omitted).
 */
export type UpdatePrediction = (
  id: string,
  edit: PredictionEdit,
  opts?: { rewordedAt?: string; rewordedUtcOffsetMin?: number | null },
) => Promise<void>;
/**
 * Switch a Yes to a No or back (roadmap D34), keeping when it was answered.
 * A no-op on an open prediction or a skip: an answer never becomes "Can't
 * tell", and a skip is answered instead.
 */
export type CorrectPredictionOutcome = (
  id: string,
  outcome: 'resolved_yes' | 'resolved_no',
) => Promise<void>;
/** Move an answered prediction to another category (roadmap D34). */
export type RefilePrediction = (id: string, category: Category) => Promise<void>;
/** Set or clear the reflection on an already-resolved prediction. */
export type SetReflection = (id: string, reflection: string | null) => Promise<void>;

// ---- DB: stats (L2) ----

export type GetUserStat = (userId: string) => Promise<UserStat | null>;
export type UpsertUserStat = (stat: UserStat) => Promise<void>;
export type UpsertCategoryStat = (stat: CategoryStat) => Promise<void>;
export type DeleteCategoryStat = (
  userId: string,
  category: Category,
) => Promise<void>;
export type ListCategoryStats = (userId: string) => Promise<CategoryStat[]>;

// ---- DB: entitlements (L2) ----
//
// A device-local mirror of the RevenueCat entitlement, for offline gating.
// getEntitlement never returns null — a missing row resolves to FREE_ENTITLEMENT
// so callers cannot accidentally treat "no data" as Plus.

export type GetEntitlement = () => Promise<Entitlement>;
export type UpsertEntitlement = (e: Entitlement) => Promise<void>;

// ---- DB: age bucket (L2) ----
//
// Device-local, one row, no user_id. Not synced. A missing row is "no band",
// not an age. clearAgeBucket runs from the device wipe.

export type GetAgeBucket = () => Promise<AgeBucket | null>;
export type SaveAgeBucket = (bucket: AgeBucket) => Promise<void>;
export type ClearAgeBucket = () => Promise<void>;

// ---- DB: warmup (L2) ----
//
// Onboarding-quiz storage, deliberately in its own table with no user_id and
// no join to predictions. Warmup answers are NOT predictions and must never
// reach UserStat / CategoryStat (CLAUDE.md Warmup Module) — keeping them
// physically unjoinable is what makes that guarantee structural rather than a
// convention someone has to remember.

export type GetWarmupRecord = () => Promise<WarmupRecord | null>;
export type SaveWarmupRecord = (record: WarmupRecord) => Promise<void>;
export type ClearWarmupRecord = () => Promise<void>;
/** An unfinished Warm-up: its answers so far and the questions they answered. */
export interface WarmupProgress {
  question_ids: string[];
  answers: WarmupAnswer[];
  /**
   * What's chosen so far on the question being answered (blind playtest
   * 2026-11-12c, finding 19: a reload lost it). Absent with nothing chosen.
   */
  pick?: WarmupPick;
}
/** The current question's option and number, either possibly not yet chosen. */
export interface WarmupPick {
  question_id: string;
  option: 0 | 1 | null;
  confidence: number | null;
}
/** The kept progress, oldest answer first, or null with none. */
export type GetWarmupProgress = () => Promise<WarmupProgress | null>;
/** Keep the progress, replacing what was kept; no answers deletes it. */
export type SaveWarmupProgress = (progress: WarmupProgress) => Promise<void>;

// ---- DB: earlier use of the app on this phone (L2, 1.3.0 plan A4) ----

/**
 * Whether the database shows the app was used on this phone before: a
 * Warm-up finished or begun, a prediction or a deletion's tombstone (anyone's)
 * or a trivia answer. Rows only, never their contents. Throws when the
 * database can't be read; the caller decides what that means.
 */
export type HasEarlierUseOnDevice = () => Promise<boolean>;

// ---- DB: daily practice (L2) ----

/** Every stored practice answer, oldest day first. */
export type ListPracticeAnswers = () => Promise<PracticeAnswer[]>;
/** Store one answer; answering the same day and slot again replaces it. */
export type SavePracticeAnswer = (answer: PracticeAnswer) => Promise<void>;
export type ClearPracticeAnswers = () => Promise<void>;
