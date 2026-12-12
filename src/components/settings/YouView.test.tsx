import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePredictionStore } from '@/store/predictionStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import {
  FREE_ENTITLEMENT,
  MIN_N_CATEGORY,
  type BadgeLevel,
  type Category,
  type CategoryStat,
  type Prediction,
  type StreakStatus,
  type UserStat,
} from '@/types';

import type { LockInfo } from './useLockInfo';
import { YouView, type YouTarget } from './YouView';

// Jest has no app config to read the version from.
jest.mock('@/constants/app', () => ({
  ...jest.requireActual('@/constants/app'),
  APP_VERSION: '1.2.0',
}));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

const realStreakNow = usePredictionStore.getState().streakNow;

function streak(days: number) {
  const status: StreakStatus = {
    streak: days,
    today: 0,
    todayCounts: false,
    checkpoint: null,
    nextCheckpoint: 7,
    restDays: 0,
    restUsed: 0,
    restEarnedToday: false,
    nextRestAt: 7,
    ended: null,
  };
  usePredictionStore.setState({ streakNow: () => status });
}

function rated(rating: number, resolved = 60): UserStat {
  return {
    user_id: 'u1',
    calibration_rating: rating,
    total_predictions: resolved + 5,
    total_resolved: resolved,
    current_streak: 0,
    rating_is_provisional: false,
  };
}

function calibrating(resolved: number): UserStat {
  return { ...rated(70, resolved), rating_is_provisional: true };
}

function cat(category: Category, badge: BadgeLevel, resolved = 30, score = 80): CategoryStat {
  return {
    user_id: 'u1',
    category,
    predictions_made: resolved,
    predictions_resolved: resolved,
    calibration_score: score,
    score_is_provisional: resolved < MIN_N_CATEGORY,
    badge_level: badge,
  };
}

function open(id: string): Prediction {
  return {
    id,
    user_id: 'local-user-v1',
    title: `Open ${id}`,
    category: 'work',
    confidence: 70,
    created_at: '2026-12-01T12:00:00.000Z',
    due_date: '2099-12-10T12:00:00.000Z',
    status: 'pending',
    resolved_at: null,
    reflection: null,
    integrity_bonus: false,
  };
}

const lockOf =
  (support: LockInfo['support'], method: LockInfo['method'] = 'Face ID') =>
  async (): Promise<LockInfo> => ({ support, method, page: 'Face ID & Passcode' });

function renderYou(readLock?: () => Promise<LockInfo>) {
  const onOpen = jest.fn<void, [YouTarget]>();
  render(<YouView onOpen={onOpen} readLock={readLock} />);
  return onOpen;
}

beforeEach(() => {
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
  useAuthStore.setState({ accountsAvailable: true, status: 'guest', email: null, pending: false });
  useStatsStore.setState({ userStat: null, categoryStats: [], overallCounts: null });
  usePredictionStore.setState({ pending: [], resolved: [], streakNow: realStreakNow });
  useSettingsStore.setState({ notificationPermission: null });
});

afterEach(() => {
  __setPersistenceForTests(null);
  usePredictionStore.setState({ streakNow: realStreakNow, pending: [], resolved: [] });
  act(() => __resetAgeStoreForTests());
});

