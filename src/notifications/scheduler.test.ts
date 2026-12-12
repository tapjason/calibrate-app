// Tests for the L5 notification scheduler.
//
// The scheduler reads from L4 (predictionStore) and a platform-injected
// notifications/router dependency pair. We swap real platform deps for
// in-memory fakes via __setDepsForTests so nothing tries to load
// expo-notifications (a native module) or expo-router (needs a navigator
// context).
//
// Each test bootstraps a clean DB + auth state the same way the rest of the
// suite does, then drives the scheduler through real store actions.

import { Platform } from 'react-native';

import { setDbForTests } from '@/db/client';
import { getPrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { usePredictionStore } from '@/store/predictionStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';

import {
  __setDepsForTests,
  defaultNavigator,
  dismissDeliveredForLock,
  dismissDeliveredNotifications,
  dismissDeliveredReminderWords,
  initNotifications,
  REMINDER_HOUR,
  reminderTimeFor,
  reminderPermission,
  remindersShowWords,
  requestReminderPermission,
  routeFromLaunchNotification,
  type NotificationsApi,
  type Navigator,
} from './scheduler';
import { reminderBody, reminderBodyWithoutWords } from './copy';
import { __resetPermissionStateForTests, refreshNotificationPermission } from './permissionState';
import { loggedEarlier } from '../../jest/loggedEarlier';

// expo-router's `router`, for the app's own navigator (defaultNavigator),
// which loads it lazily. Every other test hands in a fake navigator instead.
const mockRouter = { push: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ router: mockRouter }));

/** Let fire-and-forget schedule/cancel work settle. */
const flush = () => new Promise((r) => setImmediate(r));

interface ScheduledRecord {
  id: string; // OS identifier we hand back
  title: string;
  body: string;
  data: Record<string, unknown> | undefined;
  date: Date;
  categoryIdentifier?: string;
}

interface FakeNotifications extends NotificationsApi {
  /** How often the system alert was shown. */
  requestCalls: number;
  /** What the user answers when asked (undetermined fakes). */
  answer: boolean;
  scheduled: Map<string, ScheduledRecord>; // id → record
  cancelled: string[];
  scheduleCalls: number;
  cancelCalls: number;
  /**
   * Notifications allowed in iOS Settings, or not. While they aren't, iOS
   * refuses every new request (UNErrorDomain code 1, "Notifications are not
   * allowed"; code review of 1.2.0's release gate, round 2), as this fake
   * does, and keeps what it already holds.
   */
  setGranted(next: boolean): void;
  /**
   * Fire the tap handler with a given prediction id, as if the user tapped
   * the notification body. Pass an explicit identifier to simulate the OS
   * replaying a specific response (e.g. the launching tap) to the runtime
   * listener.
   */
  triggerTap(predictionId: string, identifier?: string): Promise<void>;
  /** A tap on Happened, Didn't, or any other action identifier. */
  triggerAction(
    predictionId: string,
    actionIdentifier: string,
    identifier?: string,
    /** What the delivered reminder carried: its data, when it arrived. */
    extra?: { data?: Record<string, unknown>; date?: number },
  ): Promise<void>;
  /**
   * A tap on a notification carrying `data` (the digest's, the practice
   * reminder's). Pass an identifier for a request iOS delivered under a fixed
   * one (the digest's).
   */
  triggerTapData(data: Record<string, unknown>, identifier?: string): Promise<void>;
}

interface FakeNavigator extends Navigator {
  pushed: string[];
}

function makeFakeNotifications(
  granted: boolean,
  options: {
    scheduleThrows?: boolean;
    launchPredictionId?: string;
    /** Which button launched the app. Absent means a tap on the body. */
    launchAction?: string;
    /** Not asked yet: the check says no, and asking returns `answer`. */
    undetermined?: { answer: boolean };
    /** A tap on a notification with this data and identifier launched the app (the digest's). */
    launchData?: { identifier: string; data: Record<string, unknown> };
  } = {},
): FakeNotifications {
  let tapListener: ((event: {
    actionIdentifier?: string;
    notification: {
      date?: number;
      request: { identifier: string; content: { data?: Record<string, unknown> } };
    };
  }) => void | Promise<void>) | null = null;
  let nextId = 1;
  const fake: FakeNotifications = {
    scheduled: new Map(),
    cancelled: [],
    scheduleCalls: 0,
    cancelCalls: 0,
    requestCalls: 0,
    async requestPermissionsAsync() {
      fake.requestCalls++;
      if (options.undetermined) {
        options = { ...options, undetermined: undefined };
        granted = fake.answer;
      }
      return { granted };
    },
    answer: options.undetermined?.answer ?? granted,
    async getPermissionsAsync() {
      if (options.undetermined) return { granted: false, canAskAgain: true, status: 'undetermined' };
      return { granted, canAskAgain: granted, status: granted ? 'granted' : 'denied' };
    },
    setGranted(next: boolean) {
      options = { ...options, undetermined: undefined };
      granted = next;
    },
    async scheduleNotificationAsync(req) {
      fake.scheduleCalls++;
      if (options.scheduleThrows) {
        throw new Error('OS scheduling unavailable');
      }
      // iOS refuses a request while the app isn't allowed to notify.
      if (!granted || options.undetermined) {
        throw new Error('Notifications are not allowed for this application');
      }
      const id = `os-${nextId++}`;
      fake.scheduled.set(id, {
        id,
        title: req.content.title,
        body: req.content.body,
        data: req.content.data,
        date: req.trigger.date,
        categoryIdentifier: req.content.categoryIdentifier,
      });
      return id;
    },
    async cancelScheduledNotificationAsync(id) {
      fake.cancelCalls++;
      fake.cancelled.push(id);
      fake.scheduled.delete(id);
    },
    async getAllScheduledNotificationsAsync() {
      return Array.from(fake.scheduled.values()).map((r) => ({
        identifier: r.id,
        content: { data: r.data, body: r.body },
      }));
    },
    setNotificationHandler() {
      /* no-op */
    },
    addNotificationResponseReceivedListener(listener) {
      tapListener = listener;
      return {
        remove: () => {
          tapListener = null;
        },
      };
    },
    triggerTap(predictionId: string, identifier = `tap-${predictionId}-${nextId++}`) {
      return fake.triggerAction(predictionId, 'expo.modules.notifications.actions.DEFAULT', identifier);
    },
    triggerAction(
      predictionId: string,
      actionIdentifier: string,
      identifier = `tap-${actionIdentifier}-${nextId++}`,
      extra: { data?: Record<string, unknown>; date?: number } = {},
    ) {
      if (!tapListener) throw new Error('no tap listener installed');
      return Promise.resolve(
        tapListener({
          actionIdentifier,
          notification: {
            date: extra.date,
            request: {
              identifier,
              content: { data: { predictionId, ...extra.data } },
            },
          },
        }),
      );
    },
    triggerTapData(data: Record<string, unknown>, identifier = `tap-data-${nextId++}`) {
      if (!tapListener) throw new Error('no tap listener installed');
      return Promise.resolve(
        tapListener({
          notification: { request: { identifier, content: { data } } },
        }),
      );
    },
    async getLastNotificationResponseAsync() {
      // Simulates the cold-start launch response: null when the app was
      // opened normally, a response payload when launched by a reminder tap.
      // The identifier is stable so a replayed tap of the same launch dedupes.
      if (options.launchData) {
        return {
          notification: {
            request: { identifier: options.launchData.identifier, content: { data: options.launchData.data } },
          },
        };
      }
      if (!options.launchPredictionId) return null;
      return {
        actionIdentifier: options.launchAction,
        notification: {
          request: {
            identifier: `launch-${options.launchPredictionId}`,
            content: { data: { predictionId: options.launchPredictionId } },
          },
        },
      };
    },
  };
  return fake;
}

function makeFakeNavigator(): FakeNavigator {
  const pushed: string[] = [];
  return {
    pushed,
    push(path: string) {
      pushed.push(path);
    },
  };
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
    // Both as a fresh install has them (D87, D64); a test that turns either
    // on can't leave it on for the next.
    reminderShowsWords: false,
    appLock: false,
    hydrated: false,
  });
  await useAuthStore.getState().initialize();
  __setDepsForTests(null); // reset scheduler module state
});

afterEach(() => {
  setDbForTests(null);
  __setDepsForTests(null);
});

describe('scheduler: schedule on create', () => {
  it('schedules a notification when a new pending prediction is created', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship the prototype',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });

    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.scheduled.size).toBe(1);
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.title).toBe('Did it happen');
    // Never the words (2026-11-25): the day it was made and the number.
    expect(rec.body).toBe(reminderBodyWithoutWords(p.created_at, 50));
    expect(rec.body).not.toContain('Ship');
    // Roadmap D9: the evening of the due day, not the stored noon (Jest runs in UTC).
    expect(rec.data).toEqual({ predictionId: p.id, fireAt: '2099-06-01T19:00:00.000Z', words: false, answerable: false });
    expect(rec.date.toISOString()).toBe('2099-06-01T19:00:00.000Z');
    // No category, so no Happened / Didn't on the lock screen.
    expect(rec.categoryIdentifier).toBeUndefined();
  });

  it('keeps a long title out of the body too', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    const longTitle = 'a'.repeat(200);
    await usePredictionStore.getState().create({
      title: longTitle,
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });

    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).not.toContain('aaa');
    expect(rec.body.length).toBeLessThanOrEqual(80);
  });
});

// Code review of step 182: delivered reminders stayed after Erase and account
// deletion.
describe('scheduler: dismissDeliveredNotifications', () => {
  const delivered = (identifier: string, data: Record<string, unknown> | null) => ({
    identifier,
    content: { data },
  });

  it('clears what was delivered, but leaves a trial-ending notice', async () => {
    const dismiss = jest.fn(async (_id: string) => {});
    __setDepsForTests({
      notifications: {
        ...makeFakeNotifications(true),
        getPresentedNotificationsAsync: async () => [
          delivered('r1', { predictionId: 'p1', words: true }),
          delivered('d1', { kind: 'digest' }),
          delivered('t1', { kind: 'trial' }),
          delivered('q1', { kind: 'practice' }),
          delivered('x1', null),
        ],
        dismissNotificationAsync: dismiss,
      },
      navigator: makeFakeNavigator(),
    });
    await dismissDeliveredNotifications();
    // The subscription outlives Erase and deletion: its renewal notice stays.
    expect(dismiss.mock.calls.map(([id]) => id)).toEqual(['r1', 'd1', 'q1', 'x1']);
  });

  // Code review, 2026-11-15: one try around the loop left the rest in place.
  it("keeps going when one of them won't go", async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const dismiss = jest.fn(async (id: string) => {
      if (id === 'r1') throw new Error('gone already');
    });
    __setDepsForTests({
      notifications: {
        ...makeFakeNotifications(true),
        getPresentedNotificationsAsync: async () => [
          delivered('r1', { predictionId: 'p1' }),
          delivered('r2', { predictionId: 'p2' }),
          delivered('d1', { kind: 'digest' }),
        ],
        dismissNotificationAsync: dismiss,
      },
      navigator: makeFakeNavigator(),
    });
    await expect(dismissDeliveredNotifications()).resolves.toBeUndefined();
    expect(dismiss.mock.calls.map(([id]) => id)).toEqual(['r1', 'r2', 'd1']);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('survives the OS failing, and does nothing where it offers no way to', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setDepsForTests({
      notifications: {
        ...makeFakeNotifications(true),
        getPresentedNotificationsAsync: async () => {
          throw new Error('no module');
        },
        dismissNotificationAsync: async () => {},
      },
      navigator: makeFakeNavigator(),
    });
    await expect(dismissDeliveredNotifications()).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();

    __setDepsForTests({ notifications: makeFakeNotifications(true), navigator: makeFakeNavigator() });
    await expect(dismissDeliveredNotifications()).resolves.toBeUndefined();
    __setDepsForTests(null);
    await expect(dismissDeliveredNotifications()).resolves.toBeUndefined();
  });
});

describe('scheduler: cancel on transition out of pending', () => {
  // Traced 2026-11-15 (open since step 166): Erase, sign-out and account
  // deletion each reload the open list, which comes back empty, and the
  // scheduler follows the list. So nothing about a deleted account's
  // predictions can still fire.
  it('cancels every reminder when the open list empties (Erase, sign-out, deletion)', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    for (const title of ['Ship it', 'Walk 30 minutes', 'Call the bank']) {
      await usePredictionStore.getState().create({
        title,
        category: 'work',
        confidence: 60,
        due_date: '2099-06-01T12:00:00.000Z',
      });
    }
    expect(notifications.scheduled.size).toBe(3);
    const ids = Array.from(notifications.scheduled.keys());

    // What reloadForUser leaves after a wipe: an empty list, a new array.
    usePredictionStore.setState({ pending: [] });
    await new Promise((r) => setImmediate(r));

    for (const id of ids) expect(notifications.cancelled).toContain(id);
    expect(notifications.scheduled.size).toBe(0);
  });

  it('cancels the notification when a prediction is resolved', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    expect(notifications.scheduled.size).toBe(1);
    const scheduledId = Array.from(notifications.scheduled.keys())[0];

    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');

    // Let the fire-and-forget cancel settle.
    await new Promise((r) => setImmediate(r));

    expect(notifications.cancelled).toContain(scheduledId);
    expect(notifications.scheduled.size).toBe(0);
  });

  it('cancels the notification when a prediction is deleted', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    const scheduledId = Array.from(notifications.scheduled.keys())[0];

    await usePredictionStore.getState().remove(p.id);
    await new Promise((r) => setImmediate(r));

    expect(notifications.cancelled).toContain(scheduledId);
    expect(notifications.scheduled.size).toBe(0);
  });
});

// Roadmap D25: an edited due date or title replaces the reminder.
describe('scheduler: reschedule on edit', () => {
  it('moves the reminder to the new due day', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    const oldId = Array.from(notifications.scheduled.keys())[0];

    await usePredictionStore.getState().update(p.id, {
      title: 'Ship it',
      category: 'work',
      due_date: '2099-06-08T12:00:00.000Z',
    });
    await new Promise((r) => setImmediate(r));

    expect(notifications.cancelled).toContain(oldId);
    expect(notifications.scheduled.size).toBe(1);
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.date.toISOString()).toBe('2099-06-08T19:00:00.000Z');
  });

  // The body hasn't quoted the title since 2026-11-25, so new words alone
  // leave the reminder as it is.
  it('leaves the reminder alone when only the title changes', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await usePredictionStore.getState().update(p.id, {
      title: 'Ship the beta',
      category: 'work',
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await new Promise((r) => setImmediate(r));

    expect(notifications.scheduled.size).toBe(1);
    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.cancelled).toEqual([]);
    expect(Array.from(notifications.scheduled.values())[0].body).toBe(
      reminderBodyWithoutWords(p.created_at, 50),
    );
  });

  it('leaves the reminder alone for a category change', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await usePredictionStore.getState().update(p.id, {
      title: 'Ship it',
      category: 'health',
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await new Promise((r) => setImmediate(r));

    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.cancelled).toHaveLength(0);
  });
});

