// The app lock's words on You's Privacy page (roadmap D64, D75; 1.2.0's
// redesign, inventory rows 30–36). Moved from SettingsView with the page.

import { isLockGraceMinutes, type LockGraceMinutes } from '@/types';

/** What the phone can do for a lock right now (src/lock/appLock.ts `LockSupport`). */
export type LockSupportState = 'ready' | 'no_passcode' | 'unsupported';

/** What the person unlocks with (src/lock/appLock.ts `LockMethod`). */
export type LockMethodName = 'Face ID' | 'Touch ID' | 'your passcode';

/**
 * The lock switch's name: only a way of unlocking this phone has, and has in
 * use (HIG). "iPhone passcode", so it can't read as a code of the app's own.
 */
export function appLockLabel(method: LockMethodName): string {
  return method === 'your passcode' ? 'Lock with iPhone passcode' : `Lock with ${method}`;
}

/** Said under the switch, and aloud, when a check didn't pass. */
export const APP_LOCK_FAILED = 'That didn’t go through, so nothing changed.';

/**
 * What the lock leaves out (policy audit of step 180; CLAUDE.md D64 requires
 * the switch to say it): a reminder is on the lock screen, outside the app.
 * "While the lock is on" since D87, which brought back the switch for words in
 * reminders (You, under Notifications): the scheduler drops the words from
 * every reminder while the lock is on, whatever that switch says, but with the
 * lock off they show if it's on. Privacy shows this line with the lock on or
 * off, so it names the condition and is true in both. Since 1.2.0 the line's
 * only sentence (inventory row 31): when it locks is Lock after's line, and
 * the rest is in How scoring works.
 */
export const APP_LOCK_REMINDERS =
  'Reminders aren’t covered, but they never show a prediction’s words while the lock is on.';

/**
 * What the lock switch says under its name (inventory rows 31–34): the
 * reminders sentence, after "That didn’t go through…" when a check failed. A
 * phone with no passcode is told where to set one, the path in words (no "→"
 * in text, DESIGN_SYSTEM §7.9). `page` is the passcode page's name in iOS
 * Settings, which follows the phone's hardware.
 */
export function appLockLine(
  support: LockSupportState,
  failed: boolean,
  page = 'Face ID & Passcode',
): string {
  if (support === 'no_passcode') {
    return `This iPhone has no passcode, so there is nothing to lock with. Set one in Settings, then ${page}, and turn this on.`;
  }
  return failed ? `${APP_LOCK_FAILED} ${APP_LOCK_REMINDERS}` : APP_LOCK_REMINDERS;
}

/**
 * "Lock after" as the lock store reads it (D75): a value that isn't one of
 * the choices is Immediately, the side that locks.
 */
function graceOf(minutes: LockGraceMinutes): LockGraceMinutes {
  return isLockGraceMinutes(minutes) ? minutes : 0;
}

/** Holds a count to its unit, so "15 minutes" never breaks at 320pt (§8). */
const NBSP = ' ';

/**
 * A "Lock after" choice in words (roadmap D75), as its chip shows it and the
 * line uses it: "Immediately", "1 minute", "5 minutes", "15 minutes", each
 * count held to its unit by a no-break space.
 */
export function lockAfterLabel(minutes: LockGraceMinutes): string {
  const grace = graceOf(minutes);
  if (grace === 0) return 'Immediately';
  return `${grace}${NBSP}${grace === 1 ? 'minute' : 'minutes'}`;
}

/** The line under "Lock after", following the choice (D75). */
export function lockAfterLine(minutes: LockGraceMinutes): string {
  const grace = graceOf(minutes);
  return grace === 0
    ? 'It locks every time you leave it.'
    : `Come back within ${lockAfterLabel(grace)} and it opens without asking.`;
}

/**
 * The Privacy row's value on You (inventory row 35a): "Lock off" while the
 * switch is off (the default, D64) or the phone has no passcode, else the
 * phone's own method, "Face ID on", "Touch ID on" or "Passcode on". Never a
 * hard-coded "Face ID".
 */
export function privacyValue(
  appLock: boolean,
  support: LockSupportState,
  method: LockMethodName,
): string {
  if (!appLock || support !== 'ready') return 'Lock off';
  return `${method === 'your passcode' ? 'Passcode' : method} on`;
}
