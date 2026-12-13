// The privacy-change notice (1.3.0, A4) through real navigation: the opener
// as the root layout calls it (`usePrivacyNoticeOpener`), the real sheet
// (app/privacy-notice.tsx) declared as app/_layout.tsx declares it, stand-ins
// for Today, the Warm-up and Resolve, and the settings store over a record in
// memory, so "after a restart" is a second read of what was written.

// First, so the mock below is the one cached before expo-router's testing
// library registers its own (as weekCardRoutes.test.tsx does).
import 'react-native-reanimated';
import { openBrowserAsync } from 'expo-web-browser';
import { Platform, StyleSheet, Text } from 'react-native';
import { router, Stack, Tabs } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';
import { render } from '@testing-library/react-native';

import { LAST_LINE_SLACK } from '@/components/ui/lastLineSlack';
import { PRIVACY_NOTICE_VERSION, PRIVACY_POLICY_URL } from '@/constants/app';
import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { __resetLockStoreForTests, useLockStore } from '@/store/lockStore';
import {
  __setEarlierUseProbeForTests,
  __setPersistenceForTests,
  selectPrivacyNoticeDue,
  useSettingsStore,
  type SettingsPersistence,
  type StoredSettings,
} from '@/store/settingsStore';

import PrivacyNoticeScreen from '../../../app/privacy-notice';

