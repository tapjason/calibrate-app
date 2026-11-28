// Presentation helper: the one line Resolve shows above Yes and No (1.1.3, the
// owner, 2026-11-28; his note #55). An open prediction that isn't due yet says
// it's early; one logged or reworded today says an answer today isn't scored
// (roadmap D41, D56). Never both: on the day it was logged, the rule is the
// thing to know. Until 1.1.3 Answer it now's confirmation said these first and
// told Resolve, by `?warned=`, not to repeat them; that step is gone, so
// Resolve says them whatever route opened it.

import { daysUntilDue } from '@/components/prediction/dueGroups';
import { dueDay } from '@/components/ui/dates';
import { answerNowIsSameDay, rewordedLater } from '@/store/predictionStore';
import type { Prediction } from '@/types';

/**
 * The warning itself, before a same-day answer (roadmap D41), in D76's words
 * (the voice pass, 2026-11-23). A prediction reworded on a later day than it
 * was logged says so (D45). "Won't be scored", not "won't count" (record
 * audit 2026-11-23): a same-day answer still keeps the streak.
 */
export function sameDayHeadsUp(reworded: boolean): string {
  return `Heads up: an answer today won’t be scored, because you ${reworded ? 'reworded' : 'logged'} it today. Tomorrow it will.`;
}

/**
 * What to do about it, for a habit (D56): said only when the same words were
 * answered before (D62), since it reached a one-off maths test (blind
 * playtest 2026-11-13d, run 5). Never after a rewording.
 */
export const HABIT_TIP = 'For something you do every day, log the next one the evening before.';

/** The line before Yes and No, and which kind it is (its testID follows). */
export interface BeforeAnswerNote {
  kind: 'same-day' | 'early';
  text: string;
}

/**
 * The line for this prediction now, or null. Same-day whenever an answer now
 * would be one, an answered Can't tell included (as before 1.1.3), with the
 * habit tip when `repeat` (the same words answered before, the store's
 * `answeredBefore`); early only for an open one whose due day hasn't come:
 * "It’s due in 3 days. Know already? Go ahead." (D76; the date in §7.11's
 * words, the owner, 2026-11-24). A due one gets neither.
 */
export function beforeAnswerNote(
  prediction: Prediction,
  repeat: boolean,
  now: Date = new Date(),
): BeforeAnswerNote | null {
  if (answerNowIsSameDay(prediction, now)) {
    if (rewordedLater(prediction)) return { kind: 'same-day', text: sameDayHeadsUp(true) };
    const tip = repeat ? ` ${HABIT_TIP}` : '';
    return { kind: 'same-day', text: `${sameDayHeadsUp(false)}${tip}` };
  }
  if (prediction.status === 'pending' && daysUntilDue(prediction, now) >= 1) {
    const due = dueDay(new Date(prediction.due_date), now).text;
    return { kind: 'early', text: `It’s due ${due}. Know already? Go ahead.` };
  }
  return null;
}