// Inventory rows 71–75.
describe('You: the profile summary', () => {
  it('shows the rating as the page’s one large number once it is unlocked', () => {
    useStatsStore.setState({ userStat: rated(84.4) });
    renderYou();
    expect(screen.getByTestId('you-rating-number')).toHaveTextContent('84');
    expect(screen.getByText('your rating')).toBeTruthy();
    expect(screen.getByTestId('you-rating').props.accessibilityLabel).toBe(
      'Your rating, 84 out of 100.',
    );
    expect(screen.queryByTestId('you-calibrating')).toBeNull();
  });

  // DESIGN_SYSTEM §0 rules 2 and 3: never a provisional number, never a countdown.
  it('shows Calibrating, the bar and the count while the rating is provisional', () => {
    // As a load leaves them: the scored count is `overallCounts` (selectScoredCount).
    useStatsStore.setState({
      userStat: calibrating(12),
      overallCounts: { resolved: 12, happened: 6, mean_stated: 70, expected: 8.4 },
    });
    usePredictionStore.setState({ pending: [open('a'), open('b'), open('c')] });
    renderYou();
    expect(screen.getByText('Calibrating')).toBeTruthy();
    expect(screen.getByTestId('you-calibrating-line')).toHaveTextContent('12 of 20 scored answers');
    const bar = screen.getByTestId('you-calibrating');
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityLabel).toBe('Calibrating. 12 of 20 scored answers, 3 on the way.');
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 20, now: 12 });
    expect(screen.queryByTestId('you-rating')).toBeNull();
    expect(screen.queryByText(/your rating/)).toBeNull();
    // No unlock countdown: that is Today's line.
    expect(screen.queryByText(/unlock your rating/)).toBeNull();
  });

  it('reads 0 of 20 before there are any stats', () => {
    renderYou();
    expect(screen.getByTestId('you-calibrating-line')).toHaveTextContent('0 of 20 scored answers');
  });

  it('joins the streak and the top badge in one line', () => {
    useStatsStore.setState({ userStat: rated(84), categoryStats: [cat('health', 'forecaster', 30, 82)] });
    streak(6);
    renderYou();
    expect(screen.getByTestId('you-summary-line')).toHaveTextContent('6-day streak, Silver in health');
  });

  // D54: every category at the top tier, as the share card and Today name them.
  it('names every category at the top tier, and leaves the lower one to Today', () => {
    useStatsStore.setState({
      userStat: rated(84),
      categoryStats: [
        cat('health', 'forecaster', 30, 82),
        cat('finance', 'forecaster', 25, 80),
        cat('work', 'tracker', 22, 60),
      ],
    });
    streak(6);
    renderYou();
    expect(screen.getByTestId('you-summary-line')).toHaveTextContent(
      '6-day streak, Silver in health and finance',
    );
    expect(screen.queryByText(/Bronze/)).toBeNull();
  });

  // D27: "Getting started" is never named as an identity.
  it('shows the streak alone while no category has a badge', () => {
    useStatsStore.setState({ userStat: rated(84), categoryStats: [cat('work', 'guesser', 12)] });
    streak(6);
    renderYou();
    expect(screen.getByTestId('you-summary-line')).toHaveTextContent(/^6-day streak$/);
  });

  it('shows the badge alone with no streak, or with the streak switched off', () => {
    useStatsStore.setState({ userStat: rated(84), categoryStats: [cat('health', 'forecaster')] });
    streak(0);
    const first = renderYou();
    expect(first).not.toHaveBeenCalled();
    expect(screen.getByTestId('you-summary-line')).toHaveTextContent(/^Silver in health$/);
    screen.unmount();

    streak(9);
    useSettingsStore.setState({ streakShown: false });
    renderYou();
    expect(screen.getByTestId('you-summary-line')).toHaveTextContent(/^Silver in health$/);
    expect(screen.queryByText(/day streak/)).toBeNull();
  });

  it('has no line with neither', () => {
    useStatsStore.setState({ userStat: rated(84), categoryStats: [] });
    streak(0);
    renderYou();
    expect(screen.queryByTestId('you-summary-line')).toBeNull();
  });

  it.each([
    ['a guest', { status: 'guest', email: null }, 'Guest on this phone'],
    ['a relay address', { status: 'authenticated', email: 'x7k2@privaterelay.appleid.com' }, 'Signed in with Apple'],
    ['an address', { status: 'authenticated', email: 'a@b.co' }, 'Signed in as a@b.co'],
    ['no address', { status: 'authenticated', email: null }, 'Signed in'],
  ] as const)('says who is signed in for %s, once on the page', (_label, auth, words) => {
    useAuthStore.setState(auth);
    renderYou();
    expect(screen.getByTestId('you-account-line')).toHaveTextContent(words);
    expect(screen.queryAllByText(new RegExp(words.replace(/[.]/g, '\\.')))).toHaveLength(1);
    expect(screen.queryByText(/privaterelay/)).toBeNull();
  });

  it('says nothing about the account while the sign-in state is loading', () => {
    useAuthStore.setState({ status: 'loading' });
    renderYou();
    expect(screen.queryByTestId('you-account-line')).toBeNull();
  });

  it('opens Share from its one filled button', () => {
    const onOpen = renderYou();
    fireEvent.press(screen.getByTestId('you-share'));
    expect(onOpen).toHaveBeenCalledWith('share');
    expect(screen.queryByText('Your card')).toBeNull();
  });
});

