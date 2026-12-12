// Today in the first weeks (app/(tabs)/index.tsx), 1.3.0 B1 and B2: the
// provisional block's own line ("So far", the first look) and the "Your week"
// row. Beside TodayScreen.test.tsx, whose daily rows stand in as markers here
// too; the block and the week row are real.
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { setDbForTests } from '@/db/client';
import { insertPrediction, resolvePrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { WEEK_RECAP_PATH } from '@/notifications/digestData';
import { useAuthStore } from '@/store/authStore';
import { usePredictionStore } from '@/store/predictionStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import {
  type CalibrationResult,
  type DigestWeek,
  type OverallCounts,
  type Prediction,
  type UserStat,
} from '@/types';

import TodayScreen from '../../../app/(tabs)/index';

import { YouSummary } from '../settings/YouSummary';
import { WEEK_CARD_PATH } from '../share/shareSheet';
import { INSIGHTS_SO_FAR_PATH } from '../stats/insightsRoute';

const mockRouter = { push: jest.fn(), navigate: jest.fn(), setParams: jest.fn() };
/** The root container with Today in front (the week row's opener reads it). */
const mockNav = { getCurrentRoute: () => ({ name: 'index' }) };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigationContainerRef: () => mockNav,
  // Runs as an effect: the screen is always focused here.
  useFocusEffect: (cb: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(cb, [cb]);
  },
}));
jest.mock('@react-navigation/native', () => ({ useScrollToTop: jest.fn() }));
jest.mock('@/store/ratingStore', () => ({
  useRatingStore: { getState: () => ({ askIfDue: jest.fn() }) },
}));
const marker = (text: string) => () => {
  const { Text: T } = jest.requireActual<typeof import('react-native')>('react-native');
  return <T>{text}</T>;
};
jest.mock('@/components/practice/PracticeCard', () => ({ PracticeCard: marker('daily-practice') }));
jest.mock('@/components/stats/StreakLine', () => ({ StreakLine: marker('daily-streak') }));
jest.mock('@/components/prediction/ReminderPrompt', () => ({ ReminderPrompt: () => null }));
jest.mock('@/components/settings/BackupNudge', () => ({ BackupNudge: () => null }));
jest.mock('@/components/prediction/WelcomeBackCard', () => ({ WelcomeBackCard: () => null }));

const DAY_MS = 24 * 60 * 60 * 1000;
const USER = 'local-user-v1';

