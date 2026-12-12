// The weekly digest, Sunday 18:00 local unless the person picks another day
// and time (roadmap D38), planned as four dated one-shot notifications (1.3.0
// B2; D91 as the audit rulings revised it, round 3 ruling 5).
//
// Why dated, not repeating: from 1.3.0 the next digest can announce the week
// ("This week: 5 scored, 3 happened. You expected about 3."), and a repeating
// request would fire that sentence every week until the app ran again. So a
// plan sets the next digest moment and the three after it; only the next one
// carries the week's counts, and the three after it the plain "Your week
// ahead" with the open count. Digests stop four weeks after the app was last
// opened. The next one keeps 1.2.x's identifier, `calibrate-weekly-digest`,
// so the first plan of 1.3.0 replaces the old repeating request in place
// (./digestData.ts holds the identifiers and the data shape).
//
// The plan (`planDigest`), one entry point, one at a time:
//   1. `planDigestWeeks(now)` first, always: the settings store rolls the
//      announced and next digest weeks forward and keeps them, whatever the
//      switches or the permission say, and on web too, where nothing else
//      happens. Today's "Your week" row and the week card read them.
//   2. With the digest and notifications on and iOS allowing them: the four
//      requests worked out from the store as it is now (`nextDigestRecap`,
//      `digestWeeksAhead`, the same `now`), fewer at iOS's cap (below).
//      Otherwise none.
//   3. Compared with what iOS has pending, read each time, never a remembered
//      copy (a phone restored from a backup can have the settings and no
//      requests): a request set only where it differs, a digest of ours that
//      isn't wanted cancelled. A plan with nothing changed writes nothing.
//
// When: at launch (initDigest); on every return to the front; on any change
// of the answered list (an answer, a correction, a deletion, a pull) or of the
// open list (a log, an edited due date); on the digest's day or time, the
// due-day reminder time, either switch, the permission and the app lock (the
// next digest's body follows the lock). Changes are gathered
// for about a second (DIGEST_DEBOUNCE_MS), so "Answer all 5" plans once, and
// a plan waiting when the app leaves the front runs at once, so a change made
// just before is never lost. Plans never overlap: a change during one runs
// another after it, from the state as it is then. (The reminder scheduler had
// requests finish out of order; here a fixed identifier per week and one plan
// at a time leave nothing to race.)
//
// iOS's cap: iOS holds at most 64 pending requests per app (Apple's
// developer forums; not on the documentation pages read for 1.3.0, and what
// it keeps past 64 isn't documented there either). Due-day reminders have no
// cap of their own (scheduler.ts: one per open prediction with a reminder
// still to come). The digest takes what is left after them and one place held
// for the trial notice, up to four, the furthest week the first to go
// (`digestSlots`). The reminders win: each is the one nudge to answer its
// prediction on its day, the data the record is made of, while the next
// digest's week also shows in the app as Today's "Your week" row, and the
// plain digests two to four reach only someone away for weeks, which a person
// with sixty predictions open rarely is. So the digest never takes the app
// past 64, and iOS's own rule there decides only between reminders, as it did
// before 1.3.0.
//
// Layer rule: L5 (services). Reads the L4 stores; the stores know nothing of
// it. Failure here never touches the offline core loop: every call is
// wrapped, every error logged and swallowed. Nothing leaves the phone.
//
// Coexistence with scheduler.ts: it sets the notification handler, routes a
// tap on a digest that announces the week to the week's recap, and takes such
// a digest off the lock screen when the app lock turns on (./digestData.ts).

import { AppState, Platform } from 'react-native';

import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { digestWeeksAhead, nextDigestRecap } from '@/store/weekRecap';

import { DIGEST_CATEGORY, DIGEST_PLACEHOLDER, digestContent } from './copy';
import {
  DIGEST_NOTIFICATION_IDS,
  DIGEST_WEEKS_AHEAD,
  isDigestIdentifier,
  isWeekRecapDigest,
  type DigestData,
} from './digestData';
import { reminderTimeFor } from './scheduler';