import { PRIVACY_NOTICES, privacyNoticeFor } from './privacyNoticeCopy';
import { PrivacyNoticeSheet } from './PrivacyNoticeSheet';
import { PRIVACY_NOTICE_DELAY_MS, usePrivacyNoticeOpener } from './usePrivacyNoticeOpener';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return { __esModule: true, ...actual, default: actual.default, useReducedMotion: () => true };
});
// Watched: the notice counts nothing.
jest.mock('@/analytics/track', () => ({ track: jest.fn(async () => {}) }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

/** Set per test: whether the root layout has decided the launch. */
let launched = true;

/** As app/_layout.tsx calls the opener and declares the sheet; no wait, so the tests don't sleep. */
function RootLayout() {
  usePrivacyNoticeOpener(launched, 0);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="privacy-notice"
        options={{ presentation: 'formSheet', sheetAllowedDetents: [0.75, 1.0], sheetGrabberVisible: true }}
      />
      <Stack.Screen name="resolve/[id]" options={{ presentation: 'formSheet' }} />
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

const page = (name: string) =>
  function StandIn() {
    return <Text testID={`page-${name}`}>{name}</Text>;
  };

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': page('today'),
  '(tabs)/insights': page('insights'),
  'warmup/index': page('warmup'),
  'resolve/[id]': page('resolve'),
  'privacy-notice': PrivacyNoticeScreen,
};

/** A settings record in memory, every save kept; `failSaves` makes each write fail. */
function memoryRecord(initial: Partial<StoredSettings>, { failSaves = false } = {}) {
  let stored: Partial<StoredSettings> | null = initial;
  const persistence: SettingsPersistence = {
    async load() {
      return stored;
    },
    async save(s) {
      if (failSaves) throw new Error('storage');
      stored = s;
    },
  };
  return { persistence, stored: () => stored };
}

/** A launch: the settings read from the record, as the root layout reads them. */
async function launch(persistence: SettingsPersistence): Promise<void> {
  __setPersistenceForTests(persistence);
  await act(async () => {
    await useSettingsStore.getState().hydrate();
  });
}

/** An existing install updating to this build: a record with no notice acknowledged. */
const UPDATING: Partial<StoredSettings> = { notificationsEnabled: false };

const noticeShown = () => screen.queryByTestId('privacy-notice-title') !== null;

/**
 * Long enough for the opener's timer (0 here) and a render, with nothing
 * opening. renderRouter runs on Jest's fake timers, so they are moved on.
 */
async function settle(): Promise<void> {
  await act(async () => {
    jest.advanceTimersByTime(50);
  });
}

beforeEach(() => {
  launched = true;
  __resetLockStoreForTests();
  useAuthStore.setState({ accountsAvailable: true, status: 'guest', email: null });
  (openBrowserAsync as jest.Mock).mockClear();
});

afterEach(() => {
  __setPersistenceForTests(null);
  act(() => __resetAgeStoreForTests());
  jest.restoreAllMocks();
  // renderRouter turns Jest's fake timers on; each test starts on real ones.
  jest.useRealTimers();
});

describe('the notice’s words', () => {
  it('this build’s version has its entry, word for word', () => {
    expect(PRIVACY_NOTICE_VERSION).toBe(1);
    expect(privacyNoticeFor()).toEqual({
      title: 'What changed',
      lead: 'In a week with a scored answer, the weekly digest now says how it went:',
      points: ['How many predictions were scored', 'How many happened', 'How many you expected'],
      after: [
        'That takes the place of how many are open.',
        'With the app lock on, it says only that your week is ready and how many are open.',
      ],
    });
  });

  it('never names an age', () => {
    for (const notice of Object.values(PRIVACY_NOTICES)) {
      expect(`${notice.title} ${notice.lead} ${notice.points.join(' ')} ${notice.after.join(' ')}`).not.toMatch(/\d+\s*(years?|or older)|\bage\b|13/i);
    }
  });

  it('waits past the launch page before it rises', () => {
    expect(PRIVACY_NOTICE_DELAY_MS).toBeGreaterThanOrEqual(1400);
  });
});

describe('the notice: when it shows', () => {
  it('shows on Today when due: the title, the two lines, the link and one button', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    expect(selectPrivacyNoticeDue(useSettingsStore.getState())).toBe(true);
    const view = renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByTestId('privacy-notice-title')).toHaveTextContent('What changed');
    expect(view.getPathname()).toBe('/privacy-notice');
    expect(screen.getByTestId('privacy-notice-title').props.accessibilityRole).toBe('header');
    const copy = privacyNoticeFor()!;
    const body = within(screen.getByTestId('privacy-notice-body'));
    for (const line of [copy.lead, ...copy.points, ...copy.after]) {
      expect(body.getByText(line)).toBeTruthy();
    }
    expect(screen.getByTestId('privacy-notice-policy')).toHaveTextContent('Privacy policy');
    expect(screen.getByTestId('privacy-notice-ok')).toHaveTextContent('OK');
    // One button and the link: no second choice, no ×.
    expect(within(screen.getByTestId('privacy-notice')).getAllByRole('button')).toHaveLength(2);
    // Nothing counted for showing it.
    const { track } = jest.requireMock('@/analytics/track') as { track: jest.Mock };
    expect(track).not.toHaveBeenCalled();
  });

  it('never on a fresh install, which records it seen at the first read', async () => {
    // No record at all, and nothing earlier in the database: a fresh install.
    __setEarlierUseProbeForTests(async () => false);
    try {
      await launch({ load: async () => null, save: async () => {} });
      expect(selectPrivacyNoticeDue(useSettingsStore.getState())).toBe(false);
      renderRouter(routes, { initialUrl: '/' });
      await settle();
      expect(noticeShown()).toBe(false);
    } finally {
      __setEarlierUseProbeForTests(null);
    }
  });

  it('not before the settings are read', async () => {
    __setPersistenceForTests(memoryRecord(UPDATING).persistence);
    act(() => useSettingsStore.setState({ hydrated: false, privacyNoticeAcknowledged: null }));
    renderRouter(routes, { initialUrl: '/' });
    await settle();
    expect(noticeShown()).toBe(false);
    await act(async () => {
      await useSettingsStore.getState().hydrate();
    });
    expect(await screen.findByTestId('privacy-notice-title')).toBeTruthy();
  });

  it('not before the launch is decided', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    launched = false;
    renderRouter(routes, { initialUrl: '/' });
    await settle();
    expect(noticeShown()).toBe(false);
  });

  it('not over the Warm-up: it waits for Today', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    const view = renderRouter(routes, { initialUrl: '/warmup' });
    await settle();
    expect(screen.getByTestId('page-warmup')).toBeTruthy();
    expect(noticeShown()).toBe(false);
    act(() => router.replace('/' as never));
    expect(await screen.findByTestId('privacy-notice-title')).toBeTruthy();
    expect(view.getPathname()).toBe('/privacy-notice');
  });

  it('not while the app is locked, nor under the lock’s cover; after the unlock it shows', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    act(() => useLockStore.setState({ locked: true, covered: false }));
    renderRouter(routes, { initialUrl: '/' });
    await settle();
    expect(noticeShown()).toBe(false);
    act(() => useLockStore.setState({ locked: false, covered: true }));
    await settle();
    expect(noticeShown()).toBe(false);
    act(() => useLockStore.setState({ locked: false, covered: false }));
    expect(await screen.findByTestId('privacy-notice-title')).toBeTruthy();
  });

  it('not over another sheet: it waits until Today is in front again', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    // Held by the lock while Resolve opens over Today (a reminder's tap).
    act(() => useLockStore.setState({ locked: true }));
    const view = renderRouter(routes, { initialUrl: '/' });
    act(() => router.push('/resolve/p1' as never));
    act(() => useLockStore.setState({ locked: false }));
    await settle();
    expect(view.getPathname()).toBe('/resolve/p1');
    expect(noticeShown()).toBe(false);
    act(() => router.back());
    expect(await screen.findByTestId('privacy-notice-title')).toBeTruthy();
    expect(view.getPathname()).toBe('/privacy-notice');
  });

  it('not on another tab', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    renderRouter(routes, { initialUrl: '/insights' });
    await settle();
    expect(screen.getByTestId('page-insights')).toBeTruthy();
    expect(noticeShown()).toBe(false);
  });

  it('to a guest and to a local-only phone alike', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    act(() => useAgeStore.setState({ localOnly: true }));
    useAuthStore.setState({ status: 'guest' });
    renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByTestId('privacy-notice-title')).toHaveTextContent('What changed');
  });
});

