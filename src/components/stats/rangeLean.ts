import { colors } from '@/constants/theme';
import { MIN_N_BAND, type BucketStat, type Direction } from '@/types';

type RangeRead = Pick<BucketStat, 'direction' | 'total_resolved'>;

/** A range's lean, once one can be named. */
export type RangeLean = Exclude<Direction, 'calibrated'>;

/** What a range's dot can be: the side the engine says it's on, or too few to say. */
export type RangeMark = Direction | 'few';

/** Dot fill per side of the diagonal, grey under 10 (DESIGN_SYSTEM §2.3). */
export const MARK_COLOR: Record<RangeMark, string> = {
  overconfident: colors.overMark,
  underconfident: colors.underMark,
  calibrated: colors.calibratedMark,
  few: colors.textSecondary,
};

/** The chart key's words for a lean. */
export const LEAN_WORDS: Record<RangeLean, string> = {
  overconfident: 'too sure',
  underconfident: 'too cautious',
};

/** Each kind of dot in words, as the text share's key says them (D59). */
export const MARK_WORDS: Record<RangeMark, string> = {
  ...LEAN_WORDS,
  calibrated: 'no clear lean',
  few: `under ${MIN_N_BAND} answers`,
};

/** A lean word's own colour: the mark's side, at text contrast (DESIGN_SYSTEM §2.3). */
export const LEAN_TEXT: Record<RangeLean, string> = {
  overconfident: colors.overText,
  underconfident: colors.underText,
};

/** Which kind of dot a range draws: none but grey under 10 answers (roadmap D58). */
export function rangeMark(range: RangeRead): RangeMark {
  return range.total_resolved < MIN_N_BAND ? 'few' : range.direction;
}

/** The legend's order for the dots' colours, the text share's (D59). */
const MARK_ORDER: readonly RangeMark[] = ['calibrated', 'overconfident', 'underconfident', 'few'];

/** The kinds of dot these ranges draw, each once: what the legend and the key name (D99). */
export function marksDrawn(ranges: readonly RangeRead[]): RangeMark[] {
  const drawn = new Set(ranges.map(rangeMark));
  return MARK_ORDER.filter((mark) => drawn.has(mark));
}

/** A range's dot on the chart, and its mark anywhere else. */
export function rangeMarkColor(range: RangeRead): string {
  return MARK_COLOR[rangeMark(range)];
}

/** The range's lean, or null: none inside luck, and none under 10 answers. */
export function rangeLean(range: RangeRead): RangeLean | null {
  const mark = rangeMark(range);
  return mark === 'few' || mark === 'calibrated' ? null : mark;
}

/** What a range's mark says, in the same words, or null while it is grey. */
export function rangeReadWords(range: RangeRead): string | null {
  const mark = rangeMark(range);
  return mark === 'few' ? null : MARK_WORDS[mark];
}
