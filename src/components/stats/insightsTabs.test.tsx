// D85 through real navigation (the code review of 1.2.0, rounds 1 and 2): the
// calibrating fold on Insights, "See what’s here so far", is closed on every
// visit, and a visit means choosing the tab. The tab stays mounted, so the
// fold closes when another tab is chosen; a sheet opened over Insights (Share,
// How scoring works) is not a new visit, and the fold stays as the person left
// it. The real app/(tabs)/insights.tsx and CalibrationView under a root stack
// with a formSheet and two real tabs; only the Plus panels stand in.

// First, so the mock below is the one cached before expo-router's testing
// library registers its own (as youStack.test.tsx does).
import 'react-native-reanimated';
import { Text } from 'react-native';
import { router, Stack, Tabs } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { usePredictionStore } from '@/store/predictionStore';
import { useStatsStore } from '@/store/statsStore';
import type { CalibrationResult, UserStat } from '@/types';

import InsightsScreen from '../../../app/(tabs)/insights';

import { INSIGHTS_SO_FAR_PATH } from './insightsRoute';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  // The folds draw with its default export (D97), which a bare spread loses.
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => true };
});
jest.mock('@/components/stats/PlusTeaser', () => {
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  return { PlusTeaser: () => <T testID="plus-teaser">plus</T> };
});
jest.mock('@/components/stats/CoachPanel', () => {
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  return { CoachPanel: () => <T testID="coach-panel">coach</T> };
});
jest.mock('@/components/stats/TrendsPanel', () => {
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  return { TrendsPanel: () => <T testID="trends-panel">trends</T> };
});

function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      {/* As app/_layout.tsx presents Share and How scoring works. */}
      <Stack.Screen name="scoring" options={{ presentation: 'formSheet' }} />
    </Stack>
  );
}

function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
      <Tabs.Screen name="today" options={{ title: 'Today' }} />
    </Tabs>
  );
}

const page = (name: string) =>
  function StandIn() {
    return <Text testID={`page-${name}`}>{name}</Text>;
  };

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/insights': InsightsScreen,
  '(tabs)/today': page('today'),
  scoring: page('scoring'),
};

/** One scored answer: the rating calibrates, and the fold offers itself. */
const ONE_SCORED: CalibrationResult = {
  rating: 70,
  buckets: [
    {
      low: 60,
      high: 80,
      total_resolved: 1,
      resolved_yes: 1,
      stated_confidence_mean: 70,
      actual_rate: 1,
      bucket_error: 0.3,
      direction: 'calibrated',
      chance_low: 0,
      chance_high: 1,
      expected_yes: 0.7,
    },
  ],
};
const calibrating: UserStat = {
  user_id: 'u1',
  calibration_rating: 70,
  total_predictions: 1,
  total_resolved: 1,
  current_streak: 0,
  rating_is_provisional: true,
};

const fold = () => screen.getByTestId('insights-early-toggle');

beforeEach(() => {
  usePredictionStore.setState({ pending: [], resolved: [] });
  useStatsStore.setState({ userStat: calibrating, categoryStats: [], calibration: ONE_SCORED });
});

afterEach(() => {
  useStatsStore.setState({ userStat: null, calibration: { rating: 0, buckets: [] } });
});

/** Insights, with its fold opened. */
function openInsights() {
  renderRouter(routes, { initialUrl: '/insights' });
  expect(fold()).toHaveTextContent('See what’s here so far');
  fireEvent.press(fold());
  expect(fold()).toHaveTextContent('Hide what’s here so far');
  expect(screen.getByTestId('chart-takeaway')).toBeTruthy();
}