// Web playtest of 1.3.0: the notice read as a plain heading, text and two
// buttons. Its root is modal for VoiceOver, and on web a dialog named by its
// title. (None of the other sheets mark themselves yet.)
describe('the notice: read as a dialog', () => {
  const realOS = Platform.OS;
  afterEach(() => {
    Platform.OS = realOS;
  });

  it('on the iPhone, its root is modal', async () => {
    await launch(memoryRecord(UPDATING).persistence);
    renderRouter(routes, { initialUrl: '/' });
    const root = await screen.findByTestId('privacy-notice');
    expect(root.props.accessibilityViewIsModal).toBe(true);
    // The role and the name are web's; VoiceOver reads the title, a header, first.
    expect(root.props.role).toBeUndefined();
  });

  it('on web, a modal dialog named "What changed"', async () => {
    __setPersistenceForTests(memoryRecord(UPDATING).persistence);
    Platform.OS = 'web';
    const view = render(<PrivacyNoticeSheet onClose={jest.fn()} />);
    const root = screen.getByTestId('privacy-notice');
    expect(root.props.role).toBe('dialog');
    expect(root.props['aria-label']).toBe('What changed');
    expect(root.props['aria-label']).toBe(privacyNoticeFor()!.title);
    expect(root.props.accessibilityViewIsModal).toBe(true);
    // Closed here, so its acknowledgement lands in this test's record.
    view.unmount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  });
});

// Code review of 1.3.0: the detents are fixed (0.75 and 1.0), so at the
// largest text OK is reached by scrolling: it is inside the one scroll view,
// after the title, the paragraph and the link, never pinned outside it.
describe('the notice: at the largest text', () => {
  it('keeps OK inside the scroll view, after everything else', async () => {
    __setPersistenceForTests(memoryRecord(UPDATING).persistence);
    const view = render(<PrivacyNoticeSheet onClose={jest.fn()} />);
    const root = screen.getByTestId('privacy-notice');
    expect(root.type).toBe('RCTScrollView');
    const order = within(root)
      .getAllByTestId(/^privacy-notice-/)
      .map((n) => n.props.testID as string);
    expect(order).toEqual([
      'privacy-notice-title',
      'privacy-notice-body',
      'privacy-notice-policy',
      'privacy-notice-ok',
    ]);
    // Closed here, so its acknowledgement lands in this test's record.
    view.unmount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  });

  // The title and every paragraph and point carry the last-line slack, so at
  // any text size iOS draws each one's last line (lastLineSlack.ts; How
  // scoring works lost one in 1.3.0). Drawn whole is seen only on a device.
  it('gives the title and every paragraph the last-line slack, each whole', async () => {
    __setPersistenceForTests(memoryRecord(UPDATING).persistence);
    const view = render(<PrivacyNoticeSheet onClose={jest.fn()} />);
    const notice = privacyNoticeFor()!;
    type Instance = ReturnType<typeof screen.getByTestId>;
    const body = screen.getByTestId('privacy-notice-body').findAll((n: Instance) => n.type === 'Text');
    const words = body.map((t: Instance) => t.props.children).filter((w: unknown) => w !== '•');
    expect(words).toEqual([notice.lead, ...notice.points, ...notice.after]);
    for (const text of [screen.getByTestId('privacy-notice-title'), ...body]) {
      expect(StyleSheet.flatten(text.props.style).paddingBottom).toBe(LAST_LINE_SLACK);
    }
    // Closed here, so its acknowledgement lands in this test's record.
    view.unmount();
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  });
});

