import { act, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { getAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { FOLD_TURN_MS, FoldChevron } from '@/components/ui/FoldChevron';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    useReducedMotion: jest.fn(() => false),
  };
});

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(useReducedMotion).mockReturnValue(false);
});
afterEach(() => jest.useRealTimers());

const HIDDEN = { includeHiddenElements: true } as const;

/** Degrees round from pointing down. */
const turned = () => {
  const { transform } = getAnimatedStyle(screen.getByTestId('chev-turn')) as {
    transform: { rotate: string }[];
  };
  return parseFloat(transform[0].rotate);
};
const later = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });
const glyphs = () =>
  screen
    .getByTestId('chev-turn')
    .findAll((n: { props: { name?: { ios?: string } } }) => !!n.props.name?.ios)
    .map((n: { props: { name: { ios: string } } }) => n.props.name.ios);

// D97: one down chevron that turns half way round, both ways.
describe('FoldChevron', () => {
  it('turns up as the fold opens, and down again as it closes, over 200 ms', () => {
    const view = render(<FoldChevron expanded={false} testID="chev" />);
    expect(turned()).toBe(0);

    view.rerender(<FoldChevron expanded testID="chev" />);
    later(FOLD_TURN_MS / 2);
    // Ease-out: more than half way round by half time.
    expect(turned()).toBeGreaterThan(90);
    expect(turned()).toBeLessThan(180);
    later(FOLD_TURN_MS / 2 + 34);
    expect(turned()).toBe(180);

    view.rerender(<FoldChevron expanded={false} testID="chev" />);
    later(FOLD_TURN_MS / 2);
    expect(turned()).toBeGreaterThan(0);
    expect(turned()).toBeLessThan(90);
    later(FOLD_TURN_MS / 2 + 34);
    expect(turned()).toBe(0);
    expect(FOLD_TURN_MS).toBe(200);
  });

  it('is the one down chevron in both states', () => {
    const view = render(<FoldChevron expanded={false} testID="chev" />);
    const closed = glyphs();
    expect(new Set(closed)).toEqual(new Set(['chevron.down']));
    view.rerender(<FoldChevron expanded testID="chev" />);
    expect(glyphs()).toEqual(closed);
  });

  it('starts turned where the fold is first drawn open', () => {
    render(<FoldChevron expanded testID="chev" />);
    expect(turned()).toBe(180);
  });

  it('changes at once, with no turn, under Reduce Motion', () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const rotate = () =>
      StyleSheet.flatten(screen.getByTestId('chev-turn').props.style).transform;
    const view = render(<FoldChevron expanded={false} testID="chev" />);
    expect(rotate()).toEqual([{ rotate: '0deg' }]);
    view.rerender(<FoldChevron expanded testID="chev" />);
    expect(rotate()).toEqual([{ rotate: '180deg' }]);
    view.rerender(<FoldChevron expanded={false} testID="chev" />);
    expect(rotate()).toEqual([{ rotate: '0deg' }]);
  });

  it('keeps its testID, and stays hidden from VoiceOver in both states', () => {
    const view = render(<FoldChevron expanded={false} testID="chev" />);
    expect(screen.queryByTestId('chev')).toBeNull();
    expect(screen.getAllByTestId('chev', HIDDEN).length).toBeGreaterThan(0);
    view.rerender(<FoldChevron expanded testID="chev" />);
    expect(screen.queryByTestId('chev')).toBeNull();
    expect(screen.getAllByTestId('chev', HIDDEN).length).toBeGreaterThan(0);
  });
});