describe('scheduler: tap handler', () => {
  it('navigates to /resolve/[id] when a notification is tapped', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    notifications.triggerTap('abc123');
    expect(navigator.pushed).toEqual(['/resolve/abc123']);
  });

  it('ignores taps with no predictionId', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    // Reach into the listener directly with no data — should no-op, not throw.
    // We use triggerTap with an empty string and expect no push.
    expect(() => notifications.triggerTap('')).not.toThrow();
    expect(navigator.pushed).toHaveLength(0);
  });

  // Roadmap step 89: the practice reminder opens today's practice; the
  // digest still opens the app and nothing more.
  it('opens the practice sheet from the practice reminder, and nothing from the digest', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    notifications.triggerTapData({ kind: 'digest' });
    notifications.triggerTapData({ kind: 'practice' });
    expect(navigator.pushed).toEqual(['/practice']);
  });
});

// 1.3.0 B2: a digest that announces the week opens the week's recap, the
// Share sheet on "This week". The sheet picks the window, so a late tap is no
// special case (round 3 ruling 5).
describe('scheduler: a tap on the weekly digest', () => {
  const WEEK_13 = {
    kind: 'digest',
    recap: true,
    weekStart: '2026-12-06T18:00:00.000Z',
    weekEnd: '2026-12-13T18:00:00.000Z',
    fireAt: '2026-12-13T18:00:00.000Z',
  };
  const WEEK_20 = {
    kind: 'digest',
    recap: true,
    weekStart: '2026-12-13T18:00:00.000Z',
    weekEnd: '2026-12-20T18:00:00.000Z',
    fireAt: '2026-12-20T18:00:00.000Z',
  };

  async function ready(options: Parameters<typeof makeFakeNotifications>[1] = {}) {
    const notifications = makeFakeNotifications(true, options);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    return { notifications, navigator };
  }

  it('one that announces the week opens Share on "This week"', async () => {
    const { notifications, navigator } = await ready();
    await notifications.triggerTapData(WEEK_13, 'calibrate-weekly-digest');
    expect(navigator.pushed).toEqual(['/share?tab=week']);
  });

  it('a plain digest, and an older build’s, open the app and nothing more', async () => {
    const { notifications, navigator } = await ready();
    await notifications.triggerTapData({ kind: 'digest', fireAt: '2026-12-20T18:00:00.000Z' }, 'calibrate-weekly-digest-2');
    await notifications.triggerTapData({ kind: 'digest' }, 'calibrate-weekly-digest');
    await notifications.triggerTapData({ kind: 'digest', recap: false }, 'calibrate-weekly-digest');
    expect(navigator.pushed).toEqual([]);
  });

  it('reads a stored true handed back as 1', async () => {
    const { notifications, navigator } = await ready();
    await notifications.triggerTapData({ ...WEEK_13, recap: 1 }, 'calibrate-weekly-digest');
    expect(navigator.pushed).toEqual(['/share?tab=week']);
  });

  it('two weeks’ taps on the same identifier both open it; the same delivery twice opens it once', async () => {
    const { notifications, navigator } = await ready();
    await notifications.triggerTapData(WEEK_13, 'calibrate-weekly-digest');
    await notifications.triggerTapData(WEEK_13, 'calibrate-weekly-digest');
    await notifications.triggerTapData(WEEK_20, 'calibrate-weekly-digest');
    expect(navigator.pushed).toEqual(['/share?tab=week', '/share?tab=week']);
  });

  it('from a cold start, once the navigator is up, and once only', async () => {
    const { notifications, navigator } = await ready({
      launchData: { identifier: 'calibrate-weekly-digest', data: WEEK_13 },
    });
    // The OS replays the launching response to the new listener too.
    await notifications.triggerTapData(WEEK_13, 'calibrate-weekly-digest');
    await routeFromLaunchNotification();
    expect(navigator.pushed).toEqual(['/share?tab=week']);
  });

  it('with the app lock on, it still opens the recap (behind the lock)', async () => {
    useSettingsStore.setState({ appLock: true });
    const { notifications, navigator } = await ready();
    await notifications.triggerTapData(WEEK_13, 'calibrate-weekly-digest');
    expect(navigator.pushed).toEqual(['/share?tab=week']);
  });
});

// The app's own navigator, over expo-router's `router` (mocked above). Share
// isn't singular (1.3.0 code review), so the week's recap is navigated to, as
// Today's "Your week" row opens it: with Share in front that sheet takes the
// tab, elsewhere a sheet is pushed. This mock can't hold a focused screen;
// weekRecapRoute.test.tsx runs the same navigator through the real router with
// Share in front, under the paywall and absent. Every other path is pushed.
describe('scheduler: the app’s navigator', () => {
  const RECAP = {
    kind: 'digest',
    recap: true,
    weekStart: '2026-12-06T18:00:00.000Z',
    weekEnd: '2026-12-13T18:00:00.000Z',
    fireAt: '2026-12-13T18:00:00.000Z',
  };

  async function ready(options: Parameters<typeof makeFakeNotifications>[1] = {}) {
    const notifications = makeFakeNotifications(true, options);
    __setDepsForTests({ notifications, navigator: defaultNavigator() });
    await initNotifications();
    return notifications;
  }

  beforeEach(() => {
    mockRouter.push.mockReset();
    mockRouter.navigate.mockReset();
  });

  it('a recap digest’s tap navigates to Share on "This week" once, and pushes nothing', async () => {
    const notifications = await ready();
    await notifications.triggerTapData(RECAP, 'calibrate-weekly-digest');
    // The same delivery again (a second tap, the listener and the launch read).
    await notifications.triggerTapData(RECAP, 'calibrate-weekly-digest');
    expect(mockRouter.navigate.mock.calls).toEqual([['/share?tab=week']]);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('from a cold start too, once, and retried when the router is not mounted yet', async () => {
    mockRouter.navigate.mockImplementationOnce(() => {
      throw new Error('navigate before mounting the Root Layout');
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const notifications = await ready({
      launchData: { identifier: 'calibrate-weekly-digest', data: RECAP },
    });
    await routeFromLaunchNotification(); // throws: not recorded
    await routeFromLaunchNotification(); // the retry lands
    await notifications.triggerTapData(RECAP, 'calibrate-weekly-digest'); // replayed: no-op
    expect(mockRouter.navigate.mock.calls).toEqual([['/share?tab=week'], ['/share?tab=week']]);
    expect(mockRouter.push).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('a plain digest’s tap, and an older build’s, open the app and nothing more, as before', async () => {
    const notifications = await ready();
    await notifications.triggerTapData({ kind: 'digest', fireAt: RECAP.fireAt }, 'calibrate-weekly-digest');
    await notifications.triggerTapData({ kind: 'digest' }, 'calibrate-weekly-digest-2');
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  it('a due-day reminder’s tap, and the practice reminder’s, are pushed as before', async () => {
    const notifications = await ready();
    await notifications.triggerTap('abc123');
    await notifications.triggerTapData({ kind: 'practice' });
    expect(mockRouter.push.mock.calls).toEqual([['/resolve/abc123'], ['/practice']]);
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });
});

describe('scheduler: cold-start deep link', () => {
  it('routes to /resolve/[id] when a reminder tap launched the app', async () => {
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: 'cold123',
    });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    // The runtime listener never fired — this came from the launching response,
    // read once the navigator is mounted (the root layout's job in production).
    await routeFromLaunchNotification();
    expect(navigator.pushed).toEqual(['/resolve/cold123']);
  });

  it('does not navigate on a normal launch (no launching response)', async () => {
    const notifications = makeFakeNotifications(true); // getLast… returns null
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    await routeFromLaunchNotification();
    expect(navigator.pushed).toHaveLength(0);
  });

  it('navigates once when the launching tap reaches both the listener and getLast', async () => {
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: 'cold123',
    });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    // The OS replays the launching response to the freshly-installed listener
    // using the same identifier getLast reports — both must dedupe to one push.
    notifications.triggerTap('cold123', 'launch-cold123');
    await routeFromLaunchNotification();

    expect(navigator.pushed).toEqual(['/resolve/cold123']);
  });

  it('does not record the response id when the navigator push fails, so a retry can route', async () => {
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: 'cold123',
    });
    let throwOnce = true;
    const navigator: FakeNavigator = {
      pushed: [],
      push(path: string) {
        if (throwOnce) {
          throwOnce = false;
          throw new Error('navigate before mounting the Root Layout');
        }
        navigator.pushed.push(path);
      },
    };
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    await routeFromLaunchNotification(); // push throws, id NOT recorded
    expect(navigator.pushed).toHaveLength(0);

    await routeFromLaunchNotification(); // retry succeeds
    expect(navigator.pushed).toEqual(['/resolve/cold123']);
  });
});

describe('scheduler: permission denied', () => {
  it('no-ops on every operation when permission is denied', async () => {
    const notifications = makeFakeNotifications(false); // denied
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await initNotifications();

    // The store still works; the scheduler simply doesn't schedule anything.
    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    expect(notifications.scheduleCalls).toBe(0);

    // Resolving still succeeds end-to-end.
    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    expect(usePredictionStore.getState().resolved).toHaveLength(1);

    warnSpy.mockRestore();
  });
});

describe('scheduler: web platform', () => {
  it('no-ops silently on web', async () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { get: () => 'web', configurable: true });
    try {
      // null notifications mirrors what defaultNotificationsApi() returns on web.
      const navigator = makeFakeNavigator();
      __setDepsForTests({ notifications: null, navigator });

      const debugSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

      await initNotifications();

      // Single startup debug log; no warnings.
      expect(debugSpy).toHaveBeenCalledTimes(1);
      expect(warnSpy).not.toHaveBeenCalled();

      // The store continues to work end-to-end. Creating + resolving must not
      // throw and must not produce any further notifications-related logs.
      const p = await usePredictionStore.getState().create({
        title: 'Ship it',
        category: 'work',
        confidence: 50,
        due_date: '2099-06-01T12:00:00.000Z',
      });
      await usePredictionStore.getState().resolve(p.id, 'resolved_yes');

      await routeFromLaunchNotification();
      expect(navigator.pushed).toHaveLength(0);
      expect(warnSpy).not.toHaveBeenCalled();

      debugSpy.mockRestore();
      warnSpy.mockRestore();
    } finally {
      Object.defineProperty(Platform, 'OS', { get: () => original, configurable: true });
    }
  });
});

// Roadmap D31: due-day reminders have their own switch under the main one.
describe('scheduler: the due-day reminders switch', () => {
  it('cancels reminders when it goes off, and the digest switch leaves them alone', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await flush();
    expect(notifications.scheduled.size).toBe(1);

    useSettingsStore.setState({ digestEnabled: false });
    await flush();
    expect(notifications.scheduled.size).toBe(1);

    useSettingsStore.setState({ remindersEnabled: false });
    await flush();
    expect(notifications.scheduled.size).toBe(0);

    useSettingsStore.setState({ remindersEnabled: true });
    await flush();
    expect(notifications.scheduled.size).toBe(1);
  });
});

describe('scheduler: notifications toggle (kill-switch)', () => {
  it('cancels all scheduled reminders when notifications are turned off', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await usePredictionStore.getState().create({
      title: 'B',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-02T12:00:00.000Z',
    });
    await flush();
    expect(notifications.scheduled.size).toBe(2);

    useSettingsStore.setState({ notificationsEnabled: false });
    await flush();

    expect(notifications.scheduled.size).toBe(0);
    expect(notifications.cancelled).toHaveLength(2);
  });

  it('does not schedule new reminders while notifications are off', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    useSettingsStore.setState({ notificationsEnabled: false });
    await flush();

    await usePredictionStore.getState().create({
      title: 'While off',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await flush();

    expect(notifications.scheduleCalls).toBe(0);
  });

  it('reschedules for current pending when notifications are turned back on', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    // Created while off → not scheduled yet.
    useSettingsStore.setState({ notificationsEnabled: false });
    await flush();
    await usePredictionStore.getState().create({
      title: 'Pending through the toggle',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await flush();
    expect(notifications.scheduled.size).toBe(0);

    // Turning on reschedules everything currently pending.
    useSettingsStore.setState({ notificationsEnabled: true });
    await flush();

    expect(notifications.scheduled.size).toBe(1);
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).toMatch(/^Your prediction from .+ · You said 50%$/);
  });

  it('honors an off toggle that was set before init (never schedules)', async () => {
    useSettingsStore.setState({ notificationsEnabled: false });
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    await usePredictionStore.getState().create({
      title: 'Off from the start',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await flush();

    expect(notifications.scheduleCalls).toBe(0);
  });
});

describe('scheduler: schedule failure is non-fatal', () => {
  it('swallows scheduling errors so the create flow still succeeds', async () => {
    const notifications = makeFakeNotifications(true, { scheduleThrows: true });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await initNotifications();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });

    // Let the fire-and-forget schedule attempt settle.
    await new Promise((r) => setImmediate(r));

    expect(p.id).toBeTruthy();
    expect(notifications.scheduleCalls).toBe(1); // we tried
    expect(notifications.scheduled.size).toBe(0); // and failed
    expect(warnSpy).toHaveBeenCalled(); // and logged

    warnSpy.mockRestore();
  });
});

