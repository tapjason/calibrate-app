// Tests for the L5 weekly digest (1.3.0 B2: four dated one-shots, the next
// one announcing the week; D91 as the audit rulings revised it, round 3
// ruling 5).
//
// The platform notifications adapter is an in-memory fake (via
// __setDepsForTests) that holds pending requests by identifier, as iOS does:
// the same identifier replaces a pending request. The clock is pinned (Jest
// runs in UTC), changes are gathered for a minute unless a test says
// otherwise, so each test runs a waiting plan itself (`flushDigestPlan`, the
// same call leaving the front makes), and AppState is a fake the tests drive.

import { Platform } from 'react-native';

import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { usePredictionStore } from '@/store/predictionStore';
import {
  __setPersistenceForTests,
  useSettingsStore,
  type SettingsPersistence,
  type StoredSettings,
} from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import type { Prediction } from '@/types';

import { expectedPhrase } from '@/components/stats/expectedPhrase';

import {
  __setDepsForTests,
  activateDigest,
  flushDigestPlan,
  initDigest,
  type AppStateApi,
  type DigestNotificationsApi,
  type DigestRequest,
  type PendingRequest,
} from './digest';
import { DIGEST_NOTIFICATION_IDS } from './digestData';
import { __resetPermissionStateForTests, refreshNotificationPermission } from './permissionState';

/** Let fire-and-forget work settle. */
const flush = () => new Promise((r) => setImmediate(r));
const settle = async () => {
  for (let i = 0; i < 20; i += 1) await flush();
};

const [NEXT, SECOND, THIRD, FOURTH] = DIGEST_NOTIFICATION_IDS;

/** Wednesday 9 December 2026, noon (UTC, as Jest runs). */
const WEDNESDAY = new Date('2026-12-09T12:00:00.000Z');
const WEEK_DEC_13 = { weekStart: '2026-12-06T18:00:00.000Z', weekEnd: '2026-12-13T18:00:00.000Z' };
const WEEK_DEC_20 = { weekStart: '2026-12-13T18:00:00.000Z', weekEnd: '2026-12-20T18:00:00.000Z' };

interface Held {
  identifier: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  date: Date | null;
  repeats: boolean;
  categoryIdentifier?: string;
  interruptionLevel?: string;
}

interface FakeDigestNotifications extends DigestNotificationsApi {
  /** What iOS holds pending, by identifier. */
  held: Map<string, Held>;
  /** Pending requests that aren't the digest's (due-day reminders, the trial notice). */
  others: PendingRequest[];
  cancelled: string[];
  scheduleCalls: number;
  cancelCalls: number;
  /** One per plan that reached iOS. */
  reads: number;
  /** While they aren't allowed, iOS refuses every new request and keeps what it holds. */
  setGranted(next: boolean): void;
  /** Holds the next schedule call until `release()`. */
  gateNextSchedule(): { release: () => void };
}

function makeFakeNotifications(
  granted: boolean,
  options: { scheduleThrows?: boolean } = {},
): FakeDigestNotifications {
  let gate: Promise<void> | null = null;
  const fake: FakeDigestNotifications = {
    held: new Map(),
    others: [],
    cancelled: [],
    scheduleCalls: 0,
    cancelCalls: 0,
    reads: 0,
    async getPermissionsAsync() {
      return { granted };
    },
    setGranted(next: boolean) {
      granted = next;
    },
    gateNextSchedule() {
      let release!: () => void;
      gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      return { release };
    },
    async scheduleNotificationAsync(req: DigestRequest) {
      fake.scheduleCalls++;
      if (gate) {
        const wait = gate;
        gate = null;
        await wait;
      }
      if (options.scheduleThrows) throw new Error('OS scheduling unavailable');
      // iOS refuses a request while the app isn't allowed to notify.
      if (!granted) throw new Error('Notifications are not allowed for this application');
      // The same identifier replaces a pending request.
      fake.held.set(req.identifier, {
        identifier: req.identifier,
        title: req.content.title,
        body: req.content.body,
        data: { ...req.content.data },
        date: req.trigger.date,
        repeats: false,
        categoryIdentifier: req.content.categoryIdentifier,
        interruptionLevel: req.content.interruptionLevel,
      });
      return req.identifier;
    },
    async cancelScheduledNotificationAsync(id) {
      fake.cancelCalls++;
      fake.cancelled.push(id);
      fake.held.delete(id);
    },
    async getAllScheduledNotificationsAsync() {
      fake.reads++;
      return [
        ...fake.others,
        ...Array.from(fake.held.values()).map((h) => ({
          identifier: h.identifier,
          content: { title: h.title, body: h.body, data: { ...h.data } },
          repeats: h.repeats,
        })),
      ];
    },
  };
  return fake;
}

