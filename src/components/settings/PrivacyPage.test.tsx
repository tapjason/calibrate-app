import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import {
  __setLockDepsForTests,
  lockMethod,
  lockSupport,
  passcodeSettingsPage,
  type LockDeps,
} from '@/lock/appLock';
import { __resetLockStoreForTests, useLockStore } from '@/store/lockStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { LOCK_GRACE_MINUTES, type LockGraceMinutes } from '@/types';

import { APP_LOCK_FAILED, APP_LOCK_REMINDERS } from './lockCopy';
import { PrivacyPage } from './PrivacyPage';
import type { LockInfo } from './useLockInfo';

// You, then Privacy (1.2.0, inventory rows 30–36): the app lock (roadmap
// D64, step 180) and Lock after (D75), moved from SettingsView with their
// tests. The real lock module, the phone stood in for.

type Result = { success: boolean; error?: string };
let answers: Result[];
let level: number;
let types: number[];
/** How many times the phone was asked to check. */
let asked: number;

function install(present = true): void {
  const deps: LockDeps = {
    getEnrolledLevelAsync: async () => level,
    supportedAuthenticationTypesAsync: async () => types,
    authenticateAsync: async () => {
      asked += 1;
      return answers.shift() ?? { success: true };
    },
  };
  __setLockDepsForTests(present ? deps : null);
}

/** As the route composes it. */
async function readLock(): Promise<LockInfo> {
  const [support, method, page] = await Promise.all([lockSupport(), lockMethod(), passcodeSettingsPage()]);
  return { support, method, page };
}

let onOpenLeavesPhone = jest.fn();
const renderPage = () => render(<PrivacyPage readLock={readLock} onOpenLeavesPhone={onOpenLeavesPhone} />);

/** The no-break space that holds a count to its unit. */
const NB = ' ';
/** A string as it reads, the no-break spaces as plain ones. */
const plain = (s: string) => s.split(NB).join(' ');

// The store's own setter, put back after a test wraps it.
const realSetGrace = useSettingsStore.getState().setAppLockGraceMinutes;

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  answers = [];
  level = 3;
  types = [2];
  asked = 0;
  onOpenLeavesPhone = jest.fn();
  install();
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  __resetLockStoreForTests();
});

afterEach(() => {
  useSettingsStore.setState({ setAppLockGraceMinutes: realSetGrace });
  __setLockDepsForTests(undefined);
  __setPersistenceForTests(null);
  jest.restoreAllMocks();
});

describe('Privacy: the app lock', () => {
  it('is off to start, named for how this phone unlocks, with the reminders line only', async () => {
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    expect(row.props.accessibilityLabel).toBe('Lock with Face ID');
    expect(row.props.accessibilityState.checked).toBe(false);
    expect(row.props.accessibilityHint).toBe(APP_LOCK_REMINDERS);
    expect(screen.getByText(APP_LOCK_REMINDERS)).toBeTruthy();
    // Row 31: the timing is Lock after's line; the rest is in How scoring works.
    expect(screen.queryByText(/app switcher|Unlock opens it/)).toBeNull();
  });

  it.each([
    [[1], 'Lock with Touch ID'],
    [[], 'Lock with iPhone passcode'],
  ])('never names Face ID on a phone without it (%j)', async (kinds, label) => {
    types = kinds;
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    await waitFor(() => expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityLabel).toBe(label));
    expect(row).toBeTruthy();
  });

  it('turns on once the phone has checked, and off the same way', async () => {
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    await act(async () => {
      fireEvent.press(row);
    });
    await waitFor(() => expect(useSettingsStore.getState().appLock).toBe(true));
    expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityState.checked).toBe(true);
    await act(async () => {
      fireEvent.press(screen.getByTestId('toggle-app-lock-row'));
    });
    await waitFor(() => expect(useSettingsStore.getState().appLock).toBe(false));
    expect(asked).toBe(2);
  });

  it('stays as it was, without a word, when the prompt is closed', async () => {
    answers = [{ success: false, error: 'user_cancel' }];
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    await act(async () => {
      fireEvent.press(row);
    });
    expect(useSettingsStore.getState().appLock).toBe(false);
    expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityHint).not.toMatch(/didn’t go through/);
  });

  it('says nothing changed when the check fails, before the reminders line, and says it aloud', async () => {
    answers = [{ success: false, error: 'lockout' }];
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    await act(async () => {
      fireEvent.press(row);
    });
    expect(useSettingsStore.getState().appLock).toBe(false);
    await waitFor(() =>
      expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityHint).toBe(
        `${APP_LOCK_FAILED} ${APP_LOCK_REMINDERS}`,
      ),
    );
    expect(announce).toHaveBeenCalledWith(APP_LOCK_FAILED);
  });

  it('says to set a passcode first, in words, on a phone without one', async () => {
    level = 0;
    types = [];
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    expect(row.props.accessibilityLabel).toBe('Lock with iPhone passcode');
    expect(row.props.accessibilityHint).toBe(
      'This iPhone has no passcode, so there is nothing to lock with. Set one in Settings, then Face ID & Passcode, and turn this on.',
    );
    await act(async () => {
      fireEvent.press(row);
    });
    expect(useSettingsStore.getState().appLock).toBe(false);
  });

  // The page's name follows the hardware, not what is in use.
  it('points a Touch ID iPhone with no passcode at Touch ID & Passcode', async () => {
    level = 0;
    types = [1];
    renderPage();
    await waitFor(() =>
      expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityHint).toMatch(
        /Settings, then Touch ID & Passcode, and turn this on\.$/,
      ),
    );
    expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityLabel).toBe('Lock with iPhone passcode');
  });

  it('is not offered on a build that cannot lock', async () => {
    install(false);
    renderPage();
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByTestId('toggle-app-lock-row')).toBeNull();
  });
});

