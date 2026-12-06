// Tests for the L5 weekly digest scheduler.
//
// Same shape as scheduler.test.ts: we swap the platform notifications adapter
// for an in-memory fake via __setDepsForTests so nothing tries to load
// expo-notifications. Each test drives the digest through real predictionStore
// actions to exercise the subscribe path end-to-end.

import { Platform } from 'react-native';

import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';

import {
  __setDepsForTests,
  activateDigest,
  initDigest,
  type DigestNotificationsApi,
} from './digest';
import { __resetPermissionStateForTests, refreshNotificationPermission } from './permissionState';

/** Let fire-and-forget schedule/cancel work settle. */
const flush = () => new Promise((r) => setImmediate(r));

interface ScheduledRecord {
  identifier: string;
  title: string;
  body: string;
  data: Record<string, unknown> | undefined;
  weekday: number;
  hour: number;
  minute: number;
}

interface FakeDigestNotifications extends DigestNotificationsApi {
  scheduled: Map<string, ScheduledRecord>; // identifier → record
  cancelled: string[];
  scheduleCalls: number;
  cancelCalls: number;
  /**
   * Notifications allowed in iOS Settings, or not. While they aren't, iOS
   * refuses every new request (UNErrorDomain code 1; code review of 1.2.0's
   * release gate, round 2), as this fake does, and keeps what it holds.
   */
  setGranted(next: boolean): void;
}

function makeFakeNotifications(
  granted: boolean,
  options: { scheduleThrows?: boolean } = {},
): FakeDigestNotifications {
  const fake: FakeDigestNotifications = {
    scheduled: new Map(),
    cancelled: [],
    scheduleCalls: 0,
    cancelCalls: 0,
    async getPermissionsAsync() {
      return { granted };
    },
    setGranted(next: boolean) {
      granted = next;
    },
    async scheduleNotificationAsync(req) {
      fake.scheduleCalls++;
      if (options.scheduleThrows) {
        throw new Error('OS scheduling unavailable');
      }
      // iOS refuses a request while the app isn't allowed to notify.
      if (!granted) {
        throw new Error('Notifications are not allowed for this application');
      }
      // Mirror the real SDK: passing an existing identifier replaces it.
      fake.scheduled.set(req.identifier, {
        identifier: req.identifier,
        title: req.content.title,
        body: req.content.body,
        data: req.content.data,
        weekday: req.trigger.weekday,
        hour: req.trigger.hour,
        minute: req.trigger.minute,
      });
      return req.identifier;
    },
    async cancelScheduledNotificationAsync(id) {
      fake.cancelCalls++;
      fake.cancelled.push(id);
      fake.scheduled.delete(id);
    },
  };
  return fake;
}

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  usePredictionStore.setState({ pending: [], resolved: [] });
  useStatsStore.setState({
    userStat: null,
    categoryStats: [],
    calibration: { rating: 0, buckets: [] },
  });
  useSettingsStore.setState({
    notificationsEnabled: true,
    remindersEnabled: true,
    digestEnabled: true,
    dueReminderTime: { hour: 19, minute: 0 },
    digestDay: 0,
    digestTime: { hour: 18, minute: 0 },
    aiRefineEnabled: true,
    hydrated: false,
  });
  await useAuthStore.getState().initialize();
  __setDepsForTests(null);
});

afterEach(() => {
  setDbForTests(null);
  __setDepsForTests(null);
});

describe('digest: initial schedule', () => {
  it('schedules a Sunday-evening weekly notification on init', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.scheduled.size).toBe(1);
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.weekday).toBe(1); // Sunday
    expect(rec.hour).toBe(18);
    expect(rec.minute).toBe(0);
    expect(rec.title).toBe('Your week ahead');
    expect(rec.data).toEqual({ kind: 'digest' });
  });

  it('uses a zero-state body when there are no pending predictions', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).toMatch(/No open predictions/i);
    // The streak counts resolutions, so a nudge to log can't keep it going.
    expect(rec.body).not.toMatch(/streak/i);
  });

  it('reflects the current pending count in the body at init', async () => {
    // Create two predictions BEFORE initializing the digest.
    await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });
    await usePredictionStore.getState().create({
      title: 'B',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-02T12:00:00.000Z',
    });

    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).toBe('2 predictions are open.');
  });
});

