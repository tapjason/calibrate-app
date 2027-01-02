// Presentation helper: the words in "How to read this chart", for the
// scatter (the Warm-up's and trivia's chart) and for the rows (Insights',
// roadmap D96). Side by side, so a sentence both keys share is one string, and
// each key names only what its chart has drawn (DESIGN_SYSTEM §7.2).

import { MIN_N_BAND, type BucketStat } from '@/types';

import { marksDrawn, type RangeMark } from './rangeLean';

type Answers = Pick<BucketStat, 'total_resolved'>;

const has10 = (b: Answers) => b.total_resolved >= MIN_N_BAND;

/**
 * What the grey shape is, over both charts (roadmap D4). "At least": whole
 * answers rarely come to 80% exactly, and the bar is never less (`chanceRange`).
 */
const GREY_BARS =
  'Grey bars: where a perfectly calibrated dot lands at least 8 times in 10 with that many predictions. A dot inside its bar can’t be told apart from perfect calibration.';
/**
 * Only when one is drawn (roadmap D58): nothing else says why a dot is grey.
 * Log's track record and the card's label use the same words.
 */
const GREY_DOT = 'A grey dot has fewer than 10 answers, too few to read yet.';
/** "No more than 5": a gap of exactly 5 points is calibrated (`classifyDirection`). */
const GREEN = 'Green: no clear lean, within luck or no more than 5 points off.';

/**
 * What a dot is (owner's note #4: the dots didn't make sense at a glance).
 * Under the scatter, in view without opening its key.
 */
export const SCATTER_GLANCE =
  'Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said.';

/** The scatter's key. The empty chart has only its line (roadmap step 68). */
export function scatterCaption(buckets: readonly Answers[]): string {
  const drawn = buckets.length > 0;
  return said(
    'Dashed line: perfectly calibrated.',
    // What a dot's size means (owner's note #4: the n labels went).
    drawn && 'Bigger dots hold more answers.',
    drawn && GREY_BARS,
    // What the colours mean (D62). Position and the zone words carry it too.
    buckets.some(has10) && `Orange, below the line: too sure. Blue, above it: too cautious. ${GREEN}`,
    buckets.some((b) => !has10(b)) && GREY_DOT,
  );
}

/** The rows' key, its first line: the mark for what was said, and the dot. */
export const ROWS_GLANCE =
  'Each row is one range, like 60–80%. The line marks what you said on average; the dot, how often it happened.';

/**
 * What each of the rows' dots says. Position and a leaning row's words carry
 * it too. Blue's "it" is the line in orange's clause, which stands just before
 * it, so with no orange dot drawn blue names the line itself.
 */
function rowDot(mark: RangeMark, drawn: readonly RangeMark[]): string {
  switch (mark) {
    case 'calibrated':
      return GREEN;
    case 'overconfident':
      return 'Orange, left of your line: too sure.';
    case 'underconfident':
      return `Blue, right of ${drawn.includes('overconfident') ? 'it' : 'your line'}: too cautious.`;
    case 'few':
      return GREY_DOT;
  }
}

/**
 * The rest of the rows' key, or '' while no range has an answer. The dots'
 * colours are the ones in the rows, in the legend's order (D99), and only
 * once the legend names them (`namesColours`): while the rating calibrates
 * nothing on Insights says a lean (D96), and the legend's own grey dot means
 * "what happened", not "under 10 answers".
 */
export function rowsCaption(
  buckets: readonly Pick<BucketStat, 'direction' | 'total_resolved'>[],
  namesColours = true,
): string {
  const marks = namesColours ? marksDrawn(buckets) : [];
  return said(buckets.length > 0 && GREY_BARS, ...marks.map((mark) => rowDot(mark, marks)));
}

function said(...sentences: (string | false)[]): string {
  return sentences.filter(Boolean).join(' ');
}
