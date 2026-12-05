import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Alert, Platform, StyleSheet } from 'react-native';

import { colors, type } from '@/constants/theme';
import {
  SIGN_OUT_CHECK_FAILED,
  SIGN_OUT_FAILED_AFTER_WIPE,
  useAuthStore,
} from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { __resetLockStoreForTests, useLockStore } from '@/store/lockStore';
import { __setPersistenceForTests } from '@/store/settingsStore';
import { SIGN_OUT_FAILED as SIGN_OUT_FAILED_CONST } from '@/supabase/auth';
import { FREE_ENTITLEMENT } from '@/types';

import { BACKED_UP_FOOTER, SIGN_OUT_ANYWAY_TITLE } from './youCopy';
import { YouView, type YouTarget } from './YouView';

// The account groups at the foot of You (inventory rows 4–18, 68–70), moved
// from SettingsView's tests with the rows. Who is signed in is the summary's
// account line now (row 12), so "still signed in" reads it there.

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

function renderYou() {
  const onOpen = jest.fn<void, [YouTarget]>();
  render(<YouView onOpen={onOpen} />);
  return onOpen;
}

const stillSignedIn = () => expect(screen.getByTestId('you-account-line')).toHaveTextContent('Signed in as a@b.co');

beforeEach(() => {
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
});

afterEach(() => {
  __setPersistenceForTests(null);
});

