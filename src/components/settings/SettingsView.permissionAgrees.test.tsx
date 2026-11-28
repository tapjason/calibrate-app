// 1.1.3 (the owner's note #54): once iOS answers the alert the Notifications
// switch showed, every place that reads the permission agrees at once: You's
// line and the reminder clause on an open prediction's details. The real
// askForReminders and permissionState here; only the phone is stood in for.

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { PredictionDetails } from '@/components/prediction/PredictionDetails';
import { setDbForTests } from '@/db/client';
import { insertPrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import * as scheduler from '@/notifications/scheduler';
import { __resetPermissionStateForTests } from '@/notifications/permissionState';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePredictionStore } from '@/store/predictionStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import { FREE_ENTITLEMENT, type Prediction } from '@/types';

import { PERMISSION_DENIED_LINE, SettingsView } from './SettingsView';

jest.mock('@/notifications/scheduler', () => ({
  requestReminderPermission: jest.fn(),
  reminderPermission: jest.fn(),
  reminderTimeFor: jest.fn(),
}));
jest.mock('@/notifications/digest', () => ({ activateDigest: jest.fn(async () => {}) }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

const request = (scheduler as jest.Mocked<typeof scheduler>).requestReminderPermission;

/** What the phone reports, before and after its alert is answered. */
let phone: { granted: boolean; status: string };

const open: Prediction = {
  id: 'p1',
  user_id: 'local-user-v1',
  title: 'Ship the beta',
  category: 'work',
  confidence: 70,
  created_at: '2026-10-04T12:00:00.000Z',
  due_date: '2099-10-16T12:00:00.000Z',
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
};

beforeEach(async () => {
  jest.clearAllMocks();
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  usePredictionStore.setState({ pending: [], resolved: [], streakCheckpoint: null, categoryOrigins: {} });
  useStatsStore.setState({ userStat: null, categoryStats: [], calibration: { rating: 0, buckets: [] } });
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useEntitlementStore.setState({ entitlement: FREE_ENTITLEMENT, isPlus: false, hydrated: true });
  await useAuthStore.getState().initialize();
  await insertPrediction(open);
  phone = { granted: false, status: 'undetermined' };
  __resetPermissionStateForTests({ getPermissionsAsync: async () => phone });
  useSettingsStore.setState({
    notificationsEnabled: false,
    remindersEnabled: true,
    notificationPermission: 'undetermined',
  });
});

afterEach(() => {
  __resetPermissionStateForTests();
  __setPersistenceForTests(null);
  useSettingsStore.setState({ notificationPermission: null });
  setDbForTests(null);
});

const renderBoth = () =>
  render(
    <>
      <SettingsView />
      <PredictionDetails predictionId="p1" onClose={jest.fn()} onAnswer={jest.fn()} />
    </>,
  );

const flipOn = async () => {
  await waitFor(() => expect(screen.getByTestId('toggle-notifications-row')).toBeEnabled());
  await act(async () => {
    fireEvent.press(screen.getByTestId('toggle-notifications-row'));
  });
};

describe('SettingsView — asking from You reaches every reader of the permission', () => {
  it('allowed: the line goes and the details promise the reminder', async () => {
    request.mockImplementation(async () => {
      phone = { granted: true, status: 'granted' };
      return 'granted';
    });
    renderBoth();
    await waitFor(() => expect(screen.getByTestId('details-due')).toHaveTextContent(/reminders off$/));

    await flipOn();
    expect(request).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(useSettingsStore.getState().notificationPermission).toBe('granted'));
    expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
    expect(screen.getByTestId('details-due')).toHaveTextContent(/, with a reminder at 7:00\sPM$/);
  });

  it('refused: the line points to Settings and the details promise nothing', async () => {
    request.mockImplementation(async () => {
      phone = { granted: false, status: 'denied' };
      return 'denied';
    });
    renderBoth();
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());

    await flipOn();
    await waitFor(() => expect(useSettingsStore.getState().notificationPermission).toBe('denied'));
    expect(screen.getByTestId('settings-notification-permission-text')).toHaveTextContent(
      PERMISSION_DENIED_LINE,
    );
    expect(screen.getByTestId('details-due')).toHaveTextContent(/^Due Oct\s16,\s2099 \(Friday\)$/);
  });

  it('Allow reminders does the same from the line', async () => {
    useSettingsStore.setState({ notificationsEnabled: true });
    request.mockImplementation(async () => {
      phone = { granted: true, status: 'granted' };
      return 'granted';
    });
    renderBoth();
    const action = await screen.findByTestId('settings-notification-permission-action');
    await act(async () => {
      fireEvent.press(action);
    });
    await waitFor(() => expect(useSettingsStore.getState().notificationPermission).toBe('granted'));
    expect(screen.queryByTestId('settings-notification-permission')).toBeNull();
    expect(screen.getByTestId('details-due')).toHaveTextContent(/, with a reminder at 7:00\sPM$/);
  });
});
