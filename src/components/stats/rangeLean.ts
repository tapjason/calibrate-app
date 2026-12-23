import { colors } from '@/constants/theme';
import { MIN_N_BAND, type BucketStat, type Direction } from '@/types';

type RangeRead = Pick<BucketStat, 'direction' | 'total_resolved'>;

/** A range's lean, once one can be named. */
export type RangeLean = Exclude<Direction, 'calibrated'>;

/** Dot fill per side of the diagonal (DESIGN_SYSTEM §2.3). */
const MARK: Record<Direction, string> = {
  overconfident: colors.overMark,
  underconfident: colors.underMark,
  calibrated: colors.calibratedMark,
};

/**
 * A range's dot on the chart, and its mark anywhere else: the colour of the
 * side the engine says it's on, grey under 10 answers (roadmap D58).
 */
export function rangeMarkColor(range: RangeRead): string {
  return range.total_resolved < MIN_N_BAND ? colors.textSecondary : MARK[range.direction];
}

/** The range's lean, or null: none inside luck, and none under 10 answers. */
export function rangeLean(range: RangeRead): RangeLean | null {
  return range.total_resolved < MIN_N_BAND || range.direction === 'calibrated'
    ? null
    : range.direction;
}

/** The chart key's words for a lean. */
export const LEAN_WORDS: Record<RangeLean, string> = {
  overconfident: 'too sure',
  underconfident: 'too cautious',
};

/** A lean word's own colour: the mark's side, at text contrast (DESIGN_SYSTEM §2.3). */
export const LEAN_TEXT: Record<RangeLean, string> = {
  overconfident: colors.overText,
  underconfident: colors.underText,
};

/** What a range's mark says, in the same words, or null while it is grey. */
export function rangeReadWords(range: RangeRead): string | null {
  if (range.total_resolved < MIN_N_BAND) return null;
  const lean = rangeLean(range);
  return lean ? LEAN_WORDS[lean] : 'no clear lean';
}
