// The words of You and its pages (1.2.0's redesign; every line is
// `.tooling/mocks/you-1.2.0/inventory.md`'s, the revised words where a row was
// revised on 2026-11-30). Pure, so each row's value can be tested in every
// state without drawing the page.

import { localCount } from '@/components/ui/count';
import { APP_NAME } from '@/constants/app';
import type { NotificationPermission } from '@/store/settingsStore';
import type { AppearanceChoice, EntitlementSource } from '@/types';

// ---- The account (rows 4–18, 74) ----

/** Under "Sign in" on You (row 4). */
export const SIGN_IN_SUB = 'Back up and use on another phone.';

/** The Sign out group's footer, signed in (row 13; the sentence on categories went, row 14). */
export const BACKED_UP_FOOTER =
  'Your predictions are backed up. Signing out removes them from this phone, and signing back in brings them back.';

/**
 * The summary's account line (rows 12, 74), the one place the page says who
 * is signed in: "Guest on this phone", "Signed in with Apple" for a private
 * relay address the person has usually never seen, "Signed in as …", or
 * "Signed in" with no address. Null while the sign-in state is loading (the
 * main session's call, 2026-12-04): nothing rather than a guess.
 */
export function accountLine(
  status: 'loading' | 'guest' | 'authenticated',
  email: string | null,
): string | null {
  if (status === 'loading') return null;
  if (status !== 'authenticated') return 'Guest on this phone';
  if (!email) return 'Signed in';
  // New relay addresses are on private.icloud.com (Apple, 2026-08-24).
  if (/@(privaterelay\.appleid\.com|private\.icloud\.com)$/i.test(email)) {
    return 'Signed in with Apple';
  }
  return `Signed in as ${email}`;
}

/**
 * The question sign-out asks when signing out would lose something for good
 * (D69 (a)): changes the server doesn't have, or categories only this phone
 * has (round 6, N1, N2).
 */
export const SIGN_OUT_ANYWAY_TITLE = 'Sign out anyway?';

/**
 * What that question says, naming only the counts above zero. `unsynced`
 * counts every change the server doesn't have yet: a log, an answer, an edit
 * or a note, and a deletion. An edit not yet sent goes with the account's
 * rows and never reaches the server; a deletion not yet sent stays on this
 * phone (its record is one of the integrity counts) and is sent when the same
 * account signs in here again. So "removes it from this phone" was untrue of
 * a deletion, and "won't reach the server" untrue of one whose account comes
 * back here: "may not" is true of both (main session, round 6).
 * `localCategories`: the categories added, renamed, given an icon or hidden,
 * which never sync and go with the account's rows. The store asks only with
 * one above zero; with neither, it still says something is at stake rather
 * than nothing.
 */
export function unsyncedSignOutLine({
  unsynced,
  localCategories,
}: {
  unsynced: number;
  localCategories: number;
}): string {
  const lines: string[] = [];
  if (unsynced > 0) {
    lines.push(
      unsynced === 1
        ? "1 change hasn’t reached the server yet and may not if you sign out now."
        : `${localCount(unsynced)} changes haven’t reached the server yet and may not if you sign out now.`,
    );
  }
  if (localCategories > 0) {
    lines.push(
      localCategories === 1
        ? '1 category you added or changed lives only on this phone and will be removed.'
        : `${localCount(localCategories)} categories you added or changed live only on this phone and will be removed.`,
    );
  }
  return lines.length > 0
    ? lines.join(' ')
    : "Something on this phone hasn’t reached the server yet and may not if you sign out now.";
}

// ---- The summary (rows 71–73) ----

/** "12 of 20 scored answers", under the calibrating bar (row 72). */
export function calibratingCount(scored: number, total: number): string {
  return `${localCount(Math.min(scored, total))} of ${localCount(total)} scored answers`;
}

/**
 * The summary's one line (row 73): "6-day streak, Silver in health", joined
 * with a comma (no " · ", DESIGN_SYSTEM). The streak only while one runs and
 * its switch shows it; the badges only as Today names them (D27's gate, every
 * one at the top tier together, D54). Null when there is neither.
 */
export function summaryLine({
  streak,
  streakShown,
  identity,
}: {
  streak: number;
  streakShown: boolean;
  identity: string | null;
}): string | null {
  const parts = [
    streakShown && streak > 0 ? `${localCount(streak)}-day streak` : null,
    identity,
  ].filter((p): p is string => !!p);
  return parts.length > 0 ? parts.join(', ') : null;
}

/** The footer at the foot of You: "Fairly Sure 1.2.0", what a bug report quotes. */
export function versionLine(version: string | null): string | null {
  return version ? `${APP_NAME} ${version}` : null;
}

// ---- Notifications (rows 37–51, the owner's note #54) ----

/**
 * Whether the Notifications switch shows on (the decision of 2026-12-04, the
 * owner's note #54): the app's setting is on and iOS allows them, or the
 * permission is unknown (the web build). While iOS hasn't been asked, or has
 * said no, it shows off, whatever the setting.
 */
export function notificationsSwitchOn(
  enabled: boolean,
  permission: NotificationPermission | null,
): boolean {
  return enabled && (permission === 'granted' || permission === null);
}

/**
 * The Notifications row's value on You (row 51): "Off" while the app's
 * setting is off, whatever iOS says; while it's on, what iOS allows: "Not
 * allowed yet" before iOS has been asked, "Off in iOS Settings" after a no,
 * "On" once allowed or where it can't be read (the web build).
 */
