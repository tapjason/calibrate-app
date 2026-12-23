import { colors } from '@/constants/theme';
import type { BucketStat } from '@/types';

import { LEAN_WORDS, rangeLean } from './rangeLean';

/**
 * PROTOTYPE ONLY (the chart A/B test of 2026-12-22): a leaning range's short
 * word with its text colour, or null where the chart names no lean.
 */
export function protoLeanLabel(b: BucketStat): { word: string; color: string } | null {
  const lean = rangeLean(b);
  if (!lean) return null;
  return {
    word: LEAN_WORDS[lean],
    color: lean === 'overconfident' ? colors.overText : colors.underText,
  };
}
