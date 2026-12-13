import { openBrowserAsync } from 'expo-web-browser';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { CoachPanel } from '@/components/stats/CoachPanel';
import { LAST_LINE_SLACK } from '@/components/ui/lastLineSlack';
import { PRIVACY_POLICY_URL } from '@/constants/app';
import { __setDeviceLocaleForTests } from '@/constants/locale';
import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { FREE_ENTITLEMENT } from '@/types';

import { COACH, leavesPhoneSections, PLUS_PAYMENT, type LeavesPhoneState } from './leavesPhoneCopy';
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
  coachSends: false,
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
      { ...BASE, signedIn: true, plus: true, coachSends: true },
    ],
    ['Plus with the Coach off', { signedIn: true, plus: true }, { ...BASE, signedIn: true, plus: true }],
    [
      'a guest with Plus and the Coach on',
      { plus: true, coachOn: true },
      { ...BASE, plus: true, coachSends: false },
    ],
    ['a local-only phone', { localOnly: true }, { ...BASE, localOnly: true }],
    [
      'a local-only phone with a frozen account',
      { localOnly: true, signedIn: true, plus: true, coachOn: true },
      { ...BASE, localOnly: true, signedIn: true, plus: true },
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

// Web playtest of 1.3.0: a guest with Plus and the Coach's switch on read the
// Coach's sentence, but the Coach needs a sign-in. The line follows the Coach
// panel's own rule (coachGate): where it offers "Get feedback", and nowhere else.
describe('What leaves this phone: the Coach’s line', () => {
  it('a guest with Plus and the switch on: no Coach line, the payment line stays', () => {
    set({ plus: true, coachOn: true });
    render(<LeavesPhonePage />);
    expect(drawn()).not.toContain(COACH);
    expect(drawn()).toContain(PLUS_PAYMENT);
  });

  it('signed in with Plus and the switch on: the Coach line', () => {
    set({ signedIn: true, plus: true, coachOn: true });
    render(<LeavesPhonePage />);
    expect(drawn()).toContain(COACH);
    expect(drawn()).toContain(PLUS_PAYMENT);
  });

  it('signed in with Plus and the switch off: no Coach line', () => {
    set({ signedIn: true, plus: true, coachOn: false });
    render(<LeavesPhonePage />);
    expect(drawn()).not.toContain(COACH);
    expect(drawn()).toContain(PLUS_PAYMENT);
  });

  it('agrees with the Coach panel in every state: the line only where it offers Get feedback', () => {
    for (const localOnly of [false, true]) {
      for (const signedIn of [false, true]) {
        for (const plus of [false, true]) {
          for (const coachOn of [false, true]) {
            set({ localOnly, signedIn, plus, coachOn });
            const page = render(<LeavesPhonePage />);
            const line = drawn().includes(COACH);
            page.unmount();
            const panel = render(<CoachPanel upsell={false} />);
            const offers = screen.queryByTestId('coach-ask') !== null;
            panel.unmount();
            // The state rides along, so a failure names it.
            const state = { localOnly, signedIn, plus, coachOn };
            expect({ ...state, line }).toEqual({ ...state, line: offers });
            expect(line).toBe(!localOnly && signedIn && plus && coachOn);
          }
        }
      }
    }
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

  // A long page: each heading and statement carries the last-line slack, so
  // iOS draws its last line (lastLineSlack.ts; How scoring works lost one in
  // 1.3.0). Drawn whole is seen only on a device.
  it('gives each heading and statement the last-line slack', () => {
    set({ signedIn: true, plus: true, coachOn: true });
    render(<LeavesPhonePage />);
    const texts = [...screen.getAllByRole('header'), ...screen.getAllByTestId('leaves-phone-line')];
    expect(texts.length).toBeGreaterThan(4);
    for (const text of texts) {
      expect(StyleSheet.flatten(text.props.style).paddingBottom).toBe(LAST_LINE_SLACK);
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
