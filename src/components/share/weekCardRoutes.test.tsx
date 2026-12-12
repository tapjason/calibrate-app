// 1.3.0 B2 through real navigation (audit rulings round 3, item 5): every
// route to the week card, the "Your week" row, a tap on the digest and
// Share's "This week" tab, shows the announced week while the row shows, and
// the rolling seven days otherwise; the row and the card count the same
// answers. And "This week" from outside Share (`openWeekCard`) never moves a
// sheet (code review of 1.3.0): Share in front takes the tab, Share under the
// paywall gets a second sheet above it, and a fast double tap on the row
// opens one. The real Share screen, WrappedPanel and row under a root stack
// declared as app/_layout.tsx declares Share; the card itself prints its
// window, counts and badge news.

// First, so the mock below is the one cached before expo-router's testing
// library registers its own (as insightsTabs.test.tsx does).
import 'react-native-reanimated';
import { ScrollView, Text } from 'react-native';
import { router, Stack, Tabs } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import { WEEK_RECAP_PATH } from '@/notifications/digestData';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import { announcedWeekRecap } from '@/store/weekRecap';
import type { DigestWeek, Prediction } from '@/types';

import ShareScreen from '../../../app/share/index';

import { openWeekCard } from './openWeekCard';
import { SHARE_SHEET, WEEK_CARD_PATH } from './shareSheet';
import { useAnnouncedWeek } from './useAnnouncedWeek';
import { useOpenWeekCard } from './useOpenWeekCard';
import { weekRowDetail } from './weekRecapCopy';
import { WeekRecapRow } from './WeekRecapRow';

// Reduce Motion on (the default export, Animated, carried over by hand).
jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => true };
});
jest.mock('@/analytics/track', () => ({ track: jest.fn(async () => {}) }));
jest.mock('@/components/ui/haptics', () => ({
  haptics: { commit: jest.fn(), detent: jest.fn(), resolve: jest.fn(), reveal: jest.fn(), unlock: jest.fn() },
}));
// The identity card has its own tests; only the week tab is under test.
jest.mock('@/components/share/ShareCardPanel', () => ({ ShareCardPanel: () => null }));
// The week card, as the window, the counts and the badge news it was given.
jest.mock('./WrappedCard', () => {
  const { forwardRef } = jest.requireActual<typeof import('react')>('react');
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    WrappedCard: forwardRef(function Card(
      {
        summary,
        badgeNews,
      }: {
        summary: { start: string; end: string; resolved: number; happened: number; expected: number };
        badgeNews: { category: string } | null;
      },
      _ref: unknown,
    ) {
      return (
        <T testID="week-card">
          {[summary.start, summary.end, summary.resolved, summary.happened, summary.expected, badgeNews?.category ?? 'none'].join('|')}
        </T>
      );
    }),
  };
});

function RootLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      {/* As app/_layout.tsx declares it. */}
      <Stack.Screen name="share/index" {...SHARE_SHEET} />
      <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}

function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
    </Tabs>
  );
}

/** Today's part under test: the row, as app/(tabs)/index.tsx draws it. */
function Today() {
  const week = useAnnouncedWeek();
  const openWeek = useOpenWeekCard();
  return (
    <>
      <Text testID="page-today">today</Text>
      {week && <WeekRecapRow week={week} onOpen={openWeek} />}
    </>
  );
}

const page = (name: string) =>
  function StandIn() {
    return <Text testID={`page-${name}`}>{name}</Text>;
  };

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': Today,
  '(tabs)/insights': page('insights'),
  'share/index': ShareScreen,
  paywall: page('paywall'),
};

// Sunday 6 PM (UTC in tests), the default: the week of 6 December.
const WEEK: DigestWeek = { weekStart: '2026-11-29T18:00:00.000Z', weekEnd: '2026-12-06T18:00:00.000Z' };
const NEXT: DigestWeek = { weekStart: '2026-12-06T18:00:00.000Z', weekEnd: '2026-12-13T18:00:00.000Z' };
const MONDAY = '2026-12-07T10:00:00.000Z';
const TUESDAY = '2026-12-08T01:00:00.000Z';