// DESIGN_SYSTEM §7.15: people who hide previews get a generic line. The
// category (with Happened / Didn't) stays registered for reminders an older
// build delivered with it; one this build sets carries none (2026-11-25).
describe('scheduler: hidden-preview placeholder', () => {
  it('registers the reminder category, and sets reminders without it', async () => {
    const notifications = makeFakeNotifications(true);
    const setCategory = jest.fn(async () => undefined);
    notifications.setNotificationCategoryAsync = setCategory;
    const schedule = jest.spyOn(notifications, 'scheduleNotificationAsync');
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    expect(setCategory).toHaveBeenCalledWith(
      'calibrate-resolution-reminder',
      [
        {
          identifier: 'happened',
          buttonTitle: 'Happened',
          options: { opensAppToForeground: true },
        },
        {
          identifier: 'didnt',
          buttonTitle: "Didn’t",
          options: { opensAppToForeground: true },
        },
      ],
      { previewPlaceholder: 'A prediction is ready to answer' },
    );

    await usePredictionStore.getState().create({
      title: 'See the doctor',
      category: 'health',
      confidence: 60,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    expect(schedule.mock.calls[0][0].content.categoryIdentifier).toBeUndefined();
  });

  it('still schedules reminders if category registration fails', async () => {
    const notifications = makeFakeNotifications(true);
    notifications.setNotificationCategoryAsync = jest.fn(async () => {
      throw new Error('no categories here');
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    expect(notifications.scheduleCalls).toBe(1);
    warn.mockRestore();
  });
});

// Roadmap step 37: the OS keeps reminders across launches; the id map doesn't.
describe('scheduler: launch-time reconcile', () => {
  /** A reminder left by an earlier session, as the OS would report it. */
  function leftOver(
    notifications: FakeNotifications,
    identifier: string,
    data: Record<string, unknown>,
  ): void {
    notifications.scheduled.set(identifier, {
      id: identifier,
      title: 'Did it happen',
      body: 'from an earlier session',
      data,
      date: new Date('2099-06-01T12:00:00.000Z'),
    });
  }

  async function openPrediction(due = '2099-06-01T12:00:00.000Z') {
    // Created before init, as on a relaunch: the scheduler isn't watching yet.
    return await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 60,
      due_date: due,
    });
  }

  it("adopts an earlier session's reminder, so resolving still cancels it", async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    const p = await openPrediction();
    leftOver(notifications, 'os-old', {
      predictionId: p.id,
      fireAt: '2099-06-01T19:00:00.000Z',
      words: false,
      answerable: false,
    });

    await initNotifications();
    expect(notifications.scheduleCalls).toBe(0);

    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    await flush();
    expect(notifications.cancelled).toEqual(['os-old']);
  });

  it('cancels reminders for predictions that are no longer open, and duplicates', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    const p = await openPrediction();
    const current = { predictionId: p.id, fireAt: '2099-06-01T19:00:00.000Z', words: false, answerable: false };
    leftOver(notifications, 'os-keep', current);
    leftOver(notifications, 'os-dupe', current);
    leftOver(notifications, 'os-gone', { predictionId: 'resolved-on-another-phone' });

    await initNotifications();
    expect(notifications.cancelled.sort()).toEqual(['os-dupe', 'os-gone']);
    expect([...notifications.scheduled.keys()]).toEqual(['os-keep']);
  });

  it('cancels every reminder of ours when reminders are off, but not the digest', async () => {
    useSettingsStore.setState({ notificationsEnabled: false });
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    const p = await openPrediction();
    leftOver(notifications, 'os-reminder', { predictionId: p.id });
    leftOver(notifications, 'calibrate-weekly-digest', { kind: 'digest' });

    await initNotifications();
    expect(notifications.cancelled).toEqual(['os-reminder']);
    expect(notifications.scheduled.has('calibrate-weekly-digest')).toBe(true);
    expect(notifications.scheduleCalls).toBe(0);
  });

  it('backfills an open prediction with no reminder, but never one already due', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    const future = await openPrediction('2099-06-01T12:00:00.000Z');
    // Overdue: on Home already. Logged years back, since a due date is never
    // before the day after logging (D41).
    await loggedEarlier(() => openPrediction('2020-01-01T12:00:00.000Z'), 3000);

    await initNotifications();
    const scheduled = Array.from(notifications.scheduled.values());
    expect(scheduled.map((r) => r.data)).toEqual([
      { predictionId: future.id, fireAt: '2099-06-01T19:00:00.000Z', words: false, answerable: false },
    ]);
  });

  // Roadmap D9: reminders from before the move fired at noon. A relaunch sets
  // them again for the evening instead of letting the noon one fire.
  it('replaces a reminder set for another time with an evening one', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    const p = await openPrediction();
    leftOver(notifications, 'os-noon', { predictionId: p.id });
    leftOver(notifications, 'os-stale', { predictionId: p.id, fireAt: '2099-06-01T12:00:00.000Z' });

    await initNotifications();
    expect(notifications.cancelled.sort()).toEqual(['os-noon', 'os-stale']);
    const scheduled = Array.from(notifications.scheduled.values());
    expect(scheduled.map((r) => r.date.toISOString())).toEqual(['2099-06-01T19:00:00.000Z']);
  });
});

describe('reminderTimeFor (roadmap D9)', () => {
  it('fires at 19:00 local on the due day', () => {
    expect(reminderTimeFor('2099-06-01T12:00:00.000Z').toISOString()).toBe('2099-06-01T19:00:00.000Z');
    expect(REMINDER_HOUR).toBe(19);
  });

  it('keeps the due day even when the stored time is early in it', () => {
    expect(reminderTimeFor('2099-06-01T00:30:00.000Z').toISOString()).toBe('2099-06-01T19:00:00.000Z');
  });
});

// Roadmap step 38: never ask at launch; ask when the user turns reminders on.
describe('scheduler: permission in context', () => {
  it('never shows the system alert at launch', async () => {
    const notifications = makeFakeNotifications(false, { undetermined: { answer: true } });
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    expect(notifications.requestCalls).toBe(0);
    expect(await reminderPermission()).toBe('undetermined');
  });

  it('asks on request, then schedules for everything already open', async () => {
    const notifications = makeFakeNotifications(false, { undetermined: { answer: true } });
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 60,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    expect(notifications.scheduleCalls).toBe(0);

    expect(await requestReminderPermission()).toBe('granted');
    expect(notifications.requestCalls).toBe(1);
    expect(Array.from(notifications.scheduled.values()).map((r) => r.data)).toEqual([
      { predictionId: p.id, fireAt: '2099-06-01T19:00:00.000Z', words: false, answerable: false },
    ]);

    // And from then on it watches the store as usual.
    await usePredictionStore.getState().create({
      title: 'Another',
      category: 'work',
      confidence: 40,
      due_date: '2099-06-02T12:00:00.000Z',
    });
    expect(notifications.scheduled.size).toBe(2);
  });

  it('reports a refusal, and schedules nothing', async () => {
    const notifications = makeFakeNotifications(false, { undetermined: { answer: false } });
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    expect(await requestReminderPermission()).toBe('denied');
    expect(await reminderPermission()).toBe('denied');
    expect(notifications.scheduleCalls).toBe(0);
  });

  it('is unsupported on web', async () => {
    __setDepsForTests({ notifications: null, navigator: makeFakeNavigator() });
    expect(await reminderPermission()).toBe('unsupported');
    expect(await requestReminderPermission()).toBe('unsupported');
  });
});

// Roadmap D38: due-day reminders at the person's own time.
describe('scheduler: a chosen reminder time', () => {
  it('fires at the chosen time on the due day, and moves when it changes', async () => {
    useSettingsStore.setState({ dueReminderTime: { hour: 8, minute: 15 } });
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 50,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    await flush();
    let [rec] = Array.from(notifications.scheduled.values());
    expect([rec.date.getHours(), rec.date.getMinutes()]).toEqual([8, 15]);

    useSettingsStore.setState({ dueReminderTime: { hour: 20, minute: 30 } });
    await flush();
    expect(notifications.scheduled.size).toBe(1);
    [rec] = Array.from(notifications.scheduled.values());
    expect([rec.date.getHours(), rec.date.getMinutes()]).toEqual([20, 30]);
  });
});

// The owner, 2026-11-25: every reminder leaves the words off the lock screen
// and carries no Happened / Didn't ("we don't need the buttons to be on the
// lock screen for the time being"); the switch (D60 (b)) is gone.
describe('scheduler: every reminder without the words', () => {
  const at7 = '2099-06-01T19:00:00.000Z';
  const make = (title: string) =>
    usePredictionStore.getState().create({
      title,
      category: 'health',
      confidence: 70,
      due_date: '2099-06-01T12:00:00.000Z',
    });

  it('says only the day it was made and the number, with no Happened / Didn’t', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    const p = await make('Finger exercises on Saturday');
    await flush();
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.body).toBe(reminderBodyWithoutWords(p.created_at, 70));
    expect(rec.body).not.toContain('Finger');
    expect(rec.data).toMatchObject({ predictionId: p.id, words: false, answerable: false });
    expect(rec.categoryIdentifier).toBeUndefined();
  });

  // The first launch after the update: what an older build left with iOS is
  // set again in today's form, and one already in it is kept.
  it('replaces at launch every reminder an older build set with the words or the buttons', async () => {
    const notifications = makeFakeNotifications(true);
    const withWords = await make('A');
    const preD60 = await make('B');
    const buttonsOnly = await make('C');
    const current = await make('D');
    const old = (id: string, data: Record<string, unknown>, categoryIdentifier?: string) =>
      notifications.scheduled.set(id, {
        id,
        title: 'Did it happen',
        body: 'from an older build',
        data,
        date: new Date(at7),
        categoryIdentifier,
      } as never);
    // Words on, with Happened / Didn't (1.1.0 with the switch on).
    old('os-words', { predictionId: withWords.id, fireAt: at7, words: true, answerable: true }, 'calibrate-resolution-reminder');
    // Set before D60: no `words`, and it showed them, with the buttons.
    old('os-pre-d60', { predictionId: preD60.id, fireAt: at7 }, 'calibrate-resolution-reminder');
    // iOS handing the booleans back as numbers: words off, buttons on.
    old('os-buttons', { predictionId: buttonsOnly.id, fireAt: at7, words: 0, answerable: 1 });
    // Already today's form (1.1.0 with the switch off).
    old('os-current', { predictionId: current.id, fireAt: at7, words: false, answerable: false });
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });

    await initNotifications();

    expect(notifications.cancelled.sort()).toEqual(['os-buttons', 'os-pre-d60', 'os-words']);
    expect(notifications.scheduled.has('os-current')).toBe(true);
    const all = Array.from(notifications.scheduled.values());
    expect(all).toHaveLength(4);
    for (const rec of all) {
      expect(rec.data).toMatchObject({ fireAt: at7, words: false, answerable: false });
      expect(rec.categoryIdentifier).toBeUndefined();
      expect(rec.body).not.toMatch(/^[ABCD] ·/);
    }
    expect(new Set(all.map((r) => r.data?.predictionId))).toEqual(
      new Set([withWords.id, preD60.id, buttonsOnly.id, current.id]),
    );
  });

  it('leaves one reminder per prediction after quick changes of the time', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    for (const title of ['A', 'B']) await make(title);
    await flush();
    // Three times, with no time to settle between.
    useSettingsStore.setState({ dueReminderTime: { hour: 20, minute: 0 } });
    useSettingsStore.setState({ dueReminderTime: { hour: 21, minute: 0 } });
    useSettingsStore.setState({ dueReminderTime: { hour: 22, minute: 0 } });
    for (let i = 0; i < 20; i += 1) await flush();
    const left = Array.from(notifications.scheduled.values());
    expect(left).toHaveLength(2);
    expect(left.every((r) => r.data?.fireAt === '2099-06-01T22:00:00.000Z' && r.data?.words === false)).toBe(true);
  });
});

