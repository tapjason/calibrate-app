// The words of Today's "Your week" row (1.3.0 B2; the owner's words,
// 2026-12-10, after the record audit's S-2). Pure, so tests hold the words to
// the counts; the counts are the announced week's (`announcedWeekRecap`),
// the same the week card shows while the row is there.

import { expectedPhrase } from '@/components/stats/expectedPhrase';
import { localCount } from '@/components/ui/count';
import type { WeekTally } from '@/types';

/** The row's title. */
export const WEEK_ROW_TITLE = 'Your week';

/** Where a tap goes, said as a hint. */
export const WEEK_ROW_HINT = 'Opens this week’s recap';

/** A number held to the word after it, so "5 scored" never splits at 320 pt (DESIGN_SYSTEM §7.9); grouped, "1,310 scored". */
const held = (n: number, word: string) => `${localCount(n)} ${word}`;

/**
 * "5 scored, 3 happened. You expected about 3." ("1 prediction scored." for
 * one, as the digest says it). The same shape whatever happened (R8): "0
 * happened" in numerals, and "happened" never without what was expected, the
 * week card's `expectedPhrase` of the same sum.
 */
export function weekRowDetail(week: Pick<WeekTally, 'scored' | 'happened' | 'expected'>): string {
  if (week.scored === 1) return `${held(1, 'prediction')} scored.`;
  return (
    `${held(week.scored, 'scored')}, ${held(week.happened, 'happened')}. ` +
    `You expected ${expectedPhrase(week.expected)}.`
  );
}

/** The row as one spoken sentence: "Your week. 5 scored, 3 happened. You expected about 3." */
export function weekRowSpoken(week: Pick<WeekTally, 'scored' | 'happened' | 'expected'>): string {
  return `${WEEK_ROW_TITLE}. ${weekRowDetail(week)}`;
}
