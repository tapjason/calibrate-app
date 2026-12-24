import { act, render, screen } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { getAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { FOLD_FADE_MS, FoldBody } from '@/components/ui/FoldBody';
import { space } from '@/constants/theme';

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

const later = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

const fold = (expanded: boolean) => (
  <FoldBody expanded={expanded}>
    <Text testID="held">Held</Text>
  </FoldBody>
);
/** The fold's own view, the outermost of what it draws. */
const body = () => screen.root;
const opacity = () => getAnimatedStyle(body()).opacity;

// D97: what a fold holds fades in where it stands, and goes at once.
describe('FoldBody', () => {
  it('holds nothing while closed', () => {
    render(fold(false));
    expect(screen.toJSON()).toBeNull();
  });

  it('shows all of it at once when it opens, and fades it in over 180 ms', () => {
    const view = render(fold(false));
    view.rerender(fold(true));
    expect(screen.getByTestId('held')).toBeTruthy();
    expect(opacity()).toBe(0);
    later(FOLD_FADE_MS / 2);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    later(FOLD_FADE_MS / 2 + 34);
    expect(opacity()).toBe(1);
    expect(FOLD_FADE_MS).toBe(180);
  });

  it('drops all of it at once when it closes, even mid-fade, and fades again next time', () => {
    const view = render(fold(false));
    view.rerender(fold(true));
    later(60);
    view.rerender(fold(false));
    expect(screen.queryByTestId('held')).toBeNull();
    expect(screen.toJSON()).toBeNull();

    view.rerender(fold(true));
    expect(screen.getByTestId('held')).toBeTruthy();
    expect(opacity()).toBe(0);
    later(FOLD_FADE_MS + 34);
    expect(opacity()).toBe(1);
  });

  it('is shown as it is when it is first drawn open, and fades from its next opening on', () => {
    const view = render(fold(true));
    expect(opacity()).toBe(1);
    view.rerender(fold(false));
    view.rerender(fold(true));
    expect(opacity()).toBe(0);
  });

  it('never fades under Reduce Motion', () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const view = render(fold(false));
    view.rerender(fold(true));
    expect(screen.getByTestId('held')).toBeTruthy();
    expect(opacity()).toBe(1);
    view.rerender(fold(false));
    expect(screen.queryByTestId('held')).toBeNull();
  });

  // Insights' record: a fold while the rating calibrates, the page's own once
  // it unlocks, with nobody opening it.
  it('draws what nothing folds as the container’s own: no view, no fade, open or not', () => {
    const page = (folds: boolean, expanded: boolean) => (
      <FoldBody folds={folds} expanded={expanded}>
        <Text testID="held">Held</Text>
      </FoldBody>
    );
    const view = render(page(true, false));
    expect(screen.toJSON()).toBeNull();
    for (const expanded of [false, true]) {
      view.rerender(page(false, expanded));
      // The outermost thing drawn is the text itself.
      expect(body().props.testID).toBe('held');
    }
    view.rerender(page(true, false));
    expect(screen.toJSON()).toBeNull();
    view.rerender(page(true, true));
    expect(opacity()).toBe(0);
  });

  // `lastLineSlack`: a clipped or measured box could leave a line undrawn.
  it('carries an opacity and the caller’s gap, and nothing that lays out or clips', () => {
    const view = render(fold(false));
    view.rerender(fold(true));
    expect(Object.keys(StyleSheet.flatten(body().props.style))).toEqual(['opacity']);

    view.rerender(
      <FoldBody expanded style={{ gap: space.xs }}>
        <Text testID="held">Held</Text>
      </FoldBody>,
    );
    expect(StyleSheet.flatten(body().props.style).gap).toBe(space.xs);
  });
});