describe('You: the account', () => {
  const signOut = jest.fn().mockResolvedValue({ ok: true });

  beforeEach(() => {
    signOut.mockClear();
  });

  it('offers sign-in to a guest, with what it is for', () => {
    useAuthStore.setState({ accountsAvailable: true, status: 'guest', email: null });
    const onOpen = renderYou();

    expect(screen.getByText('Back up and use on another phone.')).toBeTruthy();
    expect(screen.getByTestId('you-account-line')).toHaveTextContent('Guest on this phone');
    fireEvent.press(screen.getByTestId('settings-sign-in'));
    expect(onOpen).toHaveBeenCalledWith('account');
  });

  it('shows who is signed in and signs out without a confirmation', () => {
    useAuthStore.setState({ accountsAvailable: true, status: 'authenticated', email: 'a@b.co', signOut });
    renderYou();

    stillSignedIn();
    fireEvent.press(screen.getByTestId('settings-sign-out'));
    expect(signOut).toHaveBeenCalledTimes(1);
    // Everything reached the server: nothing to ask, and nothing discarded.
    expect(signOut).toHaveBeenCalledWith();
  });

  // D69 (a): sign-out takes the account's predictions off this phone, and
  // signing back in brings back what the server has. Row 14: the sentence on
  // categories went, since "Sign out anyway?" names them when there are any.
  it('says signing out removes the predictions from this phone and signing in brings them back', () => {
    useAuthStore.setState({ accountsAvailable: true, status: 'authenticated', email: 'a@b.co', signOut });
    renderYou();

    expect(screen.getByText(BACKED_UP_FOOTER)).toBeTruthy();
    expect(BACKED_UP_FOOTER).toBe(
      'Your predictions are backed up. Signing out removes them from this phone, and signing back in brings them back.',
    );
    expect(screen.queryByText(/Categories you added or changed/)).toBeNull();
    expect(screen.queryByText(/stay on this phone|kept on this phone/)).toBeNull();
    expect(screen.queryByText(/counts only this phone keeps/)).toBeNull();
    // Said once on the page: not again in the footer (row 12).
    expect(screen.queryAllByText(/Signed in as a@b\.co/)).toHaveLength(1);
  });

  // Security review, 2026-11-18: the store returns how the sign-out ended.
  describe('what sign-out says', () => {
    const SIGN_OUT_FAILED = "Couldn't sign you out on this phone. Try again.";
    let announce: jest.SpyInstance;

    beforeEach(() => {
      announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    });
    afterEach(() => announce.mockRestore());

    function slowSignOut() {
      let finish!: (outcome: unknown) => void;
      const fn = jest.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      );
      return { fn, finish: (outcome: unknown) => finish(outcome) };
    }

    function signedIn(fn: jest.Mock) {
      useAuthStore.setState({
        accountsAvailable: true,
        status: 'authenticated',
        email: 'a@b.co',
        pending: false,
        signOut: fn,
      });
    }

    it('shows that it is working and takes no second tap until it ends', async () => {
      const slow = slowSignOut();
      signedIn(slow.fn);
      renderYou();

      fireEvent.press(screen.getByTestId('settings-sign-out'));
      await waitFor(() =>
        expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Signing out…'),
      );
      expect(screen.getByTestId('settings-sign-out')).toBeDisabled();
      fireEvent.press(screen.getByTestId('settings-sign-out'));
      expect(slow.fn).toHaveBeenCalledTimes(1);

      await act(async () => slow.finish({ ok: false, error: SIGN_OUT_FAILED }));
      expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Sign out');
      expect(screen.getByTestId('settings-sign-out')).toBeEnabled();
    });

    it("shows the store's words in the error style, and says them, when it fails", async () => {
      const fn = jest.fn().mockResolvedValue({ ok: false, error: SIGN_OUT_FAILED });
      signedIn(fn);
      renderYou();

      fireEvent.press(screen.getByTestId('settings-sign-out'));

      const error = await screen.findByTestId('settings-sign-out-error');
      expect(error).toHaveTextContent(SIGN_OUT_FAILED);
      expect(StyleSheet.flatten(error.props.style)).toMatchObject({
        fontSize: type.subhead.fontSize,
        color: colors.destructive,
      });
      expect(announce).toHaveBeenCalledWith(SIGN_OUT_FAILED);
      stillSignedIn();
      expect(screen.getByTestId('settings-sign-out')).toBeEnabled();
    });

    it('clears the error on the next try', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, error: SIGN_OUT_FAILED })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      fireEvent.press(screen.getByTestId('settings-sign-out'));
      expect(await screen.findByTestId('settings-sign-out-error')).toBeTruthy();
      await waitFor(() => expect(screen.getByTestId('settings-sign-out')).toBeEnabled());
      fireEvent.press(screen.getByTestId('settings-sign-out'));
      await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.queryByTestId('settings-sign-out-error')).toBeNull());
    });

    it.each([
      ['the server took it', { ok: true }],
      ['it ended on this phone alone', { ok: true, localOnly: true }],
    ])('says nothing when %s', async (_label, outcome) => {
      const fn = jest.fn().mockResolvedValue(outcome);
      signedIn(fn);
      renderYou();

      fireEvent.press(screen.getByTestId('settings-sign-out'));

      await waitFor(() => expect(fn).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Sign out'),
      );
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
      expect(announce).not.toHaveBeenCalled();
    });

    it.each([
      ['the session could not be ended', SIGN_OUT_FAILED_CONST],
      ['what is unsynced could not be counted', SIGN_OUT_CHECK_FAILED],
      ['the session stayed after the wipe', SIGN_OUT_FAILED_AFTER_WIPE],
    ])('shows and says the error when %s', async (_label, message) => {
      const fn = jest.fn().mockResolvedValue({ ok: false, error: message });
      signedIn(fn);
      renderYou();

      fireEvent.press(screen.getByTestId('settings-sign-out'));

      expect(await screen.findByTestId('settings-sign-out-error')).toHaveTextContent(message);
      expect(announce).toHaveBeenCalledWith(message);
      stillSignedIn();
    });
  });

  // D69 (a): with changes the server doesn't have, or categories only this
  // phone has (round 6, N1), the store changes nothing and says how many of
  // each; the page asks before going on.
  describe('when changes have not reached the server', () => {
    let alertSpy: jest.SpyInstance<void, Parameters<typeof Alert.alert>>;
    let announce: jest.SpyInstance;

    beforeEach(() => {
      expect(Platform.OS).toBe('ios');
      alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    });
    afterEach(() => {
      alertSpy.mockRestore();
      announce.mockRestore();
      __resetLockStoreForTests();
    });

    function signedIn(fn: jest.Mock) {
      useAuthStore.setState({
        accountsAvailable: true,
        status: 'authenticated',
        email: 'a@b.co',
        pending: false,
        signOut: fn,
      });
    }

    function lastAlert() {
      const calls = alertSpy.mock.calls;
      if (calls.length === 0) throw new Error('No alert was shown');
      const [title, message, buttons] = calls[calls.length - 1];
      return { title, message, buttons: buttons ?? [] };
    }

    function chooseInAlert(label: string) {
      const button = lastAlert().buttons.find((b) => b.text === label);
      if (!button) throw new Error(`The alert has no "${label}" button`);
      act(() => {
        button.onPress?.();
      });
    }

    async function pressSignOutAndWaitForAlert() {
      await waitFor(() => expect(screen.getByTestId('settings-sign-out')).toBeEnabled());
      fireEvent.press(screen.getByTestId('settings-sign-out'));
      await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
      await waitFor(() =>
        expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Sign out'),
      );
    }

    it('asks first, in a system alert with Cancel and a destructive Sign out', async () => {
      const fn = jest.fn().mockResolvedValue({ ok: false, unsynced: 3, localCategories: 0 });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();

      const { title, message, buttons } = lastAlert();
      expect(title).toBe('Sign out anyway?');
      expect(title).toBe(SIGN_OUT_ANYWAY_TITLE);
      expect(message).toBe("3 changes haven't reached the server yet and may not if you sign out now.");
      expect(buttons.map(({ text, style }) => ({ text, style }))).toEqual([
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive' },
      ]);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith();
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
      expect(announce).not.toHaveBeenCalled();
      stillSignedIn();
    });

    it('signs out discarding them once Sign out is chosen, and says nothing when that works', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 1, localCategories: 0 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      expect(lastAlert().message).toBe(
        "1 change hasn't reached the server yet and may not if you sign out now.",
      );
      chooseInAlert('Sign out');

      await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
      expect(fn).toHaveBeenNthCalledWith(1);
      expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
      await waitFor(() =>
        expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Sign out'),
      );
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
      expect(announce).not.toHaveBeenCalled();
      expect(alertSpy).toHaveBeenCalledTimes(1);
    });

    it("shows and says the confirmed sign-out's error, as for any sign-out", async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 0 })
        .mockResolvedValueOnce({ ok: false, error: SIGN_OUT_FAILED_CONST });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      chooseInAlert('Sign out');

      expect(await screen.findByTestId('settings-sign-out-error')).toHaveTextContent(
        SIGN_OUT_FAILED_CONST,
      );
      expect(announce).toHaveBeenCalledWith(SIGN_OUT_FAILED_CONST);
      expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
      stillSignedIn();
      await waitFor(() => expect(screen.getByTestId('settings-sign-out')).toBeEnabled());
    });

    it('shows and says what is gone when the session stays after the wipe', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 1 })
        .mockResolvedValueOnce({ ok: false, error: SIGN_OUT_FAILED_AFTER_WIPE });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      chooseInAlert('Sign out');

      const error = await screen.findByTestId('settings-sign-out-error');
      expect(error).toHaveTextContent(SIGN_OUT_FAILED_AFTER_WIPE);
      expect(StyleSheet.flatten(error.props.style)).toMatchObject({
        fontSize: type.subhead.fontSize,
        color: colors.destructive,
      });
      expect(announce).toHaveBeenCalledWith(SIGN_OUT_FAILED_AFTER_WIPE);
      expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
      expect(alertSpy).toHaveBeenCalledTimes(1);
      stillSignedIn();
      await waitFor(() => expect(screen.getByTestId('settings-sign-out')).toBeEnabled());
    });

    it('changes nothing when Cancel is chosen', async () => {
      const fn = jest.fn().mockResolvedValue({ ok: false, unsynced: 4, localCategories: 0 });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      chooseInAlert('Cancel');
      await act(async () => {
        await Promise.resolve();
      });

      expect(fn).toHaveBeenCalledTimes(1);
      stillSignedIn();
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
      expect(screen.getByTestId('settings-sign-out')).toBeEnabled();
    });

    // The alert has its own window, above the app lock (security review, 2026-11-18).
    it('does nothing when Sign out is pressed while the app is locked', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 0 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      act(() => useLockStore.setState({ locked: true }));
      chooseInAlert('Sign out');
      await act(async () => {
        await Promise.resolve();
      });

      expect(fn).toHaveBeenCalledTimes(1);
      stillSignedIn();
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
    });

    it('works as before once the lock is open again', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 0 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      act(() => useLockStore.setState({ locked: true }));
      act(() => useLockStore.setState({ locked: false }));
      chooseInAlert('Sign out');

      await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
      expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
    });

    it('names the categories that live only on this phone when no change is unsynced', async () => {
      const fn = jest.fn().mockResolvedValue({ ok: false, unsynced: 0, localCategories: 3 });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();

      const { title, message, buttons } = lastAlert();
      expect(title).toBe(SIGN_OUT_ANYWAY_TITLE);
      expect(message).toBe(
        '3 categories you added or changed live only on this phone and will be removed.',
      );
      expect(message).not.toMatch(/server|change hasn|changes haven/);
      expect(buttons.map(({ text, style }) => ({ text, style }))).toEqual([
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive' },
      ]);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledWith();
    });

    it('names both, the changes first, when both are at stake', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 1 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      expect(lastAlert().message).toBe(
        "2 changes haven't reached the server yet and may not if you sign out now. 1 category you added or changed lives only on this phone and will be removed.",
      );
      chooseInAlert('Sign out');

      await waitFor(() => expect(fn).toHaveBeenCalledTimes(2));
      expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
      expect(alertSpy).toHaveBeenCalledTimes(1);
    });

    // Round 6, N2: the page asks again, with the new counts, each time the store asks again.
    it('asks again, with the new counts, each time the store asks again', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 1, localCategories: 0 })
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 1 })
        .mockResolvedValueOnce({ ok: false, unsynced: 0, localCategories: 2 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      expect(lastAlert().message).toBe(
        "1 change hasn't reached the server yet and may not if you sign out now.",
      );
      chooseInAlert('Sign out');

      await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(2));
      expect(lastAlert().title).toBe(SIGN_OUT_ANYWAY_TITLE);
      expect(lastAlert().message).toBe(
        "2 changes haven't reached the server yet and may not if you sign out now. 1 category you added or changed lives only on this phone and will be removed.",
      );
      await waitFor(() =>
        expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Sign out'),
      );
      chooseInAlert('Sign out');

      await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(3));
      expect(lastAlert().message).toBe(
        '2 categories you added or changed live only on this phone and will be removed.',
      );
      chooseInAlert('Sign out');

      await waitFor(() => expect(fn).toHaveBeenCalledTimes(4));
      expect(fn).toHaveBeenNthCalledWith(1);
      expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
      expect(fn).toHaveBeenNthCalledWith(3, { discardUnsynced: true });
      expect(fn).toHaveBeenNthCalledWith(4, { discardUnsynced: true });
      await waitFor(() =>
        expect(screen.getByTestId('settings-sign-out')).toHaveTextContent('Sign out'),
      );
      expect(alertSpy).toHaveBeenCalledTimes(3);
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
      expect(announce).not.toHaveBeenCalled();
    });

    it('changes nothing more when the repeated question is cancelled', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 1, localCategories: 0 })
        .mockResolvedValueOnce({ ok: false, unsynced: 2, localCategories: 0 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      chooseInAlert('Sign out');
      await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(2));
      expect(lastAlert().message).toBe(
        "2 changes haven't reached the server yet and may not if you sign out now.",
      );
      chooseInAlert('Cancel');
      await act(async () => {
        await Promise.resolve();
      });

      expect(fn).toHaveBeenCalledTimes(2);
      stillSignedIn();
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
      await waitFor(() => expect(screen.getByTestId('settings-sign-out')).toBeEnabled());
    });

    it('does nothing when the repeated question is confirmed while the app is locked', async () => {
      const fn = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, unsynced: 0, localCategories: 1 })
        .mockResolvedValueOnce({ ok: false, unsynced: 1, localCategories: 1 })
        .mockResolvedValueOnce({ ok: true });
      signedIn(fn);
      renderYou();

      await pressSignOutAndWaitForAlert();
      chooseInAlert('Sign out');
      await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(2));
      act(() => useLockStore.setState({ locked: true }));
      chooseInAlert('Sign out');
      await act(async () => {
        await Promise.resolve();
      });

      expect(fn).toHaveBeenCalledTimes(2);
      stillSignedIn();
      expect(screen.queryByTestId('settings-sign-out-error')).toBeNull();
    });

    // react-native-web's Alert.alert does nothing; the web build asks with
    // the browser's confirm, as Delete account does.
    describe('on web', () => {
      const originalOS = Platform.OS;
      let confirm: jest.Mock<boolean, [string?]>;

      beforeEach(() => {
        Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
        confirm = jest.fn();
        Object.defineProperty(window, 'confirm', { value: confirm, configurable: true, writable: true });
      });
      afterEach(() => {
        Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
        delete (window as { confirm?: unknown }).confirm;
      });

      it.each([
        ['signs out discarding them on OK', true, 2],
        ['changes nothing when dismissed', false, 1],
      ])('%s', async (_label, ok, calls) => {
        confirm.mockReturnValue(ok);
        const fn = jest
          .fn()
          .mockResolvedValueOnce({ ok: false, unsynced: 5, localCategories: 0 })
          .mockResolvedValueOnce({ ok: true });
        signedIn(fn);
        renderYou();

        await waitFor(() => expect(screen.getByTestId('settings-sign-out')).toBeEnabled());
        fireEvent.press(screen.getByTestId('settings-sign-out'));

        await waitFor(() =>
          expect(confirm).toHaveBeenCalledWith(
            "Sign out anyway?\n\n5 changes haven't reached the server yet and may not if you sign out now.",
          ),
        );
        expect(alertSpy).not.toHaveBeenCalled();
        await waitFor(() => expect(fn).toHaveBeenCalledTimes(calls));
        if (ok) expect(fn).toHaveBeenNthCalledWith(2, { discardUnsynced: true });
      });
    });
  });

  // Row 6: no Sign in row where accounts can't exist; Erase stays.
  it('shows no account row on a build where accounts cannot exist', () => {
    useAuthStore.setState({ accountsAvailable: false, status: 'guest' });
    renderYou();

    expect(screen.queryByTestId('settings-account')).toBeNull();
    expect(screen.queryByTestId('settings-sign-in')).toBeNull();
    expect(screen.getByTestId('you-account-line')).toHaveTextContent('Guest on this phone');
    expect(screen.getByText('Erase your data on this phone')).toBeTruthy();
  });
});

// Rows 68–70: the way out, one tap from You (Guideline 5.1.1(v)).
describe('You: the way out', () => {
  it('offers account deletion to a signed-in user, in red', () => {
    useAuthStore.setState({ status: 'authenticated', accountsAvailable: true, email: 'a@b.co' });
    const onOpen = renderYou();

    expect(screen.getByText('Delete account')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByText('Delete account').props.style).color).toBe(colors.destructive);
    fireEvent.press(screen.getByTestId('settings-delete'));
    expect(onOpen).toHaveBeenCalledWith('delete');
  });

  // Apple requires guest data be deletable too, even on a build with no accounts.
  it('offers a guest a way to erase this device, even without accounts', () => {
    useAuthStore.setState({ status: 'guest', accountsAvailable: false });
    renderYou();
    expect(screen.getByText('Erase your data on this phone')).toBeTruthy();
  });

  it('waits while the sign-in state loads', () => {
    useAuthStore.setState({ status: 'loading', accountsAvailable: true });
    renderYou();
    expect(screen.queryByTestId('settings-delete')).toBeNull();
  });
});
