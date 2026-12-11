// The digest's week as screens and the notification scheduler read it (1.3.0
// B2; audit rulings round 2 "B2" and round 3, item 5). A store-level module
// like ./read.ts: the engine's rules (src/engine/digestWeek.ts) over the
// settings store's day, time and two stored weeks, so components never import
// the engine (src/components/layering.test.ts).
//
// Who reads what:
//   - Today's "Your week" row, the week card and Share's "This week":
//     `announcedWeekRecap`. Non-null exactly while the row shows; then every
//     route shows that fixed window (pass it to `wrappedSummary` and
//     `wrappedBadgeChanges` as their `week`), otherwise the rolling seven days.
//   - The scheduler: `useSettingsStore.getState().planDigestWeeks()` first
//     (stores the weeks), then `nextDigestRecap` for the body the next digest
//     fires with, and `digestWeeksAhead` for the dated digests after it.
//
// Nothing here writes: the weeks are rolled in memory for a read, and stored
// only by `planDigestWeeks` and a change of the digest's day or time.

import {
  announcedWeekRecap as announcedFor,
  digestWeeksAfter,
  nextWeekRecap,
} from '@/engine/digestWeek';
import { weekTally } from '@/engine/wrapped';
import type { DigestWeek, Prediction, WeekRecap, WeekTally } from '@/types';

import {
  digestScheduleOf,
  digestWeeksOf,
  useSettingsStore,
  type StoredSettings,
} from './settingsStore';

/**
 * What the digest's week is read from: the digest's day and time and the two
 * stored weeks. A component subscribes to the four fields one by one (a
 * selector building this object would re-render on every change of the
 * store) and passes them; elsewhere the settings store's state is the
 * default.
 */
export type DigestSettings = Pick<
  StoredSettings,
  'digestDay' | 'digestTime' | 'announcedDigestWeek' | 'nextDigestWeek'
>;

/**
 * The announced week and its counts while "Your week" shows on Today, else
 * null (round 3, item 5): from the digest moment to the end of the next local
 * day, and only with at least one scored answer in the week. `scored`,
 * `happened` and `expected` count scored Yes / No answers by `resolved_at`
 * in `[weekStart, weekEnd)` (same-day answers and "Can't tell" out, a
 * correction keeping the first answer's time); `expected` is a sum of
 * confidence / 100, so `expectedPhrase(expected)` is the week card's.
 * `answers`: the answered list as held (`usePredictionStore` `resolved`).
 */
export function announcedWeekRecap(
  answers: readonly Prediction[],
  now: Date = new Date(),
  settings: DigestSettings = useSettingsStore.getState(),
): WeekRecap | null {
  return announcedFor(answers, digestWeeksOf(settings), digestScheduleOf(settings), now);
}

/**
 * The next digest's week and its counts so far, for the body it fires with:
 * `scored` 0 is the plain digest. Its `weekStart` and `weekEnd` are the next
 * week `planDigestWeeks` stores for the same `now` and settings, and the
 * announced week once that moment passes, so the delivered text, the row and
 * the card count one window. Plan again after any change to the answered
 * list (an answer, a correction, a deletion, a pull).
 */
export function nextDigestRecap(
  answers: readonly Prediction[],
  now: Date = new Date(),
  settings: DigestSettings = useSettingsStore.getState(),
): WeekRecap {
  return nextWeekRecap(answers, digestWeeksOf(settings), digestScheduleOf(settings), now);
}

/**
 * The next `count` digest weeks after `now`, in order and tiling; the first
 * is `nextDigestRecap`'s week. For the dated digests a plan schedules.
 */
export function digestWeeksAhead(
  count: number,
  now: Date = new Date(),
  settings: Pick<StoredSettings, 'digestDay' | 'digestTime'> = useSettingsStore.getState(),
): DigestWeek[] {
  return digestWeeksAfter(digestScheduleOf(settings), now, count);
}

/** A given week's counts (`weekTally`): scored, happened and expected in `[weekStart, weekEnd)`. */
export function weekTallyFor(answers: readonly Prediction[], week: DigestWeek): WeekTally {
  return weekTally(answers, week);
}

export type { DigestWeek, WeekRecap, WeekTally };
