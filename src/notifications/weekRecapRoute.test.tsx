// A tap on the weekly digest through the real router (1.3.0 code review):
// the scheduler's own navigator opens Share on "This week" as Today's "Your
// week" row does (openWeekCard), never by moving a sheet. Share in front takes
// the tab, one sheet; Share under the paywall gets a second sheet above it,
// nothing reordered; from Today, the one sheet. Share is declared as
// app/_layout.tsx declares it (SHARE_SHEET, read here by the test only), with
// a stand-in page that prints its tab and counts the params objects it was
// given (the real Share re-reads its tab on each, weekCardRoutes.test.tsx).

// First, so expo-router's testing library finds it cached (as
// weekCardRoutes.test.tsx does).
import 'react-native-reanimated';
import { useRoute } from '@react-navigation/native';
import { Text } from 'react-native';
import { router, Stack, Tabs } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { SHARE_SHEET } from '@/components/share/shareSheet';

import { WEEK_RECAP_PATH } from './digestData';
import { defaultNavigator } from './scheduler';

function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="share/index" {...SHARE_SHEET} />
      <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}

function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
    </Tabs>
  );
}

/** Each params object a Share screen was handed, in order, per screen (what Share's re-read keys on). */
const seenParams = new Map<string, unknown[]>();

function Share() {
  const route = useRoute();
  const seen = seenParams.get(route.key) ?? [];
  if (seen.length === 0 || seen[seen.length - 1] !== route.params) {
    seenParams.set(route.key, [...seen, route.params]);
  }
  const tab = (route.params as { tab?: string } | undefined)?.tab;
  return <Text testID="share-tab">{tab ?? 'card'}</Text>;
}

const page = (name: string) =>
  function StandIn() {
    return <Text testID={`page-${name}`}>{name}</Text>;
  };

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': page('today'),
  'share/index': Share,
  paywall: page('paywall'),
};

type View = ReturnType<typeof renderRouter>;

/** The app's root stack (under expo-router's own `__root` route): name and tab. */
const stack = (view: View) =>
  ((view.getRouterState()?.routes[0]?.state?.routes ?? []) as {
    name: string;
    params?: { tab?: string };
  }[]).map((r) => (r.name === 'share/index' ? `share:${r.params?.tab ?? 'card'}` : r.name));

/** The digest's tap, as the scheduler routes it (routeToResolve → navigator.push). */
const tapDigest = () => act(() => defaultNavigator().push(WEEK_RECAP_PATH));

beforeEach(() => {
  seenParams.clear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a tap on the weekly digest never stacks or moves a Share sheet', () => {
  it('from Today, the one sheet, on "This week"', () => {
    const view = renderRouter(routes, { initialUrl: '/' });
    tapDigest();
    expect(stack(view)).toEqual(['(tabs)', 'share:week']);
    expect(screen.getByTestId('share-tab').props.children).toBe('week');
  });

  it('with Share in front, that sheet takes the tab, every time', () => {
    const view = renderRouter(routes, { initialUrl: '/' });
    act(() => router.push('/share' as never));
    expect(stack(view)).toEqual(['(tabs)', 'share:card']);
    tapDigest();
    expect(stack(view)).toEqual(['(tabs)', 'share:week']);
    expect(screen.getAllByTestId('share-tab')).toHaveLength(1);
    expect(screen.getByTestId('share-tab').props.children).toBe('week');
    // A second digest's tap: still one sheet, handed new params, so the real
    // Share opens on "This week" again even after a move to the card.
    tapDigest();
    expect(stack(view)).toEqual(['(tabs)', 'share:week']);
    const [seen] = [...seenParams.values()];
    expect(seenParams.size).toBe(1);
    expect(seen).toHaveLength(3);
    // One close and it's Today.
    act(() => router.back());
    expect(stack(view)).toEqual(['(tabs)']);
  });

  it('with Share under the paywall, a second sheet above it, and nothing reordered', () => {
    const view = renderRouter(routes, { initialUrl: '/' });
    act(() => router.push('/share' as never));
    act(() => router.push('/paywall' as never));
    tapDigest();
    expect(stack(view)).toEqual(['(tabs)', 'share:card', 'paywall', 'share:week']);
    act(() => router.back());
    expect(stack(view)).toEqual(['(tabs)', 'share:card', 'paywall']);
  });
});