// 1.3.0 C4: What leaves this phone, last on the page, in its own group.
describe('Privacy: What leaves this phone', () => {
  /** The test ids of the page's rows, in the order drawn. */
  const rowOrder = () =>
    screen.UNSAFE_root.findAll(
      (n: { type: unknown; props: Record<string, unknown> }) =>
        typeof n.type === 'string' &&
        ['toggle-app-lock-row', 'settings-lock-after', 'privacy-leaves-phone'].includes(n.props.testID as string),
    ).map((n: { props: Record<string, unknown> }) => n.props.testID);

  it('comes after the lock and Lock after, as a row that opens its page', async () => {
    useSettingsStore.setState({ appLock: true });
    renderPage();
    const row = await screen.findByTestId('privacy-leaves-phone');
    await screen.findByTestId('settings-lock-after');
    expect([...new Set(rowOrder())]).toEqual(['toggle-app-lock-row', 'settings-lock-after', 'privacy-leaves-phone']);
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityLabel).toBe('What leaves this phone');
    fireEvent.press(row);
    expect(onOpenLeavesPhone).toHaveBeenCalledTimes(1);
  });

  it('waits for the lock’s answer, so nothing moves when it comes', async () => {
    renderPage();
    expect(screen.queryByTestId('privacy-leaves-phone')).toBeNull();
    expect(await screen.findByTestId('privacy-leaves-phone')).toBeTruthy();
    expect(screen.getByTestId('toggle-app-lock-row')).toBeTruthy();
  });

  it('is the only row on a build that cannot lock', async () => {
    install(false);
    renderPage();
    expect(await screen.findByTestId('privacy-leaves-phone')).toBeTruthy();
    expect(screen.queryByTestId('toggle-app-lock-row')).toBeNull();
    expect(screen.queryByTestId('settings-lock-after')).toBeNull();
  });
});