// Inventory rows 20, 21, 24.
describe('You: the Plus row', () => {
  it('has no value for a free user and opens the paywall, never "Try free"', () => {
    const onOpen = renderYou();
    const row = screen.getByTestId('settings-plus');
    expect(row.props.accessibilityLabel).toBe('Fairly Sure Plus');
    expect(screen.queryByText('Active')).toBeNull();
    expect(screen.queryByText(/Try free/)).toBeNull();
    fireEvent.press(row);
    expect(onOpen).toHaveBeenCalledWith('paywall');
  });

  it.each(['trial', 'monthly', 'annual', 'lifetime'] as const)(
    'reads Active for a %s subscriber and opens the Plus page',
    (source) => {
      useEntitlementStore.setState({
        entitlement: { is_plus: true, source, expires_at: null },
        isPlus: true,
      });
      const onOpen = renderYou();
      const row = screen.getByTestId('settings-plus');
      expect(row.props.accessibilityLabel).toBe('Fairly Sure Plus, Active');
      fireEvent.press(row);
      expect(onOpen).toHaveBeenCalledWith('plus');
      expect(onOpen).not.toHaveBeenCalledWith('paywall');
    },
  );

  it('is gone under the under-13 rule, with a Plus mirror too', () => {
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'annual', expires_at: null },
      isPlus: true,
    });
    useAgeStore.setState({ localOnly: true });
    renderYou();
    expect(screen.queryByTestId('settings-plus')).toBeNull();
    expect(screen.queryByText(/Fairly Sure Plus/)).toBeNull();
    // Share stays.
    expect(screen.getByTestId('you-share')).toBeTruthy();
  });
});