/** The settings store's state, as a plan reads it. */
type SettingsState = ReturnType<typeof useSettingsStore.getState>;

/** The most requests iOS holds pending for one app. */
export const IOS_PENDING_LIMIT = 64;
/** Held for the trial-ending notice (trialReminder.ts), set or not. */
const TRIAL_SLOT = 1;
/** How long changes are gathered before one plan. */
export const DIGEST_DEBOUNCE_MS = 1000;

/** One dated digest, as it is handed to iOS. */
export interface DigestRequest {
  identifier: string;
  content: {
    title: string;
    body: string;
    data: DigestData;
    categoryIdentifier: string;
    /** HIG: a leisure read is Passive; it never breaks through a Focus. */
    interruptionLevel: 'passive';
  };
  trigger: { type: 'date'; date: Date };
}

/** A request iOS has pending for this app, as the plan reads it. */
export interface PendingRequest {
  identifier: string;
  content: {
    title?: string | null;
    body?: string | null;
    data?: Record<string, unknown> | null;
  };
  /** A repeating trigger: 1.2.x's weekly digest. */
  repeats?: boolean;
}

export interface DigestNotificationsApi {
  /** Reads the current answer without asking. */
  getPermissionsAsync(): Promise<{ granted: boolean }>;
  scheduleNotificationAsync(req: DigestRequest): Promise<string>;
  cancelScheduledNotificationAsync(identifier: string): Promise<void>;
  /**
   * Everything this app has pending with iOS. Optional: without it (or when
   * the read fails) a plan sets every digest it wants and cancels the rest.
   */
  getAllScheduledNotificationsAsync?(): Promise<PendingRequest[]>;
  /**
   * Registers a notification category. Optional: on iOS it carries the
   * hidden-preview placeholder; elsewhere (and in tests) it may be absent.
   */
  setNotificationCategoryAsync?(
    identifier: string,
    actions: [],
    options: { previewPlaceholder: string },
  ): Promise<unknown>;
}

/** The part of React Native's AppState the digest listens to. */
export interface AppStateApi {
  addEventListener(type: 'change', listener: (state: string) => void): { remove: () => void };
}

interface Deps {
  notifications: DigestNotificationsApi | null; // null on web / unsupported
  /** The clock. Tests pin it. */
  now?: () => Date;
  /** How long changes are gathered before one plan. Tests set it. */
  debounceMs?: number;
  /** Returns to the front and departures from it. Tests drive it. */
  appState?: AppStateApi;
}

let deps: Deps | null = null;
let initialized = false;
let categoryRegistered = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight: Promise<void> | null = null;
let rerun = false;
let unsubs: Array<() => void> = [];

function defaultNotificationsApi(): DigestNotificationsApi | null {
  if (Platform.OS === 'web') {
    return null;
  }
  // Lazy require: keep Jest from loading the native module on the server.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Notifications =
    require('expo-notifications') as typeof import('expo-notifications');
  return {
    async getPermissionsAsync() {
      const res = await Notifications.getPermissionsAsync();
      return { granted: res.granted };
    },
    async scheduleNotificationAsync(req) {
      // A DATE trigger: iOS fires it at that instant (an interval from now,
      // set when it is handed over), so it fires exactly when the stored
      // next week ends and the "Your week" row appears. A time-zone change
      // keeps the instant until the next plan, which the return to the front
      // runs, as for the due-day reminders.
      return await Notifications.scheduleNotificationAsync({
        identifier: req.identifier,
        content: req.content,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: req.trigger.date },
      });
    },
    async cancelScheduledNotificationAsync(id) {
      await Notifications.cancelScheduledNotificationAsync(id);
    },
    async getAllScheduledNotificationsAsync() {
      const requests = await Notifications.getAllScheduledNotificationsAsync();
      return requests.map((r) => ({
        identifier: r.identifier,
        content: {
          title: r.content.title,
          body: r.content.body,
          data: r.content.data as Record<string, unknown> | null,
        },
        repeats: (r.trigger as { repeats?: unknown } | null)?.repeats === true,
      }));
    },
    async setNotificationCategoryAsync(identifier, actions, options) {
      return await Notifications.setNotificationCategoryAsync(identifier, actions, options);
    },
  };
}