interface FakeAppState extends AppStateApi {
  emit(state: string): void;
  listeners: number;
}

function makeFakeAppState(): FakeAppState {
  const listeners = new Set<(state: string) => void>();
  return {
    get listeners() {
      return listeners.size;
    },
    addEventListener(_type, listener) {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    },
    emit(state) {
      for (const l of [...listeners]) l(state);
    },
  };
}

let now = WEDNESDAY;
let appState: FakeAppState;
let saved: StoredSettings[];

/** The settings record as a phone holds it: read once (hydrated), writes recorded. */
async function hydrateSettings(stored: Partial<StoredSettings> | null = null): Promise<void> {
  saved = [];
  let record = stored;
  const persistence: SettingsPersistence = {
    async load() {
      return record;
    },
    async save(s) {
      saved.push(s);
      record = s;
    },
  };
  __setPersistenceForTests(persistence);
  await useSettingsStore.getState().hydrate();
}

/** Installs the fake and starts the digest, as the launch does. */
async function start(
  notifications: FakeDigestNotifications | null,
  extra: { debounceMs?: number } = {},
): Promise<void> {
  __setDepsForTests({
    notifications,
    now: () => now,
    debounceMs: extra.debounceMs ?? 60_000,
    appState,
  });
  await initDigest();
}

const held = (n: FakeDigestNotifications, id: string) => n.held.get(id);
const dates = (n: FakeDigestNotifications) =>
  DIGEST_NOTIFICATION_IDS.map((id) => n.held.get(id)?.date?.toISOString() ?? null);