// Roadmap D8: Happened / Didn't on the resolution reminder. No reminder this
// build sets has them (2026-11-25), but one an older build delivered keeps
// them until it is cleared: a tap records the answer once, then opens Resolve
// already resolved, under the same rules. The body still opens the question.
describe('scheduler: reminder actions', () => {
  // Logged the day before: a same-day answer isn't scored (roadmap D41).
  async function pending(title = 'Ship the prototype') {
    return await loggedEarlier(() =>
      usePredictionStore.getState().create({
        title,
        category: 'work',
        confidence: 70,
        due_date: '2099-06-01T12:00:00.000Z',
      }),
    );
  }

  it('records Happened once and opens the resolved state', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();

    await notifications.triggerAction(p.id, 'happened');
    await flush();

    const row = await getPrediction(p.id);
    expect(row?.status).toBe('resolved_yes');
    expect(row?.reflection).toBeNull();
    expect(useStatsStore.getState().userStat?.total_resolved).toBe(1);
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
    expect(notifications.scheduled.size).toBe(0);
  });

  it("records Didn't and opens that resolved state", async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();

    await notifications.triggerAction(p.id, 'didnt');

    expect((await getPrediction(p.id))?.status).toBe('resolved_no');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=didnt`]);
  });

  it('leaves the question open when the notification body is tapped', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();

    await notifications.triggerTap(p.id);

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  it('does not record an unknown action, including a skip', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();

    await notifications.triggerAction(p.id, 'skip');
    await notifications.triggerAction(p.id, 'something-else', 'other');

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`, `/resolve/${p.id}`]);
  });

  it('does not change an answer that was already recorded', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();
    await usePredictionStore.getState().resolve(p.id, 'resolved_yes', 'kept');
    const first = await getPrediction(p.id);

    await notifications.triggerAction(p.id, 'didnt');
    await notifications.triggerAction(p.id, 'happened', 'again');

    const after = await getPrediction(p.id);
    expect(after?.status).toBe('resolved_yes');
    expect(after?.resolved_at).toBe(first?.resolved_at);
    expect(after?.reflection).toBe('kept');
    expect(useStatsStore.getState().userStat?.total_resolved).toBe(1);
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`, `/resolve/${p.id}`]);
  });

  it('records once when two actions arrive together', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();

    const first = notifications.triggerAction(p.id, 'happened', 'delivery-a');
    const second = notifications.triggerAction(p.id, 'didnt', 'delivery-b');
    await first;
    await second;

    const row = await getPrediction(p.id);
    expect(row?.status).toBe('resolved_yes');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
  });

  it('records once when the same response is delivered twice', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();

    const first = notifications.triggerAction(p.id, 'happened', 'same');
    const second = notifications.triggerAction(p.id, 'happened', 'same');
    await first;
    await second;

    expect((await getPrediction(p.id))?.status).toBe('resolved_yes');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
  });

  it('opens Resolve and records nothing for an unknown or deleted prediction', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();
    await usePredictionStore.getState().remove(p.id);

    await expect(notifications.triggerAction('no-such-id', 'happened')).resolves.toBeUndefined();
    await expect(notifications.triggerAction(p.id, 'didnt')).resolves.toBeUndefined();

    expect(await getPrediction(p.id)).toBeNull();
    expect(await getPrediction('no-such-id')).toBeNull();
    expect(navigator.pushed).toEqual(['/resolve/no-such-id', `/resolve/${p.id}`]);
    expect(useStatsStore.getState().userStat?.total_resolved ?? 0).toBe(0);
  });

  // Record audit 2026-11-10: reworded today it counts as made today (D45), so
  // a reminder's Happened would be a same-day answer given unwarned. It opens
  // the question instead, and the edit stays.
  it('opens the question, keeping the edit, when the prediction was reworded today', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending('Ship it');
    await usePredictionStore.getState().update(p.id, {
      title: 'Ship the beta',
      category: 'health',
      due_date: p.due_date,
    });
    await flush();

    await notifications.triggerAction(p.id, 'happened');

    const row = await getPrediction(p.id);
    expect(row?.status).toBe('pending');
    expect(row?.title).toBe('Ship the beta');
    expect(row?.category).toBe('health');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  it('records a cold-start Happened from the launching response', async () => {
    const p = await pending();
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: p.id,
      launchAction: 'happened',
    });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    await routeFromLaunchNotification();

    expect((await getPrediction(p.id))?.status).toBe('resolved_yes');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
  });

  it('records once when the launching action also reaches the listener', async () => {
    const p = await pending();
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: p.id,
      launchAction: 'didnt',
    });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();

    const replay = notifications.triggerAction(p.id, 'didnt', `launch-${p.id}`);
    await routeFromLaunchNotification();
    await replay;

    const row = await getPrediction(p.id);
    expect(row?.status).toBe('resolved_no');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=didnt`]);
  });

  it('still opens the resolved state if the first navigation threw, without writing again', async () => {
    const p = await pending();
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: p.id,
      launchAction: 'happened',
    });
    let throwOnce = true;
    const navigator: FakeNavigator = {
      pushed: [],
      push(path: string) {
        if (throwOnce) {
          throwOnce = false;
          throw new Error('navigate before mounting the Root Layout');
        }
        navigator.pushed.push(path);
      },
    };
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await routeFromLaunchNotification();
    const first = await getPrediction(p.id);
    expect(first?.status).toBe('resolved_yes');
    expect(navigator.pushed).toHaveLength(0);

    await routeFromLaunchNotification();
    const second = await getPrediction(p.id);
    expect(second?.resolved_at).toBe(first?.resolved_at);
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
    warn.mockRestore();
  });

  it('stays silent when recording fails, and still opens the question', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();
    const realGetState = usePredictionStore.getState.bind(usePredictionStore);
    const spy = jest.spyOn(usePredictionStore, 'getState').mockImplementation(() => {
      const state = realGetState();
      return {
        ...state,
        resolve: async () => {
          throw new Error('disk full');
        },
      };
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(notifications.triggerAction(p.id, 'happened')).resolves.toBeUndefined();

    spy.mockRestore();
    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  // Security review, 2026-11-18, round 3: the read after a saved answer threw,
  // and the answer was reported as failed.
  it('reports a saved answer as recorded when reading it back throws', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();
    const realGetState = usePredictionStore.getState.bind(usePredictionStore);
    let readsAfterTheAnswer = 0;
    const spy = jest.spyOn(usePredictionStore, 'getState').mockImplementation(() => {
      const state = realGetState();
      return {
        ...state,
        // Reads fine while the prediction is open; throws once it's answered.
        getById: async (id: string) => {
          const row = await state.getById(id);
          if (id === p.id && row?.status !== 'pending') {
            readsAfterTheAnswer += 1;
            throw new Error('disk I/O error');
          }
          return row;
        },
      };
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      await expect(notifications.triggerAction(p.id, 'happened')).resolves.toBeUndefined();
    } finally {
      spy.mockRestore();
    }

    expect(readsAfterTheAnswer).toBe(1);
    expect((await getPrediction(p.id))?.status).toBe('resolved_yes');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
    expect(warn).toHaveBeenCalledWith(
      '[notifications] answer saved; reading it back failed:',
      'disk I/O error',
    );
    warn.mockRestore();
  });

  it('opens the question when the answer saved but the row now reads as missing', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pending();
    const realGetState = usePredictionStore.getState.bind(usePredictionStore);
    const spy = jest.spyOn(usePredictionStore, 'getState').mockImplementation(() => {
      const state = realGetState();
      return {
        ...state,
        // Missing, or not this user's, once answered: null, not a throw.
        getById: async (id: string) => {
          const row = await state.getById(id);
          return id === p.id && row?.status !== 'pending' ? null : row;
        },
      };
    });

    try {
      await notifications.triggerAction(p.id, 'didnt');
    } finally {
      spy.mockRestore();
    }

    expect((await getPrediction(p.id))?.status).toBe('resolved_no');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  it('records a cold-start action even when notification permission is off', async () => {
    const p = await pending();
    const notifications = makeFakeNotifications(false, {
      launchPredictionId: p.id,
      launchAction: 'didnt',
    });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await initNotifications();

    await routeFromLaunchNotification();

    expect((await getPrediction(p.id))?.status).toBe('resolved_no');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=didnt`]);
    warn.mockRestore();
  });
});

// Record audit 2026-11-10: a rescheduled reminder is cancelled only while it
// hasn't fired, so a delivered one could record an answer the person was
// never warned about, or to words it never showed. Those open the question.
describe('scheduler: a reminder that no longer matches its prediction', () => {
  async function pendingEarlier() {
    return await loggedEarlier(() =>
      usePredictionStore.getState().create({
        title: 'Ship the prototype',
        category: 'work',
        confidence: 70,
        due_date: '2099-06-01T12:00:00.000Z',
      }),
    );
  }

  it('records when the reminder was set for the time it still has', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pendingEarlier();

    await notifications.triggerAction(p.id, 'happened', undefined, {
      data: { fireAt: '2099-06-01T19:00:00.000Z' },
    });

    expect((await getPrediction(p.id))?.status).toBe('resolved_yes');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
  });

  it('opens the question for a reminder set for another date or time', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pendingEarlier();

    await notifications.triggerAction(p.id, 'didnt', undefined, {
      data: { fireAt: '2099-05-30T19:00:00.000Z' },
    });

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  it('opens the question when the words changed today, after the reminder came', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pendingEarlier();
    await usePredictionStore.getState().update(p.id, {
      title: 'Ship the whole prototype',
      category: p.category,
      due_date: p.due_date,
    });

    await notifications.triggerAction(p.id, 'happened', undefined, {
      data: { fireAt: '2099-06-01T19:00:00.000Z' },
    });

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  // Record audit round 2: a check on the delivery time blocked every
  // prediction ever reworded on iOS (seconds, not ms). A rewording on an
  // earlier day, with the reminder set for the date it has, still records.
  it('records for a prediction reworded on an earlier day', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await pendingEarlier();
    await loggedEarlier(() =>
      usePredictionStore.getState().update(p.id, {
        title: 'Ship the whole prototype',
        category: p.category,
        due_date: p.due_date,
      }),
    );

    await notifications.triggerAction(p.id, 'didnt', undefined, {
      data: { fireAt: '2099-06-01T19:00:00.000Z' },
      date: Math.floor(Date.now() / 1000), // as iOS reports it
    });

    expect((await getPrediction(p.id))?.status).toBe('resolved_no');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=didnt`]);
  });

  it('opens the question when an answer now would be same-day', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await usePredictionStore.getState().create({
      title: 'Ship the prototype',
      category: 'work',
      confidence: 70,
      due_date: '2099-06-01T12:00:00.000Z',
    });

    await notifications.triggerAction(p.id, 'happened');

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });
});

// Roadmap D64 (policy audit of step 180): with the app lock on, a reminder
// can't answer for the person, since the answer would be recorded without the
// lock being opened. jest-expo's mock stands in for the native module, so the
// lock reads as supported here.
describe('scheduler: reminders while the app lock is on', () => {
  afterEach(() => useSettingsStore.setState({ appLock: false }));

  const create = (title = 'Ship the prototype') =>
    loggedEarlier(() =>
      usePredictionStore.getState().create({
        title,
        category: 'work',
        confidence: 70,
        due_date: '2099-06-01T12:00:00.000Z',
      }),
    );

  // Since 2026-11-25 no reminder carries the buttons, so the lock changes
  // nothing about one: it isn't set again when the lock goes on or off.
  it('sets the same reminder with the lock on or off, and not again when it changes', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    const p = await create();
    await flush();
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.categoryIdentifier).toBeUndefined();
    expect(rec.data).toMatchObject({ predictionId: p.id, words: false, answerable: false });
    const calls = notifications.scheduleCalls;

    useSettingsStore.setState({ appLock: true });
    for (let i = 0; i < 10; i += 1) await flush();
    useSettingsStore.setState({ appLock: false });
    for (let i = 0; i < 10; i += 1) await flush();
    expect(notifications.scheduleCalls).toBe(calls);
    expect(notifications.cancelled).toEqual([]);
  });

  // One delivered before the lock was turned on still shows the buttons.
  it('opens the question and records nothing when Happened is tapped', async () => {
    const notifications = makeFakeNotifications(true);
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    const p = await create();
    useSettingsStore.setState({ appLock: true });
    for (let i = 0; i < 10; i += 1) await flush();

    await notifications.triggerAction(p.id, 'happened');
    await flush();

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  // A cold start: the launching response is read as well as heard.
  it('routes a cold-start Happened to the question once, and records nothing', async () => {
    const p = await create();
    useSettingsStore.setState({ appLock: true });
    const notifications = makeFakeNotifications(true, {
      launchPredictionId: p.id,
      launchAction: 'happened',
    });
    const navigator = makeFakeNavigator();
    __setDepsForTests({ notifications, navigator });
    await initNotifications();
    await routeFromLaunchNotification();
    await routeFromLaunchNotification();
    await flush();

    expect((await getPrediction(p.id))?.status).toBe('pending');
    expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
  });

  // Step 183: a reminder left with its buttons is replaced at the next launch,
  // now always without them (2026-11-25).
  it('replaces at launch a reminder an older build left with its buttons', async () => {
    const p = await create();
    useSettingsStore.setState({ appLock: true });
    const notifications = makeFakeNotifications(true);
    notifications.scheduled.set('os-old', {
      id: 'os-old',
      title: 'Did it happen',
      body: 'Ship the prototype · You said 70%',
      data: { predictionId: p.id, fireAt: '2099-06-01T19:00:00.000Z', words: true, answerable: true },
      date: new Date('2099-06-01T19:00:00.000Z'),
      categoryIdentifier: 'calibrate-resolution-reminder',
    } as never);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    const kept = Array.from(notifications.scheduled.entries());
    expect(kept).toHaveLength(1);
    expect(kept[0][0]).not.toBe('os-old');
    expect(kept[0][1].data).toMatchObject({ words: false, answerable: false });
    expect(kept[0][1].categoryIdentifier).toBeUndefined();
  });

  // One from before step 183 has no `answerable`: with its words shown it
  // had the buttons. It was kept with the lock off until 2026-11-25; now it is
  // replaced, lock or no lock.
  it('replaces at launch an older reminder that showed its words', async () => {
    const p = await create();
    const notifications = makeFakeNotifications(true);
    notifications.scheduled.set('os-old', {
      id: 'os-old',
      title: 'Did it happen',
      body: 'Ship the prototype · You said 70%',
      data: { predictionId: p.id, fireAt: '2099-06-01T19:00:00.000Z', words: true },
      date: new Date('2099-06-01T19:00:00.000Z'),
    } as never);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    expect(notifications.cancelled).toEqual(['os-old']);
    const [rec] = Array.from(notifications.scheduled.values());
    expect(rec.data).toMatchObject({ predictionId: p.id, words: false, answerable: false });
  });
});

