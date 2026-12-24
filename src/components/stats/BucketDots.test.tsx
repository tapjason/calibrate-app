import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';

import { BucketDots, countsForm, MAX_DOTS, rowCapacity, type CountsForm } from './BucketDots';
import { expectedPhrase } from './expectedPhrase';
import type { RangeLean } from './rangeLean';

const hidden = { includeHiddenElements: true } as const;
/** The counts list on an iPhone 17 (402 pt), less the page's 16 either side. */
const WIDTH = 370;
/** The screens the app is laid out for, narrowest first. */
const SCREENS = [320, 375, 402, 440];

interface Range {
  total: number;
  happened: number;
  expected: number;
  lean?: RangeLean | null;
  form?: CountsForm;
  width?: number;
}
const show = ({ lean = null, form = 'dots', width = WIDTH, ...range }: Range) =>
  render(<BucketDots {...range} lean={lean} form={form} width={width} testID="d" />);
const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);
/** The drawing's pieces, in the order they sit in the row. */
const pieces = (): string[] =>
  screen.getByTestId('d', hidden).props.children.map((c: { props: { testID?: string } }) => c.props.testID);
const dotsDrawn = () => pieces().filter((id) => id.startsWith('d-dot-')).length;

// Roadmap D98: the list is drawn one way, chosen by its fullest range, the
// same on every phone.
describe('countsForm', () => {
  /** The row itself: 8 pt dots, a 2 pt marker, 3 pt between each two. */
  const row = (dots: number) => dots * 8 + 2 + dots * 3;

  it('is dots up to the last count that fits a row on the narrowest phone, and bars from the next', () => {
    expect(MAX_DOTS).toBe(26);
    const narrowest = SCREENS[0] - 32;
    expect(row(MAX_DOTS)).toBeLessThanOrEqual(narrowest);
    expect(row(MAX_DOTS + 1)).toBeGreaterThan(narrowest);
    expect(countsForm([3, MAX_DOTS, 1])).toBe('dots');
    // One range past a row turns the whole list to bars.
    expect(countsForm([3, MAX_DOTS + 1, 1])).toBe('bar');
  });

  it.each(SCREENS)('never asks for more dots than a row holds at %i pt', (screenWidth) => {
    expect(rowCapacity(screenWidth - 32)).toBeGreaterThanOrEqual(MAX_DOTS);
    expect(row(rowCapacity(screenWidth - 32))).toBeLessThanOrEqual(screenWidth - 32);
  });
});

// Roadmap D4: a range as an icon array, with the expected count marked.
describe('BucketDots as dots', () => {
  it('draws one dot per prediction, filled ink for each that happened', () => {
    show({ total: 33, happened: 20, expected: 24 });
    expect(dotsDrawn()).toBe(33);
    expect(flat('d-dot-19').backgroundColor).toBe(colors.textPrimary);
    expect(flat('d-dot-20').backgroundColor).toBeUndefined();
    expect(flat('d-dot-20').borderColor).toBe(colors.controlBorder);
    // On one row: it never wraps.
    expect(flat('d').flexWrap).toBeUndefined();
  });

  it('puts the marker after the expected count', () => {
    show({ total: 5, happened: 2, expected: 3.5 });
    // round(3.5) = 4: after the fourth dot.
    expect(pieces().indexOf('d-marker')).toBe(4);
  });

  // 12 calls at 5% expect 0.6: the marker stood after the first dot, over
  // "your numbers expected less than 1."
  it('puts the marker before the first dot exactly where the sentence says "less than 1"', () => {
    show({ total: 12, happened: 1, expected: 0.6 });
    expect(pieces().indexOf('d-marker')).toBe(0);
    screen.unmount();
    for (let hundredths = 0; hundredths <= 300; hundredths += 5) {
      const expected = hundredths / 100;
      const none = ['none', 'less than\u00A01'].includes(expectedPhrase(expected));
      const view = show({ total: 12, happened: 1, expected });
      expect([expected, pieces().indexOf('d-marker') === 0]).toEqual([expected, none]);
      view.unmount();
    }
  });

  it('too cautious with less than 1 expected: every one that happened is past the marker', () => {
    show({ total: 12, happened: 4, expected: 0.6, lean: 'underconfident' });
    for (const i of [0, 3]) expect(flat(`d-dot-${i}`).backgroundColor).toBe(colors.underMark);
    expect(flat('d-dot-4').borderColor).toBe(colors.controlBorder);
  });

  it('too sure: colours the edge of each one expected that didn’t happen', () => {
    show({ total: 12, happened: 4, expected: 10.8, lean: 'overconfident' });
    // Ink for the four; the seven to the marker short; the last only missed.
    expect(flat('d-dot-3')).toMatchObject({ backgroundColor: colors.textPrimary });
    for (const i of [4, 10]) {
      expect(flat(`d-dot-${i}`).borderColor).toBe(colors.overMark);
      expect(flat(`d-dot-${i}`).backgroundColor).toBeUndefined();
    }
    expect(flat('d-dot-11').borderColor).toBe(colors.controlBorder);
  });

  it('too cautious: fills in colour each that happened past what was expected', () => {
    show({ total: 12, happened: 11, expected: 7.2, lean: 'underconfident' });
    expect(flat('d-dot-6').backgroundColor).toBe(colors.textPrimary);
    for (const i of [7, 10]) expect(flat(`d-dot-${i}`).backgroundColor).toBe(colors.underMark);
    expect(flat('d-dot-11').backgroundColor).toBeUndefined();
    expect(flat('d-dot-11').borderColor).toBe(colors.controlBorder);
  });

  it('colours no dot without a lean, however far apart the two are', () => {
    show({ total: 9, happened: 2, expected: 8 });
    for (let i = 0; i < 9; i++) {
      const dot = flat(`d-dot-${i}`);
      if (i < 2) expect(dot.backgroundColor).toBe(colors.textPrimary);
      else expect(dot.borderColor).toBe(colors.controlBorder);
    }
  });
});