let seq = 0;
/** A scored answer in the week to 13 December unless told otherwise. */
function answer(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `a${seq}`,
    user_id: 'u1',
    title: `Secret plan ${seq}`,
    category: 'health',
    confidence: 60,
    created_at: '2026-12-01T09:00:00.000Z',
    due_date: '2026-12-02T12:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: '2026-12-08T20:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

/** An open prediction, due long after the four digests unless told otherwise. */
function open(over: Partial<Prediction> = {}): Prediction {
  return answer({ status: 'pending', resolved_at: null, due_date: '2099-06-01T12:00:00.000Z', ...over });
}

beforeEach(async () => {
  now = WEDNESDAY;
  appState = makeFakeAppState();
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  usePredictionStore.setState({ pending: [], resolved: [] });
  useStatsStore.setState({
    userStat: null,
    categoryStats: [],
    calibration: { rating: 0, buckets: [] },
  });
  await hydrateSettings();
  useSettingsStore.setState({
    notificationsEnabled: true,
    remindersEnabled: true,
    digestEnabled: true,
    dueReminderTime: { hour: 19, minute: 0 },
    digestDay: 0,
    digestTime: { hour: 18, minute: 0 },
    reminderShowsWords: false,
    appLock: false,
  });
  await useAuthStore.getState().initialize();
  __setDepsForTests(null);
});

afterEach(() => {
  setDbForTests(null);
  __setDepsForTests(null);
  __setPersistenceForTests(null);
  jest.restoreAllMocks();
});

describe('digest: four dated requests', () => {
  it('sets the next four Sunday 6 PMs, plain while the week has nothing scored', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);

    expect(dates(notifications)).toEqual([
      '2026-12-13T18:00:00.000Z',
      '2026-12-20T18:00:00.000Z',
      '2026-12-27T18:00:00.000Z',
      '2027-01-03T18:00:00.000Z',
    ]);
    for (const id of DIGEST_NOTIFICATION_IDS) {
      expect(held(notifications, id)).toMatchObject({
        title: 'Your week ahead',
        body: 'No open predictions. What do you think will happen this week?',
        repeats: false,
        categoryIdentifier: 'calibrate-weekly-digest',
        interruptionLevel: 'passive',
      });
    }
    expect(held(notifications, NEXT)?.data).toEqual({ kind: 'digest', fireAt: '2026-12-13T18:00:00.000Z' });
    // The streak counts answers, so a nudge about it is the guilt the design avoids.
    expect(held(notifications, NEXT)?.body).not.toMatch(/streak/i);
  });

  it('follows a chosen day and time, and moves when they change (D38)', async () => {
    useSettingsStore.setState({ digestDay: 3, digestTime: { hour: 8, minute: 30 } });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    // Wednesday 8:30 has passed at noon on a Wednesday: next week's first.
    expect(dates(notifications)).toEqual([
      '2026-12-16T08:30:00.000Z',
      '2026-12-23T08:30:00.000Z',
      '2026-12-30T08:30:00.000Z',
      '2027-01-06T08:30:00.000Z',
    ]);

    useSettingsStore.setState({ digestDay: 6, digestTime: { hour: 19, minute: 15 } });
    await flushDigestPlan();
    expect(dates(notifications)).toEqual([
      '2026-12-12T19:15:00.000Z',
      '2026-12-19T19:15:00.000Z',
      '2026-12-26T19:15:00.000Z',
      '2027-01-02T19:15:00.000Z',
    ]);
    expect(notifications.held.size).toBe(4);
  });

  it('carries the open count in every plain digest', async () => {
    usePredictionStore.setState({ pending: [open(), open()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    for (const id of DIGEST_NOTIFICATION_IDS) expect(held(notifications, id)?.body).toBe('2 predictions are open.');

    usePredictionStore.setState({ pending: [open()] });
    await flushDigestPlan();
    for (const id of DIGEST_NOTIFICATION_IDS) expect(held(notifications, id)?.body).toBe('1 prediction is open.');
  });
});

describe('digest: the next one announces the week', () => {
  it('two or more scored: the counts and what was expected, only in the next one', async () => {
    usePredictionStore.setState({
      pending: [open(), open(), open()],
      resolved: [
        answer({ confidence: 70 }),
        answer({ confidence: 70, status: 'resolved_no' }),
        answer({ confidence: 60 }),
        answer({ confidence: 50 }),
        answer({ confidence: 60, status: 'resolved_no' }),
      ],
    });
    const notifications = makeFakeNotifications(true);
    await start(notifications);

    // 0.7 + 0.7 + 0.6 + 0.5 + 0.6 = 3.1: worded as the week card words it.
    expect(held(notifications, NEXT)).toMatchObject({
      title: 'Your week',
      body: `This week: 5 scored, 3 happened. You expected ${expectedPhrase(3.1)}.`,
      data: { kind: 'digest', recap: true, ...WEEK_DEC_13, fireAt: WEEK_DEC_13.weekEnd },
    });
    expect(held(notifications, NEXT)?.body).toBe('This week: 5 scored, 3 happened. You expected about 3.');
    // No open count beside the sentence.
    expect(held(notifications, NEXT)?.body).not.toMatch(/open/);
    for (const id of [SECOND, THIRD, FOURTH]) {
      expect(held(notifications, id)).toMatchObject({ title: 'Your week ahead', body: '3 predictions are open.' });
      expect(held(notifications, id)?.data.recap).toBeUndefined();
    }
  });

  it('one scored: "This week: 1 prediction scored."', async () => {
    usePredictionStore.setState({ resolved: [answer({ status: 'resolved_no' })] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(held(notifications, NEXT)).toMatchObject({ title: 'Your week', body: 'This week: 1 prediction scored.' });
  });

  it("nothing scored: same-day answers, Can't tell and answers outside the week don't count", async () => {
    usePredictionStore.setState({
      resolved: [
        // Answered on the day it was logged (D41).
        answer({ created_at: '2026-12-08T09:00:00.000Z', resolved_at: '2026-12-08T20:00:00.000Z' }),
        answer({ status: 'skipped' }),
        // Before the week starts, and at its start minus a millisecond.
        answer({ resolved_at: '2026-12-01T20:00:00.000Z' }),
        answer({ resolved_at: '2026-12-06T17:59:59.999Z' }),
      ],
    });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(held(notifications, NEXT)).toMatchObject({
      title: 'Your week ahead',
      body: 'No open predictions. What do you think will happen this week?',
      data: { kind: 'digest', fireAt: WEEK_DEC_13.weekEnd },
    });
    expect(held(notifications, NEXT)?.body).not.toMatch(/0 scored/);
  });

  it('never shows a word of a prediction, whatever the words switch says', async () => {
    useSettingsStore.setState({ reminderShowsWords: true });
    usePredictionStore.setState({ resolved: [answer(), answer()], pending: [open()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    for (const h of notifications.held.values()) {
      expect(`${h.title} ${h.body}`).not.toMatch(/Secret|health|%/);
    }
  });

  it('a correction, a deletion and a pull plan it again, so the sentence follows the record', async () => {
    const first = answer();
    const second = answer();
    usePredictionStore.setState({ resolved: [first, second, answer({ status: 'resolved_no' })] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 3 scored, 2 happened\./);

    // A correction (the 24 h window): Yes becomes No, keeping its time.
    usePredictionStore.setState({
      resolved: [{ ...first, status: 'resolved_no' }, second, answer({ status: 'resolved_no' })],
    });
    await flushDigestPlan();
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 3 scored, 1 happened\./);

    // A deletion.
    usePredictionStore.setState({ resolved: [second, answer({ status: 'resolved_no' })] });
    await flushDigestPlan();
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 2 scored, 1 happened\./);

    // A pull from another phone brings an answer of the week.
    usePredictionStore.setState({ resolved: [second, answer({ status: 'resolved_no' }), answer()] });
    await flushDigestPlan();
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 3 scored, 2 happened\./);
  });
});

describe('digest: the app lock', () => {
  it('on: "Your week is ready." with the open count and no outcome counts; off: the counts again', async () => {
    usePredictionStore.setState({ resolved: [answer(), answer()], pending: [open(), open(), open()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 2 scored/);

    useSettingsStore.setState({ appLock: true });
    await flushDigestPlan();
    expect(held(notifications, NEXT)).toMatchObject({
      title: 'Your week',
      body: 'Your week is ready. 3 predictions are open.',
      data: { kind: 'digest', recap: true, ...WEEK_DEC_13 },
    });
    // The plain ones are unchanged by the lock.
    expect(held(notifications, SECOND)?.body).toBe('3 predictions are open.');

    useSettingsStore.setState({ appLock: false });
    await flushDigestPlan();
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 2 scored, 2 happened\./);
  });

  it('on, with one or none open: the singular and the zero forms', async () => {
    useSettingsStore.setState({ appLock: true });
    usePredictionStore.setState({ resolved: [answer()], pending: [open()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(held(notifications, NEXT)?.body).toBe('Your week is ready. 1 prediction is open.');

    usePredictionStore.setState({ pending: [] });
    await flushDigestPlan();
    expect(held(notifications, NEXT)?.body).toBe('Your week is ready. No open predictions.');
  });

  it('a lock that is anything but a stored false reads as on', async () => {
    useSettingsStore.setState({ appLock: undefined as unknown as boolean });
    usePredictionStore.setState({ resolved: [answer(), answer()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(held(notifications, NEXT)?.body).toMatch(/^Your week is ready\./);
  });
});

describe("digest: compared with iOS's pending requests", () => {
  it('a plan with nothing changed writes nothing', async () => {
    usePredictionStore.setState({ resolved: [answer(), answer()], pending: [open()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(notifications.scheduleCalls).toBe(4);

    await activateDigest();
    appState.emit('active');
    await flushDigestPlan();

    expect(notifications.reads).toBe(3);
    expect(notifications.scheduleCalls).toBe(4);
    expect(notifications.cancelCalls).toBe(0);
  });

  it('a restored phone (the weeks kept, no requests with iOS) gets all four', async () => {
    await hydrateSettings({ announcedDigestWeek: null, nextDigestWeek: WEEK_DEC_13 });
    useSettingsStore.setState({ notificationsEnabled: true, digestEnabled: true, appLock: false });
    usePredictionStore.setState({ resolved: [answer(), answer()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);

    expect(notifications.held.size).toBe(4);
    expect(held(notifications, NEXT)?.body).toMatch(/^This week: 2 scored/);
  });

  it('sets again only the one iOS holds differently', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    notifications.held.get(THIRD)!.body = 'Something else';
    notifications.held.delete(FOURTH);

    await activateDigest();

    expect(notifications.scheduleCalls).toBe(6);
    expect(held(notifications, THIRD)?.body).toBe('No open predictions. What do you think will happen this week?');
    expect(notifications.held.size).toBe(4);
  });

  it("replaces 1.2.x's repeating digest in place: four dated ones, none repeating", async () => {
    const notifications = makeFakeNotifications(true);
    notifications.held.set(NEXT, {
      identifier: NEXT,
      title: 'Your week ahead',
      body: 'No open predictions. What do you think will happen this week?',
      data: { kind: 'digest' },
      date: null,
      repeats: true,
    });
    await start(notifications);

    expect([...notifications.held.keys()].sort()).toEqual([...DIGEST_NOTIFICATION_IDS].sort());
    expect([...notifications.held.values()].some((h) => h.repeats)).toBe(false);
    expect(held(notifications, NEXT)?.date?.toISOString()).toBe('2026-12-13T18:00:00.000Z');
  });

  it("cancels a digest identifier it doesn't plan, and leaves everything else", async () => {
    const notifications = makeFakeNotifications(true);
    notifications.others = [
      { identifier: 'os-1', content: { data: { predictionId: 'p1' } } },
      { identifier: 'calibrate-trial-ending', content: { data: { kind: 'trial' } } },
    ];
    notifications.held.set('calibrate-weekly-digest-5', {
      identifier: 'calibrate-weekly-digest-5',
      title: 'Your week ahead',
      body: 'x',
      data: { kind: 'digest' },
      date: null,
      repeats: false,
    });
    await start(notifications);

    expect(notifications.cancelled).toEqual(['calibrate-weekly-digest-5']);
    expect(notifications.held.size).toBe(4);
  });

  it('after a digest fires, the return to the front moves all four on and keeps the weeks', async () => {
    usePredictionStore.setState({ resolved: [answer(), answer()] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(useSettingsStore.getState().nextDigestWeek).toEqual(WEEK_DEC_13);

    // Sunday's digest fires: iOS no longer holds it.
    notifications.held.delete(NEXT);
    now = new Date('2026-12-14T09:00:00.000Z');
    appState.emit('active');
    await flushDigestPlan();

    expect(dates(notifications)).toEqual([
      '2026-12-20T18:00:00.000Z',
      '2026-12-27T18:00:00.000Z',
      '2027-01-03T18:00:00.000Z',
      '2027-01-10T18:00:00.000Z',
    ]);
    // Nothing scored in the new week yet.
    expect(held(notifications, NEXT)?.title).toBe('Your week ahead');
    expect(useSettingsStore.getState()).toMatchObject({
      announcedDigestWeek: WEEK_DEC_13,
      nextDigestWeek: WEEK_DEC_20,
    });
  });
});

describe('digest: when it plans', () => {
  it('"Answer all 5" plans once, not five times', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    const ids: string[] = [];
    for (let i = 0; i < 5; i += 1) {
      const p = await usePredictionStore.getState().create({
        title: `P${i}`,
        category: 'work',
        confidence: 60,
        due_date: '2099-06-01T12:00:00.000Z',
      });
      ids.push(p.id);
    }
    await flushDigestPlan();
    const before = notifications.reads;

    for (const id of ids) await usePredictionStore.getState().resolve(id, 'resolved_yes');
    await settle();
    expect(notifications.reads).toBe(before);

    await flushDigestPlan();
    expect(notifications.reads).toBe(before + 1);
    expect(held(notifications, NEXT)?.body).toBe('No open predictions. What do you think will happen this week?');
  });

  it('plans by itself once changes stop for the gathering time', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications, { debounceMs: 250 });
    const before = notifications.reads;

    usePredictionStore.setState({ pending: [open()] });
    usePredictionStore.setState({ pending: [open(), open()] });
    await settle();
    expect(notifications.reads).toBe(before);

    await new Promise((r) => setTimeout(r, 800));
    await settle();
    expect(notifications.reads).toBe(before + 1);
    expect(held(notifications, NEXT)?.body).toBe('2 predictions are open.');
  });

  it('leaving the front runs a waiting plan at once, so a change just before is kept', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    useSettingsStore.setState({ digestEnabled: false });
    await settle();
    expect(notifications.held.size).toBe(4);

    appState.emit('background');
    await settle();

    expect(notifications.held.size).toBe(0);
  });

  it('a change while a plan runs is planned after it, from the newer state', async () => {
    usePredictionStore.setState({ pending: [open()] });
    const notifications = makeFakeNotifications(true);
    __setDepsForTests({ notifications, now: () => now, debounceMs: 60_000, appState });
    const gate = notifications.gateNextSchedule();
    const started = initDigest();
    await settle();

    usePredictionStore.setState({ pending: [open(), open(), open()] });
    void flushDigestPlan();
    gate.release();
    await started;
    await flushDigestPlan();

    for (const id of DIGEST_NOTIFICATION_IDS) expect(held(notifications, id)?.body).toBe('3 predictions are open.');
  });

  it('stops listening once reset', async () => {
    await start(makeFakeNotifications(true));
    expect(appState.listeners).toBe(1);
    __setDepsForTests(null);
    expect(appState.listeners).toBe(0);
  });
});

describe('digest: switches and permission', () => {
  it('notifications off cancels all four; on sets them again', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);

    useSettingsStore.setState({ notificationsEnabled: false });
    await flushDigestPlan();
    expect([...notifications.cancelled].sort()).toEqual([...DIGEST_NOTIFICATION_IDS].sort());
    expect(notifications.held.size).toBe(0);

    useSettingsStore.setState({ notificationsEnabled: true });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(4);
  });

  it('its own switch (D31): off cancels all four, due-day reminders off leaves them', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);

    useSettingsStore.setState({ remindersEnabled: false });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(4);

    useSettingsStore.setState({ digestEnabled: false });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(0);

    useSettingsStore.setState({ digestEnabled: true });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(4);
  });

  it('sets nothing at launch with either switch off, and still keeps the digest weeks', async () => {
    useSettingsStore.setState({ digestEnabled: false });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(notifications.scheduleCalls).toBe(0);
    expect(useSettingsStore.getState().nextDigestWeek).toEqual(WEEK_DEC_13);
  });

  it('without permission: nothing set, the weeks kept, and the store and core loop unharmed', async () => {
    const notifications = makeFakeNotifications(false);
    await start(notifications);
    expect(notifications.scheduleCalls).toBe(0);
    expect(useSettingsStore.getState().nextDigestWeek).toEqual(WEEK_DEC_13);

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });
    await flushDigestPlan();
    expect(notifications.scheduleCalls).toBe(0);
    await usePredictionStore.getState().resolve(p.id, 'resolved_yes');
    expect(usePredictionStore.getState().resolved).toHaveLength(1);
  });

  it('permission withdrawn: all four cancelled; allowed again: all four back', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);

    notifications.setGranted(false);
    useSettingsStore.getState().setNotificationPermission('denied');
    await flushDigestPlan();
    expect(notifications.held.size).toBe(0);

    notifications.setGranted(true);
    useSettingsStore.getState().setNotificationPermission('granted');
    await flushDigestPlan();
    expect(notifications.held.size).toBe(4);
  });

  it('granted in iOS Settings while the app ran: read on the return (permissionState), then set', async () => {
    const notifications = makeFakeNotifications(false);
    await start(notifications);
    expect(notifications.scheduleCalls).toBe(0);

    notifications.setGranted(true);
    __resetPermissionStateForTests({ getPermissionsAsync: async () => ({ granted: true, status: 'granted' }) });
    await refreshNotificationPermission();
    await flushDigestPlan();

    expect(notifications.held.size).toBe(4);
    __resetPermissionStateForTests();
    useSettingsStore.setState({ notificationPermission: null });
  });

  it('the in-context ask (activateDigest) plans at once, and once is enough', async () => {
    const notifications = makeFakeNotifications(false);
    await start(notifications);
    notifications.setGranted(true);
    await activateDigest();
    expect(notifications.held.size).toBe(4);
    await activateDigest();
    expect(notifications.scheduleCalls).toBe(4);
  });

  it('a failing iOS never throws, and the core loop goes on', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const notifications = makeFakeNotifications(true, { scheduleThrows: true });
    await start(notifications);
    expect(notifications.scheduleCalls).toBe(4);
    expect(notifications.held.size).toBe(0);
    expect(warn).toHaveBeenCalled();

    const p = await usePredictionStore.getState().create({
      title: 'Ship it',
      category: 'work',
      confidence: 50,
      due_date: '2026-06-01T12:00:00.000Z',
    });
    expect(p.id).toBeTruthy();
    await expect(flushDigestPlan()).resolves.toBeUndefined();
  });

  it('a pending read that fails: all four set anyway', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const notifications = makeFakeNotifications(true);
    notifications.getAllScheduledNotificationsAsync = async () => {
      throw new Error('no read');
    };
    await start(notifications);
    expect(notifications.held.size).toBe(4);
    expect(warn).toHaveBeenCalled();
  });

  it('is passive, and registers the hidden-preview placeholder once', async () => {
    const notifications = makeFakeNotifications(true);
    const setCategory = jest.fn(async () => undefined);
    notifications.setNotificationCategoryAsync = setCategory;
    await start(notifications);
    useSettingsStore.setState({ digestDay: 2 });
    await flushDigestPlan();

    expect(setCategory).toHaveBeenCalledTimes(1);
    expect(setCategory).toHaveBeenCalledWith('calibrate-weekly-digest', [], {
      previewPlaceholder: 'Weekly check-in',
    });
  });

  it('initDigest again does nothing', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    await initDigest();
    await initDigest();
    expect(notifications.scheduleCalls).toBe(4);
    expect(appState.listeners).toBe(1);
  });
});

// iOS holds at most 64 pending requests per app. Due-day reminders win; the
// digest takes what is left, up to four, the furthest week first to go.
describe("digest: iOS's 64", () => {
  const openSoon = (n: number) =>
    Array.from({ length: n }, (_, i) => open({ id: `o${i}`, due_date: '2026-12-11T12:00:00.000Z' }));

  it('60 reminders to come and the trial notice’s place leave three digests', async () => {
    usePredictionStore.setState({ pending: openSoon(60) });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect([...notifications.held.keys()].sort()).toEqual([NEXT, SECOND, THIRD].sort());
  });

  it('as reminders come, the furthest digests go; as they go, the digests come back', async () => {
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(notifications.held.size).toBe(4);

    usePredictionStore.setState({ pending: openSoon(62) });
    await flushDigestPlan();
    expect([...notifications.held.keys()]).toEqual([NEXT]);
    expect(notifications.cancelled.sort()).toEqual([SECOND, THIRD, FOURTH].sort());

    usePredictionStore.setState({ pending: openSoon(63) });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(0);

    usePredictionStore.setState({ pending: openSoon(10) });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(4);
  });

  it('counts what iOS holds when that is more than the store wants', async () => {
    const notifications = makeFakeNotifications(true);
    notifications.others = Array.from({ length: 62 }, (_, i) => ({
      identifier: `os-${i}`,
      content: { data: { predictionId: `p${i}` } },
    }));
    await start(notifications);
    expect([...notifications.held.keys()].sort()).toEqual([NEXT, SECOND].sort());
  });

  it('does not count reminders that are off, or already past', async () => {
    useSettingsStore.setState({ remindersEnabled: false });
    usePredictionStore.setState({ pending: openSoon(70) });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect(notifications.held.size).toBe(4);

    useSettingsStore.setState({ remindersEnabled: true });
    usePredictionStore.setState({
      pending: Array.from({ length: 70 }, (_, i) => open({ id: `past${i}`, due_date: '2026-12-01T12:00:00.000Z' })),
    });
    await flushDigestPlan();
    expect(notifications.held.size).toBe(4);
  });

  // Code review of 1.3.0: the watcher missed two changes that move how many
  // reminders are still to come, and so how many digests fit.
  it('a new due-day reminder time plans again, once for a burst', async () => {
    // 61 due today, reminded at 7 PM, still to come at noon: room for two digests.
    usePredictionStore.setState({
      pending: Array.from({ length: 61 }, (_, i) => open({ id: `t${i}`, due_date: '2026-12-09T12:00:00.000Z' })),
    });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect([...notifications.held.keys()].sort()).toEqual([NEXT, SECOND].sort());
    const reads = notifications.reads;

    // Moved to 9 AM, then 10 AM: today's reminders are past, so all four fit.
    useSettingsStore.setState({ dueReminderTime: { hour: 9, minute: 0 } });
    useSettingsStore.setState({ dueReminderTime: { hour: 10, minute: 0 } });
    await settle();
    expect(notifications.reads).toBe(reads);
    await flushDigestPlan();
    expect(notifications.reads).toBe(reads + 1);
    expect(notifications.held.size).toBe(4);

    // Back to 7 PM: two again.
    useSettingsStore.setState({ dueReminderTime: { hour: 19, minute: 0 } });
    await flushDigestPlan();
    expect([...notifications.held.keys()].sort()).toEqual([NEXT, SECOND].sort());
  });

  it('an edited due date plans again though the open count stays, once for a burst', async () => {
    // 60 reminders to come and one past: room for three.
    const soon = Array.from({ length: 60 }, (_, i) => open({ id: `s${i}`, due_date: '2026-12-11T12:00:00.000Z' }));
    const past = open({ id: 'moved', due_date: '2026-12-01T12:00:00.000Z' });
    usePredictionStore.setState({ pending: [...soon, past] });
    const notifications = makeFakeNotifications(true);
    await start(notifications);
    expect([...notifications.held.keys()].sort()).toEqual([NEXT, SECOND, THIRD].sort());
    const reads = notifications.reads;

    // The past one's date edited to Friday, then Saturday: 61 to come, room for two.
    usePredictionStore.setState({ pending: [...soon, { ...past, due_date: '2026-12-11T12:00:00.000Z' }] });
    usePredictionStore.setState({ pending: [...soon, { ...past, due_date: '2026-12-12T12:00:00.000Z' }] });
    await settle();
    expect(notifications.reads).toBe(reads);
    await flushDigestPlan();
    expect(notifications.reads).toBe(reads + 1);
    expect([...notifications.held.keys()].sort()).toEqual([NEXT, SECOND].sort());
  });
});

describe('digest: web', () => {
  it('sets nothing, keeps the digest weeks at launch and on the return, and stays quiet', async () => {
    const platform = Platform.OS;
    Object.defineProperty(Platform, 'OS', { get: () => 'web', configurable: true });
    const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    // The store's own action, wrapped (a spy would outlive the test in the
    // store's state objects).
    const original = useSettingsStore.getState().planDigestWeeks;
    const planned: Array<Date | undefined> = [];
    useSettingsStore.setState({
      planDigestWeeks: (at?: Date) => {
        planned.push(at);
        return original(at);
      },
    });
    try {
      await start(null);
      expect(planned).toEqual([WEDNESDAY]);
      expect(useSettingsStore.getState().nextDigestWeek).toEqual(WEEK_DEC_13);
      expect(debug).toHaveBeenCalledTimes(1);

      now = new Date('2026-12-14T09:00:00.000Z');
      appState.emit('active');
      await flushDigestPlan();
      expect(useSettingsStore.getState()).toMatchObject({
        announcedDigestWeek: WEEK_DEC_13,
        nextDigestWeek: WEEK_DEC_20,
      });

      await usePredictionStore.getState().create({
        title: 'Ship it',
        category: 'work',
        confidence: 50,
        due_date: '2026-06-01T12:00:00.000Z',
      });
      await flushDigestPlan();
      expect(warn).not.toHaveBeenCalled();
      expect(planned.length).toBeGreaterThanOrEqual(3);
    } finally {
      Object.defineProperty(Platform, 'OS', { get: () => platform, configurable: true });
      useSettingsStore.setState({ planDigestWeeks: original });
    }
  });
});