/** Test-only: override the platform deps and reset module state. */
export function __setDepsForTests(next: Deps | null): void {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('__setDepsForTests is only allowed when NODE_ENV=test');
  }
  deps = next;
  initialized = false;
  categoryRegistered = false;
  if (timer !== null) clearTimeout(timer);
  timer = null;
  inFlight = null;
  rerun = false;
  for (const unsub of unsubs) unsub();
  unsubs = [];
}

function clock(): Date {
  return deps?.now?.() ?? new Date();
}

function warn(message: string, e: unknown): void {
  // eslint-disable-next-line no-console
  console.warn(message, e instanceof Error ? e.message : e);
}

/**
 * Ask for a plan: changes arriving within DIGEST_DEBOUNCE_MS of each other
 * make one. Never throws.
 */
export function requestDigestPlan(): void {
  if (timer !== null) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void runPlans();
  }, deps?.debounceMs ?? DIGEST_DEBOUNCE_MS);
}

/**
 * Run a plan that is waiting now, rather than after the gathering time: when
 * the app leaves the front, where a timer may not get to run. Resolves once
 * every plan asked for so far has run. Never rejects.
 */
export function flushDigestPlan(): Promise<void> {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
    return runPlans();
  }
  return inFlight ?? Promise.resolve();
}

/** A plan now, taking the place of one waiting. */
function planNow(): Promise<void> {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  return runPlans();
}

/**
 * One plan at a time: asked for while one runs, another follows it, from the
 * state as it is then (however many were asked for meanwhile).
 */
function runPlans(): Promise<void> {
  if (inFlight) {
    rerun = true;
    return inFlight;
  }
  const run = (async () => {
    try {
      do {
        rerun = false;
        await planDigest();
      } while (rerun);
    } finally {
      inFlight = null;
    }
  })();
  inFlight = run;
  return run;
}

/** The plan, as the header describes it. Never throws. */
async function planDigest(): Promise<void> {
  const now = clock();
  try {
    await useSettingsStore.getState().planDigestWeeks(now);
  } catch (e) {
    warn('[digest] could not keep the digest weeks:', e);
  }
  const api = deps?.notifications;
  if (!api) return;
  try {
    await applyPlan(api, now);
  } catch (e) {
    warn('[digest] plan failed:', e);
  }
}

async function applyPlan(api: DigestNotificationsApi, now: Date): Promise<void> {
  const settings = useSettingsStore.getState();
  // The digest needs both switches (roadmap D31) and iOS's permission, read
  // each time: with any of them missing, none of the four is left pending.
  const on = settings.notificationsEnabled && settings.digestEnabled;
  let allowed = false;
  if (on) {
    try {
      ({ granted: allowed } = await api.getPermissionsAsync());
    } catch (e) {
      // Can't tell: what iOS holds stays as it is until the next plan.
      warn('[digest] could not read permission:', e);
      return;
    }
  }
  const pending = await readPending(api);
  const wanted =
    on && allowed ? digestRequests(now, digestSlots(pending, now, settings), settings) : [];
  if (wanted.length > 0) await registerCategory(api);

  // Ours that aren't wanted go: all four when off, the furthest at the cap,
  // and any a build planning more weeks left.
  const ours =
    pending === null
      ? DIGEST_NOTIFICATION_IDS
      : pending.map((r) => r.identifier).filter(isDigestIdentifier);
  for (const identifier of ours) {
    if (wanted.some((w) => w.identifier === identifier)) continue;
    try {
      await api.cancelScheduledNotificationAsync(identifier);
    } catch (e) {
      warn('[digest] cancel failed:', e);
    }
  }
  // Set only what differs from what iOS holds. The same identifier replaces
  // a pending request (UNNotificationRequest), the old repeating one too.
  for (const request of wanted) {
    const held = pending?.find((r) => r.identifier === request.identifier);
    if (held && sameRequest(held, request)) continue;
    try {
      await api.scheduleNotificationAsync(request);
    } catch (e) {
      // Swallow: the store's writes are committed; the person's data is safe.
      warn('[digest] schedule failed:', e);
    }
  }
}