let seq = 0;
function answer(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Prediction ${seq}`,
    category: 'health',
    confidence: 70,
    created_at: '2026-11-01T09:00:00.000Z',
    due_date: '2026-11-02T12:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: '2026-12-02T12:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

/** In the week: 60% happened, 80% didn't, plus one on its last instant and one on the next week's first. */
const ANSWERS = (): Prediction[] => [
  answer({ confidence: 60 }),
  answer({ confidence: 80, status: 'resolved_no', resolved_at: '2026-12-04T09:00:00.000Z' }),
  answer({ confidence: 90, resolved_at: '2026-12-06T17:59:59.999Z' }),
  answer({ confidence: 95, resolved_at: WEEK.weekEnd }),
];

function seed(resolved: Prediction[]): void {
  usePredictionStore.setState({ pending: [], resolved: [...resolved] });
  useSettingsStore.setState({
    digestDay: 0,
    digestTime: { hour: 18, minute: 0 },
    announcedDigestWeek: WEEK,
    nextDigestWeek: NEXT,
    cardHiddenCategories: [],
  });
}

/**
 * The app at `iso` with these answers. renderRouter puts Jest's fake timers
 * on at the real date, so the clock is set after it, and the answers seeded
 * after that, which redraws Today at that time.
 */
function openAt(iso: string, answers: Prediction[]): ReturnType<typeof renderRouter> {
  const view = renderRouter(routes, { initialUrl: '/' });
  act(() => {
    jest.setSystemTime(new Date(iso));
    seed(answers);
  });
  return view;
}

const card = () => screen.getByTestId('week-card').props.children as string;
const shareOpen = () => screen.queryByTestId('share-tab-week') !== null;
/** Back to Today, closing whatever is open. */
const toToday = () => {
  while (router.canGoBack()) act(() => router.back());
};

beforeEach(() => {
  seq = 0;
  useStatsStore.setState({ userStat: null, categoryStats: [], nextBadges: {}, categoryRanges: {} });
});

afterEach(() => {
  jest.useRealTimers();
  usePredictionStore.setState({ pending: [], resolved: [] });
  useSettingsStore.setState({ announcedDigestWeek: null, nextDigestWeek: null });
});

describe('the week card while "Your week" shows (1.3.0 B2)', () => {
  it('counts the announced week, half-open, on the row and on every route to the card', () => {
    const answers = ANSWERS();
    openAt(MONDAY, answers);
    const recap = announcedWeekRecap(answers, new Date())!;
    expect(recap).toMatchObject({ ...WEEK, scored: 3, happened: 2 });
    const fixed = `${WEEK.weekStart}|${WEEK.weekEnd}|3|2|${recap.expected}|none`;

    // The row: its words are the card's counts.
    const detail = screen.getByTestId('week-recap-row-detail').props.children as string;
    expect(detail).toBe(weekRowDetail(recap));
    fireEvent.press(screen.getByTestId('week-recap-row'));
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    expect(card()).toBe(fixed);
    const [, , scored, happened, expected] = card().split('|');
    expect(weekRowDetail({ scored: +scored!, happened: +happened!, expected: +expected! })).toBe(detail);
    toToday();

    // A tap on the digest.
    expect(WEEK_RECAP_PATH).toBe(WEEK_CARD_PATH);
    act(() => router.push(WEEK_RECAP_PATH as never));
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    expect(card()).toBe(fixed);
    toToday();

    // Share opened on the card, then "This week".
    act(() => router.push('/share' as never));
    expect(screen.getByTestId('share-tab-card')).toBeSelected();
    fireEvent.press(screen.getByTestId('share-tab-week'));
    expect(card()).toBe(fixed);
  });

  it('is the rolling seven days on every route once the row has gone', () => {
    openAt(TUESDAY, ANSWERS());
    expect(screen.queryByTestId('week-recap-row')).toBeNull();
    // Seven days to now: all four, the next week's first included, where the
    // announced week had three.
    const rolling = `2026-12-01T01:00:00.000Z|${TUESDAY}|4|3|`;
    act(() => router.push(WEEK_RECAP_PATH as never));
    expect(card().startsWith(rolling)).toBe(true);
    toToday();
    act(() => router.push('/share' as never));
    fireEvent.press(screen.getByTestId('share-tab-week'));
    expect(card().startsWith(rolling)).toBe(true);
  });

  it('leads with badge news from inside the week, and none earned after it ended', () => {
    const at = (category: 'health' | 'work', resolved_at: string, yes: boolean) =>
      answer({ category, resolved_at, status: yes ? 'resolved_yes' : 'resolved_no' });
    const before = (category: 'health' | 'work', n: number) =>
      Array.from({ length: n }, (_, i) => at(category, '2026-11-20T12:00:00.000Z', i < 13));
    // Health's 20th scored answer is inside the week; work's comes on Monday.
    const work = [
      ...before('work', 18),
      at('work', '2026-12-03T09:00:00.000Z', false),
      at('work', '2026-12-07T09:00:00.000Z', true),
    ];
    // Both hold a badge now: the rolling week would count work's.
    useStatsStore.setState({
      categoryStats: (['health', 'work'] as const).map((category) => ({
        user_id: 'u1',
        category,
        predictions_made: 20,
        predictions_resolved: 20,
        calibration_score: 90,
        score_is_provisional: false,
        badge_level: 'tracker',
      })),
    });
    const view = openAt(MONDAY, [
      ...before('health', 19),
      at('health', '2026-12-02T12:00:00.000Z', true),
      ...work,
    ]);
    act(() => router.push(WEEK_RECAP_PATH as never));
    expect(card().endsWith('|health')).toBe(true);
    view.unmount();

    // Work alone: its badge came after the week, so the week's card has none.
    openAt(MONDAY, work);
    act(() => router.push(WEEK_RECAP_PATH as never));
    expect(card().endsWith('|none')).toBe(true);
  });
});

describe('"This week" from outside Share never moves a sheet (1.3.0 B2, code review)', () => {
  /** The app's root stack: under expo-router's own `__root` route. */
  const stack = (view: ReturnType<typeof renderRouter>) =>
    ((view.getRouterState()?.routes[0]?.state?.routes ?? []) as { name: string }[]).map((r) => r.name);
  const shares = (view: ReturnType<typeof renderRouter>) =>
    stack(view).filter((name) => name === 'share/index').length;
  /**
   * The week card's opener, as the row calls it: the one navigate, the same
   * call the digest's tap makes through the scheduler (weekRecapRoute.test.tsx).
   */
  const openWeek = () => act(() => openWeekCard(router));

  it('not declared singular: the stack never brings a Share up from under another screen', () => {
    expect(SHARE_SHEET).not.toHaveProperty('dangerouslySingular');
  });

  it('with Share in front, that sheet takes the tab, every time', () => {
    const view = openAt(MONDAY, ANSWERS());
    act(() => router.push('/share' as never));
    expect(screen.getByTestId('share-tab-card')).toBeSelected();
    openWeek();
    expect(shares(view)).toBe(1);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    // Moved to the card, then again: the week again, still one sheet.
    fireEvent.press(screen.getByTestId('share-tab-card'));
    openWeek();
    expect(shares(view)).toBe(1);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    // One close and it's Today.
    act(() => router.back());
    expect(shareOpen()).toBe(false);
    expect(screen.getByTestId('page-today')).toBeTruthy();
  });

  it('with Share under the paywall, a second sheet above it, and nothing reordered', () => {
    const view = openAt(MONDAY, ANSWERS());
    act(() => router.push('/share' as never));
    act(() => router.push('/paywall' as never));
    openWeek();
    expect(stack(view)).toEqual(['(tabs)', 'share/index', 'paywall', 'share/index']);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    // Closed: the paywall, then the first sheet as it was, on the card.
    act(() => router.back());
    expect(stack(view)).toEqual(['(tabs)', 'share/index', 'paywall']);
    act(() => router.back());
    expect(stack(view)).toEqual(['(tabs)', 'share/index']);
    expect(screen.getByTestId('share-tab-card')).toBeSelected();
  });

  it('the row tapped twice before the sheet opens: one sheet, and the row works again back on Today', () => {
    const view = openAt(MONDAY, ANSWERS());
    // In one act, so the second tap lands before the navigation happens.
    act(() => {
      fireEvent.press(screen.getByTestId('week-recap-row'));
      fireEvent.press(screen.getByTestId('week-recap-row'));
    });
    expect(shares(view)).toBe(1);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    toToday();
    expect(shares(view)).toBe(0);
    fireEvent.press(screen.getByTestId('week-recap-row'));
    expect(shares(view)).toBe(1);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
  });

  it('from Today, a digest’s path pushes the one sheet', () => {
    const view = openAt(MONDAY, ANSWERS());
    act(() => router.push(WEEK_RECAP_PATH as never));
    expect(shares(view)).toBe(1);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
  });

  it('from Today, the row and the digest’s tap are the one navigate', () => {
    const view = openAt(MONDAY, ANSWERS());
    act(() => router.navigate(WEEK_RECAP_PATH as never));
    expect(stack(view)).toEqual(['(tabs)', 'share/index']);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    toToday();
    openWeek();
    expect(stack(view)).toEqual(['(tabs)', 'share/index']);
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
  });
});

// Code review of 1.3.0, round 2: with Share in front, "This week" from outside
// it swapped the tab and left the sheet where it was scrolled, partway down
// the new card. A scroll position can't be read under Jest: the sheet's
// ScrollView is React Native's mock, whose `scrollTo` is one jest.fn shared by
// every ScrollView, so the calls made on Share's own (`share-scroll`) are read.
describe('Share handed "This week" from outside opens at the top', () => {
  const scrollTo = (ScrollView as unknown as { prototype: { scrollTo: jest.Mock } }).prototype.scrollTo;
  /** What Share's own ScrollView was asked to scroll to, in order. */
  const shareScrolls = () =>
    scrollTo.mock.calls
      .filter((_args, i) => (scrollTo.mock.contexts[i] as { props?: { testID?: string } } | undefined)?.props?.testID === 'share-scroll')
      .map((args) => args[0] as unknown);

  beforeEach(() => {
    scrollTo.mockClear();
  });

  it('the row with Share in front on another tab: the week, at the top', () => {
    openAt(MONDAY, ANSWERS());
    act(() => router.push('/share' as never));
    expect(screen.getByTestId('share-scroll')).toBeTruthy();
    fireEvent.press(screen.getByTestId('share-tab-year'));
    expect(shareScrolls()).toEqual([]);
    act(() => openWeekCard(router));
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    expect(shareScrolls()).toEqual([{ y: 0, animated: false }]);
  });

  it('the digest’s tap with Share in front: the week, at the top, and again on the next', () => {
    openAt(MONDAY, ANSWERS());
    act(() => router.push('/share' as never));
    // The scheduler's navigator, as weekRecapRoute.test.tsx drives it.
    act(() => router.navigate(WEEK_RECAP_PATH as never));
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    expect(shareScrolls()).toEqual([{ y: 0, animated: false }]);
    // Already on the week: a second tap still opens it at the top.
    act(() => router.navigate(WEEK_RECAP_PATH as never));
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    expect(shareScrolls()).toHaveLength(2);
  });

  it('a tap on the tabs leaves the scroll as it is', () => {
    openAt(MONDAY, ANSWERS());
    act(() => router.push('/share' as never));
    fireEvent.press(screen.getByTestId('share-tab-week'));
    fireEvent.press(screen.getByTestId('share-tab-year'));
    fireEvent.press(screen.getByTestId('share-tab-card'));
    expect(screen.getByTestId('share-tab-card')).toBeSelected();
    expect(shareScrolls()).toEqual([]);
  });

  it('a sheet opened fresh is not scrolled: it starts at the top anyway', () => {
    openAt(MONDAY, ANSWERS());
    act(() => openWeekCard(router));
    expect(screen.getByTestId('share-tab-week')).toBeSelected();
    expect(shareScrolls()).toEqual([]);
  });
});