describe('BucketDots as a bar', () => {
  it('draws the share that happened in ink on a hollow bar, with no dots', () => {
    show({ total: 61, happened: 40, expected: 53, form: 'bar' });
    expect(screen.queryByTestId('d-dot-0', hidden)).toBeNull();
    expect(flat('d-happened')).toMatchObject({ backgroundColor: colors.textPrimary, left: 0 });
    expect(flat('d-happened').width).toBeCloseTo((WIDTH * 40) / 61);
    expect(screen.queryByTestId('d-gap', hidden)).toBeNull();
  });

  it('too sure: colours from what happened to what was expected', () => {
    show({ total: 61, happened: 40, expected: 53, lean: 'overconfident', form: 'bar' });
    const gap = flat('d-gap');
    expect(gap.backgroundColor).toBe(colors.overMark);
    // A point under the ink, so no seam shows.
    expect(gap.left).toBeCloseTo((WIDTH * 40) / 61 - 1);
    expect((gap.left as number) + (gap.width as number)).toBeCloseTo((WIDTH * 53) / 61);
    expect(flat('d-happened').width).toBeCloseTo((WIDTH * 40) / 61);
  });

  it('too cautious: ink to what was expected, and colour for the rest that happened', () => {
    show({ total: 40, happened: 36, expected: 28, lean: 'underconfident', form: 'bar' });
    const gap = flat('d-gap');
    expect(gap.backgroundColor).toBe(colors.underMark);
    expect(flat('d-happened').width).toBeCloseTo((WIDTH * 28) / 40);
    expect((gap.left as number) + (gap.width as number)).toBeCloseTo((WIDTH * 36) / 40);
  });

  it('cuts the bar a point either side of the expected marker', () => {
    show({ total: 60, happened: 40, expected: 30, form: 'bar' });
    const cut = flat('d-cut');
    expect(cut.backgroundColor).toBe(colors.canvas);
    expect(cut.paddingHorizontal).toBe(1);
    expect(flat('d-marker')).toMatchObject({ backgroundColor: colors.textSecondary, width: 2 });
    // The marker itself stays centred on the expected share.
    expect((cut.left as number) + 1 + 1).toBeCloseTo((WIDTH * 30) / 60);
  });
});

describe('BucketDots, either way', () => {
  it.each(['dots', 'bar'] as const)('draws nothing until the list is measured, at the height it keeps, as %s', (form) => {
    const view = show({ total: 6, happened: 2, expected: 5, form, width: 0 });
    expect(screen.queryByTestId('d', hidden)).toBeNull();
    const height = flat('d-slot').minHeight as number;
    view.rerender(
      <BucketDots total={6} happened={2} expected={5} lean={null} form={form} width={WIDTH} testID="d" />,
    );
    expect(screen.getByTestId('d', hidden)).toBeTruthy();
    // Its tallest piece in both.
    expect(flat('d-marker').height).toBe(height);
    expect(flat('d-slot').minHeight).toBe(height);
  });

  it.each(['dots', 'bar'] as const)('is hidden from screen readers as %s', (form) => {
    show({ total: 3, happened: 1, expected: 2, form });
    expect(screen.queryByTestId('d')).toBeNull();
    expect(screen.getByTestId('d', hidden)).toBeTruthy();
  });
});