// Roadmap D75 (the owner, 2026-11-23): "Lock after", under the switch.
describe('Privacy: Lock after', () => {
  const chosen = (minutes: LockGraceMinutes) =>
    screen.getByTestId(`lock-after-${minutes}`).props.accessibilityState?.selected;
  const enabled = async (minutes: LockGraceMinutes) =>
    waitFor(() =>
      expect(screen.getByTestId(`lock-after-${minutes}`).props.accessibilityState?.disabled).toBe(false),
    );

  it('is not shown while the lock is off', async () => {
    renderPage();
    await screen.findByTestId('toggle-app-lock-row');
    expect(screen.queryByTestId('settings-lock-after')).toBeNull();
    expect(screen.queryByText('Lock after')).toBeNull();
  });

  it('appears under the switch once the lock is turned on, and goes when it is turned off', async () => {
    renderPage();
    const row = await screen.findByTestId('toggle-app-lock-row');
    await act(async () => {
      fireEvent.press(row);
    });
    expect(await screen.findByTestId('settings-lock-after')).toBeTruthy();
    expect(screen.getByText('Lock after')).toBeTruthy();
    await act(async () => {
      fireEvent.press(screen.getByTestId('toggle-app-lock-row'));
    });
    await waitFor(() => expect(screen.queryByTestId('settings-lock-after')).toBeNull());
  });

  it('is not shown on a build that cannot lock, even with the lock on', async () => {
    install(false);
    useSettingsStore.setState({ appLock: true });
    renderPage();
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByTestId('settings-lock-after')).toBeNull();
  });

  it('is not shown while the phone has no passcode, even with the lock on', async () => {
    level = 0;
    types = [];
    useSettingsStore.setState({ appLock: true });
    renderPage();
    await waitFor(() =>
      expect(screen.getByTestId('toggle-app-lock-row').props.accessibilityHint).toMatch(
        /This iPhone has no passcode/,
      ),
    );
    expect(screen.queryByTestId('settings-lock-after')).toBeNull();
  });

  it('offers four choices in order in a named radio group, 5 minutes chosen to start', async () => {
    useSettingsStore.setState({ appLock: true });
    renderPage();
    const group = await screen.findByTestId('settings-lock-after');
    expect(group.props.accessibilityRole).toBe('radiogroup');
    expect(group.props.accessibilityLabel).toBe('Lock after');
    const options = within(group).getAllByRole('radio');
    expect(options.map((o) => plain(o.props.accessibilityLabel))).toEqual([
      'Immediately',
      '1 minute',
      '5 minutes',
      '15 minutes',
    ]);
    expect(options.map((o) => o.props.testID)).toEqual(LOCK_GRACE_MINUTES.map((m) => `lock-after-${m}`));
    expect(chosen(5)).toBe(true);
    expect(chosen(0)).toBe(false);
    expect(plain(screen.getByTestId('settings-lock-after-line').props.children)).toBe(
      'Come back within 5 minutes and it opens without asking.',
    );
  });

  it('saves Immediately when it is pressed, asks the phone nothing, and the line follows', async () => {
    const setGrace = jest.fn(realSetGrace);
    useSettingsStore.setState({ appLock: true, setAppLockGraceMinutes: setGrace });
    renderPage();
    await screen.findByTestId('settings-lock-after');
    await enabled(0);
    await act(async () => {
      fireEvent.press(screen.getByTestId('lock-after-0'));
    });
    await waitFor(() => expect(setGrace).toHaveBeenCalledWith(0));
    expect(setGrace).toHaveBeenCalledTimes(1);
    expect(useSettingsStore.getState().appLockGraceMinutes).toBe(0);
    await waitFor(() => expect(chosen(0)).toBe(true));
    expect(screen.getByTestId('settings-lock-after-line').props.children).toBe('It locks every time you leave it.');
    // Changing the choice needs no check (decided), and locks nothing now.
    expect(asked).toBe(0);
    expect(useLockStore.getState().locked).toBe(false);
  });

  it.each<LockGraceMinutes>([1, 15])('saves %i minutes, and the line names it', async (minutes) => {
    useSettingsStore.setState({ appLock: true });
    renderPage();
    await screen.findByTestId('settings-lock-after');
    await enabled(minutes);
    await act(async () => {
      fireEvent.press(screen.getByTestId(`lock-after-${minutes}`));
    });
    await waitFor(() => expect(useSettingsStore.getState().appLockGraceMinutes).toBe(minutes));
    await waitFor(() => expect(chosen(minutes)).toBe(true));
    const unit = minutes === 1 ? '1 minute' : '15 minutes';
    expect(plain(screen.getByTestId('settings-lock-after-line').props.children)).toBe(
      `Come back within ${unit} and it opens without asking.`,
    );
  });

  it('waits while a choice is saved: the chips are disabled and a second press does nothing', async () => {
    let finish: () => void = () => undefined;
    const setGrace = jest.fn(
      (minutes: LockGraceMinutes) =>
        new Promise<void>((resolve) => {
          finish = () => {
            useSettingsStore.setState({ appLockGraceMinutes: minutes });
            resolve();
          };
        }),
    );
    useSettingsStore.setState({ appLock: true, setAppLockGraceMinutes: setGrace });
    renderPage();
    await screen.findByTestId('settings-lock-after');
    await enabled(15);
    await act(async () => {
      fireEvent.press(screen.getByTestId('lock-after-15'));
    });
    await waitFor(() =>
      expect(screen.getByTestId('lock-after-1').props.accessibilityState?.disabled).toBe(true),
    );
    await act(async () => {
      fireEvent.press(screen.getByTestId('lock-after-1'));
    });
    expect(setGrace).toHaveBeenCalledTimes(1);
    expect(setGrace).toHaveBeenCalledWith(15);

    await act(async () => {
      finish();
    });
    await enabled(1);
    expect(chosen(15)).toBe(true);
  });

  it('saves nothing when the chosen one is pressed again', async () => {
    const setGrace = jest.fn(realSetGrace);
    useSettingsStore.setState({ appLock: true, setAppLockGraceMinutes: setGrace });
    renderPage();
    await screen.findByTestId('settings-lock-after');
    await enabled(5);
    await act(async () => {
      fireEvent.press(screen.getByTestId('lock-after-5'));
    });
    expect(setGrace).not.toHaveBeenCalled();
    expect(chosen(5)).toBe(true);
  });
});