export function notificationsValue(
  enabled: boolean,
  permission: NotificationPermission | null,
): string {
  if (!enabled) return 'Off';
  if (permission === 'undetermined') return 'Not allowed yet';
  if (permission === 'denied') return 'Off in iOS Settings';
  return 'On';
}

/** Under the Notifications switch while iOS hasn't been asked (1.1.3, row 40). */
export const PERMISSION_ASK_LINE = 'Reminders can’t reach you until you allow them.';
/** The same after iOS was told no (1.1.3, row 41). */
export const PERMISSION_DENIED_LINE = `Notifications are off for ${APP_NAME} in iOS Settings.`;

/**
 * Under "Due-day reminders" (row 44): what a reminder shows while it shows no
 * words (2026-11-25, D79: no words and no Happened / Didn't), which is
 * whenever the words switch under it is off or the app lock is on (D87). The
 * time is the row under it.
 */
export const REMINDER_SHOWS = 'Each shows your number and the day you made it, never its words.';

/** The same line while reminders do show the words (D87: the switch on, the lock off). */
export const REMINDER_SHOWS_WORDS = 'Each shows your prediction and your number.';

/**
 * The line under "Due-day reminders" (D87), as the scheduler decides
 * (src/notifications/scheduler.ts): the words only with the switch on and the
 * app lock off.
 */
export function reminderShowsLine(showsWords: boolean, appLock: boolean): string {
  return showsWords && !appLock ? REMINDER_SHOWS_WORDS : REMINDER_SHOWS;
}

/**
 * The switch under "Reminder time" (roadmap D87, the owner's note #64,
 * 2026-12-06): whether a due-day reminder shows the prediction's words. Off
 * by default.
 */
export const REMINDER_WORDS_LABEL = 'Show the prediction in reminders';
/** Under it with the app lock off: where the words will be. */
export const REMINDER_WORDS_LINE = 'Its words will be on your lock screen.';
/**
 * Under it with the app lock on: the lock leaves the words out (D87). The
 * switch still moves and keeps the choice, for when the lock is off.
 */
export const REMINDER_WORDS_LOCKED = 'Not while the app lock is on.';

/** The words switch's line, by the app lock (D87). */
export function reminderWordsLine(appLock: boolean): string {
  return appLock ? REMINDER_WORDS_LOCKED : REMINDER_WORDS_LINE;
}

/**
 * Under "Weekly digest", on or off (row 47); the day and time are the rows
 * under it. Since 1.3.0 (B2, the policy audit's ruling): a week with a scored
 * answer says how it went instead of how many are open, and the digests are
 * dated, four ahead, so they stop four weeks after the app was last opened.
 */
export const DIGEST_LINE =
  'How your week went or how many are open, never their words. Stops after four weeks away.';

/**
 * Under "Streak and daily goal", on Appearance since 2026-12-12 (the foot of
 * Notifications before; row 29's second sentence; How scoring works, Your
 * streak, says the rest).
 */
export const STREAK_LINE = 'Off hides them; your predictions and scores are the same either way.';

// ---- Appearance (row 76, D84) ----

/** Each appearance choice in words, as its row and You's value read. */
export const APPEARANCE_LABELS: Readonly<Record<AppearanceChoice, string>> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

/** Under the choices: the override never reaches a card. */
export const SHARE_CARDS_LINE = 'Share cards keep their own colours.';

// ---- Advanced (rows 56–62) ----

/**
 * Usage stats' line (row 57, revised 2026-11-30), by sign-in state, from the
 * Sign in screen's policy-checked line (`USAGE_NOTE`). What it keeps from
 * today's line: no account, device or install id before sign-in, tied to the
 * account after, and off deletes what's queued. The same line on and off.
 * Not "anonymous": once signed in, events are tied to the account
 * (APP_PRIVACY.md declares them linked).
 */
export const USAGE_LINE_GUEST = `Counts of which features you use, with numbers like the confidence you chose, never your words. Until you sign in they carry no account, device or install id; once you do, they go with your account. Only used to improve ${APP_NAME}. Turning this off deletes what’s queued.`;
export const USAGE_LINE_SIGNED_IN = `Counts of which features you use, with numbers like the confidence you chose, never your words. They go with your account. Only used to improve ${APP_NAME}. Turning this off deletes what’s queued.`;

/** Under "Export predictions (CSV)" (row 61), unless an export just failed. */
export const EXPORT_FOOTER = 'Every prediction, open and answered, as a spreadsheet file.';

/** Development builds only (row 3): the way to /dev/seed on the iPhone, which has no address bar. */
export const DEV_TOOLS_LABEL = 'Test data and playtest profiles (development only)';

// ---- Fairly Sure Plus (rows 21, 23, 53, 53a, 53b, 77) ----

/**
 * Guideline 5.1.2(i): a third-party AI service writes the feedback, said
 * before anything is sent, in full in every state the switch shows (row 53).
 */
export const COACH_DISCLOSURE =
  'When you ask for feedback, your calibration numbers — never your prediction text — go through our server to a third-party AI service, which writes it.';

/** The Plus page's top line (row 23), the paywall's active words. */
export function plusLead(source: EntitlementSource): string {
  return source === 'trial'
    ? 'Your trial is running. Coach and Trends are unlocked.'
    : 'Coach and Trends are unlocked.';
}

/**
 * Under the Coach group for a subscriber who isn't signed in (row 53a): Coach
 * runs on the server, which needs to know who is asking (Insights' Coach
 * panel says the same).
 */
export const COACH_SIGN_IN_FOOTER =
  'Sign in to use Coach. It runs on our server, which needs to know it’s you. Your predictions come with you.';
