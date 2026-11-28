import { Linking } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { useEntitlementStore } from '@/store/entitlementStore';
import {
  __setPersistenceForTests,
  useSettingsStore,
  type NotificationPermission,
} from '@/store/settingsStore';
import { FREE_ENTITLEMENT } from '@/types';

import { PERMISSION_ASK_LINE, PERMISSION_DENIED_LINE, SettingsView } from './SettingsView';

/** What the phone answers when iOS's alert is shown. */
const mockAnswer = { current: 'granted' as NotificationPermission };
// As the real one does: the answer is read back into settingsStore
// (askForReminders; src/notifications/permission.test.ts holds it to that).
const mockAsk = jest.fn(async () => {
  useSettingsStore.getState().setNotificationPermission(mockAnswer.current);
  return mockAnswer.current;
});

jest.mock('@/notifications/permission', () => ({
  askForReminders: () => mockAsk(),
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

beforeEach(() => {
  mockAsk.mockClear();
  mockAnswer.current = 'granted';
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
  useSettingsStore.setState({ notificationsEnabled: true, notificationPermission: null });
});

afterEach(() => {
  __setPersistenceForTests(null);
  useSettingsStore.setState({ notificationPermission: null });
});

type Drawn = { type: unknown; props: Record<string, unknown> };
/** testIDs in the order they're drawn. */
const order = (...ids: string[]) =>
  screen.UNSAFE_root
    .findAll((n: Drawn) => typeof n.type === 'string' && ids.includes(n.props.testID as string))
    .map((n: Drawn) => n.props.testID as string);

const flip = async () => {
  await waitFor(() => expect(screen.getByTestId('toggle-notifications-row')).toBeEnabled());
  // Run the press's async chain (the ask, then the store) to the end.
  await act(async () => {
    fireEvent.press(screen.getByTestId('toggle-notifications-row'));
  });
};

// 1.1.3 (the owner's note #54): he expected the switch itself to ask the
// phone, and read the line at the foot of the group as a second setting.
describe('SettingsView — the Notifications switch asks iOS', () => {
  it('shows iOS’s alert when turned on while iOS hasn’t been asked', async () => {
    useSettingsStore.setState({ notificationsEnabled: false, notificationPermission: 'undetermined' });
    render(<SettingsView />);
    await flip();
    expect(useSettingsStore.getState().notificationsEnabled).toBe(true);
    expect(mockAsk).toHaveBeenCalledTimes(1);
    // Allowed: nothing more to say.
    expect(useSettingsStore.getState().notificationPermission).toBe('granted');
    expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
  });

  it('points to iOS Settings when the alert is refused', async () => {
    mockAnswer.current = 'denied';
    useSettingsStore.setState({ notificationsEnabled: false, notificationPermission: 'undetermined' });
    render(<SettingsView />);
    await flip();
    expect(mockAsk).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('settings-notification-permission-text')).toHaveTextContent(
      PERMISSION_DENIED_LINE,
    );
    expect(screen.getByTestId('settings-notification-permission-action')).toHaveTextContent(
      'Open Settings',
    );
  });

  it('never asks when turned off', async () => {
    useSettingsStore.setState({ notificationsEnabled: true, notificationPermission: 'undetermined' });
    render(<SettingsView />);
    await flip();
    expect(useSettingsStore.getState().notificationsEnabled).toBe(false);
    expect(mockAsk).not.toHaveBeenCalled();
  });

  it.each([
    ['iOS has said no', 'denied' as const],
    ['iOS has allowed', 'granted' as const],
    ['the permission is unknown, as on web', null],
  ])('asks nothing when turned on while %s', async (_what, permission) => {
    useSettingsStore.setState({ notificationsEnabled: false, notificationPermission: permission });
    render(<SettingsView />);
    await flip();
    expect(useSettingsStore.getState().notificationsEnabled).toBe(true);
    expect(mockAsk).not.toHaveBeenCalled();
  });
});

describe('SettingsView — the permission line', () => {
  it('sits right under the Notifications switch, above Due-day reminders', async () => {
    useSettingsStore.setState({ notificationPermission: 'undetermined' });
    render(<SettingsView />);
    await waitFor(() => expect(screen.getByTestId('settings-notification-permission')).toBeTruthy());
    expect(
      order(
        'toggle-notifications-row',
        'settings-notification-permission',
        'toggle-reminders-row',
        'toggle-digest-row',
      ),
    ).toEqual([
      'toggle-notifications-row',
      'settings-notification-permission',
      'toggle-reminders-row',
      'toggle-digest-row',
    ]);
  });

  it('says reminders wait to be allowed, and Allow reminders asks iOS', async () => {
    useSettingsStore.setState({ notificationPermission: 'undetermined' });
    render(<SettingsView />);
    const action = await screen.findByTestId('settings-notification-permission-action');
    expect(PERMISSION_ASK_LINE).toBe('Reminders can’t reach you until you allow them.');
    expect(screen.getByTestId('settings-notification-permission-text')).toHaveTextContent(
      PERMISSION_ASK_LINE,
    );
    expect(action).toHaveTextContent('Allow reminders');
    // The old words are gone.
    expect(screen.queryByText(/iOS hasn’t been asked/)).toBeNull();

    await act(async () => {
      fireEvent.press(action);
    });
    expect(mockAsk).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
  });

  it('names iOS Settings after a refusal, and Open Settings goes there', async () => {
    useSettingsStore.setState({ notificationPermission: 'denied' });
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    render(<SettingsView />);
    const action = await screen.findByTestId('settings-notification-permission-action');
    expect(PERMISSION_DENIED_LINE).toBe('Notifications are off for Fairly Sure in iOS Settings.');
    expect(screen.getByTestId('settings-notification-permission-text')).toHaveTextContent(
      PERMISSION_DENIED_LINE,
    );
    expect(action).toHaveTextContent('Open Settings');
    fireEvent.press(action);
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(mockAsk).not.toHaveBeenCalled();
    openSettings.mockRestore();
  });

  it('shows only while the Notifications switch is on', async () => {
    useSettingsStore.setState({ notificationsEnabled: false, notificationPermission: 'denied' });
    render(<SettingsView />);
    await waitFor(() => expect(screen.getByTestId('toggle-notifications-row')).toBeTruthy());
    expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
  });

  it('says nothing once allowed, or on web (unknown)', async () => {
    for (const permission of ['granted', null] as const) {
      useSettingsStore.setState({ notificationPermission: permission });
      const view = render(<SettingsView />);
      await waitFor(() => expect(screen.getByTestId('toggle-notifications-row')).toBeTruthy());
      expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
      view.unmount();
    }
  });

  // A change made in iOS Settings comes back through the store on return to
  // the app (permissionState.ts): the line follows it with no read of its own.
  it('follows the phone’s permission as the store holds it', async () => {
    useSettingsStore.setState({ notificationPermission: 'denied' });
    render(<SettingsView />);
    await screen.findByTestId('settings-notification-permission');
    act(() => useSettingsStore.setState({ notificationPermission: 'granted' }));
    expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
  });
});
