import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';

import { BucketDots, countsForm, rowCapacity } from './BucketDots';

const hidden = { includeHiddenElements: true } as const;

// Roadmap D4: a range as an icon array, with the expected count marked.
describe('BucketDots', () => {
  it('draws a dot per prediction, filled for each that happened', () => {
    render(<BucketDots total={5} happened={2} expected={3.5} testID="d" />);
    const fill = (i: number) =>
      StyleSheet.flatten(screen.getByTestId(`d-dot-${i}`, hidden).props.style).backgroundColor;
    expect(fill(0)).toBeDefined();
    expect(fill(1)).toBeDefined();
    expect(fill(2)).toBeUndefined();
    expect(screen.queryByTestId('d-dot-5', hidden)).toBeNull();
  });

  it('puts the marker after the expected count', () => {
    render(<BucketDots total={5} happened={2} expected={3.5} testID="d" />);
    const grid = screen.getByTestId('d', hidden);
    const ids = grid.props.children.map((c: { props: { testID?: string } }) => c.props.testID);
    // round(3.5) = 4: after the fourth dot.
    expect(ids.indexOf('d-marker')).toBe(4);
  });

  it('lets each dot stand for several when there are many', () => {
    render(<BucketDots total={120} happened={70} expected={80} testID="d" />);
    expect(screen.queryByTestId('d-dot-59', hidden)).toBeTruthy();
    expect(screen.queryByTestId('d-dot-60', hidden)).toBeNull();
    expect(screen.getByText('Each dot is 2 predictions.', hidden)).toBeTruthy();
  });

  it('is hidden from screen readers', () => {
    render(<BucketDots total={3} happened={1} expected={2} testID="d" />);
    expect(screen.queryByTestId('d')).toBeNull();
  });
});

// PROTOTYPE (`proto.counts`), removed with the variants.
describe('BucketDots, the prototype drawings', () => {
  const world = globalThis as { localStorage?: unknown };
  const before = world.localStorage;
  const ask = (variant: string) => {
    world.localStorage = { getItem: (k: string) => (k === 'proto.counts' ? variant : null) };
  };
  afterEach(() => {
    world.localStorage = before;
  });
  const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id, hidden).props.style);
  const measure = (width: number) =>
    fireEvent(screen.getByTestId('d-slot', hidden), 'layout', { nativeEvent: { layout: { width } } });
  const WIDTH = 370;

  it('picks one drawing for the list: dots while every range fits a row, bars once one does not', () => {
    const fits = rowCapacity(WIDTH);
    expect(countsForm([3, fits], WIDTH)).toBe('dots');
    expect(countsForm([3, fits + 1], WIDTH)).toBe('bar');
    expect(countsForm([3, fits], 0)).toBeNull();
  });

  it('n: draws the list’s choice, and nothing until the list is measured', () => {
    ask('n');
    const view = render(<BucketDots total={6} happened={2} expected={5} lean="overconfident" testID="d" />);
    expect(screen.queryByTestId('d', hidden)).toBeNull();

    view.rerender(
      <BucketDots total={6} happened={2} expected={5} lean="overconfident" form="dots" rowWidth={WIDTH} testID="d" />,
    );
    expect(screen.getByTestId('d-dot-5', hidden)).toBeTruthy();
    expect(flat('d-dot-4').borderColor).toBe(colors.overMark);
    expect(flat('d-dot-5').borderColor).toBe(colors.controlBorder);

    // Six would fit a row; the list has one that doesn't.
    view.rerender(
      <BucketDots total={6} happened={2} expected={5} lean="overconfident" form="bar" rowWidth={WIDTH} testID="d" />,
    );
    expect(screen.queryByTestId('d-dot-0', hidden)).toBeNull();
    expect(flat('d-happened').width).toBeCloseTo((WIDTH * 2) / 6);
    expect(flat('d-gap').backgroundColor).toBe(colors.overMark);
  });

  it('n and z: cuts the bar a point either side of the expected marker', () => {
    // An under lean's expected count sits on or past the ink; with none, on it.
    const bar = () => {
      const cut = flat('d-cut');
      expect(cut.backgroundColor).toBe(colors.canvas);
      expect(cut.paddingHorizontal).toBe(1);
      expect(flat('d-marker')).toMatchObject({ backgroundColor: colors.textSecondary, width: 2 });
      // The marker itself stays centred on the expected share.
      expect((cut.left as number) + 1 + 1).toBeCloseTo((WIDTH * 30) / 60);
    };
    ask('n');
    const view = render(
      <BucketDots total={60} happened={40} expected={30} form="bar" rowWidth={WIDTH} testID="d" />,
    );
    bar();
    view.unmount();

    ask('z');
    render(<BucketDots total={60} happened={40} expected={30} testID="d" />);
    measure(WIDTH);
    bar();
  });

  it('y and z: still decide a range at a time', () => {
    ask('y');
    const view = render(<BucketDots total={60} happened={40} expected={30} testID="d" />);
    measure(WIDTH);
    expect(screen.getByText('Each dot is 2 predictions.', hidden)).toBeTruthy();
    view.unmount();

    ask('z');
    render(<BucketDots total={6} happened={4} expected={3} testID="d" />);
    measure(WIDTH);
    expect(screen.getByTestId('d-dot-5', hidden)).toBeTruthy();
  });
});