// Security review, 2026-11-18: a reminder already delivered kept the words
// that signing out or the app lock were meant to hide. Since 2026-11-25 only
// an older build's can show them.
describe('scheduler: dismissDeliveredReminderWords', () => {
  const delivered = (identifier: string, data: Record<string, unknown> | null) => ({
    identifier,
    content: { data },
  });

  const PRESENTED = [
    delivered('words-on', { predictionId: 'p1', words: true }),
    // Before D60 a reminder had no `words`, and showed them.
    delivered('pre-d60', { predictionId: 'p2' }),
    // iOS may hand a stored boolean back as 1 or 0.
    delivered('words-one', { predictionId: 'p3', words: 1 }),
    delivered('words-off', { predictionId: 'p4', words: false }),
    delivered('words-zero', { predictionId: 'p5', words: 0 }),
    delivered('digest', { kind: 'digest' }),
    delivered('practice', { kind: 'practice' }),
    delivered('trial', { kind: 'trial' }),
    // Nothing to tell by: it may show words.
    delivered('no-data', null),
    delivered('unknown', { something: 'else' }),
  ];

  function install(dismiss: jest.Mock, granted = true) {
    const notifications = {
      ...makeFakeNotifications(granted),
      getPresentedNotificationsAsync: async () => PRESENTED,
      dismissNotificationAsync: dismiss,
    };
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    return notifications;
  }

  afterEach(() => useSettingsStore.setState({ appLock: false }));

  it('takes off only the ones that may show words', async () => {
    const dismiss = jest.fn(async (_id: string) => {});
    install(dismiss);
    await dismissDeliveredReminderWords();
    expect(dismiss.mock.calls.map(([id]) => id)).toEqual([
      'words-on',
      'pre-d60',
      'words-one',
      'no-data',
      'unknown',
    ]);
  });

  it('runs when the app lock is switched on, even without notification permission', async () => {
    const dismiss = jest.fn(async (_id: string) => {});
    install(dismiss, false);
    await initNotifications();
    useSettingsStore.setState({ appLock: true });
    await flush();
    expect(dismiss.mock.calls.map(([id]) => id)).toContain('words-on');
    expect(dismiss.mock.calls.map(([id]) => id)).not.toContain('digest');
  });

  it('runs when the app lock is switched on', async () => {
    const dismiss = jest.fn(async (_id: string) => {});
    install(dismiss);
    await initNotifications();
    useSettingsStore.setState({ appLock: true });
    await flush();
    expect(dismiss.mock.calls.map(([id]) => id)).toContain('words-on');
    expect(dismiss.mock.calls.map(([id]) => id)).not.toContain('trial');
  });

  it('leaves the lock screen alone when the lock goes off or the time changes', async () => {
    useSettingsStore.setState({ appLock: true });
    const dismiss = jest.fn(async (_id: string) => {});
    install(dismiss);
    await initNotifications();
    useSettingsStore.setState({ appLock: false });
    useSettingsStore.setState({ dueReminderTime: { hour: 20, minute: 0 } });
    await flush();
    expect(dismiss).not.toHaveBeenCalled();
  });

  // 1.3.0 B2 (the policy audit, 2026-12-10): a delivered digest that
  // announces the week may show its outcome counts; the lock switched on
  // takes it off, as it takes off the words.
  describe('a digest that announces the week', () => {
    const WITH_DIGESTS = [
      ...PRESENTED,
      delivered('recap', { kind: 'digest', recap: true, weekEnd: '2026-12-13T18:00:00.000Z' }),
      delivered('recap-one', { kind: 'digest', recap: 1, weekEnd: '2026-12-13T18:00:00.000Z' }),
      delivered('plain', { kind: 'digest', fireAt: '2026-12-20T18:00:00.000Z' }),
    ];

    function installWithDigests(dismiss: jest.Mock, granted = true) {
      __setDepsForTests({
        notifications: {
          ...makeFakeNotifications(granted),
          getPresentedNotificationsAsync: async () => WITH_DIGESTS,
          dismissNotificationAsync: dismiss,
        },
        navigator: makeFakeNavigator(),
      });
    }

    it('goes when the app lock is switched on, permission or not; a plain digest and the trial notice stay', async () => {
      for (const granted of [true, false]) {
        const dismiss = jest.fn(async (_id: string) => {});
        installWithDigests(dismiss, granted);
        await initNotifications();
        useSettingsStore.setState({ appLock: true });
        await flush();
        const gone = dismiss.mock.calls.map(([id]) => id);
        expect(gone).toEqual(expect.arrayContaining(['recap', 'recap-one', 'words-on']));
        expect(gone).not.toContain('plain');
        expect(gone).not.toContain('digest');
        expect(gone).not.toContain('trial');
        useSettingsStore.setState({ appLock: false });
        __setDepsForTests(null);
      }
    });

    it('stays when only the words go (the switch off)', async () => {
      const dismiss = jest.fn(async (_id: string) => {});
      installWithDigests(dismiss);
      useSettingsStore.setState({ reminderShowsWords: true });
      await initNotifications();
      useSettingsStore.setState({ reminderShowsWords: false });
      await flush();
      const gone = dismiss.mock.calls.map(([id]) => id);
      expect(gone).toContain('words-on');
      expect(gone).not.toContain('recap');
      expect(gone).not.toContain('recap-one');
      useSettingsStore.setState({ reminderShowsWords: false });
    });

    // The policy audit, 2026-12-12: the account's data leaves the phone at
    // sign-out, and so do its week's outcome counts on the lock screen.
    // authStore calls dismissDeliveredReminderWords on leaving an account.
    it('goes on leaving an account, with the words; a plain digest and the trial notice stay', async () => {
      const dismiss = jest.fn(async (_id: string) => {});
      installWithDigests(dismiss);
      await dismissDeliveredReminderWords();
      expect(dismiss.mock.calls.map(([id]) => id)).toEqual([
        'words-on',
        'pre-d60',
        'words-one',
        'no-data',
        'unknown',
        'recap',
        'recap-one',
      ]);
    });

    it('leaving an account never throws, a failing dismissal or none to read', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      const dismiss = jest.fn(async (id: string) => {
        if (id === 'recap') throw new Error('gone already');
      });
      installWithDigests(dismiss);
      await expect(dismissDeliveredReminderWords()).resolves.toBeUndefined();
      // One that won't go doesn't keep the rest.
      expect(dismiss.mock.calls.map(([id]) => id)).toContain('recap-one');
      __setDepsForTests({ notifications: null, navigator: makeFakeNavigator() });
      await expect(dismissDeliveredReminderWords()).resolves.toBeUndefined();
      warn.mockRestore();
    });

    it('dismissDeliveredForLock takes it and the words, and never throws', async () => {
      const dismiss = jest.fn(async (_id: string) => {});
      installWithDigests(dismiss);
      await dismissDeliveredForLock();
      expect(dismiss.mock.calls.map(([id]) => id)).toEqual([
        'words-on',
        'pre-d60',
        'words-one',
        'no-data',
        'unknown',
        'recap',
        'recap-one',
      ]);
      __setDepsForTests({ notifications: null, navigator: makeFakeNavigator() });
      await expect(dismissDeliveredForLock()).resolves.toBeUndefined();
    });
  });

  it('never throws, and does nothing on web', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setDepsForTests({
      notifications: {
        ...makeFakeNotifications(true),
        getPresentedNotificationsAsync: async () => {
          throw new Error('no module');
        },
        dismissNotificationAsync: async () => {},
      },
      navigator: makeFakeNavigator(),
    });
    await expect(dismissDeliveredReminderWords()).resolves.toBeUndefined();
    __setDepsForTests({ notifications: null, navigator: makeFakeNavigator() });
    await expect(dismissDeliveredReminderWords()).resolves.toBeUndefined();
    warn.mockRestore();
  });
});

// Security review, 2026-11-18: a reminder's Happened / Didn't discarded a
// checkpoint a log had reached and Today hadn't shown yet.
describe('scheduler: a streak checkpoint waiting for Today', () => {
  async function pending() {
    return await loggedEarlier(() =>
      usePredictionStore.getState().create({
        title: 'Ship the prototype',
        category: 'work',
        confidence: 70,
        due_date: '2099-06-01T12:00:00.000Z',
      }),
    );
  }

  it("keeps a log's checkpoint through a reminder's Happened", async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    const p = await pending();
    usePredictionStore.setState({ streakCheckpoint: 7, streakCheckpointFrom: 'log' });

    await notifications.triggerAction(p.id, 'happened');
    await flush();

    expect((await getPrediction(p.id))?.status).toBe('resolved_yes');
    expect(usePredictionStore.getState()).toMatchObject({
      streakCheckpoint: 7,
      streakCheckpointFrom: 'log',
    });
  });

  it("clears an earlier answer's leftover checkpoint, as Resolve does", async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    const p = await pending();
    usePredictionStore.setState({ streakCheckpoint: 7, streakCheckpointFrom: 'answer' });

    await notifications.triggerAction(p.id, 'didnt');
    await flush();

    expect((await getPrediction(p.id))?.status).toBe('resolved_no');
    expect(usePredictionStore.getState()).toMatchObject({
      streakCheckpoint: null,
      streakCheckpointFrom: null,
    });
  });
});