async function readPending(api: DigestNotificationsApi): Promise<PendingRequest[] | null> {
  if (!api.getAllScheduledNotificationsAsync) return null;
  try {
    return await api.getAllScheduledNotificationsAsync();
  } catch (e) {
    warn('[digest] could not read pending requests:', e);
    return null;
  }
}

/**
 * How many dated digests fit under iOS's cap (the header's "iOS's cap"):
 * 64, less every other request this app holds or is about to hold, whichever
 * is more: those iOS has pending, or a due-day reminder for each open
 * prediction whose reminder is still to come (with reminders on) and the
 * trial notice's place. Counting the reminders the store wants, not only the
 * ones already set, leaves them room at launch, before the reminder
 * scheduler's reconcile has set them all. At most four, at least none.
 */
function digestSlots(
  pending: readonly PendingRequest[] | null,
  now: Date,
  settings: SettingsState,
): number {
  const held = pending === null ? 0 : pending.filter((r) => !isDigestIdentifier(r.identifier)).length;
  const remindersOn = settings.notificationsEnabled && settings.remindersEnabled;
  const reminders = remindersOn
    ? usePredictionStore
        .getState()
        .pending.filter(
          (p) => reminderTimeFor(p.due_date, settings.dueReminderTime).getTime() > now.getTime(),
        ).length
    : 0;
  const others = Math.max(held, reminders + TRIAL_SLOT);
  return Math.max(0, Math.min(DIGEST_WEEKS_AHEAD, IOS_PENDING_LIMIT - others));
}

/**
 * The dated digests a plan wants, the next first: the next one with the
 * week's counts so far when its week has a scored answer (`digestContent`),
 * the rest plain. `count` at most DIGEST_WEEKS_AHEAD.
 */
function digestRequests(now: Date, count: number, settings: SettingsState): DigestRequest[] {
  if (count <= 0) return [];
  const { resolved, pending } = usePredictionStore.getState();
  const open = pending.length;
  // Read strictly, on the private side, as `remindersShowWords` reads it: the
  // week's outcome counts only with a lock that is stored off.
  const lockOn = settings.appLock !== false;
  const recap = nextDigestRecap(resolved, now, settings);
  const weeks = digestWeeksAhead(count, now, settings);
  return weeks.map((week, i): DigestRequest => {
    // The next week's window is the one its counts were taken over.
    const span = i === 0 ? { weekStart: recap.weekStart, weekEnd: recap.weekEnd } : week;
    const { title, body, recap: announces } = digestContent(i === 0 ? recap : null, open, lockOn);
    const data: DigestData = announces
      ? { kind: 'digest', recap: true, weekStart: span.weekStart, weekEnd: span.weekEnd, fireAt: span.weekEnd }
      : { kind: 'digest', fireAt: span.weekEnd };
    return {
      identifier: DIGEST_NOTIFICATION_IDS[i],
      content: { title, body, data, categoryIdentifier: DIGEST_CATEGORY, interruptionLevel: 'passive' },
      trigger: { type: 'date', date: new Date(span.weekEnd) },
    };
  });
}

/**
 * Whether a pending request is already the one wanted: not repeating, the
 * same words, firing at the same instant, announcing the same week or none.
 */