// Inventory rows 26, 35, 35a, 51, 76.
describe('You: the settings rows', () => {
  const label = (id: string) => screen.getByTestId(id).props.accessibilityLabel as string;

  it('lists the six rows in order, Categories with no value', async () => {
    renderYou(lockOf('ready'));
    await screen.findByTestId('you-privacy');
    expect(label('settings-categories')).toBe('Categories');
    expect(screen.queryByTestId('settings-categories-value')).toBeNull();
    const ids = ['settings-categories', 'you-notifications', 'you-appearance', 'you-privacy', 'you-help', 'you-advanced'];
    const drawn = screen.UNSAFE_root
      .findAll((n: { type: unknown; props: Record<string, unknown> }) => typeof n.type === 'string' && ids.includes(n.props.testID as string))
      .map((n: { props: Record<string, unknown> }) => n.props.testID);
    expect([...new Set(drawn)]).toEqual(ids);
    expect(label('you-help')).toBe('Help');
    expect(label('you-advanced')).toBe('Advanced');
  });

  it.each([
    [true, 'granted', 'On'],
    [true, null, 'On'],
    [true, 'undetermined', 'Not allowed yet'],
    [true, 'denied', 'Off in iOS Settings'],
    [false, 'granted', 'Off'],
    [false, 'denied', 'Off'],
  ] as const)('reads Notifications, setting on: %s, iOS %s, as "%s"', (enabled, permission, words) => {
    useSettingsStore.setState({ notificationsEnabled: enabled, notificationPermission: permission });
    renderYou();
    expect(screen.getByTestId('you-notifications-value')).toHaveTextContent(words);
    expect(label('you-notifications')).toBe(`Notifications, ${words}`);
  });

  it('follows the permission when iOS answers', () => {
    useSettingsStore.setState({ notificationsEnabled: true, notificationPermission: 'denied' });
    renderYou();
    expect(screen.getByTestId('you-notifications-value')).toHaveTextContent('Off in iOS Settings');
    act(() => useSettingsStore.setState({ notificationPermission: 'granted' }));
    expect(screen.getByTestId('you-notifications-value')).toHaveTextContent('On');
  });

  it.each([
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
  ] as const)('reads Appearance %s as "%s"', (appearance, words) => {
    useSettingsStore.setState({ appearance });
    renderYou();
    expect(label('you-appearance')).toBe(`Appearance, ${words}`);
  });

  it.each([
    [false, 'ready', 'Face ID', 'Lock off'],
    [true, 'ready', 'Face ID', 'Face ID on'],
    [true, 'ready', 'Touch ID', 'Touch ID on'],
    [true, 'ready', 'your passcode', 'Passcode on'],
    [true, 'no_passcode', 'your passcode', 'Lock off'],
  ] as const)('reads Privacy (switch %s, %s, %s) as "%s"', async (appLock, support, method, words) => {
    useSettingsStore.setState({ appLock });
    renderYou(lockOf(support, method));
    expect(await screen.findByTestId('you-privacy-value')).toHaveTextContent(words);
    expect(label('you-privacy')).toBe(`Privacy, ${words}`);
  });

  // Row 35, as 1.3.0 (C4) changed it: Privacy also holds What leaves this
  // phone, so the row is there where the phone can't lock, with no value.
  it('keeps the Privacy row, with no value, where the phone can’t lock or with nothing to ask', async () => {
    renderYou(lockOf('unsupported'));
    expect(await screen.findByTestId('you-privacy')).toBeTruthy();
    expect(label('you-privacy')).toBe('Privacy');
    expect(screen.queryByTestId('you-privacy-value')).toBeNull();
    screen.unmount();
    renderYou();
    expect(screen.getByTestId('you-privacy')).toBeTruthy();
    expect(screen.queryByTestId('you-privacy-value')).toBeNull();
  });

  it('waits for the lock’s answer before drawing the row, so its value never comes late', async () => {
    renderYou(lockOf('ready'));
    expect(screen.queryByTestId('you-privacy')).toBeNull();
    expect(await screen.findByTestId('you-privacy-value')).toHaveTextContent('Lock off');
  });

  it.each([
    ['settings-categories', 'categories'],
    ['you-notifications', 'notifications'],
    ['you-appearance', 'appearance'],
    ['you-privacy', 'privacy'],
    ['you-help', 'help'],
    ['you-advanced', 'advanced'],
  ] as const)('opens %s’s page from the whole row', async (id, target) => {
    const onOpen = renderYou(lockOf('ready'));
    fireEvent.press(await screen.findByTestId(id));
    expect(onOpen).toHaveBeenCalledWith(target);
    expect(screen.getByTestId(id).props.accessibilityRole).toBe('button');
  });

  // Roadmap step 80: no capsule buttons inside rows, and no switch on You itself.
  it('holds no switch: every setting is a page away', () => {
    renderYou();
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
    expect(screen.queryByTestId('toggle-coach-row')).toBeNull();
    expect(screen.queryByTestId('toggle-streak-row')).toBeNull();
    expect(screen.queryByTestId('toggle-notifications-row')).toBeNull();
    // No capsule buttons left: every button is a row, or Share.
    expect(screen.queryByText('Read')).toBeNull();
    expect(screen.queryByText('See Plus')).toBeNull();
  });
});

describe('You: the foot', () => {
  it('ends on the version, with no build number', () => {
    renderYou();
    expect(screen.getByTestId('you-version')).toHaveTextContent(/^Fairly Sure 1\.2\.0$/);
  });

  it('opens Sign in and Erase for a guest', () => {
    const onOpen = renderYou();
    const signIn = screen.getByTestId('settings-sign-in');
    expect(within(signIn).getByText('Back up and use on another phone.')).toBeTruthy();
    expect(signIn.props.accessibilityLabel).toBe('Sign in, Back up and use on another phone.');
    fireEvent.press(signIn);
    expect(onOpen).toHaveBeenCalledWith('account');
    fireEvent.press(screen.getByTestId('settings-delete'));
    expect(onOpen).toHaveBeenCalledWith('delete');
    expect(screen.getByText('Erase your data on this phone')).toBeTruthy();
    // Said once, on the summary (row 5 went).
    expect(screen.queryByText(/Not signed in/)).toBeNull();
  });
});