describe('the notice: closing it', () => {
  it('OK closes it, stores it seen, and it doesn’t come back, nor after a restart', async () => {
    const rec = memoryRecord(UPDATING);
    await launch(rec.persistence);
    const view = renderRouter(routes, { initialUrl: '/' });
    fireEvent.press(await screen.findByTestId('privacy-notice-ok'));
    await waitFor(() => expect(view.getPathname()).toBe('/'));
    await waitFor(() => expect(rec.stored()).toMatchObject({ privacyNoticeAcknowledged: PRIVACY_NOTICE_VERSION }));
    expect(selectPrivacyNoticeDue(useSettingsStore.getState())).toBe(false);
    await settle();
    expect(noticeShown()).toBe(false);
    expect(view.getPathname()).toBe('/');

    // A restart: the settings read again from what was written.
    screen.unmount();
    await launch(rec.persistence);
    expect(selectPrivacyNoticeDue(useSettingsStore.getState())).toBe(false);
    renderRouter(routes, { initialUrl: '/' });
    await settle();
    expect(noticeShown()).toBe(false);
  });

  it('a swipe down stores it seen too', async () => {
    const rec = memoryRecord(UPDATING);
    await launch(rec.persistence);
    const view = renderRouter(routes, { initialUrl: '/' });
    await screen.findByTestId('privacy-notice-title');
    // What a swipe does to the stack: the sheet is popped, never pressed.
    act(() => router.back());
    await waitFor(() => expect(view.getPathname()).toBe('/'));
    await waitFor(() => expect(rec.stored()).toMatchObject({ privacyNoticeAcknowledged: PRIVACY_NOTICE_VERSION }));
    await settle();
    expect(noticeShown()).toBe(false);
  });

  it('the policy link opens the policy and counts as seen; the sheet stays for OK', async () => {
    const rec = memoryRecord(UPDATING);
    await launch(rec.persistence);
    const view = renderRouter(routes, { initialUrl: '/' });
    fireEvent.press(await screen.findByTestId('privacy-notice-policy'));
    expect(openBrowserAsync).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
    await waitFor(() => expect(rec.stored()).toMatchObject({ privacyNoticeAcknowledged: PRIVACY_NOTICE_VERSION }));
    expect(view.getPathname()).toBe('/privacy-notice');
    fireEvent.press(screen.getByTestId('privacy-notice-ok'));
    await waitFor(() => expect(view.getPathname()).toBe('/'));
  });

  it('a write that fails still closes it; it may show at the next launch', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const rec = memoryRecord(UPDATING, { failSaves: true });
    await launch(rec.persistence);
    const view = renderRouter(routes, { initialUrl: '/' });
    fireEvent.press(await screen.findByTestId('privacy-notice-ok'));
    await waitFor(() => expect(view.getPathname()).toBe('/'));
    // Not again in this run.
    await settle();
    expect(noticeShown()).toBe(false);
    // The record never took it: the next launch shows it again.
    expect(rec.stored()).not.toHaveProperty('privacyNoticeAcknowledged');
    screen.unmount();
    await launch(rec.persistence);
    expect(selectPrivacyNoticeDue(useSettingsStore.getState())).toBe(true);
  });
});