describe('digest: re-schedule on pending count change', () => {
  it('refreshes the body when a prediction is created', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    expect(notifications.scheduleCalls).toBe(1);

    await usePredictionStore.getState().create({
      title: 'New one',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });

    // Let the fire-and-forget reschedule settle.
    await new Promise((r) => setImmediate(r));

    expect(notifications.scheduleCalls).toBe(2);
    expect(notifications.scheduled.size).toBe(1); // same identifier, replaced
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).toBe('1 prediction is open.');
  });

  it('refreshes the body when a pending prediction resolves', async () => {
    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });

    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    // Init scheduled once with count = 1.
    expect(notifications.scheduleCalls).toBe(1);
    expect(Array.from(notifications.scheduled.values())[0].body).toMatch(
      /1 prediction is open/,
    );

    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    await new Promise((r) => setImmediate(r));

    expect(notifications.scheduleCalls).toBe(2);
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).toMatch(/No open predictions/i);
  });

  it('does not reschedule when the pending count is unchanged', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    const initialCalls = notifications.scheduleCalls;

    // Trigger a store update that doesn't change the pending count (loading
    // resolved doesn't touch pending at all).
    await usePredictionStore.getState().loadResolved();
    await new Promise((r) => setImmediate(r));

    expect(notifications.scheduleCalls).toBe(initialCalls);
  });
});

describe('digest: permission denied', () => {
  it('schedules nothing when permission is denied, store still works', async () => {
    const notifications = makeFakeNotifications(false);
    __setDepsForTests({ notifications });
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await initDigest();
    expect(notifications.scheduleCalls).toBe(0);

    // Subsequent store changes must not attempt to schedule either.
    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });
    await new Promise((r) => setImmediate(r));
    expect(notifications.scheduleCalls).toBe(0);

    // And the core loop is unaffected.
    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    expect(usePredictionStore.getState().resolved).toHaveLength(1);

    warnSpy.mockRestore();
  });
});

describe('digest: web platform', () => {
  it('no-ops silently on web', async () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { get: () => 'web', configurable: true });
    try {
      __setDepsForTests({ notifications: null });

      const debugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      await initDigest();

      expect(debugSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).not.toHaveBeenCalled();

      // Store ops continue to work without producing digest-related logs.
      await usePredictionStore.getState().create({
        title: 'Ship it',
        category: 'work',
        confidence: 50,
        due_date: '2026-06-01T12:00:00.000Z',
      });
      await new Promise((r) => setImmediate(r));

      expect(warnSpy).not.toHaveBeenCalled();

      debugSpy.mockRestore();
      warnSpy.mockRestore();
    } finally {
      Object.defineProperty(Platform, 'OS', { get: () => original, configurable: true });
    }
  });
});

describe('digest: schedule failure is non-fatal', () => {
  it('swallows scheduling errors so the create flow still succeeds', async () => {
    const notifications = makeFakeNotifications(true, { scheduleThrows: true });
    __setDepsForTests({ notifications });
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await initDigest();

    // Init's schedule attempt threw — and we logged it.
    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.scheduled.size).toBe(0);
    expect(warnSpy).toHaveBeenCalled();

    // Despite the failure, the core loop is unaffected.
    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });
    expect(p.id).toBeTruthy();

    warnSpy.mockRestore();
  });
});

describe('digest: notifications toggle (kill-switch)', () => {
  it('cancels the standing digest when notifications are turned off', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();
    expect(notifications.scheduled.size).toBe(1);

    useSettingsStore.setState({ notificationsEnabled: false });
    await flush();

    expect(notifications.cancelled).toContain('calibrate-weekly-digest');
    expect(notifications.scheduled.size).toBe(0);
  });

  it('reschedules the digest when notifications are turned back on', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    useSettingsStore.setState({ notificationsEnabled: false });
    await flush();
    expect(notifications.scheduled.size).toBe(0);

    useSettingsStore.setState({ notificationsEnabled: true });
    await flush();

    expect(notifications.scheduled.size).toBe(1);
  });

  it('schedules nothing on init when notifications are off', async () => {
    useSettingsStore.setState({ notificationsEnabled: false });
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();

    expect(notifications.scheduleCalls).toBe(0);
  });
});

// Roadmap D31: the weekly digest has its own switch under the main one.
describe('digest: its own switch', () => {
  it('cancels the digest when it goes off, and brings it back', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();
    expect(notifications.scheduled.size).toBe(1);

    useSettingsStore.setState({ remindersEnabled: false });
    await flush();
    expect(notifications.scheduled.size).toBe(1);

    useSettingsStore.setState({ digestEnabled: false });
    await flush();
    expect(notifications.cancelled).toContain('calibrate-weekly-digest');
    expect(notifications.scheduled.size).toBe(0);

    useSettingsStore.setState({ digestEnabled: true });
    await flush();
    expect(notifications.scheduled.size).toBe(1);
  });

  it('schedules nothing on init with the digest off', async () => {
    useSettingsStore.setState({ digestEnabled: false });
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();
    expect(notifications.scheduleCalls).toBe(0);
  });
});

