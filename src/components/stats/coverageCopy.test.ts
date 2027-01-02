import { lowRangeNote, TAP_RANGE_HINT } from './coverageCopy';

const answers = (low: number, total_resolved = 3) => ({ low, total_resolved });

describe('lowRangeNote', () => {
  const NOTE =
    'No scored answers under 40% yet, so your rating doesn’t cover things you thought were unlikely.';

  it('says what the rating leaves out while nothing under 40% has been answered', () => {
    expect(lowRangeNote([answers(80)])).toBe(NOTE);
    expect(lowRangeNote([answers(40), answers(60), answers(80)])).toBe(NOTE);
  });

  it('is gone from the first answer under 40%, in either low range', () => {
    expect(lowRangeNote([answers(0, 1), answers(80)])).toBeNull();
    expect(lowRangeNote([answers(20, 1), answers(80)])).toBeNull();
  });

  it('says nothing on an empty record', () => {
    expect(lowRangeNote([])).toBeNull();
    expect(lowRangeNote([answers(80, 0)])).toBeNull();
  });
});

describe('TAP_RANGE_HINT', () => {
  it('keeps the range chips’ words', () => {
    expect(TAP_RANGE_HINT).toBe('Tap a range to see the predictions behind it.');
  });
});
