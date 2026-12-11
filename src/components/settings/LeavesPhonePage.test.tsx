import { openBrowserAsync } from 'expo-web-browser';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { PRIVACY_POLICY_URL } from '@/constants/app';
import { __setDeviceLocaleForTests } from '@/constants/locale';
import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { FREE_ENTITLEMENT } from '@/types';

import { leavesPhoneSections, type LeavesPhoneState } from './leavesPhoneCopy';
import { LeavesPhonePage } from './LeavesPhonePage';

// 1.3.0 C4: the page reads its state from the stores (the age store, the
// sign-in, Plus, the Coach's switch, usage counts through
// `selectUsageStatsOn`) and draws the copy's lines for it, each one text
// element under its heading.

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

/** Each statement as drawn, in order. */
const drawn = () => screen.getAllByTestId('leaves-phone-line').map((t) => t.props.children as string);

/** What the copy gives for a state. */
const lines = (state: LeavesPhoneState) => leavesPhoneSections(state).flatMap((s) => s.lines);

const BASE: LeavesPhoneState = {
  localOnly: false,
  signedIn: false,
  plus: false,
  coachOn: false,
  usageCountsOn: true,
};

function set({
  signedIn = false,
  plus = false,
  coachOn = false,
  analytics = true,
  localOnly = false,
}: {
  signedIn?: boolean;
  plus?: boolean;
  coachOn?: boolean;
  analytics?: boolean;
  localOnly?: boolean;
}) {
  useAuthStore.setState({
    accountsAvailable: true,
    status: signedIn ? 'authenticated' : 'guest',
    email: signedIn ? 'a@b.co' : null,
  });
  useEntitlementStore.setState(
    plus
      ? { entitlement: { is_plus: true, source: 'annual', expires_at: null }, isPlus: true, hydrated: true }
      : { entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true },
  );
  useSettingsStore.setState({ coachEnabled: coachOn, analyticsEnabled: analytics, analyticsChosen: !analytics });
  useAgeStore.setState({ localOnly });
}

beforeEach(() => {
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  // Not Canada: usage counts read as the stored setting.
  __setDeviceLocaleForTests('en-US');
  (openBrowserAsync as jest.Mock).mockClear();
});

afterEach(() => {
  __setPersistenceForTests(null);
  __setDeviceLocaleForTests(null);
  act(() => __resetAgeStoreForTests());
  useSettingsStore.setState({ coachEnabled: false, analyticsEnabled: true, analyticsChosen: false });
});

describe('What leaves this phone: the page by state', () => {
  it.each<[string, Parameters<typeof set>[0], LeavesPhoneState]>([
    ['a guest with usage counts on', {}, BASE],
    ['a guest with usage counts off', { analytics: false }, { ...BASE, usageCountsOn: false }],
    ['signed in', { signedIn: true }, { ...BASE, signedIn: true }],
    [
      'Plus with the Coach on',
      { signedIn: true, plus: true, coachOn: true },
      { ...BASE, signedIn: true, plus: true, coachOn: true },
    ],
    ['Plus with the Coach off', { signedIn: true, plus: true }, { ...BASE, signedIn: true, plus: true }],
    ['a local-only phone', { localOnly: true }, { ...BASE, localOnly: true }],
    [
      'a local-only phone with a frozen account',
      { localOnly: true, signedIn: true, plus: true, coachOn: true },
      { ...BASE, localOnly: true, signedIn: true, plus: true, coachOn: true },
    ],
  ])('%s', (_name, stores, state) => {
    set(stores);
    render(<LeavesPhonePage />);
    expect(drawn()).toEqual(lines(state));
  });

  it('follows a change while open (usage counts turned off)', () => {
    set({});
    render(<LeavesPhonePage />);
    expect(drawn()).toEqual(lines(BASE));
    act(() => useSettingsStore.setState({ analyticsEnabled: false, analyticsChosen: true }));
    expect(drawn()).toEqual(lines({ ...BASE, usageCountsOn: false }));
  });

  // D72 (b): on a phone in Canada, usage counts are off until chosen, and the page says so.
  it('reads usage counts through their one rule: off in Canada until chosen', () => {
    __setDeviceLocaleForTests('en-CA');
    useSettingsStore.setState({ analyticsEnabled: true, analyticsChosen: false });
    useAuthStore.setState({ accountsAvailable: true, status: 'guest', email: null });
    useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
    render(<LeavesPhonePage />);
    expect(drawn()).toEqual(lines({ ...BASE, usageCountsOn: false }));
  });

  it('says nothing while the sign-in state loads, but keeps the policy', () => {
    set({});
    useAuthStore.setState({ status: 'loading' });
    render(<LeavesPhonePage />);
    expect(screen.queryAllByTestId('leaves-phone-line')).toHaveLength(0);
    expect(screen.getByTestId('leaves-phone-policy')).toBeTruthy();
  });
});

describe('What leaves this phone: reading it', () => {
  it('gives each heading the header role, and each statement its own text', () => {
    set({ signedIn: true, plus: true, coachOn: true });
    render(<LeavesPhonePage />);
    const headings = screen.getAllByRole('header');
    expect(headings.map((h) => h.props.children)).toEqual(['On this phone', 'Sent from this phone']);
    for (const line of screen.getAllByTestId('leaves-phone-line')) {
      expect(typeof line.props.children).toBe('string');
    }
  });

  it('opens the privacy policy from the link at the foot, as Help does', () => {
    set({});
    render(<LeavesPhonePage />);
    const link = screen.getByTestId('leaves-phone-policy');
    expect(link.props.accessibilityLabel).toBe('Privacy policy');
    fireEvent.press(link);
    expect(openBrowserAsync).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
  });
});
