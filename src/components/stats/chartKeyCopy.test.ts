import { MIN_N_BAND } from '@/types';

import { ROWS_GLANCE, rowsCaption, SCATTER_GLANCE, scatterCaption } from './chartKeyCopy';

const range = (total_resolved: number) => ({ total_resolved });
const GREY_BARS =
  'Grey bars: where a perfectly calibrated dot lands 8 times in 10 with that many predictions. A dot inside its bar can’t be told apart from perfect calibration.';
const GREY_DOT = 'A grey dot has fewer than 10 answers, too few to read yet.';

// Each key names only what its chart has drawn (DESIGN_SYSTEM §7.2).
describe('the rows’ key (Insights, D96)', () => {
  const COLOURS =
    'Orange, left of your line: too sure. Blue, right of it: too cautious. Green: no clear lean, within luck or no more than 5 points off.';

  it('opens on what a row, its line and its dot are', () => {
    expect(ROWS_GLANCE).toBe(
      'Each row is one range, like 60–80%. The line marks what you said on average; the dot, how often it happened.',
    );
  });

  it('has nothing more to name on an empty record', () => {
    expect(rowsCaption([])).toBe('');
  });

  it('names the grey bars and the grey dot, and no colour, while no range has 10', () => {
    expect(rowsCaption([range(1), range(MIN_N_BAND - 1)])).toBe(`${GREY_BARS} ${GREY_DOT}`);
  });

  it('names the colours from a range’s 10th answer, and drops the grey dot once none is drawn', () => {
    expect(rowsCaption([range(MIN_N_BAND)])).toBe(`${GREY_BARS} ${COLOURS}`);
    expect(rowsCaption([range(MIN_N_BAND), range(40)])).toBe(`${GREY_BARS} ${COLOURS}`);
  });

  it('names both beside each other when both are drawn', () => {
    expect(rowsCaption([range(3), range(40)])).toBe(`${GREY_BARS} ${COLOURS} ${GREY_DOT}`);
  });

  // D96: while the rating calibrates nothing on Insights says a lean, and the
  // legend's grey dot is "what happened", not "under 10 answers".
  it('names the grey bars and no dot’s colour while the colours aren’t named, whatever is drawn', () => {
    expect(rowsCaption([], false)).toBe('');
    for (const buckets of [[range(3)], [range(MIN_N_BAND)], [range(3), range(40)]]) {
      expect(rowsCaption(buckets, false)).toBe(GREY_BARS);
    }
  });

  it('says nothing of the scatter’s dashed line, or of dots that grow', () => {
    for (const buckets of [[], [range(3)], [range(3), range(40)]]) {
      expect(`${ROWS_GLANCE} ${rowsCaption(buckets)}`).not.toMatch(
        /[Dd]ashed line|[Bb]igger dots|below the line|above it/,
      );
    }
  });
});

describe('the scatter’s key (the Warm-up and trivia)', () => {
  const COLOURS =
    'Orange, below the line: too sure. Blue, above it: too cautious. Green: no clear lean, within luck or no more than 5 points off.';
  const LINE = 'Dashed line: perfectly calibrated.';
  const SIZE = 'Bigger dots hold more answers.';

  it('keeps every sentence it had', () => {
    expect(SCATTER_GLANCE).toBe(
      'Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said.',
    );
    expect(scatterCaption([])).toBe(LINE);
    expect(scatterCaption([range(3)])).toBe(`${LINE} ${SIZE} ${GREY_BARS} ${GREY_DOT}`);
    expect(scatterCaption([range(10)])).toBe(`${LINE} ${SIZE} ${GREY_BARS} ${COLOURS}`);
    expect(scatterCaption([range(3), range(10)])).toBe(
      `${LINE} ${SIZE} ${GREY_BARS} ${COLOURS} ${GREY_DOT}`,
    );
  });
});
