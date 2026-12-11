// You's routes (app/(tabs)/you/*, 1.2.0): where each row goes, and what each
// route passes its page. Tested from here: a test file under app/ would be a
// route. Hrefs are cast `as never`, so nothing type-checks them: these do.

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ensureBillingStarted } from '@/billing/init';
import { lockSupport } from '@/lock/appLock';
import { askForReminders } from '@/notifications/permission';
import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePaywallStore } from '@/store/paywallStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { FREE_ENTITLEMENT } from '@/types';

import AdvancedScreen from '../../../app/(tabs)/you/advanced';
import AppearanceScreen from '../../../app/(tabs)/you/appearance';
import HelpScreen from '../../../app/(tabs)/you/help';
import YouScreen from '../../../app/(tabs)/you/index';
import NotificationsScreen from '../../../app/(tabs)/you/notifications';
import PlusScreen from '../../../app/(tabs)/you/plus';
import PrivacyScreen from '../../../app/(tabs)/you/privacy';
import WhatLeavesScreen from '../../../app/(tabs)/you/what-leaves';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
const mockScrollToTop = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useScrollToTop: (ref: unknown) => mockScrollToTop(ref),
}));
jest.mock('@/lock/appLock', () => ({
  lockSupport: jest.fn(async () => 'ready'),
  lockMethod: jest.fn(async () => 'Face ID'),
  passcodeSettingsPage: jest.fn(async () => 'Face ID & Passcode'),
}));
jest.mock('@/notifications/permission', () => ({ askForReminders: jest.fn(async () => 'granted') }));
jest.mock('@/billing/init', () => ({ ensureBillingStarted: jest.fn(async () => true) }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
  useAuthStore.setState({ accountsAvailable: true, status: 'guest', email: null });
});

afterEach(() => {
  __setPersistenceForTests(null);
  act(() => __resetAgeStoreForTests());
});

describe('You’s top page route', () => {
  it.each([
    ['you-share', '/share'],
    ['settings-plus', '/paywall?from=settings'],
    ['settings-categories', '/you/categories'],
    ['you-notifications', '/you/notifications'],
    ['you-appearance', '/you/appearance'],
    ['you-privacy', '/you/privacy'],
    ['you-help', '/you/help'],
    ['you-advanced', '/you/advanced'],
    ['settings-sign-in', '/account'],
    ['settings-delete', '/account/delete'],
  ])('sends %s to %s', async (id, href) => {
    render(<YouScreen />);
    fireEvent.press(await screen.findByTestId(id));
    expect(mockRouter.push).toHaveBeenCalledWith(href);
    expect(mockRouter.push).toHaveBeenCalledTimes(1);
  });

  it('sends a subscriber’s Plus row to the Plus page, not the paywall', async () => {
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'annual', expires_at: null },
      isPlus: true,
    });
    render(<YouScreen />);
    fireEvent.press(await screen.findByTestId('settings-plus'));
    expect(mockRouter.push).toHaveBeenCalledWith('/you/plus');
  });

  it('reads the phone’s lock for the Privacy row, and scrolls to the top on a second tap of the tab', async () => {
    useSettingsStore.setState({ appLock: true });
    render(<YouScreen />);
    expect(await screen.findByTestId('you-privacy-value')).toHaveTextContent('Face ID on');
    expect(mockScrollToTop).toHaveBeenCalled();
    expect(mockScrollToTop.mock.calls[0][0]).toHaveProperty('current');
  });
});

describe('You’s pages’ routes', () => {
  it('Notifications asks iOS through askForReminders', async () => {
    useSettingsStore.setState({ notificationsEnabled: false, notificationPermission: 'undetermined' });
    render(<NotificationsScreen />);
    await act(async () => {
      fireEvent.press(screen.getByTestId('toggle-notifications-row'));
    });
    expect(askForReminders).toHaveBeenCalledTimes(1);
    useSettingsStore.setState({ notificationPermission: null });
  });

  it('Appearance draws its three choices', () => {
    render(<AppearanceScreen />);
    expect(screen.getByTestId('appearance-system')).toBeTruthy();
    expect(screen.getByTestId('appearance-light')).toBeTruthy();
    expect(screen.getByTestId('appearance-dark')).toBeTruthy();
  });

  it('Privacy reads the phone’s lock', async () => {
    render(<PrivacyScreen />);
    expect((await screen.findByTestId('toggle-app-lock-row')).props.accessibilityLabel).toBe('Lock with Face ID');
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  });

  // 1.3.0 C4: What leaves this phone, pushed in You's stack.
  it('Privacy opens What leaves this phone in the tab', async () => {
    render(<PrivacyScreen />);
    fireEvent.press(await screen.findByTestId('privacy-leaves-phone'));
    expect(mockRouter.push).toHaveBeenCalledWith('/you/what-leaves');
  });

  // Before 1.3.0 a phone that can't lock went back to You's top page; the
  // page now holds What leaves this phone there too.
  it('Privacy stays on a phone that can’t lock, with What leaves this phone alone', async () => {
    (lockSupport as jest.Mock).mockResolvedValueOnce('unsupported');
    render(<PrivacyScreen />);
    expect(await screen.findByTestId('privacy-leaves-phone')).toBeTruthy();
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
    expect(screen.queryByTestId('toggle-app-lock-row')).toBeNull();
  });

  it('What leaves this phone scrolls, with its headings and the policy', () => {
    render(<WhatLeavesScreen />);
    expect(screen.getByTestId('you-what-leaves-scroll')).toBeTruthy();
    expect(screen.getAllByRole('header').map((h) => h.props.children)).toEqual([
      'On this phone',
      'Sent from this phone',
    ]);
    expect(screen.getByTestId('leaves-phone-policy')).toBeTruthy();
  });

  it('Help opens How scoring works as the root sheet', () => {
    render(<HelpScreen />);
    fireEvent.press(screen.getByTestId('settings-scoring'));
    expect(mockRouter.push).toHaveBeenCalledWith('/scoring');
  });

  it('Advanced offers the test data in a development build', () => {
    expect(__DEV__).toBe(true);
    render(<AdvancedScreen />);
    fireEvent.press(screen.getByTestId('you-dev-seed'));
    expect(mockRouter.push).toHaveBeenCalledWith('/dev/seed');
  });

  it('Plus starts billing before Restore, and signs a guest in with the account sheet', async () => {
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'trial', expires_at: null },
      isPlus: true,
    });
    const restore = jest.fn(async () => true);
    const realRestore = usePaywallStore.getState().restore;
    usePaywallStore.setState({ restore });
    try {
      render(<PlusScreen />);
      expect(ensureBillingStarted).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.getByTestId('plus-restore')).toBeEnabled());
      fireEvent.press(screen.getByTestId('plus-coach-sign-in'));
      expect(mockRouter.push).toHaveBeenCalledWith('/account');
    } finally {
      usePaywallStore.setState({ restore: realRestore });
    }
  });

  it('Plus never starts billing under the under-13 rule', () => {
    useAgeStore.setState({ localOnly: true });
    render(<PlusScreen />);
    expect(ensureBillingStarted).not.toHaveBeenCalled();
    expect(screen.getByTestId('plus-local-only')).toBeTruthy();
  });
});
