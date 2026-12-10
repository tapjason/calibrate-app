// The tabs' title bars at the largest text sizes (owner's note #43; the
// simulator passes of 2026-11-22 and 11-25): at AX5 "Today" grew to about
// 60pt in a bar 44pt tall and lost its bottom half under the hairline. The
// real app/(tabs)/_layout.tsx and You's stack, with stand-in pages: every
// tab's title is capped at 1.6× text size, and Today's "+" keeps its 44pt
// target. Web has no Dynamic Type, so the cap is checked here, as a prop.

// First, so the mock below is the one cached before expo-router's testing
// library registers its own (as youStack.test.tsx does).
import 'react-native-reanimated';
import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { DISPLAY_MAX_SCALE } from '@/constants/theme';

import TabsLayout from '../../../app/(tabs)/_layout';
import YouLayout, { unstable_settings } from '../../../app/(tabs)/you/_layout';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: () => true,
}));

// AX5, the largest accessibility size: iOS hands React Native 3.571×.
const AX5 = 3.571;
const mockWindow = { width: 402, height: 874, scale: 3, fontScale: AX5 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

const page = (name: string) =>
  function StandIn() {
    return <Text testID={`page-${name}`}>{name}</Text>;
  };

const routes = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': page('today'),
  '(tabs)/insights': page('insights'),
  '(tabs)/history': page('history'),
  '(tabs)/you/_layout': { default: YouLayout, unstable_settings },
  '(tabs)/you/index': page('you'),
  '(tabs)/you/notifications': page('notifications'),
  '(tabs)/you/appearance': page('appearance'),
  '(tabs)/you/privacy': page('privacy'),
  '(tabs)/you/help': page('help'),
  '(tabs)/you/advanced': page('advanced'),
  '(tabs)/you/plus': page('plus'),
  '(tabs)/you/categories/index': page('categories'),
  '(tabs)/you/categories/[id]': page('category'),
  '(tabs)/you/categories/new': page('new-category'),
};

/** The bar's title: the one heading among the texts that read `name` (the tab bar's label is the other). */
function barTitle(name: string) {
  const titles = screen.getAllByText(name).filter((t) => t.props.role === 'heading');
  expect(titles).toHaveLength(1);
  return titles[0];
}

describe('the tabs’ title bars at the largest text size', () => {
  it.each([
    ['/', 'Today'],
    ['/insights', 'Insights'],
    ['/history', 'History'],
  ])('caps the title at %s, "%s", at 1.6× text size, on one line', (url, name) => {
    renderRouter(routes, { initialUrl: url });
    const title = barTitle(name);
    expect(title.props.maxFontSizeMultiplier).toBe(DISPLAY_MAX_SCALE);
    expect(title.props.numberOfLines).toBe(1);
    // The face and weight it had: the cap changes nothing at the default size.
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontWeight: '600' });
  });

  it('caps You’s title and a pushed page’s the same way', () => {
    renderRouter(routes, { initialUrl: '/you' });
    expect(barTitle('You').props.maxFontSizeMultiplier).toBe(DISPLAY_MAX_SCALE);
    act(() => router.push('/you/notifications' as never));
    expect(barTitle('Notifications').props.maxFontSizeMultiplier).toBe(DISPLAY_MAX_SCALE);
  });

  // At 1.6× the 17pt title is 27pt, about 33pt with Instrument Sans's 1.22
  // line: inside the bar's 44pt, less the 5pt the Dynamic Island takes.
  it('leaves the capped title room inside the bar', () => {
    const line = 17 * DISPLAY_MAX_SCALE * 1.22;
    expect(line).toBeLessThan(44 - 6);
  });

  it('keeps Today’s "+" a 44pt target that text size doesn’t grow', () => {
    renderRouter(routes, { initialUrl: '/' });
    const plus = screen.getByTestId('log-button');
    const box = StyleSheet.flatten(
      typeof plus.props.style === 'function' ? plus.props.style({ pressed: false }) : plus.props.style,
    );
    expect(box.width).toBe(32);
    expect(box.height).toBe(32);
    const slop = plus.props.hitSlop;
    const reach = typeof slop === 'number' ? slop : slop.left;
    expect(box.width + 2 * reach).toBeGreaterThanOrEqual(44);
    expect(plus.props.accessibilityLabel).toBe('Log a prediction');
  });
});
