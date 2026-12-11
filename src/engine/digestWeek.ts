// The weekly digest's moment and its week (L3; 1.3.0 B2, D91 as revised by
// the audit rulings, docs/design/research/design-1.3.0-audit-rulings-2026-12.md,
// round 2 "B2" and round 3, item 5).
//
// "Your week" is the seven local calendar days ending at a digest moment,
// half-open: [weekStart, weekEnd). The moment is the digest's day and time
// (settings' digestDay, digestTime), whether or not the digest or
// notifications are on. weekStart is the same wall-clock time seven calendar
// days earlier, not 168 hours, so a week across a clock change is 167 or 169
// hours and consecutive weeks tile: no answer is announced twice or never.
//
// The phone keeps two weeks (round 3): the *announced* one, of the moment
// that has most recently passed, which the "Your week" row, the week card and
// Share read; and the *next* one, of the moment still to come, which a plan
// writes. The announced week is replaced only once the next has passed, so a
// change of the digest's day or time while the row shows leaves that week as
// it is; the next week then ends at the new moment and may overlap it once.
//
// Pure like the rest of the engine: the caller passes `now`; days are the
// device's local calendar (./localTime).
//
// Layer rule: imports only from @/types and sibling engine files.

import type {
  DigestSchedule,
  DigestWeek,
  DigestWeeks,
  Prediction,
  RollDigestWeeks,
  WeekRecap,
} from '@/types';

import { localMidnight, localParts, localWallTime } from './localTime';
import { weekTally } from './wrapped';

/** The schedule's moment on a local calendar date (overflowing days roll over). */
function momentOn(schedule: DigestSchedule, year: number, month: number, day: number): Date {
  return localWallTime(year, month, day, schedule.hour, schedule.minute);
}

/** The week ending at the schedule's moment on a local calendar date. */
function weekOn(schedule: DigestSchedule, year: number, month: number, day: number): DigestWeek {
  return {
    weekStart: momentOn(schedule, year, month, day - 7).toISOString(),
    weekEnd: momentOn(schedule, year, month, day).toISOString(),
  };
}

/** Days back from `weekday` to the schedule's weekday, 0–6. */
function daysBack(weekday: number, schedule: DigestSchedule): number {
  return (((weekday - schedule.weekday) % 7) + 7) % 7;
}

/**
 * The latest digest moment at or before `now`: the schedule's weekday and
 * time, read on the phone's calendar. At the moment itself, that moment.
 */
export function digestMomentAtOrBefore(schedule: DigestSchedule, now: Date): Date {
  return new Date(latestDigestWeek(schedule, now).weekEnd);
}

/** The first digest moment strictly after `now`. */
export function digestMomentAfter(schedule: DigestSchedule, now: Date): Date {
  return new Date(nextDigestWeek(schedule, now).weekEnd);
}

/**
 * The week ending at a digest moment: `[weekStart, weekEnd)`, `weekEnd` the
 * moment, `weekStart` the schedule's time seven calendar days before the
 * moment's local date. For a moment of this schedule that is the moment
 * before it, so weeks tile across a clock change (167 or 169 hours).
 */
export function digestWeekEndingAt(moment: Date, schedule: DigestSchedule): DigestWeek {
  const { year, month, day } = localParts(moment);
  return {
    weekStart: momentOn(schedule, year, month, day - 7).toISOString(),
    weekEnd: moment.toISOString(),
  };
}

/** The week of the latest digest moment at or before `now`. */
export function latestDigestWeek(schedule: DigestSchedule, now: Date): DigestWeek {
  const { year, month, day, weekday } = localParts(now);
  const back = daysBack(weekday, schedule);
  const week = weekOn(schedule, year, month, day - back);
  // Today is the digest's day but its time is still to come: last week's.
  if (Date.parse(week.weekEnd) > now.getTime()) return weekOn(schedule, year, month, day - back - 7);
  return week;
}

/** The week of the first digest moment strictly after `now`. */
export function nextDigestWeek(schedule: DigestSchedule, now: Date): DigestWeek {
  const { year, month, day, weekday } = localParts(now);
  const ahead = (7 - daysBack(weekday, schedule)) % 7;
  const week = weekOn(schedule, year, month, day + ahead);
  // Today is the digest's day and its time has come: next week's.
  if (Date.parse(week.weekEnd) <= now.getTime()) return weekOn(schedule, year, month, day + ahead + 7);
  return week;
}