// Roadmap D87 (the owner's note #64, 2026-12-06), partly reversing D79: a
// due-day reminder shows the prediction's words when the person has turned
// them on in You, and only while the app lock is off. Never Happened /
// Didn't, never a category.
describe('scheduler: the words in reminders (D87)', () => {
  const at7 = '2099-06-01T19:00:00.000Z';
  /** Let a reschedule run, cancels and sets included, to the end. */
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await flush();
  };
  const make = (title: string, confidence = 70) =>
    usePredictionStore.getState().create({
      title,
      category: 'health',
      confidence,
      due_date: '2099-06-01T12:00:00.000Z',
    });
  const all = (notifications: FakeNotifications) => Array.from(notifications.scheduled.values());

  /** Delivered: one with the words, one without, and the digest. */
  const DELIVERED = [
    { identifier: 'with-words', content: { data: { predictionId: 'p1', words: true, answerable: false } } },
    { identifier: 'without-words', content: { data: { predictionId: 'p2', words: false, answerable: false } } },
    { identifier: 'digest', content: { data: { kind: 'digest' } } },
  ];

  /** A fake that also reports what was delivered, and records what it takes away. */
  function withDelivered(granted = true) {
    const notifications = makeFakeNotifications(granted);
    const presented = jest.fn(async () => DELIVERED);
    const dismiss = jest.fn(async (_id: string) => {});
    notifications.getPresentedNotificationsAsync = presented;
    notifications.dismissNotificationAsync = dismiss;
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    return { notifications, presented, dismiss };
  }

  describe('the rule', () => {
    it('shows the words only with the switch on and the lock off', () => {
      expect(remindersShowWords({ reminderShowsWords: false, appLock: false })).toBe(false);
      expect(remindersShowWords({ reminderShowsWords: true, appLock: false })).toBe(true);
      expect(remindersShowWords({ reminderShowsWords: true, appLock: true })).toBe(false);
      expect(remindersShowWords({ reminderShowsWords: false, appLock: true })).toBe(false);
    });

    it('reads anything but a plain true switch and a plain false lock as no words', () => {
      const odd = (s: unknown, l: unknown) =>
        remindersShowWords({ reminderShowsWords: s, appLock: l } as never);
      expect(odd(1, false)).toBe(false);
      expect(odd('true', false)).toBe(false);
      expect(odd(undefined, false)).toBe(false);
      expect(odd(true, undefined)).toBe(false);
      expect(odd(true, 0)).toBe(false);
    });

    it('reads the store when given nothing', () => {
      expect(remindersShowWords()).toBe(false);
      useSettingsStore.setState({ reminderShowsWords: true });
      expect(remindersShowWords()).toBe(true);
      useSettingsStore.setState({ appLock: true });
      expect(remindersShowWords()).toBe(false);
    });
  });

  describe('scheduling', () => {
    it('is off on a fresh install: the reminder D79 set, byte for byte', async () => {
      // A fresh install's settings: no record at all.
      __setPersistenceForTests({ load: async () => null, save: async () => {} });
      await useSettingsStore.getState().hydrate();
      expect(useSettingsStore.getState().reminderShowsWords).toBe(false);

      const notifications = makeFakeNotifications(true);
      const requests: unknown[] = [];
      const schedule = notifications.scheduleNotificationAsync;
      notifications.scheduleNotificationAsync = async (req) => {
        requests.push(req);
        return schedule(req);
      };
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      try {
        await initNotifications();
        const p = await make('Finger exercises on Saturday');
        await settle();

        expect(requests).toEqual([
          {
            content: {
              title: 'Did it happen',
              body: reminderBodyWithoutWords(p.created_at, 70),
              data: { predictionId: p.id, fireAt: at7, words: false, answerable: false },
            },
            trigger: { type: 'date', date: new Date(at7) },
          },
        ]);
        // No category key at all, and the keys in D79's order.
        const req = requests[0] as { content: Record<string, unknown> };
        expect(Object.keys(req.content)).toEqual(['title', 'body', 'data']);
        expect(Object.keys(req.content.data as object)).toEqual([
          'predictionId',
          'fireAt',
          'words',
          'answerable',
        ]);
      } finally {
        __setDepsForTests(null);
        __setPersistenceForTests(null);
      }
    });

    it('with the switch on: the words and the number, `words: true`, no buttons, no category', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      const p = await make('Finger exercises on Saturday');
      await settle();

      const [rec] = all(notifications);
      expect(rec.title).toBe('Did it happen');
      expect(rec.body).toBe('Finger exercises on Saturday · You said 70%');
      expect(rec.data).toEqual({ predictionId: p.id, fireAt: at7, words: true, answerable: false });
      expect(rec.categoryIdentifier).toBeUndefined();
      expect(rec.date.toISOString()).toBe(at7);
    });

    it('trims a long title so the body stays within 80 characters, the number whole', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      const longTitle = `Finish ${'the very long report '.repeat(10)}`.trim();
      await make(longTitle, 85);
      await settle();

      const [rec] = all(notifications);
      expect(rec.body.length).toBeLessThanOrEqual(80);
      expect(rec.body.startsWith('Finish the very long report')).toBe(true);
      expect(rec.body.endsWith('… · You said 85%')).toBe(true);
      expect(rec.body).toBe(reminderBody(longTitle, 85));
    });

    it('with the switch on and the app lock on: no words', async () => {
      useSettingsStore.setState({ reminderShowsWords: true, appLock: true });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      const p = await make('Finger exercises on Saturday');
      await settle();

      const [rec] = all(notifications);
      expect(rec.body).toBe(reminderBodyWithoutWords(p.created_at, 70));
      expect(rec.body).not.toContain('Finger');
      expect(rec.data).toEqual({ predictionId: p.id, fireAt: at7, words: false, answerable: false });
      expect(rec.categoryIdentifier).toBeUndefined();
    });
  });

  describe('a change of the switch or the lock', () => {
    it('turning the switch on sets every reminder again with its words, once, and takes nothing away', async () => {
      const { notifications, presented, dismiss } = withDelivered();
      await initNotifications();
      await make('Walk 30 minutes');
      await make('Call the bank');
      await settle();
      const before = all(notifications).map((r) => r.id);
      const calls = notifications.scheduleCalls;

      useSettingsStore.setState({ reminderShowsWords: true });
      await settle();

      expect(notifications.scheduleCalls - calls).toBe(2);
      expect(notifications.cancelled.sort()).toEqual([...before].sort());
      expect(all(notifications).map((r) => r.body).sort()).toEqual([
        'Call the bank · You said 70%',
        'Walk 30 minutes · You said 70%',
      ]);
      expect(all(notifications).every((r) => r.data?.words === true && !r.categoryIdentifier)).toBe(true);
      // Words turned on take nothing off the lock screen.
      expect(presented).not.toHaveBeenCalled();
      expect(dismiss).not.toHaveBeenCalled();
    });

    it('turning the switch off sets them again without, once, and takes the delivered ones with words away', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const { notifications, presented, dismiss } = withDelivered();
      await initNotifications();
      await make('Walk 30 minutes');
      await make('Call the bank');
      await settle();
      const calls = notifications.scheduleCalls;
      const cancels = notifications.cancelled.length;

      useSettingsStore.setState({ reminderShowsWords: false });
      await settle();

      expect(notifications.scheduleCalls - calls).toBe(2);
      expect(notifications.cancelled.length - cancels).toBe(2);
      expect(all(notifications)).toHaveLength(2);
      for (const rec of all(notifications)) {
        expect(rec.body).toMatch(/^Your prediction from .+ · You said 70%$/);
        expect(rec.data?.words).toBe(false);
      }
      expect(presented).toHaveBeenCalledTimes(1);
      expect(dismiss.mock.calls.map(([id]) => id)).toEqual(['with-words']);
    });

    it('turning the lock on while the switch is on: once without the words, and the words leave the lock screen', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const { notifications, presented, dismiss } = withDelivered();
      await initNotifications();
      await make('Walk 30 minutes');
      await make('Call the bank');
      await settle();
      const calls = notifications.scheduleCalls;

      useSettingsStore.setState({ appLock: true });
      await settle();
      expect(notifications.scheduleCalls - calls).toBe(2);
      expect(all(notifications).every((r) => r.data?.words === false)).toBe(true);
      expect(all(notifications).some((r) => r.body.includes('Walk'))).toBe(false);
      // One sweep, though both the lock and the words changed.
      expect(presented).toHaveBeenCalledTimes(1);
      expect(dismiss.mock.calls.map(([id]) => id)).toEqual(['with-words']);

      // And off again: the words come back, once, and nothing is taken away.
      useSettingsStore.setState({ appLock: false });
      await settle();
      expect(notifications.scheduleCalls - calls).toBe(4);
      expect(all(notifications).every((r) => r.data?.words === true)).toBe(true);
      expect(presented).toHaveBeenCalledTimes(1);
    });

    it('the switch moving while the lock is on changes nothing scheduled, and takes nothing more away', async () => {
      useSettingsStore.setState({ appLock: true });
      const { notifications, presented } = withDelivered();
      await initNotifications();
      const p = await make('Walk 30 minutes');
      await settle();
      const calls = notifications.scheduleCalls;

      useSettingsStore.setState({ reminderShowsWords: true });
      await settle();
      useSettingsStore.setState({ reminderShowsWords: false });
      await settle();

      expect(notifications.scheduleCalls).toBe(calls);
      expect(notifications.cancelled).toEqual([]);
      expect(all(notifications)[0].body).toBe(reminderBodyWithoutWords(p.created_at, 70));
      expect(presented).not.toHaveBeenCalled();
    });

    it('takes the words off the lock screen when turned off, even without notification permission', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const { notifications, dismiss } = withDelivered(false);
      await initNotifications();

      useSettingsStore.setState({ reminderShowsWords: false });
      await settle();

      expect(dismiss.mock.calls.map(([id]) => id)).toEqual(['with-words']);
      expect(notifications.scheduleCalls).toBe(0);
    });

    it('leaves one reminder per prediction, in the last form, after quick flips', async () => {
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      for (const title of ['A', 'B']) await make(title);
      await settle();

      useSettingsStore.setState({ reminderShowsWords: true });
      useSettingsStore.setState({ reminderShowsWords: false });
      useSettingsStore.setState({ reminderShowsWords: true });
      await settle();

      expect(all(notifications)).toHaveLength(2);
      expect(all(notifications).map((r) => r.body).sort()).toEqual([
        'A · You said 70%',
        'B · You said 70%',
      ]);
    });

    // The rule moved while a reminder was being set: that one is in the old
    // form, and must not take the place of the one set in the new form.
    it('drops a reminder set in the old form while the rule changed', async () => {
      const notifications = makeFakeNotifications(true);
      const schedule = notifications.scheduleNotificationAsync;
      const waiting: (() => void)[] = [];
      let hold = false;
      notifications.scheduleNotificationAsync = async (req) => {
        if (hold) await new Promise<void>((resolve) => waiting.push(resolve));
        return schedule(req);
      };
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();

      hold = true;
      await make('Walk 30 minutes'); // set without the words, held
      useSettingsStore.setState({ reminderShowsWords: true }); // set again with them, held
      await settle();
      expect(waiting).toHaveLength(2);

      // The new form lands first, then the old one.
      waiting[1]();
      await settle();
      waiting[0]();
      await settle();

      expect(all(notifications)).toHaveLength(1);
      expect(all(notifications)[0]).toMatchObject({
        body: 'Walk 30 minutes · You said 70%',
        data: expect.objectContaining({ words: true }),
      });
    });
  });

  // Point 3: a launch keeps what matches the rule now and replaces the rest,
  // and with nothing to change, changes nothing.
  describe('the launch reconcile', () => {
    function leave(
      notifications: FakeNotifications,
      id: string,
      data: Record<string, unknown>,
      body: string | undefined,
      categoryIdentifier?: string,
    ): void {
      notifications.scheduled.set(id, {
        id,
        title: 'Did it happen',
        body: body as string,
        data,
        date: new Date(at7),
        categoryIdentifier,
      });
    }

    it('with the words on: keeps those in that form, replaces the rest', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      const match = await make('Matches');
      const numbers = await make('Numbers from iOS');
      const without = await make('Set without');
      const reworded = await make('New words');
      const buttons = await make('With buttons');
      const noBody = await make('No body');
      leave(notifications, 'os-match', { predictionId: match.id, fireAt: at7, words: true, answerable: false }, 'Matches · You said 70%');
      // iOS may hand the booleans back as numbers.
      leave(notifications, 'os-numbers', { predictionId: numbers.id, fireAt: at7, words: 1, answerable: 0 }, 'Numbers from iOS · You said 70%');
      leave(notifications, 'os-without', { predictionId: without.id, fireAt: at7, words: false, answerable: false }, reminderBodyWithoutWords(without.created_at, 70));
      // Set before a rewording nothing here saw.
      leave(notifications, 'os-old-words', { predictionId: reworded.id, fireAt: at7, words: true, answerable: false }, 'Old words · You said 70%');
      leave(notifications, 'os-buttons', { predictionId: buttons.id, fireAt: at7, words: true, answerable: true }, 'With buttons · You said 70%', 'calibrate-resolution-reminder');
      // Nothing to tell its words by.
      leave(notifications, 'os-no-body', { predictionId: noBody.id, fireAt: at7, words: true, answerable: false }, undefined);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });

      await initNotifications();

      expect(notifications.cancelled.sort()).toEqual(['os-buttons', 'os-no-body', 'os-old-words', 'os-without']);
      expect(notifications.scheduled.has('os-match')).toBe(true);
      expect(notifications.scheduled.has('os-numbers')).toBe(true);
      expect(notifications.scheduleCalls).toBe(4);
      const byPrediction = new Map(all(notifications).map((r) => [r.data?.predictionId, r]));
      expect(byPrediction.size).toBe(6);
      expect(byPrediction.get(reworded.id)?.body).toBe('New words · You said 70%');
      expect(byPrediction.get(without.id)?.body).toBe('Set without · You said 70%');
      for (const rec of all(notifications)) {
        expect(rec.categoryIdentifier).toBeUndefined();
        expect(rec.data?.words === true || rec.data?.words === 1).toBe(true);
      }
    });

    it('with the words off now: replaces one set with them', async () => {
      const notifications = makeFakeNotifications(true);
      const p = await make('Walk 30 minutes');
      leave(notifications, 'os-words', { predictionId: p.id, fireAt: at7, words: true, answerable: false }, 'Walk 30 minutes · You said 70%');
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });

      await initNotifications();

      expect(notifications.cancelled).toEqual(['os-words']);
      const [rec] = all(notifications);
      expect(rec.body).toBe(reminderBodyWithoutWords(p.created_at, 70));
      expect(rec.data?.words).toBe(false);
    });

    it('with the lock on and the switch on: replaces one set with the words', async () => {
      useSettingsStore.setState({ reminderShowsWords: true, appLock: true });
      const notifications = makeFakeNotifications(true);
      const p = await make('Walk 30 minutes');
      leave(notifications, 'os-words', { predictionId: p.id, fireAt: at7, words: true, answerable: false }, 'Walk 30 minutes · You said 70%');
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });

      await initNotifications();

      expect(notifications.cancelled).toEqual(['os-words']);
      expect(all(notifications)[0].data?.words).toBe(false);
    });

    it.each([
      ['on', true],
      ['off', false],
    ])('a relaunch with every reminder right cancels and sets nothing, words %s', async (_label, words) => {
      useSettingsStore.setState({ reminderShowsWords: words });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      await make('Walk 30 minutes');
      await make('Call the bank');
      await settle();
      expect(notifications.scheduleCalls).toBe(2);

      // A relaunch: the module forgets its map; iOS keeps what it has.
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      await settle();

      expect(notifications.scheduleCalls).toBe(2);
      expect(notifications.cancelled).toEqual([]);
      expect(all(notifications).every((r) => r.data?.words === words)).toBe(true);
    });
  });

  // Point 6: a scheduled reminder never carries old words.
  describe('new words', () => {
    it('with the words on, an edit of the title sets the reminder again with the new words, once', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      const p = await make('Ship it', 50);
      await settle();
      const [first] = all(notifications);
      expect(first.body).toBe('Ship it · You said 50%');

      await usePredictionStore.getState().update(p.id, {
        title: 'Ship the beta',
        category: 'health',
        due_date: '2099-06-01T12:00:00.000Z',
      });
      await settle();

      expect(notifications.cancelled).toEqual([first.id]);
      expect(notifications.scheduleCalls).toBe(2);
      expect(all(notifications)).toHaveLength(1);
      expect(all(notifications)[0]).toMatchObject({
        body: 'Ship the beta · You said 50%',
        data: { predictionId: p.id, fireAt: at7, words: true, answerable: false },
      });
    });

    it('with the words on, new words from another phone (a pull) set it again too', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      await make('Ship it', 50);
      await settle();

      const [open] = usePredictionStore.getState().pending;
      usePredictionStore.setState({ pending: [{ ...open, title: 'Ship it on Friday' }] });
      await settle();

      expect(notifications.scheduleCalls).toBe(2);
      expect(all(notifications).map((r) => r.body)).toEqual(['Ship it on Friday · You said 50%']);
    });

    it('with the words on, a category change alone leaves it be', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      const p = await make('Ship it', 50);
      await settle();

      await usePredictionStore.getState().update(p.id, {
        title: 'Ship it',
        category: 'work',
        due_date: '2099-06-01T12:00:00.000Z',
      });
      await settle();

      expect(notifications.scheduleCalls).toBe(1);
      expect(notifications.cancelled).toEqual([]);
    });

    it('with the words off, then turned on after an edit: the reminder has the new words', async () => {
      const notifications = makeFakeNotifications(true);
      __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
      await initNotifications();
      const p = await make('Ship it', 50);
      await usePredictionStore.getState().update(p.id, {
        title: 'Ship the beta',
        category: 'health',
        due_date: '2099-06-01T12:00:00.000Z',
      });
      await settle();
      expect(notifications.scheduleCalls).toBe(1);

      useSettingsStore.setState({ reminderShowsWords: true });
      await settle();
      expect(all(notifications).map((r) => r.body)).toEqual(['Ship the beta · You said 50%']);
    });
  });

  // Point 7: a settings record read late (a return to the app after a failed
  // read, a slow launch read) changes the switch through set(), and the
  // reminders follow.
  describe('a late settings read', () => {
    afterEach(() => {
      __setDepsForTests(null);
      __setPersistenceForTests(null);
    });

    it('a record that reads only on a return to the app sets them again with the words, once', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      let readable = false;
      __setPersistenceForTests({
        load: async () => {
          if (!readable) throw new Error('read failed');
          return { reminderShowsWords: true, appLock: false };
        },
        save: async () => {},
      });
      await useSettingsStore.getState().hydrate();
      // The private side meanwhile: the lock on, no words.
      expect(useSettingsStore.getState()).toMatchObject({
        loadFailed: true,
        appLock: true,
        reminderShowsWords: false,
      });
      const { notifications, dismiss } = withDelivered();
      await initNotifications();
      const p = await make('Finger exercises');
      await settle();
      expect(all(notifications)[0].body).toBe(reminderBodyWithoutWords(p.created_at, 70));
      const calls = notifications.scheduleCalls;

      readable = true;
      await useSettingsStore.getState().retryLoad();
      await settle();

      expect(useSettingsStore.getState()).toMatchObject({
        loadFailed: false,
        appLock: false,
        reminderShowsWords: true,
      });
      expect(notifications.scheduleCalls - calls).toBe(1);
      expect(all(notifications).map((r) => r.body)).toEqual(['Finger exercises · You said 70%']);
      // Words coming on take nothing away.
      expect(dismiss).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('a launch read that lands after the scheduler started sets them again with the words', async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      __setPersistenceForTests({
        load: async () => {
          await gate;
          return { reminderShowsWords: true };
        },
        save: async () => {},
      });
      const { notifications } = withDelivered();
      await initNotifications();
      await make('Finger exercises');
      await settle();
      expect(all(notifications)[0].data?.words).toBe(false);

      const reading = useSettingsStore.getState().hydrate();
      release();
      await reading;
      await settle();

      expect(useSettingsStore.getState().reminderShowsWords).toBe(true);
      expect(all(notifications)).toHaveLength(1);
      expect(all(notifications)[0]).toMatchObject({
        body: 'Finger exercises · You said 70%',
        data: expect.objectContaining({ words: true }),
      });
    });

    it('a read that fails after one that held the words on sets them again without, and clears the delivered words', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      let readable = true;
      __setPersistenceForTests({
        load: async () => {
          if (!readable) throw new Error('read failed');
          return { reminderShowsWords: true };
        },
        save: async () => {},
      });
      await useSettingsStore.getState().hydrate();
      const { notifications, presented, dismiss } = withDelivered();
      await initNotifications();
      await make('Finger exercises');
      await settle();
      expect(all(notifications)[0].data?.words).toBe(true);
      const calls = notifications.scheduleCalls;

      readable = false;
      await useSettingsStore.getState().hydrate();
      await settle();

      expect(notifications.scheduleCalls - calls).toBe(1);
      expect(all(notifications)[0].data?.words).toBe(false);
      expect(all(notifications)[0].body).not.toContain('Finger');
      expect(presented).toHaveBeenCalledTimes(1);
      expect(dismiss.mock.calls.map(([id]) => id)).toEqual(['with-words']);
      warn.mockRestore();
    });
  });

  // What an older build delivered is handled as before, whatever the switch.
  describe('reminders an older build delivered', () => {
    const pending = () =>
      loggedEarlier(() =>
        usePredictionStore.getState().create({
          title: 'Ship the prototype',
          category: 'work',
          confidence: 70,
          due_date: '2099-06-01T12:00:00.000Z',
        }),
      );

    it('with the words on, Happened still records and opens the answer', async () => {
      useSettingsStore.setState({ reminderShowsWords: true });
      const notifications = makeFakeNotifications(true);
      const navigator = makeFakeNavigator();
      __setDepsForTests({ notifications, navigator });
      await initNotifications();
      const p = await pending();

      await notifications.triggerAction(p.id, 'happened', undefined, {
        data: { fireAt: at7, words: true, answerable: true },
      });

      expect((await getPrediction(p.id))?.status).toBe('resolved_yes');
      expect(navigator.pushed).toEqual([`/resolve/${p.id}?answer=happened`]);
    });

    it('with the words on and the lock on, Happened opens the question and records nothing', async () => {
      useSettingsStore.setState({ reminderShowsWords: true, appLock: true });
      const notifications = makeFakeNotifications(true);
      const navigator = makeFakeNavigator();
      __setDepsForTests({ notifications, navigator });
      await initNotifications();
      const p = await pending();

      await notifications.triggerAction(p.id, 'happened', undefined, {
        data: { fireAt: at7, words: true, answerable: true },
      });

      expect((await getPrediction(p.id))?.status).toBe('pending');
      expect(navigator.pushed).toEqual([`/resolve/${p.id}`]);
    });
  });
});