let seq = 0;
function prediction(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: USER,
    title: `Prediction ${seq}`,
    category: 'work',
    confidence: 70,
    created_at: new Date(Date.now() - 10 * DAY_MS).toISOString(),
    due_date: new Date(Date.now() + 3 * DAY_MS).toISOString(),
    status: 'pending',
    resolved_at: null,
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

/** One bucket, so Insights' fold has a dot to show (its `canPeek`). */
const ONE_BUCKET: CalibrationResult = {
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

function stat(scored: number): UserStat {
  return {
    user_id: USER,
    calibration_rating: 80,
    total_predictions: scored + 1,
    total_resolved: scored,
    current_streak: 0,
    rating_is_provisional: scored < 20,
  };
}

/** n scored answers at 70% each, h of them happened. */
function counts(n: number, h: number): OverallCounts | null {
  return n === 0 ? null : { resolved: n, happened: h, mean_stated: 70, expected: (n * 70) / 100 };
}

/** The stats as a load leaves them with `n` scored answers. */
function scoredSoFar(n: number, h = Math.floor(n / 2), withStat = true): void {
  useStatsStore.setState({
    userStat: withStat ? stat(n) : null,
    overallCounts: counts(n, h),
    calibration: n === 0 ? { rating: 0, buckets: [] } : ONE_BUCKET,
  });
}

const block = () => screen.getByTestId('home-unlock-progress');
const own = () => screen.queryByTestId('home-unlock-progress-own-text');
const line = () => screen.getByTestId('home-unlock-progress-line');
type Node = { children?: (Node | string)[] | null } | string | null;

/** Every text on screen, in reading order, joined. */
function allText(): string {
  const seen: string[] = [];
  const walk = (n: Node | Node[]): void => {
    if (n === null) return;
    if (Array.isArray(n)) return n.forEach(walk);
    if (typeof n === 'string') {
      seen.push(n);
      return;
    }
    (n.children ?? []).forEach(walk);
  };
  walk(screen.toJSON() as Node | Node[]);
  return seen.join(' | ');
}

/** What a line reads: its no-break spaces as spaces. */
const text = (el: { props: { children?: unknown } }) =>
  String(el.props.children).replace(/ /g, ' ');

beforeEach(() => {
  seq = 0;
  jest.useFakeTimers();
  mockRouter.push.mockClear();
  mockRouter.navigate.mockClear();
  usePredictionStore.setState({ pending: [prediction()], resolved: [], justSavedId: null });
  useSettingsStore.setState({
    announcedDigestWeek: null,
    nextDigestWeek: null,
    digestDay: 0,
    digestTime: { hour: 18, minute: 0 },
    streakShown: true,
  });
});

afterEach(() => {
  jest.useRealTimers();
  useStatsStore.setState({
    userStat: null,
    overallCounts: null,
    calibration: { rating: 0, buckets: [] },
  });
});

// 1.3.0 B1, the owner's words (2026-12-10) after the record audit's S-1, and
// D90's naming.
describe('Today: the provisional block says what has landed (1.3.0 B1)', () => {
  it('0 scored, one open: the first answer’s day above the bar, as before', () => {
    usePredictionStore.setState({
      pending: [prediction({ due_date: new Date(Date.now() + DAY_MS).toISOString() })],
    });
    scoredSoFar(0);
    render(<TodayScreen />);
    expect(screen.getByTestId('home-unlock-progress-lead')).toHaveTextContent(
      /^Your first answer lands tomorrow \w+\. 20 scored answers unlock your rating\.$/,
    );
    expect(screen.queryByTestId('home-unlock-progress-line')).toBeNull();
    expect(own()).toBeNull();
  });

  it('0 scored, nothing open: the count to go alone, as before', () => {
    usePredictionStore.setState({ pending: [] });
    scoredSoFar(0);
    render(<TodayScreen />);
    expect(line()).toHaveTextContent('20 more scored answers unlock your rating.');
    expect(own()).toBeNull();
  });

  it.each([
    [1, '19 more scored answers unlock your rating. A first look comes at 10.'],
    [4, '16 more scored answers unlock your rating. A first look comes at 10.'],
  ])('%i scored: no new line; the first look named in place of the next due date', (n, caption) => {
    scoredSoFar(n);
    render(<TodayScreen />);
    expect(own()).toBeNull();
    expect(line()).toHaveTextContent(caption);
    expect(screen.queryByText(/comes due/)).toBeNull();
    expect(block().props.accessibilityValue).toEqual({ min: 0, max: 20, now: n });
  });

  it.each([
    [5, 3, 'So far: 5 scored, 3 happened. You expected 3 or 4. Early days.', 15],
    [9, 4, 'So far: 9 scored, 4 happened. You expected 6 or 7. Early days.', 11],
  ])('%i scored: "So far" above the bar, the first look named under it', (n, h, soFar, toGo) => {
    scoredSoFar(n, h);
    render(<TodayScreen />);
    expect(text(own()!)).toBe(soFar);
    expect(line()).toHaveTextContent(
      `${toGo} more scored answers unlock your rating. A first look comes at 10.`,
    );
    // The bar's stop counts the same answers (N-12).
    expect(screen.getByTestId('home-unlock-progress-progress').props.accessibilityValue).toEqual({
      min: 0,
      max: 20,
      now: n,
    });
  });

  it('says it in the same template whether all of them happened or none did', () => {
    for (const h of [5, 0]) {
      scoredSoFar(5, h);
      const view = render(<TodayScreen />);
      expect(text(own()!)).toBe(`So far: 5 scored, ${h} happened. You expected 3 or 4. Early days.`);
      view.unmount();
    }
  });

  it.each([
    [10, 5, 'First look: you said about 70%, and 5 of your 10 scored predictions happened. Too early to rate.', '10 more scored answers unlock your rating.'],
    [19, 12, 'First look: you said about 70%, and 12 of your 19 scored predictions happened. Too early to rate.', '1 more scored answer unlocks your rating.'],
  ])('%i scored: the first look in that slot, the next due date back under the bar', (n, h, look, count) => {
    scoredSoFar(n, h);
    render(<TodayScreen />);
    expect(text(own()!)).toBe(look);
    expect(line()).toHaveTextContent(`${count} The next one comes due in 3 days.`);
    expect(screen.queryByText(/A first look comes/)).toBeNull();
    // Moved, not doubled: no first look under the bar on Today.
    expect(screen.queryByTestId('home-unlock-progress-first-look')).toBeNull();
  });

  it('keeps the pace line last at 10 to 19, when it applies', () => {
    // 12 scored over the last 12 days, logged 14 days ago: 8 to go at about
    // one a day, inside three weeks.
    const resolved = Array.from({ length: 12 }, (_, i) =>
      prediction({
        created_at: new Date(Date.now() - 14 * DAY_MS).toISOString(),
        status: 'resolved_yes',
        resolved_at: new Date(Date.now() - (i + 1) * DAY_MS).toISOString(),
      }),
    );
    usePredictionStore.setState({ resolved });
    scoredSoFar(12, 7);
    render(<TodayScreen />);
    expect(screen.getByTestId('home-unlock-progress-estimate')).toHaveTextContent(
      /^At your recent pace, about \d+ days/,
    );
  });

  it('20 scored: the rated hero, no own line', () => {
    scoredSoFar(20, 14);
    render(<TodayScreen />);
    expect(screen.queryByTestId('home-unlock-progress')).toBeNull();
    expect(screen.getByTestId('home-rating')).toBeTruthy();
    expect(screen.queryByText(/So far|First look/)).toBeNull();
  });

  it('opens Insights with "See what’s here so far" open, from 5 and from 10', () => {
    for (const n of [5, 12]) {
      scoredSoFar(n);
      const view = render(<TodayScreen />);
      const row = screen.getByTestId('home-unlock-progress-own');
      expect(row.props.accessibilityRole).toBe('button');
      expect(row.props.accessibilityHint).toBe('Shows your chart and categories so far');
      fireEvent.press(row);
      expect(mockRouter.navigate).toHaveBeenLastCalledWith(INSIGHTS_SO_FAR_PATH);
      view.unmount();
    }
    expect(INSIGHTS_SO_FAR_PATH).toBe('/insights?early=1');
  });

  it('with no stats stored yet, counts the bar and the line alike, as a line with nothing to open', () => {
    scoredSoFar(6, 4, false);
    render(<TodayScreen />);
    expect(text(own()!)).toBe('So far: 6 scored, 4 happened. You expected about 4. Early days.');
    // Insights has no fold to open before stats are stored (D85's `canPeek`).
    expect(screen.queryByTestId('home-unlock-progress-own')).toBeNull();
    expect(block().props.accessibilityValue).toEqual({ min: 0, max: 20, now: 6 });
    expect(line()).toHaveTextContent('14 more scored answers unlock your rating. A first look comes at 10.');
    expect(screen.queryByTestId('home-unlock-progress-lead')).toBeNull();
  });

  // Record audit N1 (R11): You's summary card reads the count Today reads.
  it('with no stats stored yet, You’s summary card counts what Today counts', () => {
    scoredSoFar(7, 3, false);
    const today = render(<TodayScreen />);
    expect(block().props.accessibilityValue).toEqual({ min: 0, max: 20, now: 7 });
    today.unmount();
    render(<YouSummary onShare={jest.fn()} />);
    expect(screen.getByTestId('you-calibrating').props.accessibilityValue).toEqual({ min: 0, max: 20, now: 7 });
    expect(screen.getByTestId('you-calibrating-line')).toHaveTextContent('7 of 20 scored answers');
  });
});

// The store, not a stand-in: same-day answers (D41) and "Can't tell" are not
// scored, on the load with no stored user stat and after the first write.
describe('Today: only scored answers count (1.3.0 B1, R5, N-12)', () => {
  beforeEach(async () => {
    jest.useRealTimers();
    setDbForTests(await createTestDb());
    useAuthStore.getState().reset();
    __setPersistenceForTests({ load: async () => null, save: async () => {} });
    await useAuthStore.getState().initialize();
    // 6 scored at 70, 80, 60, 90, 50, 70 (sum 4.2), 4 happened.
    const said = [70, 80, 60, 90, 50, 70];
    for (const [i, confidence] of said.entries()) {
      await insertPrediction(
        prediction({ id: `s${i}`, confidence, created_at: '2026-01-01T09:00:00.000Z' }),
      );
      await resolvePrediction(`s${i}`, i < 4 ? 'resolved_yes' : 'resolved_no');
    }
    // Answered the day it was logged: not scored.
    await insertPrediction(prediction({ id: 'same', confidence: 95, created_at: new Date().toISOString() }));
    await resolvePrediction('same', 'resolved_yes');
    // "Can't tell": not scored.
    await insertPrediction(prediction({ id: 'skip', created_at: '2026-01-01T09:00:00.000Z' }));
    await resolvePrediction('skip', 'skipped');
  });
  afterEach(() => {
    setDbForTests(null);
    __setPersistenceForTests(null);
  });

  const SIX = 'So far: 6 scored, 4 happened. You expected about 4. Early days.';

  it('on a load with no stored user stat: 6 scored, on the bar and in the line', async () => {
    await useStatsStore.getState().loadForUser(USER);
    expect(useStatsStore.getState().userStat).toBeNull();
    render(<TodayScreen />);
    expect(text(own()!)).toBe(SIX);
    expect(block().props.accessibilityValue).toEqual({ min: 0, max: 20, now: 6 });
  });

  it('once the stats are written: the same 6, now a row into Insights', async () => {
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().userStat?.total_resolved).toBe(6);
    render(<TodayScreen />);
    expect(text(own()!)).toBe(SIX);
    expect(screen.getByTestId('home-unlock-progress-progress').props.accessibilityValue).toEqual({
      min: 0,
      max: 20,
      now: 6,
    });
  });
});

// 1.3.0 B2: the "Your week" row, exactly while the announced week shows
// (audit rulings round 3, item 5): from the digest moment to the end of the
// next local day, with a scored answer in the week.
describe('Today: the "Your week" row (1.3.0 B2)', () => {
  // Sunday 6 PM (UTC in tests), the default: the week of 6 December.
  const WEEK: DigestWeek = {
    weekStart: '2026-11-29T18:00:00.000Z',
    weekEnd: '2026-12-06T18:00:00.000Z',
  };
  const NEXT: DigestWeek = {
    weekStart: '2026-12-06T18:00:00.000Z',
    weekEnd: '2026-12-13T18:00:00.000Z',
  };
  const answered = (over: Partial<Prediction>) =>
    prediction({
      created_at: '2026-11-20T09:00:00.000Z',
      status: 'resolved_yes',
      resolved_at: '2026-12-02T12:00:00.000Z',
      ...over,
    });
  const TWO = [
    answered({ confidence: 60 }),
    answered({ confidence: 80, status: 'resolved_no' }),
  ];
  const row = () => screen.queryByTestId('week-recap-row');

  function at(iso: string, resolved: Prediction[] = TWO): void {
    jest.setSystemTime(new Date(iso));
    usePredictionStore.setState({ resolved, pending: [] });
    useSettingsStore.setState({ announcedDigestWeek: WEEK, nextDigestWeek: NEXT });
    scoredSoFar(2, 1);
  }

  it('shows the week’s counts first among the daily rows, and opens this week’s recap', () => {
    at('2026-12-07T10:00:00.000Z');
    render(<TodayScreen />);
    expect(screen.getByTestId('week-recap-row-title')).toHaveTextContent('Your week');
    expect(text(screen.getByTestId('week-recap-row-detail'))).toBe(
      '2 scored, 1 happened. You expected 1 or 2.',
    );
    expect(row()!.props.accessibilityLabel.replace(/ /g, ' ')).toBe(
      'Your week. 2 scored, 1 happened. You expected 1 or 2.',
    );
    expect(row()!.props.accessibilityHint).toBe('Opens this week’s recap');
    // Above the streak and trivia rows.
    const tree = allText();
    expect(tree.indexOf('Your week')).toBeGreaterThan(-1);
    expect(tree.indexOf('Your week')).toBeLessThan(tree.indexOf('daily-streak'));
    expect(tree.indexOf('daily-streak')).toBeLessThan(tree.indexOf('daily-practice'));
    fireEvent.press(row()!);
    expect(mockRouter.push).toHaveBeenCalledWith('/share?tab=week');
    // The digest's tap opens the same place.
    expect(WEEK_CARD_PATH).toBe(WEEK_RECAP_PATH);
  });

  it('says one in the singular', () => {
    at('2026-12-07T10:00:00.000Z', [answered({})]);
    render(<TodayScreen />);
    expect(text(screen.getByTestId('week-recap-row-detail'))).toBe('1 prediction scored.');
  });

  it('is absent with nothing scored that week, same-day answers and "Can\'t tell" alone included', () => {
    at('2026-12-07T10:00:00.000Z', [
      answered({ created_at: '2026-12-02T08:00:00.000Z' }),
      answered({ status: 'skipped' }),
      answered({ resolved_at: '2026-11-25T12:00:00.000Z' }), // the week before
    ]);
    render(<TodayScreen />);
    expect(row()).toBeNull();
  });

  it('shows with notifications and the digest off, and with the streak hidden', () => {
    at('2026-12-07T10:00:00.000Z');
    useSettingsStore.setState({ notificationsEnabled: false, digestEnabled: false, streakShown: false });
    render(<TodayScreen />);
    expect(row()).not.toBeNull();
  });

  it('comes at the digest moment and goes at the end of the next day, while Today stays open', () => {
    // Sunday, a minute before 6 PM: the week isn't announced yet.
    at('2026-12-06T17:59:00.000Z');
    useSettingsStore.setState({ announcedDigestWeek: null, nextDigestWeek: WEEK });
    render(<TodayScreen />);
    expect(row()).toBeNull();
    act(() => jest.advanceTimersByTime(2 * 60 * 1000));
    expect(row()).not.toBeNull();
    // Through Monday (midnight going into it redraws Today), to a minute
    // before Tuesday; then Tuesday.
    act(() => jest.advanceTimersByTime((29 * 60 + 58) * 60 * 1000));
    expect(new Date().toISOString()).toBe('2026-12-07T23:59:00.000Z');
    expect(row()).not.toBeNull();
    act(() => jest.advanceTimersByTime(2 * 60 * 1000));
    expect(row()).toBeNull();
  });
});
