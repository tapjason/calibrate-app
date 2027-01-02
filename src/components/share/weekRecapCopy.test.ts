import { weekRowDetail, weekRowSpoken } from './weekRecapCopy';

/** The no-break space that holds a number to its word. */
const nb = '\u00A0';

describe('weekRowDetail', () => {
  it('counts the week, and what was expected of it', () => {
    expect(weekRowDetail({ scored: 5, happened: 3, expected: 3.2 })).toBe(
      `5${nb}scored, 3${nb}happened. You expected about${nb}3.`,
    );
    expect(weekRowDetail({ scored: 1, happened: 1, expected: 0.7 })).toBe(`1${nb}prediction scored.`);
  });

  // The expected count was grouped and the two beside it weren't.
  it('groups counts past a thousand, on screen and aloud', () => {
    const week = { scored: 1310, happened: 1204, expected: 1179 };
    expect(weekRowDetail(week)).toBe(`1,310${nb}scored, 1,204${nb}happened. You expected about${nb}1,179.`);
    expect(weekRowSpoken(week)).toBe(`Your week. ${weekRowDetail(week)}`);
  });
});
