import { chanceRange } from '@/engine/chance';
import { MIN_N_BAND } from '@/types';

import { ROWS_GLANCE, rowsCaption, SCATTER_GLANCE, scatterCaption } from './chartKeyCopy';

const range = (total_resolved: number) => ({ total_resolved });
const GREY_BARS =
  'Grey bars: where a perfectly calibrated dot lands at least 8 times in 10 with that many predictions. A dot inside its bar can’t be told apart from perfect calibration.';
const GREY_DOT = 'A grey dot has fewer than 10 answers, too few to read yet.';

// Each key names only what its chart has drawn (DESIGN_SYSTEM §7.2).
describe('the rows’ key (Insights, D96)', () => {
  /** A range whose dot is of each kind; the engine leans the grey one too. */
  const DOT = {
    green: { total_resolved: 40, direction: 'calibrated' },
    orange: { total_resolved: MIN_N_BAND, direction: 'overconfident' },
    blue: { total_resolved: 40, direction: 'underconfident' },
    grey: { total_resolved: MIN_N_BAND - 1, direction: 'overconfident' },
  } as const;
  const CLAUSE = {
    green: 'Green: no clear lean, within luck or no more than 5 points off.',
    orange: 'Orange, left of your line: too sure.',
    blue: 'Blue, right of it: too cautious.',
    grey: GREY_DOT,
  };
  /** Blue with no orange before it, whose line "it" would be. */
  const BLUE_ALONE = 'Blue, right of your line: too cautious.';
  type Dot = keyof typeof DOT;
  /** The legend's order. */
  const ORDER: Dot[] = ['green', 'orange', 'blue', 'grey'];

  it('opens on what a row, its line and its dot are', () => {
    expect(ROWS_GLANCE).toBe(
      'Each row is one range, like 60–80%. The line marks what you said on average; the dot, how often it happened.',
    );
  });

  it('has nothing more to name on an empty record', () => {
    expect(rowsCaption([])).toBe('');
  });

  // The review of 2026-12-24: from one range's 10th answer it named orange,
  // blue and green, whichever were drawn; the legend names only those (D99).
  const COMBINATIONS = Array.from({ length: 15 }, (_, i) => ORDER.filter((_dot, bit) => (i + 1) & (1 << bit)));
  it.each(COMBINATIONS.map((dots) => [dots.join(', '), dots] as const))(
    'names the dots in the rows and no other, in the legend’s order: %s',
    (_name, dots) => {
      // Given in another order, and one of them twice.
      const buckets = [...dots, dots[0]].reverse().map((dot) => DOT[dot]);
      const clause = (dot: Dot) => (dot === 'blue' && !dots.includes('orange') ? BLUE_ALONE : CLAUSE[dot]);
      expect(rowsCaption(buckets)).toBe([GREY_BARS, ...dots.map(clause)].join(' '));
    },
  );

  // "Blue, right of it" with green alone before it: right of what?
  it('names the line in blue’s clause unless orange’s just did', () => {
    expect(rowsCaption([DOT.blue])).toBe(`${GREY_BARS} Blue, right of your line: too cautious.`);
    expect(rowsCaption([DOT.blue, DOT.green])).toMatch(/points off\. Blue, right of your line: too cautious\.$/);
    expect(rowsCaption([DOT.blue, DOT.orange])).toBe(
      `${GREY_BARS} Orange, left of your line: too sure. Blue, right of it: too cautious.`,
    );
  });

  // D96: while the rating calibrates nothing on Insights says a lean, and the
  // legend's grey dot is "what happened", not "under 10 answers".
  it('names the grey bars and no dot’s colour while the colours aren’t named, whatever is drawn', () => {
    expect(rowsCaption([], false)).toBe('');
    for (const dots of COMBINATIONS) {
      expect(rowsCaption(dots.map((dot) => DOT[dot]), false)).toBe(GREY_BARS);
    }
  });

  it('says nothing of the scatter’s dashed line, or of dots that grow', () => {
    for (const buckets of [[], [DOT.grey], ORDER.map((dot) => DOT[dot])]) {
      expect(`${ROWS_GLANCE} ${rowsCaption(buckets)}`).not.toMatch(
        /[Dd]ashed line|[Bb]igger dots|below the line|above it/,
      );
    }
  });
});

// Both keys and the spoken chart say "at least 8 times in 10": the bar ends on
// whole answers, so it holds 80% of the outcomes or more, never less.
it('is right that a perfectly calibrated dot lands in its bar at least 8 times in 10', () => {
  let least = 1;
  for (const n of [1, 2, 5, 10, 11, 25, 60, 120]) {
    for (let percent = 1; percent < 100; percent += 1) {
      const p = percent / 100;
      const { low, high } = chanceRange(n, p);
      let outcome = (1 - p) ** n;
      let inside = 0;
      for (let k = 0; k <= n; k += 1) {
        if (k >= Math.round(low * n) && k <= Math.round(high * n)) inside += outcome;
        outcome *= ((n - k) / (k + 1)) * (p / (1 - p));
      }
      least = Math.min(least, inside);
    }
  }
  expect(least).toBeGreaterThanOrEqual(0.8);
  // And no more than "at least": it comes that close.
  expect(least).toBeLessThan(0.81);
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