// Code review of 1.2.0's release gate, finding 1: someone iOS had told no
// allows notifications in iOS Settings (where the Notifications switch sends
// them, the owner's note #54) and comes back. permissionState.ts reads
// 'granted' into the store and the switch turns on by itself, but nothing
// started reminders before the next cold launch.
describe('scheduler: permission granted while the app runs', () => {
  const at7 = '2099-06-01T19:00:00.000Z';
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await flush();
  };
  const make = (title: string, confidence = 70) =>
    usePredictionStore.getState().create({
      title,
      category: 'health',
      confidence,
      due_date: '2099-06-01T12:00:00.000Z',
    });
  const all = (notifications: FakeNotifications) => Array.from(notifications.scheduled.values());

  /**
   * A launch where iOS has said no: the scheduler stays inactive, and the
   * store holds 'denied', as permissionState's launch read leaves it.
   * `allow()` is iOS Settings, then the return to the app: iOS says yes
   * now, and the store reads it. `withdraw()` is the way back: iOS refuses
   * new requests from then on, and the store reads 'denied'.
   */
  async function deniedAtLaunch() {
    const notifications = makeFakeNotifications(false);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    useSettingsStore.getState().setNotificationPermission('denied');
    await initNotifications();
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

  it('sets the reminder for an open prediction, without the words, and watches the store from then on', async () => {
    const { notifications, allow } = await deniedAtLaunch();
    const p = await make('Walk 30 minutes');
    await settle();
    expect(notifications.scheduleCalls).toBe(0);

    await allow();

    expect(all(notifications)).toHaveLength(1);
    expect(all(notifications)[0]).toMatchObject({
      title: 'Did it happen',
      body: reminderBodyWithoutWords(p.created_at, 70),
      data: { predictionId: p.id, fireAt: at7, words: false, answerable: false },
    });
    expect(all(notifications)[0].categoryIdentifier).toBeUndefined();

    // Started as a launch with permission is: new ones are set, answered
    // ones taken back, and a tap opens Resolve.
    const q = await make('Call the bank', 40);
    await settle();
    expect(all(notifications).map((r) => r.data?.predictionId).sort()).toEqual([p.id, q.id].sort());
    await usePredictionStore.getState().resolve(q.id, 'resolved_no');
    await settle();
    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([p.id]);
  });

  it('with the words switch on and the lock off: the words, as the rule says', async () => {
    useSettingsStore.setState({ reminderShowsWords: true });
    const { notifications, allow } = await deniedAtLaunch();
    const p = await make('Walk 30 minutes');

    await allow();

    expect(all(notifications)).toHaveLength(1);
    expect(all(notifications)[0]).toMatchObject({
      body: reminderBody('Walk 30 minutes', 70),
      data: { predictionId: p.id, fireAt: at7, words: true, answerable: false },
    });
  });

  it('with the words switch on and the lock on: no words', async () => {
    useSettingsStore.setState({ reminderShowsWords: true, appLock: true });
    const { notifications, allow } = await deniedAtLaunch();
    const p = await make('Walk 30 minutes');

    await allow();

    expect(all(notifications)[0].body).toBe(reminderBodyWithoutWords(p.created_at, 70));
    expect(all(notifications)[0].data?.words).toBe(false);
  });

  it('starts once: another grant, and the in-context ask, set nothing twice', async () => {
    const { notifications, allow } = await deniedAtLaunch();
    await make('Walk 30 minutes');
    const setCategory = jest.fn(async () => undefined);
    notifications.setNotificationCategoryAsync = setCategory;

    await allow();
    // Unreadable for a moment, then granted again.
    useSettingsStore.getState().setNotificationPermission(null);
    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();
    // And the ask's own start, as askForReminders runs it.
    notifications.requestPermissionsAsync = async () => ({ granted: true });
    expect(await requestReminderPermission()).toBe('granted');
    await settle();

    expect(notifications.scheduleCalls).toBe(1);
    expect(all(notifications)).toHaveLength(1);
    expect(setCategory).toHaveBeenCalledTimes(1);
  });

  it('the in-context ask, then its read-back into the store: one reminder', async () => {
    const notifications = makeFakeNotifications(false, { undetermined: { answer: true } });
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    useSettingsStore.getState().setNotificationPermission('undetermined');
    await initNotifications();
    await make('Walk 30 minutes');

    expect(await requestReminderPermission()).toBe('granted');
    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();

    expect(notifications.scheduleCalls).toBe(1);
    expect(all(notifications)).toHaveLength(1);
  });

  it('through the real read on the return to the app (permissionState)', async () => {
    const { notifications } = await deniedAtLaunch();
    await make('Walk 30 minutes');
    notifications.setGranted(true);
    __resetPermissionStateForTests({ getPermissionsAsync: async () => ({ granted: true, status: 'granted' }) });

    await refreshNotificationPermission();
    await settle();

    expect(useSettingsStore.getState().notificationPermission).toBe('granted');
    expect(all(notifications)).toHaveLength(1);
  });

  it('with due-day reminders off: nothing, until they go on', async () => {
    useSettingsStore.setState({ remindersEnabled: false });
    const { notifications, allow } = await deniedAtLaunch();
    await make('Walk 30 minutes');

    await allow();
    expect(notifications.scheduleCalls).toBe(0);

    // Started all the same: the switch is followed from then on.
    useSettingsStore.setState({ remindersEnabled: true });
    await settle();
    expect(all(notifications)).toHaveLength(1);
  });

  it('with notifications off in the app: nothing', async () => {
    useSettingsStore.setState({ notificationsEnabled: false });
    const { notifications, allow } = await deniedAtLaunch();
    await make('Walk 30 minutes');

    await allow();

    expect(notifications.scheduleCalls).toBe(0);
  });

  it('a grant that was already there at launch changes nothing', async () => {
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    await make('Walk 30 minutes');
    await settle();

    // permissionState's launch read lands after init.
    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();

    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.cancelCalls).toBe(0);
  });

  // The launch's own read can land while activate() is still reconciling: the
  // catch-up waits for it, so a reminder iOS already holds is adopted, not
  // replaced (round 2).
  it('a grant read while the launch is still reconciling replaces nothing', async () => {
    const p = await make('Walk 30 minutes');
    const notifications = makeFakeNotifications(true);
    // Left by an earlier session, in today's form.
    notifications.scheduled.set('earlier-1', {
      id: 'earlier-1',
      title: 'Did it happen',
      body: reminderBodyWithoutWords(p.created_at, 70),
      data: { predictionId: p.id, fireAt: at7, words: false, answerable: false },
      date: new Date(at7),
    });
    const read = notifications.getAllScheduledNotificationsAsync!.bind(notifications);
    let release!: () => void;
    let first = true;
    notifications.getAllScheduledNotificationsAsync = async () => {
      const list = await read();
      if (first) {
        first = false;
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      return list;
    };
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    void initNotifications();
    await settle();

    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();
    release();
    await settle();

    expect(notifications.scheduleCalls).toBe(0);
    expect(notifications.cancelCalls).toBe(0);
    expect(all(notifications).map((r) => r.id)).toEqual(['earlier-1']);
  });

  // Round 2: iOS refuses every request while notifications aren't allowed.
  // Withdrawn and allowed again in one session, what failed meanwhile is set
  // as soon as they're allowed again, not at the next cold launch.
  it('withdrawn while it runs, then allowed again: what iOS refused meanwhile is set, once each', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    const p = await make('Walk 30 minutes');
    await allow();
    expect(all(notifications)).toHaveLength(1);

    await withdraw();
    // Logged, and moved, while iOS refuses: nothing throws.
    const q = await make('Call the bank', 40);
    await usePredictionStore.getState().update(p.id, {
      title: 'Walk 30 minutes',
      category: 'health',
      due_date: '2099-06-08T12:00:00.000Z',
    });
    await settle();
    // The old one went; neither new one was taken.
    expect(all(notifications)).toHaveLength(0);

    await allow();

    expect(all(notifications).map((r) => [r.data?.predictionId, r.date.toISOString()]).sort()).toEqual(
      [
        [p.id, '2099-06-08T19:00:00.000Z'],
        [q.id, at7],
      ].sort(),
    );

    // And another grant sets nothing more.
    const calls = notifications.scheduleCalls;
    useSettingsStore.getState().setNotificationPermission(null);
    useSettingsStore.getState().setNotificationPermission('granted');
    await settle();
    expect(notifications.scheduleCalls).toBe(calls);
    expect(all(notifications)).toHaveLength(2);
    warn.mockRestore();
  });

  it('withdrawn and allowed again with nothing missed: nothing set or cancelled, nothing throws', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    await make('Walk 30 minutes');
    await allow();
    expect(notifications.scheduleCalls).toBe(1);

    await withdraw();
    expect(notifications.cancelCalls).toBe(0);
    expect(all(notifications)).toHaveLength(1);

    await allow();
    expect(notifications.scheduleCalls).toBe(1);
    expect(notifications.cancelCalls).toBe(0);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  // Whether iOS keeps what it held while notifications were off isn't
  // something the app can count on: a record iOS no longer holds is set again.
  it('allowed again after iOS let go of what it held: set again', async () => {
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    const p = await make('Walk 30 minutes');
    await allow();

    await withdraw();
    notifications.scheduled.clear();
    await allow();

    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([p.id]);
    expect(notifications.scheduleCalls).toBe(2);
  });

  it('the words switch turned on while withdrawn: every reminder in the new form once allowed again', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    await make('Walk 30 minutes');
    await make('Call the bank');
    await allow();

    await withdraw();
    useSettingsStore.setState({ reminderShowsWords: true });
    await settle();
    expect(all(notifications)).toHaveLength(0);

    await allow();
    expect(all(notifications).map((r) => r.body).sort()).toEqual([
      'Call the bank · You said 70%',
      'Walk 30 minutes · You said 70%',
    ]);
    warn.mockRestore();
  });

  it('allowed again with due-day reminders off: nothing, until they go on', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { notifications, allow, withdraw } = await deniedAtLaunch();
    await allow();
    await withdraw();
    await make('Walk 30 minutes');
    useSettingsStore.setState({ remindersEnabled: false });
    await settle();

    await allow();
    expect(all(notifications)).toHaveLength(0);

    useSettingsStore.setState({ remindersEnabled: true });
    await settle();
    expect(all(notifications)).toHaveLength(1);
    warn.mockRestore();
  });

  it('on web, a grant in the store does nothing and throws nothing', async () => {
    __setDepsForTests({ notifications: null, navigator: makeFakeNavigator() });
    const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
    await initNotifications();
    expect(() => useSettingsStore.getState().setNotificationPermission('granted')).not.toThrow();
    await settle();
    debug.mockRestore();
  });
});

// Code review of 1.2.0's release gate, finding 2: a reminder could be set
// again for a prediction answered or deleted while it was being set. Its
// cancel ran before the reminder had an entry to take back.
describe('scheduler: a prediction that closes while its reminder is being set', () => {
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await flush();
  };
  const make = (title: string) =>
    usePredictionStore.getState().create({
      title,
      category: 'work',
      confidence: 70,
      due_date: '2099-06-01T12:00:00.000Z',
    });
  const all = (notifications: FakeNotifications) => Array.from(notifications.scheduled.values());

  /** A fake whose scheduling can be held, each held call released by hand. */
  async function holding() {
    const notifications = makeFakeNotifications(true);
    const schedule = notifications.scheduleNotificationAsync;
    const waiting: (() => void)[] = [];
    const state = { hold: false };
    notifications.scheduleNotificationAsync = async (req) => {
      if (state.hold) await new Promise<void>((resolve) => waiting.push(resolve));
      return schedule(req);
    };
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();
    return { notifications, waiting, state };
  }

  it('answered while the words switch sets every reminder again: none comes back for it', async () => {
    const { notifications, waiting, state } = await holding();
    const a = await make('A');
    const b = await make('B');
    await settle();
    expect(all(notifications)).toHaveLength(2);

    state.hold = true;
    useSettingsStore.setState({ reminderShowsWords: true }); // rescheduleAll
    await settle();
    // Both cancelled, and A's new one is being set.
    expect(all(notifications)).toHaveLength(0);
    expect(waiting).toHaveLength(1);

    // B is answered during the loop: it has no entry to cancel.
    await usePredictionStore.getState().resolve(b.id, 'resolved_yes');
    waiting[0]();
    await settle();
    // The loop's snapshot still holds B, so it is set, and dropped.
    expect(waiting).toHaveLength(2);
    waiting[1]();
    await settle();

    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([a.id]);
    expect(all(notifications)[0].body).toBe('A · You said 70%');
  });

  it('deleted while its reminder is being set: none is left', async () => {
    const { notifications, waiting, state } = await holding();
    state.hold = true;
    const p = await make('A');
    await settle();
    expect(waiting).toHaveLength(1);

    await usePredictionStore.getState().remove(p.id);
    waiting[0]();
    await settle();

    expect(all(notifications)).toHaveLength(0);
    expect(notifications.scheduleCalls).toBe(1);
  });

  it('answered while its reminder is being set: none is left', async () => {
    const { notifications, waiting, state } = await holding();
    state.hold = true;
    const p = await make('A');
    await settle();

    await usePredictionStore.getState().resolve(p.id, 'resolved_no');
    waiting[0]();
    await settle();

    expect(all(notifications)).toHaveLength(0);
  });

  it('due-day reminders turned off while one is being set: none is left', async () => {
    const { notifications, waiting, state } = await holding();
    state.hold = true;
    await make('A');
    await settle();

    useSettingsStore.setState({ remindersEnabled: false });
    waiting[0]();
    await settle();

    expect(all(notifications)).toHaveLength(0);
  });

  it('a prediction still open keeps the reminder set for it', async () => {
    const { notifications, waiting, state } = await holding();
    state.hold = true;
    const p = await make('A');
    const q = await make('B');
    await settle();

    await usePredictionStore.getState().remove(q.id);
    for (const release of waiting) release();
    await settle();

    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([p.id]);
  });
});