describe('the calibrating fold on Insights (D85)', () => {
  it('stays open behind a sheet opened over Insights, and on coming back from it', () => {
    openInsights();
    act(() => router.push('/scoring' as never));
    expect(screen.getByTestId('page-scoring')).toBeTruthy();
    // Still open behind the sheet, so the person's place holds. Hidden from
    // VoiceOver there, as a screen under a sheet is.
    expect(
      screen.getByTestId('insights-early-toggle', { includeHiddenElements: true }),
    ).toHaveTextContent('Hide what’s here so far');
    act(() => router.back());
    expect(screen.queryByTestId('page-scoring')).toBeNull();
    expect(fold()).toHaveTextContent('Hide what’s here so far');
    expect(fold().props.accessibilityState).toEqual({ expanded: true });
    expect(screen.getByTestId('chart-takeaway')).toBeTruthy();
  });

  it('is closed after going to another tab and back', () => {
    openInsights();
    fireEvent.press(screen.getByLabelText('Today, tab, 2 of 2'));
    expect(screen.getByTestId('page-today')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Insights, tab, 1 of 2'));
    expect(fold()).toHaveTextContent('See what’s here so far');
    expect(fold().props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByTestId('chart-takeaway')).toBeNull();
  });
});

// 1.3.0 B1: Today's own line ("So far: …", the first look) opens Insights
// with the fold already open: the same deliberate tap, one screen earlier.
// D85 holds: the request is used once, so a visit from the tab bar opens
// closed, and a sheet over Insights still leaves the fold as it is.
describe('the fold opened from Today’s own line (1.3.0 B1)', () => {
  const fromToday = () => act(() => router.navigate(INSIGHTS_SO_FAR_PATH as never));

  it('opens Insights with the fold open, and drops the request once used', () => {
    const view = renderRouter(routes, { initialUrl: '/today' });
    expect(screen.getByTestId('page-today')).toBeTruthy();
    fromToday();
    expect(fold()).toHaveTextContent('Hide what’s here so far');
    expect(fold().props.accessibilityState).toEqual({ expanded: true });
    expect(screen.getByTestId('chart-takeaway')).toBeTruthy();
    expect(view.getPathname()).toBe('/insights');
    expect(view.getSearchParams().early).toBeUndefined();
  });

  it('still closes after another tab, and a visit from the tab bar opens it closed', () => {
    renderRouter(routes, { initialUrl: '/today' });
    fromToday();
    fireEvent.press(screen.getByLabelText('Today, tab, 2 of 2'));
    fireEvent.press(screen.getByLabelText('Insights, tab, 1 of 2'));
    expect(fold()).toHaveTextContent('See what’s here so far');
    expect(screen.queryByTestId('chart-takeaway')).toBeNull();
    // And from Today's line again, open again.
    fireEvent.press(screen.getByLabelText('Today, tab, 2 of 2'));
    fromToday();
    expect(fold()).toHaveTextContent('Hide what’s here so far');
  });

  it('stays open behind a sheet and on coming back from it', () => {
    renderRouter(routes, { initialUrl: '/today' });
    fromToday();
    act(() => router.push('/scoring' as never));
    act(() => router.back());
    expect(fold()).toHaveTextContent('Hide what’s here so far');
  });

  it('opens nothing, and keeps nothing, before stats are read', () => {
    useStatsStore.setState({ userStat: null });
    const view = renderRouter(routes, { initialUrl: '/today' });
    fromToday();
    expect(screen.queryByTestId('insights-early-toggle')).toBeNull();
    expect(view.getSearchParams().early).toBeUndefined();
  });
});

// D94: "How badges work" opens How scoring works at Badges, and a badge row
// opened to its next-badge line closes as the calibrating fold does: on a
// trip to another tab, not under a sheet.
describe('the badges on Insights (D94)', () => {
  const unlocked: UserStat = { ...calibrating, total_resolved: 40, total_predictions: 40, rating_is_provisional: false };
  const health = {
    user_id: 'u1',
    category: 'health' as const,
    predictions_made: 30,
    predictions_resolved: 30,
    calibration_score: 92,
    score_is_provisional: false,
    badge_level: 'forecaster' as const,
  };
  const row = () => screen.getByTestId('category-health', { includeHiddenElements: true });

  beforeEach(() => {
    useStatsStore.setState({
      userStat: unlocked,
      categoryStats: [health],
      nextBadges: { health: { badge: 'sharp', needResolved: 50, needScore: 85 } },
    });
  });
  afterEach(() => useStatsStore.setState({ categoryStats: [], nextBadges: {} }));

  it('opens How scoring works at Badges from "How badges work"', () => {
    const view = renderRouter(routes, { initialUrl: '/insights' });
    fireEvent.press(screen.getByTestId('badges-explain'));
    expect(screen.getByTestId('page-scoring')).toBeTruthy();
    expect(view.getPathname()).toBe('/scoring');
    expect(view.getSearchParams().section).toBe('badges');
  });

  it('keeps an open row open behind a sheet, and closes it after another tab', () => {
    renderRouter(routes, { initialUrl: '/insights' });
    expect(row().props.accessibilityState).toEqual({ expanded: false });
    fireEvent.press(row());
    expect(row().props.accessibilityState).toEqual({ expanded: true });

    act(() => router.push('/scoring' as never));
    act(() => router.back());
    expect(row().props.accessibilityState).toEqual({ expanded: true });

    fireEvent.press(screen.getByLabelText('Today, tab, 2 of 2'));
    fireEvent.press(screen.getByLabelText('Insights, tab, 1 of 2'));
    expect(row().props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByTestId('category-health-hint')).toBeNull();
  });
});