describe('digest: idempotent init', () => {
  it('subsequent initDigest calls are no-ops', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });

    await initDigest();
    await initDigest();
    await initDigest();

    expect(notifications.scheduleCalls).toBe(1);
  });
});

describe('digest: presentation', () => {
  it('is passive, and registers a hidden-preview placeholder', async () => {
    const notifications = makeFakeNotifications(true);
    const setCategory = jest.fn(async () => undefined);
    notifications.setNotificationCategoryAsync = setCategory;
    const schedule = jest.spyOn(notifications, 'scheduleNotificationAsync');
    __setDepsForTests({ notifications });
    await initDigest();

    expect(setCategory).toHaveBeenCalledWith('calibrate-weekly-digest', [], {
      previewPlaceholder: 'Weekly check-in',
    });
    const { content } = schedule.mock.calls[0][0];
    expect(content.interruptionLevel).toBe('passive');
    expect(content.categoryIdentifier).toBe('calibrate-weekly-digest');
  });
});

// Roadmap step 38: the digest waits for the in-context prompt too.
describe('digest: permission in context', () => {
  it('stays quiet at launch until reminders are allowed, then starts', async () => {
    const notifications = makeFakeNotifications(false);
    __setDepsForTests({ notifications });
    await initDigest();
    expect(notifications.scheduleCalls).toBe(0);

    // The scheduler's prompt got a yes and calls this. iOS allows them now:
    // while it didn't, it would have refused the request (round 2).
    notifications.setGranted(true);
    await activateDigest();
    expect(notifications.scheduled.has('calibrate-weekly-digest')).toBe(true);

    await activateDigest(); // idempotent
    expect(notifications.scheduleCalls).toBe(1);
  });
});

// Roadmap D38: the digest's day and time are the person's.
describe('digest: a chosen day and time', () => {
  it('schedules on the chosen day and time, and moves when they change', async () => {
    useSettingsStore.setState({ digestDay: 3, digestTime: { hour: 8, minute: 30 } });
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications });
    await initDigest();
    let [rec] = Array.from(notifications.scheduled.values());
    expect(rec).toMatchObject({ weekday: 4, hour: 8, minute: 30 }); // Wednesday

    useSettingsStore.setState({ digestDay: 6, digestTime: { hour: 19, minute: 15 } });
    await flush();
    expect(notifications.scheduled.size).toBe(1);
    [rec] = Array.from(notifications.scheduled.values());
    expect(rec).toMatchObject({ weekday: 7, hour: 19, minute: 15 }); // Saturday
  });
});