// Code review of 1.2.0's release gate, round 2, nit 2: a reminder replacing
// one set meanwhile for the same prediction was recorded only after the
// older one's cancel, so an answer during that cancel left it set.
describe('scheduler: an answer while a duplicate is being taken back', () => {
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await flush();
  };

  it('takes back the reminder that replaced it', async () => {
    const notifications = makeFakeNotifications(true);
    const schedule = notifications.scheduleNotificationAsync;
    const cancelOs = notifications.cancelScheduledNotificationAsync;
    const waiting: (() => void)[] = [];
    let holdSchedules = false;
    let releaseCancel: (() => void) | null = null;
    notifications.scheduleNotificationAsync = async (req) => {
      if (holdSchedules) await new Promise<void>((resolve) => waiting.push(resolve));
      return schedule(req);
    };
    notifications.cancelScheduledNotificationAsync = async (id) => {
      // Hold the cancel of the first one, the duplicate.
      if (id === 'os-1') await new Promise<void>((resolve) => (releaseCancel = resolve));
      return cancelOs(id);
    };
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    await initNotifications();

    holdSchedules = true;
    const p = await usePredictionStore.getState().create({
      title: 'A',
      category: 'work',
      confidence: 70,
      due_date: '2099-06-01T12:00:00.000Z',
    });
    // Off and on again while the first is being set: a second one starts.
    useSettingsStore.setState({ remindersEnabled: false });
    useSettingsStore.setState({ remindersEnabled: true });
    await settle();
    expect(waiting).toHaveLength(2);

    waiting[0](); // os-1 lands and is recorded
    await settle();
    waiting[1](); // os-2 lands; os-1's cancel is held
    await settle();
    expect(releaseCancel).not.toBeNull();

    // Answered while os-1's cancel is held.
    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    await settle();
    releaseCancel!();
    await settle();

    expect(Array.from(notifications.scheduled.values())).toHaveLength(0);
  });
});

// Code review of 1.2.0's release gate, round 2, nit 3: the baseline for the
// store's changes was taken after activate()'s reconcile, so what changed
// while it ran was never applied. With activate() reachable mid-session, an
// answer during it is likelier.
describe('scheduler: changes while the reconcile runs', () => {
  const at7 = '2099-06-01T19:00:00.000Z';
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await flush();
  };
  const make = (title: string) =>
    usePredictionStore.getState().create({
      title,
      category: 'work',
      confidence: 70,
      due_date: '2099-06-01T12:00:00.000Z',
    });
  const all = (notifications: FakeNotifications) => Array.from(notifications.scheduled.values());

  /**
   * Open predictions `p` and `q` before launch; the launch's reconcile sets
   * p's reminder and is held on q's. `release()` lets it finish.
   */
  async function heldOnSecond() {
    const p = await make('P');
    const q = await make('Q');
    const notifications = makeFakeNotifications(true);
    const schedule = notifications.scheduleNotificationAsync;
    let release!: () => void;
    let held = false;
    notifications.scheduleNotificationAsync = async (req) => {
      if (!held && req.content.data?.predictionId === q.id) {
        held = true;
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      return schedule(req);
    };
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    const started = initNotifications();
    await settle();
    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([p.id]);
    expect(held).toBe(true);
    return {
      notifications,
      p,
      q,
      release: async () => {
        release();
        await started;
        await settle();
      },
    };
  }

  it('one answered after its reminder was set loses it', async () => {
    const { notifications, p, q, release } = await heldOnSecond();
    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    await release();
    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([q.id]);
  });

  it('one deleted after its reminder was set loses it', async () => {
    const { notifications, p, q, release } = await heldOnSecond();
    await usePredictionStore.getState().remove(p.id);
    await release();
    expect(all(notifications).map((r) => r.data?.predictionId)).toEqual([q.id]);
  });

  it('one logged meanwhile gets one', async () => {
    const { notifications, p, q, release } = await heldOnSecond();
    const r = await make('R');
    await release();
    expect(all(notifications).map((n) => n.data?.predictionId).sort()).toEqual([p.id, q.id, r.id].sort());
  });

  it('one moved to another due day meanwhile is set again for it, once', async () => {
    const { notifications, p, release } = await heldOnSecond();
    await usePredictionStore.getState().update(p.id, {
      title: 'P',
      category: 'work',
      due_date: '2099-06-08T12:00:00.000Z',
    });
    await release();
    const forP = all(notifications).filter((n) => n.data?.predictionId === p.id);
    expect(forP.map((n) => n.date.toISOString())).toEqual(['2099-06-08T19:00:00.000Z']);
    expect(all(notifications)).toHaveLength(2);
  });

  it('with nothing changed, the launch sets each once and cancels nothing', async () => {
    const { notifications, release } = await heldOnSecond();
    await release();
    expect(notifications.scheduleCalls).toBe(2);
    expect(notifications.cancelCalls).toBe(0);
    expect(all(notifications).every((n) => n.date.toISOString() === at7)).toBe(true);
  });
});

// Final code review before 1.2.0's build 24: with the words on (D87), a
// reminder could show a prediction's old words after a rewording, until the
// next cold launch. The rewording's reschedule set the new words; then a
// reminder set from an older copy of the prediction (a loop's snapshot, or a
// request iOS finished later) landed, was recorded, and cancelled the new one.
describe('scheduler: a prediction that changes while its reminder is being set', () => {
  const at7 = '2099-06-01T19:00:00.000Z';
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await flush();
  };
  const make = (title: string) =>
    usePredictionStore.getState().create({
      title,
      category: 'health',
      confidence: 70,
      due_date: '2099-06-01T12:00:00.000Z',
    });
  const all = (notifications: FakeNotifications) => Array.from(notifications.scheduled.values());
  const forPrediction = (notifications: FakeNotifications, id: string) =>
    all(notifications).filter((r) => r.data?.predictionId === id);

  /** New words by hand: Edit's save. */
  const reword = (id: string, title: string) =>
    usePredictionStore.getState().update(id, {
      title,
      category: 'health',
      due_date: '2099-06-01T12:00:00.000Z',
    });
  /** New words from another phone: a foreground pull replaces the open list. */
  const pull = (id: string, title: string) =>
    usePredictionStore.setState({
      pending: usePredictionStore.getState().pending.map((o) => (o.id === id ? { ...o, title } : o)),
    });

  interface Held {
    body: string;
    date: string;
    release: () => void;
  }

  /**
   * A fake whose scheduling can be held: each held request waits, in the
   * order made, with what it would show, until released by hand.
   */
  function holding(granted = true) {
    const notifications = makeFakeNotifications(granted);
    const schedule = notifications.scheduleNotificationAsync;
    const waiting: Held[] = [];
    const state = { hold: false };
    notifications.scheduleNotificationAsync = async (req) => {
      if (state.hold) {
        await new Promise<void>((resolve) =>
          waiting.push({
            body: req.content.body,
            date: req.trigger.date.toISOString(),
            release: resolve,
          }),
        );
      }
      return schedule(req);
    };
    __setDepsForTests({ notifications, navigator: makeFakeNavigator() });
    return { notifications, waiting, state };
  }

  afterEach(() => {
    __resetPermissionStateForTests();
    useSettingsStore.setState({ notificationPermission: null });
  });

  // (a) The words switch turned on sets every reminder again from one
  // snapshot of the open list; B is reworded by hand while A's is being set.
  it.each([
    ['the new words land first', true],
    ['the old words land first', false],
  ])('new words during the words switch’s reset: one reminder, the new words (%s)', async (_label, newFirst) => {
    const { notifications, waiting, state } = holding();
    await initNotifications();
    const a = await make('A');
    const b = await make('B');
    await settle();
    expect(all(notifications)).toHaveLength(2);

    state.hold = true;
    useSettingsStore.setState({ reminderShowsWords: true }); // rescheduleAll
    await settle();
    expect(all(notifications)).toHaveLength(0);
    expect(waiting.map((w) => w.body)).toEqual(['A · You said 70%']);

    await reword(b.id, 'B, reworded');
    await settle();
    expect(waiting.map((w) => w.body)).toEqual(['A · You said 70%', 'B, reworded · You said 70%']);

    if (newFirst) {
      waiting[1].release();
      await settle();
    }
    waiting[0].release();
    await settle();
    // The loop reaches its copy of B, with the old words.
    expect(waiting.map((w) => w.body)).toEqual([
      'A · You said 70%',
      'B, reworded · You said 70%',
      'B · You said 70%',
    ]);
    waiting[2].release();
    await settle();
    if (!newFirst) {
      waiting[1].release();
      await settle();
    }

    expect(forPrediction(notifications, a.id).map((r) => r.body)).toEqual(['A · You said 70%']);
    expect(forPrediction(notifications, b.id).map((r) => r.body)).toEqual(['B, reworded · You said 70%']);
    expect(all(notifications)).toHaveLength(2);
    expect(all(notifications).every((r) => r.data?.words === true && r.date.toISOString() === at7)).toBe(true);

    // And the one left is the one on record: an answer takes it back.
    await usePredictionStore.getState().resolve(b.id, 'resolved_yes');
    await settle();
    expect(forPrediction(notifications, b.id)).toHaveLength(0);
  });

  // (b) Allowed again in iOS Settings after iOS let go of what it held: the
  // catch-up sets each open prediction from one snapshot; B's new words
  // arrive in a pull while A's is being set, and their reminder is still
  // being set when the loop reaches its old copy of B.
  it('new words during the catch-up after notifications are allowed again: one reminder, the new words', async () => {
    useSettingsStore.setState({ reminderShowsWords: true });
    const { notifications, waiting, state } = holding();
    await initNotifications();
    const a = await make('A');
    const b = await make('B');
    await settle();
    expect(all(notifications)).toHaveLength(2);

    // Withdrawn in iOS Settings, and iOS lets go of what it held.
    notifications.setGranted(false);
    useSettingsStore.getState().setNotificationPermission('denied');
    await settle();
    notifications.scheduled.clear();

    state.hold = true;
    notifications.setGranted(true);
    useSettingsStore.getState().setNotificationPermission('granted'); // catchUp
    await settle();
    expect(waiting.map((w) => w.body)).toEqual(['A · You said 70%']);

    pull(b.id, 'B, from the other phone');
    await settle();
    expect(waiting.map((w) => w.body)).toEqual([
      'A · You said 70%',
      'B, from the other phone · You said 70%',
    ]);

    waiting[0].release();
    await settle();
    // B has nothing on record yet, so the loop sets its old copy.
    expect(waiting.map((w) => w.body)).toEqual([
      'A · You said 70%',
      'B, from the other phone · You said 70%',
      'B · You said 70%',
    ]);
    // iOS finishes the new words first, then the old.
    waiting[1].release();
    await settle();
    waiting[2].release();
    await settle();

    expect(forPrediction(notifications, a.id).map((r) => r.body)).toEqual(['A · You said 70%']);
    expect(forPrediction(notifications, b.id).map((r) => r.body)).toEqual([
      'B, from the other phone · You said 70%',
    ]);
    expect(all(notifications)).toHaveLength(2);

    await usePredictionStore.getState().remove(b.id);
    await settle();
    expect(forPrediction(notifications, b.id)).toHaveLength(0);
  });

  // (c) Two requests for one prediction, the second made after a change, that
  // iOS finishes in either order. With the words, new words; with or without
  // them, a new due date.
  it.each([
    ['new words', 'the new one first', true],
    ['new words', 'the old one first', false],
    ['a new due date', 'the new one first', true],
    ['a new due date', 'the old one first', false],
  ])('two requests for one prediction, after %s, finished in either order (%s): one reminder, the new one', async (change, _label, newFirst) => {
    useSettingsStore.setState({ reminderShowsWords: true });
    const { notifications, waiting, state } = holding();
    await initNotifications();

    state.hold = true;
    const p = await make('Ship it');
    await settle();
    expect(waiting).toHaveLength(1);
    if (change === 'new words') {
      await reword(p.id, 'Ship the beta');
    } else {
      await usePredictionStore.getState().update(p.id, {
        title: 'Ship it',
        category: 'health',
        due_date: '2099-06-08T12:00:00.000Z',
      });
    }
    await settle();
    expect(waiting).toHaveLength(2);

    const [older, newer] = waiting;
    for (const held of newFirst ? [newer, older] : [older, newer]) {
      held.release();
      await settle();
    }

    const left = forPrediction(notifications, p.id);
    expect(left).toHaveLength(1);
    expect(all(notifications)).toHaveLength(1);
    if (change === 'new words') {
      expect(left[0]).toMatchObject({ body: 'Ship the beta · You said 70%', data: expect.objectContaining({ fireAt: at7 }) });
    } else {
      expect(left[0].body).toBe('Ship it · You said 70%');
      expect(left[0].date.toISOString()).toBe('2099-06-08T19:00:00.000Z');
    }

    await usePredictionStore.getState().resolve(p.id, 'resolved_no');
    await settle();
    expect(all(notifications)).toHaveLength(0);
  });

  // The reminder time (D38) is in the trigger too: one set for the old time
  // while the time changed doesn't take the place of one set for the new.
  it('a reminder set for the old time while the time changed: one reminder, at the new time', async () => {
    const { notifications, waiting, state } = holding();
    await initNotifications();

    state.hold = true;
    const p = await make('Walk 30 minutes');
    await settle();
    useSettingsStore.setState({ dueReminderTime: { hour: 20, minute: 0 } }); // rescheduleAll
    await settle();
    expect(waiting.map((w) => w.date)).toEqual([at7, '2099-06-01T20:00:00.000Z']);

    waiting[1].release();
    await settle();
    waiting[0].release();
    await settle();

    const left = forPrediction(notifications, p.id);
    expect(left.map((r) => r.date.toISOString())).toEqual(['2099-06-01T20:00:00.000Z']);
    expect(all(notifications)).toHaveLength(1);
  });

  // With the words off the body doesn't quote the title, so new words alone
  // don't make a reminder being set stale: it stays, once.
  it('with the words off, new words while one is being set leave it be', async () => {
    const { notifications, waiting, state } = holding();
    await initNotifications();

    state.hold = true;
    const p = await make('Ship it');
    await settle();
    await reword(p.id, 'Ship the beta');
    await settle();
    expect(waiting).toHaveLength(1);

    waiting[0].release();
    await settle();

    expect(forPrediction(notifications, p.id)).toHaveLength(1);
    expect(forPrediction(notifications, p.id)[0].data?.words).toBe(false);
    expect(notifications.cancelCalls).toBe(0);
  });
});
