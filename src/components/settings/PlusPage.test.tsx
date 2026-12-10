import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import * as revenuecat from '@/billing/revenuecat';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePaywallStore } from '@/store/paywallStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { FREE_ENTITLEMENT, type EntitlementSource } from '@/types';

import { PlusPage } from './PlusPage';
import { COACH_DISCLOSURE, COACH_SIGN_IN_FOOTER } from './youCopy';

// You, then Fairly Sure Plus (inventory rows 21, 23, 53, 53a, 53b, 77).

const realPaywall = usePaywallStore.getState();
let restore: jest.Mock<Promise<boolean>, []>;
let manageSubscription: jest.Mock<Promise<void>, []>;

function subscriber(source: EntitlementSource) {
  useEntitlementStore.setState({ entitlement: { is_plus: true, source, expires_at: null }, isPlus: true });
}

const renderPage = (billingReady = true, onSignIn = jest.fn()) => {
  render(<PlusPage billingReady={billingReady} onSignIn={onSignIn} />);
  return onSignIn;
};

beforeEach(() => {
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  restore = jest.fn(async () => true);
  manageSubscription = jest.fn(async () => {});
  usePaywallStore.setState({ restore, manageSubscription, restoring: false, notice: null });
  useAuthStore.setState({ accountsAvailable: true, status: 'authenticated', email: 'a@b.co' });
  useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
});

afterEach(() => {
  __setPersistenceForTests(null);
  usePaywallStore.setState({
    restore: realPaywall.restore,
    manageSubscription: realPaywall.manageSubscription,
    restoring: false,
    notice: null,
  });
});

describe('Plus: by source', () => {
  it('leads with the trial during one', () => {
    subscriber('trial');
    renderPage();
    expect(screen.getByTestId('plus-lead')).toHaveTextContent(
      'Your trial is running. Coach and Trends are unlocked.',
    );
    expect(screen.getByTestId('plus-manage')).toBeTruthy();
  });

  it.each(['monthly', 'annual'] as const)('leads with what is unlocked and offers Manage subscription for %s', (source) => {
    subscriber(source);
    renderPage();
    expect(screen.getByTestId('plus-lead')).toHaveTextContent(/^Coach and Trends are unlocked\.$/);
    expect(screen.getByTestId('plus-manage').props.accessibilityLabel).toBe('Manage subscription');
  });

  // Row 53b: nothing renews.
  it('has no Manage subscription for Lifetime, and keeps Restore', () => {
    subscriber('lifetime');
    renderPage();
    expect(screen.getByTestId('plus-lead')).toHaveTextContent(/^Coach and Trends are unlocked\.$/);
    expect(screen.queryByTestId('plus-manage')).toBeNull();
    expect(screen.getByTestId('plus-restore')).toHaveTextContent('Restore purchases');
  });

  it('keeps only Restore for someone whose Plus has lapsed', () => {
    renderPage();
    expect(screen.queryByTestId('plus-lead')).toBeNull();
    expect(screen.queryByTestId('toggle-coach-row')).toBeNull();
    expect(screen.queryByTestId('plus-manage')).toBeNull();
    expect(screen.getByTestId('plus-restore')).toBeTruthy();
  });
});

// Row 53: guideline 5.1.2(i), in full in every state the switch shows.
describe('Plus: Coach (AI)', () => {
  it.each(['trial', 'monthly', 'annual', 'lifetime'] as const)(
    'carries the third-party AI disclosure in full for %s, as one named switch',
    (source) => {
      subscriber(source);
      renderPage();
      const row = screen.getByTestId('toggle-coach-row');
      expect(row.props.accessibilityRole).toBe('switch');
      expect(row.props.accessibilityLabel).toBe('Coach (AI)');
      expect(row.props.accessibilityHint).toBe(COACH_DISCLOSURE);
      expect(screen.getByText(COACH_DISCLOSURE)).toBeTruthy();
      // No "Plus only." here: this is Plus.
      expect(screen.queryByText(/Plus only|for when you have Plus/)).toBeNull();
    },
  );

  it('starts off and turns on', async () => {
    subscriber('annual');
    renderPage();
    expect(screen.getByTestId('toggle-coach-row').props.accessibilityState.checked).toBe(false);
    fireEvent.press(screen.getByTestId('toggle-coach-row'));
    await waitFor(() => expect(useSettingsStore.getState().coachEnabled).toBe(true));
    expect(screen.getByTestId('toggle-coach-row').props.accessibilityState.checked).toBe(true);
  });

  // Row 53a: Coach runs on the server, which needs to know who is asking.
  it('offers a guest subscriber Sign in under the switch, with why', () => {
    subscriber('trial');
    useAuthStore.setState({ status: 'guest', email: null });
    const onSignIn = renderPage();
    expect(screen.getByText(COACH_SIGN_IN_FOOTER)).toBeTruthy();
    fireEvent.press(screen.getByTestId('plus-coach-sign-in'));
    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(screen.getByText(COACH_DISCLOSURE)).toBeTruthy();
  });

  it('offers no Sign in once signed in, or where accounts can’t exist', () => {
    subscriber('annual');
    renderPage();
    expect(screen.queryByTestId('plus-coach-sign-in')).toBeNull();
    expect(screen.queryByText(COACH_SIGN_IN_FOOTER)).toBeNull();
    screen.unmount();
    useAuthStore.setState({ status: 'guest', email: null, accountsAvailable: false });
    renderPage();
    expect(screen.queryByTestId('plus-coach-sign-in')).toBeNull();
  });
});

