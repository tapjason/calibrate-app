// Notification wording, in one place (DESIGN_SYSTEM §7.15).
//
// Rules from Apple's HIG (Notifications, Managing notifications):
// - short title-style titles with no ending punctuation, sentence-case bodies;
// - no instructions ("Tap to…") and no app name;
// - a generic placeholder for people who hide previews, since a prediction
//   title can be about health or money. REMINDER_PLACEHOLDER below is
//   registered on REMINDER_CATEGORY, which only the reminders an older build
//   delivered carry: a reminder this build schedules has no category (D79),
//   so with previews hidden iOS shows its own generic text instead, with the
//   words turned on (D87) or not;
// - an interruption level that matches the real urgency;
// - never the streak: it counts resolutions, and a notification that nags
//   about it is the guilt the design avoids.

import { dateLocale, localTime } from '@/constants/locale';
import { splitGraphemes } from '@/engine/graphemes';
import type { PracticeReminderTime } from '@/store/settingsStore';

/**
 * Registered at init with Happened / Didn't and REMINDER_PLACEHOLDER, for the
 * reminders an older build delivered with it. No reminder this build
 * schedules carries a category, so this placeholder is never theirs. The
 * digest's category does carry its own (DIGEST_PLACEHOLDER).
 */
export const REMINDER_CATEGORY = 'calibrate-resolution-reminder';
export const DIGEST_CATEGORY = 'calibrate-weekly-digest';

/**
 * Foreground actions on the resolution reminder (roadmap D8). Tapping one
 * opens the app straight into the resolved state. "Can't tell" stays an
 * in-app choice: a notification has no room to explain that it won't count.
 * `opensAppToForeground` is true on purpose. A background action is not
 * guaranteed to reach JS on iOS when the app is killed (expo#36282).
 */
export const REMINDER_ACTION_HAPPENED = 'happened';
export const REMINDER_ACTION_DIDNT = 'didnt';

export const REMINDER_ACTIONS: {
  identifier: string;
  buttonTitle: string;
  options: { opensAppToForeground: true };
}[] = [
  {
    identifier: REMINDER_ACTION_HAPPENED,
    buttonTitle: 'Happened',
    options: { opensAppToForeground: true },
  },
  {
    identifier: REMINDER_ACTION_DIDNT,
    buttonTitle: "Didn’t",
    options: { opensAppToForeground: true },
  },
];

export const REMINDER_PLACEHOLDER = 'A prediction is ready to answer';
export const DIGEST_PLACEHOLDER = 'Weekly check-in';

export const REMINDER_TITLE = 'Did it happen';
export const DIGEST_TITLE = 'Your week ahead';

/**
 * The longest a reminder's body with the words gets, in UTF-16 units (a
 * string's `length`): 80 letters of plain text. An emoji or a flag takes more
 * than one unit, so a title with them is cut sooner, never longer.
 */
const MAX_BODY = 80;

/**
 * The reminder's body with the words (roadmap D87, the owner's note #64,
 * 2026-12-06): "{title} · You said 70%". Only when the person has turned the
 * words on in You and the app lock is off (the scheduler's
 * `remindersShowWords`); otherwise `reminderBodyWithoutWords`. The stated
 * confidence is in it so that someone who opens it from the notification
 * still sees what they said before they know the outcome (hindsight bias;
 * DESIGN_SYSTEM §7.10). The title is trimmed, never the number, with "…" so
 * the whole body stays within MAX_BODY units, and the cut falls between whole
 * characters as a person sees them (`splitGraphemes`): never inside a family
 * emoji, a flag or a skin tone (code review of 1.2.0's release gate; the cut
 * by units it replaced split those). Where every character is one unit, as in
 * plain text, it cuts exactly where that one did.
 */
export function reminderBody(title: string, confidence: number): string {
  const suffix = ` · You said ${confidence}%`;
  const room = MAX_BODY - suffix.length;
  if (title.length <= room) return title + suffix;
  // Whole characters while they fit, leaving one unit for the "…".
  let head = '';
  for (const character of splitGraphemes(title)) {
    if (head.length + character.length > room - 1) break;
    head += character;
  }
  return head.trimEnd() + '…' + suffix;
}

/**
 * The reminder's body without the words: "Your prediction from Nov 6 · You
 * said 70%". Every reminder unless the person has turned the words on and the
 * app lock is off (D87); every reminder from 2026-11-25 (D79) until then, and
 * the off side of D60 (b) before that. The day it was made and the number are
 * enough to tell which one it is, and nothing written shows on the lock
 * screen. The stated confidence is in it for the same reason as in
 * `reminderBody` (hindsight bias; DESIGN_SYSTEM §7.10).
 */
export function reminderBodyWithoutWords(createdIso: string, confidence: number): string {
  const made = new Date(createdIso);
  const day = Number.isNaN(made.getTime())
    ? null
    : made.toLocaleDateString(dateLocale(), { month: 'short', day: 'numeric' });
  return `${day ? `Your prediction from ${day}` : 'Your prediction'} · You said ${confidence}%`;
}

/**
 * "8:00 AM", in the phone's own clock style: the due-day reminders' and the
 * digest's times in You (D38).
 */
export function reminderTimeLabel(time: PracticeReminderTime): string {
  return localTime(new Date(2000, 0, 1, time.hour, time.minute), {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** The weekly digest. A leisure read — sent at the passive level. */
export function digestBody(pendingCount: number): string {
  if (pendingCount === 0) {
    return 'No open predictions. What do you think will happen this week?';
  }
  if (pendingCount === 1) return '1 prediction is open.';
  return `${pendingCount} predictions are open.`;
}