/**
 * The next `count` digest weeks after `now`, in order, each starting where
 * the one before ends. The first is `nextDigestWeek`'s. For the scheduler's
 * dated digests.
 */
export function digestWeeksAfter(schedule: DigestSchedule, now: Date, count: number): DigestWeek[] {
  const first = nextDigestWeek(schedule, now);
  const { year, month, day } = localParts(new Date(first.weekEnd));
  const out: DigestWeek[] = [];
  for (let i = 0; i < count; i += 1) out.push(weekOn(schedule, year, month, day + 7 * i));
  return out;
}

const endOf = (week: DigestWeek): number => Date.parse(week.weekEnd);

/**
 * The digest's two weeks brought up to `now` (round 3, item 5). One function
 * for a read and for a plan, idempotent: rolling twice at the same `now` is
 * rolling once, and, with the same schedule, rolling at two times is rolling
 * at the later.
 *
 *   - The announced week changes only once the stored next week has ended
 *     (`weekEnd <= now`). It then becomes the latest week that has ended by
 *     the schedule (weeks the app wasn't opened catch up), or the stored next
 *     week if that ended later (the schedule moved to an earlier point since).
 *     Otherwise it is kept as it is, whatever the schedule says now.
 *   - The next week is always the schedule's next moment after `now`: a plan
 *     after a change of day or time writes it, and the announced week stays.
 *
 * A change of schedule must roll with the old schedule first, then with the
 * new (settings' `setDigestDay`, `setDigestTime` do), so a moment that passed
 * under the old one is announced as it was.
 */
export const rollDigestWeeks: RollDigestWeeks = (weeks, schedule, now) => {
  let announced = weeks.announced;
  const stored = weeks.next;
  if (stored && endOf(stored) <= now.getTime()) {
    const latest = latestDigestWeek(schedule, now);
    announced = endOf(latest) > endOf(stored) ? latest : stored;
  }
  return { announced, next: nextDigestWeek(schedule, now) };
};

/**
 * Whether "Your week" is in its time on Today (round 3, item 5): from the
 * announced week's end, its digest moment, to the end of the next local day
 * (with the default Sunday 6 PM, until midnight going into Tuesday). The
 * caller adds the other half of the rule: at least one scored answer in that
 * week.
 */
export function weekRowInPeriod(announced: DigestWeek | null, now: Date): boolean {
  if (!announced) return false;
  const end = endOf(announced);
  if (Number.isNaN(end) || now.getTime() < end) return false;
  const { year, month, day } = localParts(new Date(end));
  return now.getTime() < localMidnight(year, month, day + 2).getTime();
}

/**
 * The announced week with its counts while the "Your week" row shows, else
 * null: the weeks are rolled to `now` first (in memory; a plan stores them),
 * then the row's period and at least one scored answer in the week are
 * required. Every route to the week card (the row, a tap on the digest,
 * Share's "This week") shows exactly this window while it is non-null, and
 * the rolling seven days otherwise. `answers` may be the whole answered list:
 * only scored Yes / No answers count (`weekTally`).
 */
export function announcedWeekRecap(
  answers: readonly Prediction[],
  weeks: DigestWeeks,
  schedule: DigestSchedule,
  now: Date,
): WeekRecap | null {
  const { announced } = rollDigestWeeks(weeks, schedule, now);
  if (!announced || !weekRowInPeriod(announced, now)) return null;
  const tally = weekTally(answers, announced);
  if (tally.scored === 0) return null;
  return { ...announced, ...tally };
}

/**
 * The next digest's week with its counts so far: what its digest will say
 * when it fires if nothing changes before (a correction, a deletion or a new
 * answer is a reason to plan again). Counted over the whole week, so an
 * answer synced from a phone whose clock runs ahead is counted as the card
 * will count it at the moment; on this phone that is every scored answer from
 * `weekStart` to now. `scored` 0 means the plain digest.
 */
export function nextWeekRecap(
  answers: readonly Prediction[],
  weeks: DigestWeeks,
  schedule: DigestSchedule,
  now: Date,
): WeekRecap {
  const { next } = rollDigestWeeks(weeks, schedule, now);
  // `next` is never null after a roll; typed so for the stored shape.
  const week = next ?? nextDigestWeek(schedule, now);
  return { ...week, ...weekTally(answers, week) };
}