function sameRequest(held: PendingRequest, want: DigestRequest): boolean {
  if (held.repeats === true) return false;
  if (held.content.title !== want.content.title || held.content.body !== want.content.body) return false;
  const have = held.content.data ?? {};
  const data: Record<string, unknown> = want.content.data;
  return (
    have.kind === 'digest' &&
    have.fireAt === data.fireAt &&
    isWeekRecapDigest(have) === (data.recap === true) &&
    have.weekStart === data.weekStart &&
    have.weekEnd === data.weekEnd
  );
}

/** The hidden-preview placeholder, once. Best-effort: without it iOS shows its generic text. */
async function registerCategory(api: DigestNotificationsApi): Promise<void> {
  if (categoryRegistered) return;
  try {
    await api.setNotificationCategoryAsync?.(DIGEST_CATEGORY, [], {
      previewPlaceholder: DIGEST_PLACEHOLDER,
    });
    categoryRegistered = true;
  } catch (e) {
    warn('[digest] category registration failed:', e);
  }
}

/**
 * What a plan reads from the settings: a change to any of them asks for one.
 * The due-day reminder time too (code review of 1.3.0): it moves which
 * reminders are still to come, so how many digests fit under iOS's cap
 * (`digestSlots`).
 */
function settingsChanged(state: SettingsState, prev: SettingsState): boolean {
  return (
    state.notificationsEnabled !== prev.notificationsEnabled ||
    state.digestEnabled !== prev.digestEnabled ||
    state.remindersEnabled !== prev.remindersEnabled ||
    state.dueReminderTime !== prev.dueReminderTime ||
    state.digestDay !== prev.digestDay ||
    state.digestTime !== prev.digestTime ||
    state.appLock !== prev.appLock ||
    state.notificationPermission !== prev.notificationPermission
  );
}

function watch(): void {
  // The answered list (an answer, a correction, a deletion, a pull) and the
  // open list, by identity, as the reminder scheduler watches it: a log, an
  // answer, and (code review of 1.3.0) an edited due date, which keeps the
  // count but moves a reminder in or out of what is still to come
  // (`digestSlots`). Bursts still make one plan (DIGEST_DEBOUNCE_MS).
  unsubs.push(
    usePredictionStore.subscribe((state, prev) => {
      if (state.resolved !== prev.resolved || state.pending !== prev.pending) {
        requestDigestPlan();
      }
    }),
  );
  // The switches, the day and time (D38), the due-day reminder time, the app
  // lock and the permission (granted in iOS Settings while the app ran, read
  // on the return by permissionState.ts; or withdrawn). The two digest weeks
  // a plan stores are not among them, so a plan never asks for another.
  unsubs.push(
    useSettingsStore.subscribe((state, prev) => {
      if (settingsChanged(state, prev)) requestDigestPlan();
    }),
  );
  // Back in front: a digest may have fired, so "next" has moved. Leaving it:
  // a plan waiting runs now.
  const appState = deps?.appState ?? AppState;
  const sub = appState.addEventListener('change', (next) => {
    if (next === 'active') requestDigestPlan();
    else void flushDigestPlan();
  });
  unsubs.push(() => sub.remove());
}

/**
 * Starts the weekly digest at launch, after the settings are read: plans now,
 * then on every change that moves it (the header's "When"). Checks the
 * permission, never asks (roadmap step 38): without it, nothing is set, and a
 * grant read later plans again. On web it keeps the digest weeks and sets
 * nothing. Idempotent: repeated calls are no-ops.
 */
export async function initDigest(): Promise<void> {
  if (initialized) return;
  initialized = true;
  if (!deps) {
    deps = { notifications: defaultNotificationsApi() };
  }
  if (!deps.notifications) {
    // eslint-disable-next-line no-console
    console.debug('[digest] not supported on web; keeping the digest weeks only');
  }
  watch();
  await planNow();
}

/**
 * Plan at once: straight after the in-context prompt got a yes
 * (permission.ts). Never throws.
 */
export async function activateDigest(): Promise<void> {
  if (!deps) deps = { notifications: defaultNotificationsApi() };
  await planNow();
}