// Code review of 1.2.0's release gate, finding 1: notifications allowed in
// iOS Settings while the app ran (the Notifications switch sends there once
// iOS has said no, the owner's note #54) started no digest before the next
// cold launch. permissionState.ts reads 'granted' into the store on the
// return to the app; the digest starts from that.
describe('digest: permission granted while the app runs', () => {
  const settle = async () => {
    for (let i = 0; i < 10; i += 1) await flush();
  };

  /**
   * A launch where iOS has said no; `allow()` is iOS Settings, then back, and
   * `withdraw()` the way back: iOS refuses new requests from then on.
   */
  async function deniedAtLaunch() {
    const notifications = makeFakeNotifications(false);
    __setDepsForTests({ notifications });
    useSettingsStore.getState().setNotificationPermission('denied');
    await initDigest();
    const allow = async () => {
      notifications.setGranted(true);
      useSettingsStore.getState().setNotificationPermission('granted');
      await settle();
    };
    const withdraw = async () => {
      notifications.setGranted(false);
      useSettingsStore.getState().setNotificationPermission('denied');
      await settle();
    };
    return { notifications, allow, withdraw };
  }

  afterEach(() => {
    __resetPermissionStateForTests();
    useSettingsStore.setState({ notificationPermission: null });
    // A spy a failing test left can't fail the next one.
    jest.restoreAllMocks();
  });

  it('sets the digest, on the chosen day and time, with the open count', async () => {
    await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    const { notifications, allow } = await deniedAtLaunch();
    expect(notifications.scheduleCalls).toBe(0);

    await allow();

    expect(notifications.scheduled.get('calibrate-weekly-digest')).toMatchObject({
      title: 'Your week ahead',
      body: '1 prediction is open.',
      data: { kind: 'digest' },
      weekday: 1,
      hour: 18,
      minute: 0,
    });
    // And follows the open count from then on.
    await usePredictionStore.getState().create({
      title: 'B',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-02T12:00:00.000Z',
    });
    await settle();
    expect(notifications.scheduled.get('calibrate-weekly-digest')?.body).toBe('2 predictions are open.');
  });

  it('through the real read on the return to the app (permissionState)', async () => {
    const { notifications } = await deniedAtLaunch();
    notifications.setGranted(true);
    __resetPermissionStateForTests({ getPermissionsAsync: async () => ({ granted: true, status: 'granted' }) });

    await refreshNotificationPermission();
    await settle();

    expect(notifications.scheduled.has('calibrate-weekly-digest')).toBe(true);
  });

  // A later grant sets the digest again (round 2: iOS may have refused it
  // meanwhile), under the same identifier, so there is still one; the setup
  // itself runs once.
  it('starts once: another grant, and the in-context ask, leave one digest and set up once', async () => {
    const { notifications, allow } = await deniedAtLaunch();
    const setCategory = jest.fn(async () => undefined);
    notifications.setNotificationCategoryAsync = setCategory;

    await allow();
    expect(notifications.scheduleCalls).toBe(1);
    useSettingsStore.getState().setNotificationPermission(null);
    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();
    await activateDigest(); // askForReminders' own start
    await settle();

    expect(notifications.scheduleCalls).toBe(2);
    expect(Array.from(notifications.scheduled.keys())).toEqual(['calibrate-weekly-digest']);
    expect(setCategory).toHaveBeenCalledTimes(1);
  });

  // The launch's own read can land while activateDigest() is still setting
  // up, before it has read the switches: the catch-up waits for it, so a
  // digest that's off stays off (round 2).
  it('a grant read while the launch is still setting up keeps a digest that is off, off', async () => {
    useSettingsStore.setState({ digestEnabled: false });
    const notifications = makeFakeNotifications(true);
    let release!: () => void;
    notifications.setNotificationCategoryAsync = () =>
      new Promise<unknown>((resolve) => {
        release = () => resolve(undefined);
      });
    __setDepsForTests({ notifications });
    void initDigest();
    await settle();

    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();
    release();
    await settle();

    expect(notifications.scheduleCalls).toBe(0);
  });

  it('with the weekly digest off: none, until it goes on', async () => {
    useSettingsStore.setState({ digestEnabled: false });
    const { notifications, allow } = await deniedAtLaunch();

    await allow();
    expect(notifications.scheduleCalls).toBe(0);

    useSettingsStore.setState({ digestEnabled: true });
    await settle();
    expect(notifications.scheduled.has('calibrate-weekly-digest')).toBe(true);
  });

  it('with notifications off in the app: none', async () => {
    useSettingsStore.setState({ notificationsEnabled: false });
    const { notifications, allow } = await deniedAtLaunch();

    await allow();

    expect(notifications.scheduleCalls).toBe(0);
  });

  // Round 2: iOS refuses the digest while notifications aren't allowed, so a
  // count, day or time that changed meanwhile was never set. Allowed again in
  // the same session, it is set at once, with the count as it is then.
  it('withdrawn while it runs, then allowed again: the digest as it should be now, nothing thrown', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    await allow();
    expect(notifications.scheduled.get('calibrate-weekly-digest')?.body).toMatch(/No open predictions/);

    await withdraw();
    // Logged, and the day moved, while iOS refuses.
    await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    useSettingsStore.setState({ digestDay: 3 });
    await settle();
    expect(notifications.scheduled.get('calibrate-weekly-digest')?.body).toMatch(/No open predictions/);

    await allow();

    expect(notifications.scheduled.get('calibrate-weekly-digest')).toMatchObject({
      body: '1 prediction is open.',
      weekday: 4,
    });
    expect(notifications.cancelCalls).toBe(0);
    warn.mockRestore();
  });

  it('withdrawn and allowed again with the weekly digest off: none', async () => {
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    await allow();
    await withdraw();
    useSettingsStore.setState({ digestEnabled: false });
    await settle();

    await allow();

    expect(notifications.scheduled.has('calibrate-weekly-digest')).toBe(false);
  });

  it('on web, a grant in the store does nothing', async () => {
    __setDepsForTests({ notifications: null });
    const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
    await initDigest();
    expect(() => useSettingsStore.getState().setNotificationPermission('granted')).not.toThrow();
    await settle();
    debug.mockRestore();
  });
});