describe('Plus: the subscription', () => {
  it('opens where the subscription is managed through the store', () => {
    subscriber('annual');
    renderPage();
    fireEvent.press(screen.getByTestId('plus-manage'));
    expect(manageSubscription).toHaveBeenCalledTimes(1);
  });

  // Guideline 3.1.1: Restore stays reachable; as the paywall does it.
  it('restores, says Restoring… meanwhile, and says the store’s answer aloud', async () => {
    subscriber('annual');
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    let finish!: () => void;
    restore.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          usePaywallStore.setState({ restoring: true });
          finish = () => {
            usePaywallStore.setState({ restoring: false, notice: 'nothing_to_restore' });
            resolve(false);
          };
        }),
    );
    renderPage();
    const row = screen.getByTestId('plus-restore');
    expect(row.props.accessibilityLabel).toBe('Restore purchases');
    await act(async () => {
      fireEvent.press(row);
    });
    expect(restore).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('plus-restore')).toHaveTextContent('Restoring…');
    expect(screen.getByTestId('plus-restore')).toBeDisabled();
    await act(async () => finish());
    expect(screen.getByTestId('plus-restore')).toHaveTextContent('Restore purchases');
    expect(screen.getByTestId('plus-notice')).toHaveTextContent('No previous purchase found on this account.');
    expect(announce).toHaveBeenCalledWith('No previous purchase found on this account.');
    announce.mockRestore();
  });

  it('waits for billing to start before Restore can ask the store', () => {
    subscriber('annual');
    renderPage(false);
    expect(screen.getByTestId('plus-restore')).toBeDisabled();
    fireEvent.press(screen.getByTestId('plus-restore'));
    expect(restore).not.toHaveBeenCalled();
    // Apple's page needs no RevenueCat.
    fireEvent.press(screen.getByTestId('plus-manage'));
    expect(manageSubscription).toHaveBeenCalledTimes(1);
  });

  it('drops a notice left from the paywall before the first paint', () => {
    subscriber('annual');
    usePaywallStore.setState({ notice: 'purchased' });
    renderPage();
    expect(screen.queryByTestId('plus-notice')).toBeNull();
    expect(usePaywallStore.getState().notice).toBeNull();
  });

  // 1.2.1 release gate: a failed restore said "Nothing was charged.", the
  // paywall's words for a purchase. The store's real restore over billing's
  // answer, so the store's mapping is what is shown.
  it.each([
    ['a subscriber', () => subscriber('annual')],
    ['someone whose Plus has lapsed', () => {}],
  ])('says a failed restore did not go through for %s, never that nothing was charged', async (_who, arrange) => {
    arrange();
    usePaywallStore.setState({ restore: realPaywall.restore });
    const failed = jest.spyOn(revenuecat, 'restorePurchases').mockResolvedValue({ status: 'failed' });
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    announce.mockClear();
    try {
      renderPage();
      await act(async () => {
        fireEvent.press(screen.getByTestId('plus-restore'));
      });
      await waitFor(() =>
        expect(screen.getByTestId('plus-notice')).toHaveTextContent(
          'Restore didn’t go through. Try again in a moment.',
        ),
      );
      expect(failed).toHaveBeenCalledTimes(1);
      expect(usePaywallStore.getState().notice).toBe('restore_failed');
      expect(screen.queryByText(/[Nn]othing was charged/)).toBeNull();
      expect(announce).toHaveBeenCalledWith('Restore didn’t go through. Try again in a moment.');
      expect(announce).not.toHaveBeenCalledWith(expect.stringMatching(/[Nn]othing was charged/));
      expect(screen.getByTestId('plus-restore')).toHaveTextContent('Restore purchases');
    } finally {
      failed.mockRestore();
      announce.mockRestore();
    }
  });
});
