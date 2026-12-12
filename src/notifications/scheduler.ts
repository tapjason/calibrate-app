// Resolution-reminder scheduler. Sits in L5 — it observes the L4
// predictionStore via Zustand's subscribe API and reacts. The prediction store
// has zero knowledge that notifications exist; that one-way dependency keeps
// the offline core loop functional even when this module is absent or broken.
// (authStore calls two functions here: dismissDeliveredNotifications after a
// wipe, dismissDeliveredReminderWords on leaving an account, sign-out
// included; nothing at this module's top level reads a store.)
//
// A due-day reminder reads "Your prediction from Nov 6 · You said 70%", or
// "Ship the beta · You said 70%" when the person has turned the words on in
// You and the app lock is off (roadmap D87, the owner's note #64, 2026-12-06;
// `remindersShowWords` is the one rule). With the lock on it never shows the
// words, whatever the switch says, so the lock's promise that reminders never
// show a prediction's words holds. No reminder carries Happened / Didn't
// (D79, the owner, 2026-11-25: "we don't need the buttons to be on the lock
// screen for the time being"), and "Hide the words" stays gone. When the
// rule's answer changes, every scheduled reminder is set again in the new
// form; a change to no words also takes the delivered ones that show words
// off the lock screen and out of Notification Center. A reminder an older
// build set in another form (with the buttons, or the words when they're off
// now) is cancelled and set again by the launch reconcile (step 4 below); one
// it already delivered keeps its buttons, and a tap on them is still handled,
// under the same rules (handleResponse).
//
// Lifecycle:
//   1. initNotifications() is called once at app start (after auth init).
//   2. We CHECK permission, never ask (roadmap step 38): the system alert
//      belongs to the moment the user turns reminders on, not to launch,
//      where it would land on the Warmup. Not granted → stay inactive until
//      requestReminderPermission() is called from that moment, or until the
//      stored permission (settingsStore.notificationPermission, read again on
//      every return to the app) turns 'granted': allowed in iOS Settings
//      while the app ran.
//   3. Once granted, we install the tap handler. A tap on the notification
//      body deep-links to /resolve/[id]. Happened / Didn't (roadmap D8), on
//      a reminder an older build delivered, record that answer first, then
//      open the same screen already resolved.
//   4. We reconcile with what the OS already has scheduled (roadmap step
//      37): reminders from an earlier session are re-adopted for open
//      predictions and cancelled for anything else, and an open prediction
//      with no reminder gets one.
//   5. We subscribe to predictionStore. On every change we diff the new
//      pending set against the previous pending set and:
//        - newly-pending ids → schedule a notification at due_date
//        - ids that disappeared, or transitioned out of pending → cancel
//
// Platform: expo-notifications is iOS/Android only. On web every operation is
// a no-op (single debug log at startup, no warnings on later calls).
//
// The OS keeps scheduled reminders across launches, but this module's map of
// prediction id → OS identifier lives in memory. Without step 4, a relaunched
// app could not cancel a reminder it scheduled earlier (resolve early, or turn
// reminders off, and the old one still fired), and predictions that arrived
// while it wasn't watching never got one.

import { Platform } from 'react-native';

import type { Prediction } from '@/types';
import { answerNowIsSameDay, usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import { lockSupported } from '@/lock/appLock';

import {
  REMINDER_ACTION_DIDNT,
  REMINDER_ACTION_HAPPENED,
  REMINDER_ACTIONS,
  REMINDER_CATEGORY,
  REMINDER_PLACEHOLDER,
  REMINDER_TITLE,
  reminderBody,
  reminderBodyWithoutWords,
} from './copy';
import { isWeekRecapDigest, responseKey, WEEK_RECAP_PATH } from './digestData';

/**
 * Whether the app lock is on and this build can keep it (D64). Happened /
 * Didn't on a reminder an older build delivered then opens the question
 * instead of recording.
 */
function appLockOn(): boolean {
  return useSettingsStore.getState().appLock && lockSupported();
}

/**
 * Whether a due-day reminder shows the prediction's words (roadmap D87): only
 * when the person has turned them on in You (`reminderShowsWords`, off by
 * default) and the app lock is off. With the lock on, never, whatever the
 * switch says, so the lock's printed promise ("Reminders aren’t covered, but
 * they never show a prediction’s words.") stays true. The one rule: schedule,
 * the launch reconcile, an edit's reschedule and both settings subscriptions
 * all read it here.
 *
 * Read strictly, on the private side: words only for a switch that is `true`
 * and a lock that is `false`. It reads the stored `appLock`, not `appLockOn()`:
 * a lock that is on in the settings hides the words even on a build that
 * can't keep it, and a settings record that couldn't be read holds the lock
 * on and the words off (settingsStore.hydrate).
 */
export function remindersShowWords(
  state: { reminderShowsWords: boolean; appLock: boolean } = useSettingsStore.getState(),
): boolean {
  return state.reminderShowsWords === true && state.appLock === false;
}

// Injected dependencies (the platform Notifications module and the navigator).
// Pulled to the top so tests can swap them in via __setDepsForTests without
// jest.mock voodoo against a native module that wouldn't load in Node anyway.
/** A request the OS has scheduled for this app, as the reconcile reads it. */
export interface ScheduledRequest {
  identifier: string;
  content: {
    data?: Record<string, unknown> | null;
    /**
     * What it shows. The reconcile keeps a reminder with the words only when
     * they are the prediction's words now (D87); absent or null, it can't
     * tell, and sets that one again.
     */
    body?: string | null;
  };
}

/** What the UI needs to know about notification permission. */
export type ReminderPermission = 'granted' | 'undetermined' | 'denied' | 'unsupported';

export interface NotificationsApi {
  /** Shows the system alert (once per install on iOS). */
  requestPermissionsAsync(): Promise<{ granted: boolean }>;
  /** Reads the current answer without asking. */
  getPermissionsAsync(): Promise<{ granted: boolean; canAskAgain?: boolean; status?: string }>;
  scheduleNotificationAsync(req: {
    content: {
      title: string;
      body: string;
      data?: Record<string, unknown>;
      categoryIdentifier?: string;
    };
    trigger: { type: 'date'; date: Date };
  }): Promise<string>;
  cancelScheduledNotificationAsync(identifier: string): Promise<void>;
  /**
   * Everything this app has scheduled with the OS, for the launch-time
   * reconcile. Optional: without it, reconciling just backfills.
   */
  getAllScheduledNotificationsAsync?(): Promise<ScheduledRequest[]>;
  /**
   * What this app has already delivered to Notification Center and the lock
   * screen, and a way to take one off. Optional: without them, delivered
   * ones stay.
   */
  getPresentedNotificationsAsync?(): Promise<ScheduledRequest[]>;
  dismissNotificationAsync?(identifier: string): Promise<void>;
  /**
   * Registers a notification category. Optional: on iOS it carries the
   * hidden-preview placeholder; elsewhere (and in tests) it may be absent.
   */
  setNotificationCategoryAsync?(
    identifier: string,
    actions: typeof REMINDER_ACTIONS,
    options: { previewPlaceholder: string },
  ): Promise<unknown>;
  setNotificationHandler(handler: unknown): void;
  addNotificationResponseReceivedListener(
    listener: (event: NotificationResponseEvent) => void | Promise<void>,
  ): { remove: () => void };
  /**
   * The notification response that launched the app from a killed state, or
   * null if the app was opened normally. The launching tap (cold start) is
   * read explicitly via this call, including which action button was used.
   * Note that addNotificationResponseReceivedListener may *also* replay the
   * same launching response to a freshly-installed listener, so both paths
   * dedupe on request.identifier to navigate once.
   */
  getLastNotificationResponseAsync(): Promise<NotificationResponseEvent | null>;
}

/** A tap on a notification or one of its actions, as the scheduler reads it. */
export interface NotificationResponseEvent {
  /**
   * The action button, or absent / the platform default when the body was
   * tapped. Happened and Didn't are the only ones that record an answer.
   */
  actionIdentifier?: string;
  notification: {
    request: { identifier: string; content: { data?: Record<string, unknown> } };
  };
}

export interface Navigator {
  push(path: string): void;
}

interface Deps {
  notifications: NotificationsApi | null; // null on web / unsupported
  navigator: Navigator;
}

let deps: Deps | null = null;
let initialized = false;
let permissionGranted = false;
// True once the post-permission setup has run (activate()).
let active = false;
// Mirrors settingsStore.notificationsEnabled. Seeded at init and kept in sync
// by a store subscription so the user can turn reminders off at runtime.
let notificationsEnabled = true;

// Maps prediction id → the OS-level identifier returned by
// scheduleNotificationAsync. We keep this rather than re-deriving an id from
// the prediction id because expo-notifications doesn't expose a way to
// override identifiers consistently across platforms — using the returned id
// is the documented path.
const scheduledByPredictionId = new Map<string, string>();

// Snapshot of the last pending set we observed. Used to compute the diff on
// every store update.
let lastPendingById = new Map<string, Prediction>();

// Keys of notification responses we've already navigated from. Guards
// against handling the same launching tap twice: the OS can deliver the
// cold-start response to BOTH the runtime listener (replayed once installed)
// and getLastNotificationResponseAsync. Whichever routes first records the
// key; the other is then a no-op. The key is the request identifier, and for
// a digest the instant it fired too (`responseKey`, 1.3.0 B2): the next
// digest's identifier is the same every week, and keyed on it alone a second
// week's tap in a long-lived process went nowhere.
const routedResponseIdentifiers = new Set<string>();

// Response key → the answer it recorded. A cold start can fail to
// navigate (the root layout isn't mounted yet) and then succeed on the retry.
// The retry must still open the resolved state, and must not write again.
const recordedAnswers = new Map<string, 'happened' | 'didnt'>();

// One in-flight record per prediction. A second delivery (the listener and
// the cold-start read, or two taps) waits and does not write.
const actionInFlight = new Map<string, Promise<ActionResult>>();

type ActionResult = 'recorded' | 'unchanged' | 'missing' | 'failed' | 'stale';

let storeUnsub: (() => void) | null = null;
let settingsUnsub: (() => void) | null = null;
// Watches the words switch and the app lock from launch, permission or not:
// reminders delivered before permission was withdrawn can still be showing.
let privacyUnsub: (() => void) | null = null;
let listenerSub: { remove: () => void } | null = null;

/**
 * The app's navigator, expo-router's. Every path is pushed except the week's
 * recap (`WEEK_RECAP_PATH`), which is navigated to, as Today's "Your week" row
 * opens it (openWeekCard): Share isn't singular (1.3.0 code review), so a push
 * with Share in front would stack a second sheet. expo-router's stack gives a
 * NAVIGATE to the screen in front that screen, with the new params (Share then
 * shows "This week"); anywhere else it adds a sheet on top, above the paywall
 * too, and moves nothing (weekRecapRoute.test.tsx).
 */
export function defaultNavigator(): Navigator {
  // Lazy require so a missing expo-router doesn't crash test runs.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { router } = require('expo-router') as typeof import('expo-router');
  return {
    push: (path) => {
      if (path === WEEK_RECAP_PATH) router.navigate(path as never);
      else router.push(path as never);
    },
  };
}

function defaultNotificationsApi(): NotificationsApi | null {
  if (Platform.OS === 'web') {
    return null;
  }
  // Lazy require: keeps Jest from loading the native module and lets us
  // bail out cleanly on web above.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Notifications =
    require('expo-notifications') as typeof import('expo-notifications');
  return {
    async requestPermissionsAsync() {
      const res = await Notifications.requestPermissionsAsync();
      return { granted: res.granted };
    },
    async getPermissionsAsync() {
      const res = await Notifications.getPermissionsAsync();
      return { granted: res.granted, canAskAgain: res.canAskAgain, status: res.status };
    },
    async scheduleNotificationAsync(req) {
      // The SDK's `trigger` enum is `SchedulableTriggerInputTypes.DATE`
      // which is the string literal "date" at runtime. We type our adapter
      // surface with the literal directly so this module has no runtime
      // dependency on the SDK's enum object.
      return await Notifications.scheduleNotificationAsync({
        content: req.content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: req.trigger.date,
        },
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
          data: r.content.data as Record<string, unknown> | null,
          body: r.content.body,
        },
      }));
    },
    async getPresentedNotificationsAsync() {
      const presented = await Notifications.getPresentedNotificationsAsync();
      return presented.map((n) => ({
        identifier: n.request.identifier,
        content: { data: n.request.content.data as Record<string, unknown> | null },
      }));
    },
    async dismissNotificationAsync(id) {
      await Notifications.dismissNotificationAsync(id);
    },
    async setNotificationCategoryAsync(identifier, actions, options) {
      return await Notifications.setNotificationCategoryAsync(
        identifier,
        // Our buttons are the SDK's NotificationAction shape (foreground, no text field).
        actions as unknown as Parameters<typeof Notifications.setNotificationCategoryAsync>[1],
        options,
      );
    },
    setNotificationHandler(handler) {
      Notifications.setNotificationHandler(
        handler as Parameters<typeof Notifications.setNotificationHandler>[0],
      );
    },
    addNotificationResponseReceivedListener(listener) {
      return Notifications.addNotificationResponseReceivedListener(
        listener as Parameters<
          typeof Notifications.addNotificationResponseReceivedListener
        >[0],
      );
    },
    async getLastNotificationResponseAsync() {
      return await Notifications.getLastNotificationResponseAsync();
    },
  };
}

/** Test-only: override the platform deps. */
export function __setDepsForTests(next: Deps | null): void {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('__setDepsForTests is only allowed when NODE_ENV=test');
  }
  // Reset all module-level state so tests start fresh.
  deps = next;
  initialized = false;
  permissionGranted = false;
  active = false;
  activation = Promise.resolve();
  rescheduling = Promise.resolve();
  notificationsEnabled = true;
  scheduledByPredictionId.clear();
  routedResponseIdentifiers.clear();
  recordedAnswers.clear();
  actionInFlight.clear();
  lastPendingById = new Map();
  if (storeUnsub) {
    storeUnsub();
    storeUnsub = null;
  }
  if (settingsUnsub) {
    settingsUnsub();
    settingsUnsub = null;
  }
  if (privacyUnsub) {
    privacyUnsub();
    privacyUnsub = null;
  }
  if (listenerSub) {
    listenerSub.remove();
    listenerSub = null;
  }
}

/**
 * The default local hour a reminder fires on its due day (roadmap D9, decided
 * 2026-10-05). Due dates are stored at 12:00 local, and a reminder at noon
 * asked "Did it happen?" about "I'll finish the report by Friday" before
 * Friday was over. The evening is when most of a day's outcomes are known.
 * Since D38 (2026-11-01) the person can pick another time in You
 * (`settingsStore.dueReminderTime`, 7:00 PM by default).
 */
export const REMINDER_HOUR = 19;

/** When a prediction's reminder fires: its due day, at the chosen local time. */
export function reminderTimeFor(
  dueIso: string,
  time: { hour: number; minute: number } = useSettingsStore.getState().dueReminderTime,
): Date {
  const at = new Date(dueIso);
  at.setHours(time.hour, time.minute, 0, 0);
  return at;
}

/** The prediction as the open list holds it now, or undefined once it's no longer open. */
function openNow(predictionId: string): Prediction | undefined {
  return usePredictionStore
    .getState()
    .pending.find((o) => o.id === predictionId && o.status === 'pending');
}

/**
 * What a due-day reminder for `p` says: its words and the number when they
 * show (D87), else the day it was made and the number. The one place the body
 * is chosen: schedule() sets it and checks it again once iOS has the request,
 * and the launch reconcile keeps a reminder with the words only when it says
 * this.
 */
function reminderBodyFor(p: Prediction, words: boolean): string {
  return words
    ? reminderBody(p.title, p.confidence)
    : reminderBodyWithoutWords(p.created_at, p.confidence);
}

async function schedule(p: Prediction): Promise<void> {
  if (!deps || !deps.notifications || !permissionGranted || !notificationsEnabled)
    return;
  const fireDate = reminderTimeFor(p.due_date);
  if (Number.isNaN(fireDate.getTime())) {
    // Bad date string would throw at the OS layer — bail rather than crash.
    // eslint-disable-next-line no-console
    console.warn(
      `[notifications] skipping schedule for ${p.id}: invalid due_date`,
    );
    return;
  }
  // A due time already past would fire the moment it's scheduled, which is
  // what a launch-time backfill of overdue predictions would otherwise do.
  // They're on Home's "Ready to answer" list already.
  if (fireDate.getTime() <= Date.now()) return;
  const words = remindersShowWords();
  const body = reminderBodyFor(p, words);
  try {
    const id = await deps.notifications.scheduleNotificationAsync({
      content: {
        title: REMINDER_TITLE,
        // The words only when the person turned them on and the app lock is
        // off (D87): "Ship the beta · You said 70%". Otherwise the day
        // Resolve's "On Nov 6 you said 70%" names, and the number, so nothing
        // written shows on a lock screen.
        body,
        // fireAt lets the launch reconcile spot a reminder set for another
        // time (one from before D9 fired at noon) and set it again. `words`
        // tells it from one set when the rule said otherwise (D87), and
        // `answerable`, always false, from one an older build set with
        // Happened / Didn't (one from before D60 has neither, and showed
        // both), which it sets again in this form. Sign-out and the words
        // turned off take a delivered one with `words: true` off the lock
        // screen (mayShowWords).
        data: { predictionId: p.id, fireAt: fireDate.toISOString(), words, answerable: false },
        // No category, so no Happened / Didn't, with the words or without
        // (D79 stays): without them two made the same day at the same number
        // read alike, and a one-tap answer could land on the wrong one
        // (policy audit, step 176). A tap opens the question, words and all,
        // behind the app lock when it's on.
      },
      trigger: { type: 'date', date: fireDate },
    });
    // One check, now that iOS has it: is this still the reminder the
    // prediction gets, as the store and the settings are now? If anything
    // changed while it was being set, it goes, and is never recorded, so it
    // can't cancel the reminder that replaces it:
    // - answered or deleted, or reminders turned off (code review of 1.2.0's
    //   release gate): the change's cancel ran before this one had a map
    //   entry, so it found nothing to take back;
    // - the words rule moved (D87: the switch, or the app lock): it is in the
    //   old form, and the change's rescheduleAll sets the new one;
    // - what it says or when it fires moved: new words while the words show
    //   (final code review before build 24: a rewording that landed while
    //   rescheduleAll or catchUp looped over its snapshot, or two requests
    //   iOS finished out of order, left the old words on the lock screen
    //   until the next cold launch), a new due date, or a new reminder time.
    // Each of those starts a request of its own from the new state
    // (handleStoreUpdate for the words and the due date, rescheduleAll for
    // the time and the rule), so this one is never the only one. The body is
    // compared whole, so the number and the day it was made count too; they
    // never change under one id ("Use another number" makes a new one).
    // Whichever request matches the state when iOS returns it is recorded,
    // and replaces any recorded before it (below); with no await between this
    // read and that record, nothing can change in between.
    const now = openNow(p.id);
    if (
      !notificationsEnabled ||
      now === undefined ||
      words !== remindersShowWords() ||
      body !== reminderBodyFor(now, words) ||
      reminderTimeFor(now.due_date).getTime() !== fireDate.getTime()
    ) {
      await deps.notifications.cancelScheduledNotificationAsync(id).catch(() => {});
      return;
    }
    // Recorded at once, with no await since the check above, so an answer
    // or a delete from here on finds it and takes it back (code review of
    // 1.2.0's release gate, round 2: recorded after the await below, an
    // answer during that await left it set for a closed prediction).
    const earlier = scheduledByPredictionId.get(p.id);
    scheduledByPredictionId.set(p.id, id);
    // One set meanwhile for the same prediction would be left with iOS.
    if (earlier !== undefined && earlier !== id) {
      await deps.notifications.cancelScheduledNotificationAsync(earlier).catch(() => {});
    }
  } catch (e) {
    // Never let scheduling failures bubble — the store transaction has
    // already committed and the user's data is safe.
    // eslint-disable-next-line no-console
    console.warn('[notifications] schedule failed:', e);
  }
}

async function cancel(predictionId: string): Promise<void> {
  if (!deps || !deps.notifications) return;
  const id = scheduledByPredictionId.get(predictionId);
  if (!id) return;
  scheduledByPredictionId.delete(predictionId);
  try {
    await deps.notifications.cancelScheduledNotificationAsync(id);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] cancel failed:', e);
  }
}

/** A stored reminder's `words`: on unless false or 0 (set before D60, it showed them). */
function shownWords(stored: unknown): boolean {
  return stored !== false && stored !== 0;
}

/**
 * Whether a stored reminder carries Happened / Didn't. One set before step
 * 183 has no `answerable`: it had them if it showed its words.
 */
function shownAnswerable(data: Record<string, unknown> | null | undefined): boolean {
  const stored = data?.answerable;
  if (stored === undefined || stored === null) return shownWords(data?.words);
  return stored !== false && stored !== 0;
}

/**
 * Launch-time reconcile with the OS (roadmap step 37). Reminders scheduled in
 * an earlier session are adopted when their prediction is still open,
 * reminders are on, they fire when they should now (D9 moved reminders to the
 * evening, so a noon one from before is replaced), they show the words exactly
 * when `remindersShowWords` says so now (D87), and they carry no Happened /
 * Didn't (D79); every other reminder of ours is cancelled (resolved or deleted
 * elsewhere, a duplicate, the wrong time, the words shown or hidden against
 * the rule, the words from before a rewording, a form an older build set, or
 * reminders turned off). Then any open prediction without a reminder gets
 * one, in today's form. Requests without a predictionId (the weekly digest)
 * are left alone.
 *
 * Works from one snapshot of the open list, taken as it starts, and returns
 * it: activate() takes it as the baseline for the store's changes, so
 * whatever changed while this ran is applied as soon as it ends.
 */
async function reconcile(): Promise<Map<string, Prediction>> {
  const open = new Map(
    usePredictionStore.getState().pending.map((p) => [p.id, p] as const),
  );
  if (!deps || !deps.notifications) return open;
  const api = deps.notifications;
  const words = remindersShowWords();

  let existing: ScheduledRequest[] = [];
  try {
    existing = (await api.getAllScheduledNotificationsAsync?.()) ?? [];
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] could not read scheduled reminders:', e);
  }

  for (const request of existing) {
    const predictionId = request.content.data?.predictionId;
    if (typeof predictionId !== 'string') continue;
    // One this session set already (the switches can set some while this
    // runs) is the reminder on record, never a duplicate.
    if (scheduledByPredictionId.get(predictionId) === request.identifier) continue;
    const prediction = open.get(predictionId);
    const keep =
      notificationsEnabled &&
      prediction !== undefined &&
      !scheduledByPredictionId.has(predictionId) &&
      request.content.data?.fireAt === reminderTimeFor(prediction.due_date).toISOString() &&
      // With the words only when they're shown now (D87; one from before D60
      // has no `words`: it showed them), and never with Happened / Didn't
      // (D79). Read loosely: iOS may hand a stored boolean back as 1 or 0.
      shownWords(request.content.data?.words) === words &&
      !shownAnswerable(request.content.data) &&
      // With the words, the words it has now: the title can change while
      // nothing here watches (a pull before this ran, an edit while
      // notifications weren't allowed), and the reminder would show the old.
      (!words || request.content.body === reminderBodyFor(prediction, true));
    if (keep) {
      scheduledByPredictionId.set(predictionId, request.identifier);
      continue;
    }
    try {
      await api.cancelScheduledNotificationAsync(request.identifier);
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[notifications] cancel failed:', e);
    }
  }

  if (!notificationsEnabled) return open;
  for (const p of open.values()) {
    if (!scheduledByPredictionId.has(p.id)) await schedule(p);
  }
  return open;
}

/**
 * React to the user flipping the notifications toggle. Off → cancel every
 * reminder we've scheduled (the full kill-switch: nothing fires after the
 * user opts out). On → reschedule for everything currently pending, which
 * also (re)covers predictions that were pending before this ran.
 */
async function applyEnabled(enabled: boolean): Promise<void> {
  if (enabled === notificationsEnabled) return;
  notificationsEnabled = enabled;
  if (!deps || !deps.notifications || !permissionGranted) return;

  if (!enabled) {
    // Snapshot keys first — cancel() mutates scheduledByPredictionId.
    for (const predictionId of [...scheduledByPredictionId.keys()]) {
      void cancel(predictionId);
    }
    return;
  }

  for (const p of usePredictionStore.getState().pending) {
    if (!scheduledByPredictionId.has(p.id)) {
      void schedule(p);
    }
  }
}

/**
 * Move every reminder to the chosen time (roadmap D38), or set them all again
 * with or without the words (D87): cancel, then set again. One run at a time:
 * two quick changes ran two at once, and the loser's requests were left with
 * iOS, never cancelled (code review, step 176).
 */
let rescheduling: Promise<void> = Promise.resolve();
function rescheduleAll(): Promise<void> {
  rescheduling = rescheduling.then(async () => {
    if (!deps || !deps.notifications || !permissionGranted || !notificationsEnabled) return;
    for (const predictionId of [...scheduledByPredictionId.keys()]) {
      await cancel(predictionId);
    }
    for (const p of usePredictionStore.getState().pending) await schedule(p);
  });
  return rescheduling;
}

/**
 * Permission granted again while the scheduler is already running: allowed
 * in iOS Settings, withdrawn and allowed again in one session (code review
 * of 1.2.0's release gate, round 2). iOS refused every request while
 * notifications weren't allowed, so a prediction logged then, or one whose
 * due date (or, with the words, title) changed then, or every one when the
 * time or the words switch changed then, has none. Each open prediction with
 * no reminder on record gets one, as when the switch goes back on
 * (applyEnabled). A record iOS no longer holds is dropped first, so it is set
 * too, whether or not iOS kept what was set before. Waits for activate()'s
 * setup and runs in turn with rescheduleAll; with nothing missing it sets
 * nothing.
 */
function catchUp(): Promise<void> {
  rescheduling = rescheduling
    .then(() => activation)
    .catch(() => {})
    .then(async () => {
      if (!deps || !deps.notifications || !permissionGranted || !notificationsEnabled) return;
      const api = deps.notifications;
      if (api.getAllScheduledNotificationsAsync) {
        // Only records made before the read can be judged by it.
        const before = new Map(scheduledByPredictionId);
        let held: Set<string> | null = null;
        try {
          held = new Set((await api.getAllScheduledNotificationsAsync()).map((r) => r.identifier));
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('[notifications] could not read scheduled reminders:', e);
        }
        if (held) {
          for (const [predictionId, identifier] of before) {
            if (!held.has(identifier) && scheduledByPredictionId.get(predictionId) === identifier) {
              scheduledByPredictionId.delete(predictionId);
            }
          }
        }
      }
      for (const p of usePredictionStore.getState().pending) {
        if (!scheduledByPredictionId.has(p.id)) await schedule(p);
      }
    });
  return rescheduling;
}

function handleStoreUpdate(pending: Prediction[]): void {
  const nextById = new Map(pending.map((p) => [p.id, p] as const));

  // Cancel: any id present in the previous snapshot but missing from the new
  // one (or whose entry differs — though predictionStore.pending only ever
  // holds pending rows, so "differs" reduces to "still there"). Anything
  // gone has either been resolved or deleted.
  for (const prevId of lastPendingById.keys()) {
    if (!nextById.has(prevId)) {
      // Fire-and-forget; module-level Map already updated synchronously.
      void cancel(prevId);
    }
  }

  // Reschedule: an open prediction whose due date was edited (roadmap D25),
  // since the reminder fires on the due day; or whose title changed while
  // reminders show the words (D87), since its body quotes them, so a
  // scheduled reminder never carries old words. With the words off the body
  // doesn't quote the title, and new words alone leave it be (a rewording
  // that moves the due date is a due-date change). An edit and a pull that
  // brings another phone's edit both land here. cancel() drops the map entry
  // at once, so schedule() below doesn't see a stale one.
  const words = remindersShowWords();
  for (const [id, p] of nextById) {
    const prev = lastPendingById.get(id);
    if (prev && (prev.due_date !== p.due_date || (words && prev.title !== p.title))) {
      void cancel(id);
      void schedule(p);
    }
  }

  // Schedule: any new id we haven't already scheduled. The
  // scheduledByPredictionId check protects against duplicate scheduling
  // when, e.g., loadPending() runs again on a no-op refresh.
  for (const [id, p] of nextById) {
    if (!scheduledByPredictionId.has(id) && !lastPendingById.has(id)) {
      void schedule(p);
    }
  }

  lastPendingById = nextById;
}

/**
 * Where a tapped notification leads: a reminder to its prediction's Resolve
 * screen, the practice reminder (roadmap step 89) to today's practice, a
 * digest that announces the week (1.3.0 B2, `recap`) to the Share sheet on
 * "This week", and anything else (a plain digest, an older build's digest,
 * the trial reminder) nowhere past opening the app. The Share sheet picks the
 * window, the announced week while Today's "Your week" row shows and the last
 * seven days otherwise, so a late tap needs nothing here (round 3 ruling 5).
 * With the app lock on, the sheet opens behind the lock, as Resolve does.
 */
function pathFor(data: Record<string, unknown> | undefined): string | null {
  const predictionId = predictionIdOf(data);
  if (predictionId) return `/resolve/${predictionId}`;
  if (data?.kind === 'practice') return '/practice';
  if (isWeekRecapDigest(data)) return WEEK_RECAP_PATH;
  return null;
}

function predictionIdOf(data: Record<string, unknown> | undefined): string | null {
  const predictionId = data?.predictionId;
  return typeof predictionId === 'string' && predictionId.length > 0 ? predictionId : null;
}

/** Happened / Didn't, or null for a body tap and for any other action. */
function answerSlug(actionIdentifier: string | undefined): 'happened' | 'didnt' | null {
  if (actionIdentifier === REMINDER_ACTION_HAPPENED) return 'happened';
  if (actionIdentifier === REMINDER_ACTION_DIDNT) return 'didnt';
  return null;
}

/**
 * Record a reminder's Happened / Didn't through the store, so the write and
 * the stats recompute stay in one transaction behind `status = 'pending'`.
 * A second delivery for the same prediction waits and does not write.
 * Failures are logged and reported as 'failed'; they never throw.
 */
async function recordReminderAnswer(
  predictionId: string,
  outcome: 'resolved_yes' | 'resolved_no',
  shown: ReminderShown = {},
): Promise<ActionResult | 'folded'> {
  const running = actionInFlight.get(predictionId);
  if (running) {
    await running;
    return 'folded';
  }
  let settle!: (result: ActionResult) => void;
  const done = new Promise<ActionResult>((resolve) => {
    settle = resolve;
  });
  // Set before any await so a second tap can't slip a second write in.
  actionInFlight.set(predictionId, done);
  try {
    const result = await writeReminderAnswer(predictionId, outcome, shown);
    settle(result);
    return result;
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] resolve from reminder failed:', e);
    settle('failed');
    return 'failed';
  } finally {
    if (actionInFlight.get(predictionId) === done) actionInFlight.delete(predictionId);
  }
}

/** What a delivered reminder showed: the time it was set for. */
interface ReminderShown {
  /** `data.fireAt`: the reminder time it was scheduled for. */
  fireAt?: string;
}

/**
 * Whether a reminder's Happened / Didn't would answer something other than
 * what it showed, or answer it unwarned (record audit 2026-11-10): an answer
 * now would be same-day (D41; Resolve says so before Yes and No), or the
 * prediction moved to another date or reminder time since the reminder was
 * set. A rescheduled reminder is cancelled only while it hasn't fired, so a
 * delivered one can outlive the edit. New words after it arrived are covered
 * too: a rewording moves a due date of today to tomorrow at the earliest
 * (D45), so `fireAt` no longer matches. (Not the delivery time: iOS reports
 * it in seconds, not milliseconds, record audit round 2.)
 */
function staleReminder(before: Prediction, shown: ReminderShown): boolean {
  if (answerNowIsSameDay(before)) return true;
  return (
    shown.fireAt !== undefined &&
    shown.fireAt !== reminderTimeFor(before.due_date).toISOString()
  );
}

async function writeReminderAnswer(
  predictionId: string,
  outcome: 'resolved_yes' | 'resolved_no',
  shown: ReminderShown = {},
): Promise<ActionResult> {
  try {
    const before = await usePredictionStore.getState().getById(predictionId);
    if (!before) return 'missing';
    if (before.status !== 'pending') return 'unchanged';
    // Opens Resolve on the question instead, with the current words and, for
    // a same-day answer, the note that says it isn't scored.
    if (staleReminder(before, shown)) return 'stale';
    // A milestone or checkpoint left from an earlier answer belongs to that
    // answer. Clear both so this one celebrates only what it crossed, the
    // same order as answering on the Resolve screen. A log's checkpoint
    // stays: it waits for Today, which shows it (step 194), as Resolve keeps it.
    useStatsStore.getState().clearMilestone();
    const leftover = usePredictionStore.getState();
    if (leftover.streakCheckpointFrom === 'answer') leftover.clearStreakCheckpoint();
    // For Resolve's "Your rating moved from…" line, which opens after this.
    useStatsStore.getState().noteRatingBefore(predictionId);
    await usePredictionStore.getState().resolve(predictionId, outcome);
    // The answer is saved by now (resolve throws when the write fails). The
    // read below only tells this write from a lost race, which the SQL guard
    // (`AND status = 'pending'`) makes a no-op. A read that throws can't tell,
    // and must not report a saved answer as failed (security review,
    // 2026-11-18): Resolve would open without the answer just recorded, and a
    // retry of the response would not know it had landed. It reports what
    // the write did. Resolve shows the answered state only when the stored
    // answer is this one (ResolvePrompt reads the row again), so a lost race
    // still shows what was stored.
    let after: Prediction | null;
    try {
      after = await usePredictionStore.getState().getById(predictionId);
    } catch (readError) {
      // eslint-disable-next-line no-console
      console.warn(
        '[notifications] answer saved; reading it back failed:',
        readError instanceof Error ? readError.message : 'unknown error',
      );
      return 'recorded';
    }
    // Only the write that landed opens the resolved state.
    if (after?.status !== outcome) return 'unchanged';
    return 'recorded';
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] resolve from reminder failed:', e);
    return 'failed';
  }
}

/**
 * Deep-link from a notification response (pathFor). Shared by the runtime
 * tap listener and the cold-start launch path. A missing/invalid id is
 * ignored; navigating to an already-resolved or deleted prediction degrades
 * gracefully (ResolvePrompt shows a fallback). Responses are deduped on
 * identifier so the launching tap routes exactly once even if it reaches us
 * through both paths. The identifier is only recorded after a successful
 * push, so a push that fails (e.g. navigator not yet mounted) can still be
 * retried by the other path.
 */
function routeToResolve(request: {
  identifier: string;
  content: { data?: Record<string, unknown> };
}): void {
  const key = responseKey(request);
  if (routedResponseIdentifiers.has(key)) return;
  const path = pathFor(request.content.data);
  if (!path) return;
  try {
    deps?.navigator.push(path);
    routedResponseIdentifiers.add(key);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] navigation failed:', e);
  }
}

/**
 * Body tap: open Resolve on the question, as before. Happened / Didn't:
 * record that answer once, then open Resolve already on the acknowledgement
 * (`?answer=happened` or `didnt`). Anything else with a prediction id (an
 * unknown action, a deleted prediction, a second tap) still opens Resolve
 * and does not throw. The claim is taken before the first await so the
 * listener and the cold-start read can't both record.
 */
async function handleResponse(response: NotificationResponseEvent): Promise<void> {
  const request = response.notification.request;
  const key = responseKey(request);
  if (routedResponseIdentifiers.has(key)) return;

  const slug = answerSlug(response.actionIdentifier);
  const predictionId = predictionIdOf(request.content.data);
  // With the app lock on, Happened / Didn't on a reminder delivered before
  // the lock was turned on opens the question, behind the lock, and records
  // nothing (D64).
  if (!slug || !predictionId || appLockOn()) {
    routeToResolve(request);
    return;
  }

  routedResponseIdentifiers.add(key);
  try {
    let show = recordedAnswers.get(key) ?? null;
    if (!show) {
      const outcome = slug === 'happened' ? 'resolved_yes' : 'resolved_no';
      const data = request.content.data;
      const result = await recordReminderAnswer(predictionId, outcome, {
        fireAt: typeof data?.fireAt === 'string' ? data.fireAt : undefined,
      });
      // The other delivery is the one that opens the screen.
      if (result === 'folded') return;
      if (result === 'recorded') {
        recordedAnswers.set(key, slug);
        show = slug;
      }
    }
    const path = show
      ? `/resolve/${predictionId}?answer=${show}`
      : `/resolve/${predictionId}`;
    deps?.navigator.push(path);
  } catch (e) {
    // The answer, if it landed, is remembered in recordedAnswers, so the
    // retry opens the resolved state and does not write again.
    routedResponseIdentifiers.delete(key);
    // eslint-disable-next-line no-console
    console.warn('[notifications] action navigation failed:', e);
  }
}

function installTapHandler(): void {
  if (!deps || !deps.notifications) return;
  listenerSub = deps.notifications.addNotificationResponseReceivedListener((event) =>
    handleResponse(event),
  );
}

/**
 * Cold start: when a reminder tap launches the app from a killed state, the
 * runtime listener is installed too late to reliably see it, so we read the
 * launching response explicitly and route from it. The action identifier is
 * read here as well as from the listener; a cold-start Happened / Didn't is
 * lost if only the listener is consulted.
 *
 * This is intentionally NOT called from initNotifications(): init is fired
 * before the root navigator mounts, and an early router.push throws ("navigate
 * before mounting the Root Layout"). The root layout calls this only once the
 * navigator is ready, which gives the push a mounted target. Dedup on
 * request.identifier keeps this from double-navigating with the tap listener.
 */
export async function routeFromLaunchNotification(): Promise<void> {
  if (!deps || !deps.notifications) return;
  try {
    const last = await deps.notifications.getLastNotificationResponseAsync();
    if (last) await handleResponse(last);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] cold-start deep link failed:', e);
  }
}

/**
 * Registers the reminder category: the hidden-preview placeholder, and
 * Happened / Didn't (roadmap D8). No reminder this build sets uses it
 * (2026-11-25: no buttons); it stays registered for the reminders an older
 * build delivered with it, which keep their buttons until they're cleared,
 * and whose answers handleResponse still records under the same rules.
 * Best-effort: a failure leaves those reminders opening Resolve from a tap.
 */
async function registerCategory(): Promise<void> {
  try {
    await deps?.notifications?.setNotificationCategoryAsync?.(
      REMINDER_CATEGORY,
      REMINDER_ACTIONS,
      { previewPlaceholder: REMINDER_PLACEHOLDER },
    );
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] category registration failed:', e);
  }
}

/**
 * Bootstraps notifications: requests permission, installs the tap handler,
 * and subscribes to predictionStore. Idempotent — safe to call more than
 * once. On web it logs once and returns.
 */
export async function initNotifications(): Promise<void> {
  if (initialized) return;
  initialized = true;

  if (!deps) {
    deps = {
      notifications: defaultNotificationsApi(),
      navigator: defaultNavigator(),
    };
  }

  if (!deps.notifications) {
    // eslint-disable-next-line no-console
    console.debug('[notifications] not supported on web; no-op mode');
    return;
  }

  // The words gone from reminders (D87: the switch turned off, or the app
  // lock turned on while it's on), or the app lock switched on at all:
  // reminders already delivered that show a prediction's words leave the lock
  // screen and Notification Center too, this build's and an older build's,
  // or the change would cover only the ones still to come (security review,
  // 2026-11-18). Not the other way: words turned on take nothing away. Runs
  // whether or not notifications are allowed, since what was delivered before
  // permission was withdrawn can still be showing. The same subscription starts
  // reminders when permission arrives while the app runs (below).
  //
  // The app lock switched on also takes off a delivered digest that announces
  // the week (1.3.0 B2; the policy audit, 2026-12-10): it may show how many of
  // the week's calls happened, which the lock keeps off the lock screen from
  // then on (digest.ts plans the next one with "Your week is ready." instead).
  privacyUnsub = useSettingsStore.subscribe((state, prev) => {
    const lockOn = !prev.appLock && state.appLock;
    const wordsGone = remindersShowWords(prev) && !remindersShowWords(state);
    if (lockOn) void dismissDeliveredForLock();
    else if (wordsGone) void dismissDelivered(mayShowWords);
    // Permission granted while the app runs: the person allowed notifications
    // in iOS Settings, which the Notifications switch sends them to once iOS
    // has said no (the owner's note #54), and came back, where
    // permissionState.ts reads it again. Start exactly as a launch with
    // permission does (code review of 1.2.0's release gate: until then nothing
    // was scheduled before the next cold launch, while the switch turned on by
    // itself). activate() runs once, so the in-context ask, which starts it
    // itself and then reads the answer back, sets nothing twice. Already
    // running (withdrawn and allowed again in one session, or the launch's
    // own read landing): catch up on what iOS refused meanwhile (round 2).
    if (state.notificationPermission === 'granted' && prev.notificationPermission !== 'granted') {
      const start = active ? catchUp() : activate();
      start.catch((e: unknown) => {
        // eslint-disable-next-line no-console
        console.warn('[notifications] start after permission failed:', e);
      });
    }
  });

  // Foreground display behavior. Safe to call before permission check.
  deps.notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // Check, don't ask (roadmap step 38). Someone who already allowed
  // notifications sees no change; everyone else is asked in context.
  let granted = false;
  try {
    ({ granted } = await deps.notifications.getPermissionsAsync());
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] could not read permission:', e);
  }
  if (!granted) return;
  await activate();
}

/**
 * Take the app's delivered notifications off the lock screen and Notification
 * Center. For Erase and account deletion: the scheduler cancels what is still
 * to come when the open list empties, but a reminder already delivered stayed,
 * with the prediction's words on it when the words were on (an older build's
 * "Show the words in reminders", or D87's switch) (code review of step 182).
 *
 * Everything goes but a trial-ending notice (`kind: 'trial'`, D16): the Apple
 * subscription outlives Erase and account deletion, so the word that a free
 * month is about to renew must stay. Never throws: neither wipe may fail or
 * stop for it.
 */
export async function dismissDeliveredNotifications(): Promise<void> {
  await dismissDelivered((data) => data?.kind !== 'trial');
}

/** The kinds of notification that never carry a prediction's words. */
const KINDS_WITHOUT_WORDS: ReadonlySet<unknown> = new Set(['digest', 'practice', 'trial']);

/**
 * Whether a delivered notification may show a prediction's words: a due-day
 * reminder (it carries `predictionId`) unless its `words` says false (one from
 * before D60 has no `words`, and showed them; this build sets `words: true`
 * only while `remindersShowWords` holds, D87), and anything with no data to
 * tell by. The digest shows a count, an older build's practice reminder that
 * day's question and the trial notice a date: none of them the person's words.
 */
function mayShowWords(data: Record<string, unknown> | null | undefined): boolean {
  if (!data) return true;
  if (KINDS_WITHOUT_WORDS.has(data.kind)) return false;
  if (typeof data.predictionId === 'string') return shownWords(data.words);
  return true;
}

/**
 * What leaving an account and the app lock switched on take off the lock
 * screen and Notification Center: a delivered reminder that may show a
 * prediction's words (`mayShowWords`), and a delivered digest that announces
 * the week (`recap`, 1.3.0 B2), which may show the week's outcome counts. A
 * plain digest (the open count) and the trial notice stay.
 */
function wordsOrWeekRecap(data: Record<string, unknown> | null | undefined): boolean {
  return mayShowWords(data) || isWeekRecapDigest(data);
}

/**
 * For leaving an account (authStore: sign-out, an expired session, another
 * account): the delivered reminders that may show a prediction's words (this
 * build's while the words were on, D87, and an older build's; security
 * review, 2026-11-18), and since 1.3.0 a delivered digest that announces the
 * week (the policy audit, 2026-12-12): the account's data leaves the phone,
 * and so do its words and its week's outcome counts on the lock screen. The
 * pending digests are planned again from the next account's data by
 * digest.ts's watcher. The name is older than the digest; the words switch
 * turned off takes the words alone. Never throws.
 */
export async function dismissDeliveredReminderWords(): Promise<void> {
  await dismissDelivered(wordsOrWeekRecap);
}

/**
 * For the app lock switched on: the same as leaving an account
 * (`wordsOrWeekRecap`). Never throws.
 */
export async function dismissDeliveredForLock(): Promise<void> {
  await dismissDelivered(wordsOrWeekRecap);
}

/** Dismiss every delivered notification `shouldGo` picks. Never throws. */
async function dismissDelivered(
  shouldGo: (data: Record<string, unknown> | null | undefined) => boolean,
): Promise<void> {
  const api = deps?.notifications;
  if (!api?.getPresentedNotificationsAsync || !api.dismissNotificationAsync) return;
  let presented: Awaited<ReturnType<typeof api.getPresentedNotificationsAsync>>;
  try {
    presented = await api.getPresentedNotificationsAsync();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] could not read delivered reminders:', e);
    return;
  }
  for (const delivered of presented) {
    if (!shouldGo(delivered.content.data)) continue;
    try {
      await api.dismissNotificationAsync(delivered.identifier);
    } catch (e) {
      // One that won't go doesn't keep the rest on the lock screen.
      // eslint-disable-next-line no-console
      console.warn('[notifications] could not clear a delivered reminder:', e);
    }
  }
}

/**
 * Notification permission as the UI needs it, without asking. 'unsupported'
 * on web, where there are no local notifications.
 */
export async function reminderPermission(): Promise<ReminderPermission> {
  if (!deps) {
    deps = { notifications: defaultNotificationsApi(), navigator: defaultNavigator() };
  }
  if (!deps.notifications) return 'unsupported';
  try {
    const res = await deps.notifications.getPermissionsAsync();
    if (res.granted) return 'granted';
    if (res.status === 'undetermined' || res.canAskAgain !== false) return 'undetermined';
    return 'denied';
  } catch {
    return 'unsupported';
  }
}

/**
 * Show the system alert, in context (roadmap step 38: after the user taps
 * "Turn on reminders"). On a yes, reminders start for every open prediction.
 */
export async function requestReminderPermission(): Promise<ReminderPermission> {
  if (!deps) {
    deps = { notifications: defaultNotificationsApi(), navigator: defaultNavigator() };
  }
  if (!deps.notifications) return 'unsupported';
  try {
    const { granted } = await deps.notifications.requestPermissionsAsync();
    if (!granted) return 'denied';
    await activate();
    return 'granted';
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[notifications] permission request failed:', e);
    return await reminderPermission();
  }
}

/**
 * Everything that needs permission: the tap handler, the hidden-preview
 * category, the settings and store subscriptions, and the launch-time
 * reconcile. Runs once, whether permission was already granted at launch,
 * granted later from the in-context prompt, or granted in iOS Settings while
 * the app ran (the settings subscription in initNotifications).
 *
 * Permission withdrawn in iOS Settings while the app runs leaves it active,
 * and nothing throws: every call is wrapped. iOS refuses a new request while
 * notifications aren't allowed (code review of 1.2.0's release gate, round
 * 2), so one for a prediction logged or moved meanwhile fails, and a failure
 * is never recorded as set. Allowed again in the same session, catchUp()
 * sets every open prediction that has no reminder on record. What the app
 * promises follows the stored permission meanwhile: the Notifications switch
 * shows off with its "Open Settings" line, and the screens that promise one
 * (the paywall's timeline, a prediction's details) read
 * `notificationPermission === 'granted'`.
 */
async function activate(): Promise<void> {
  if (active || !deps || !deps.notifications) return;
  active = true;
  permissionGranted = true;
  activation = runActivation();
  return activation;
}

/**
 * activate()'s setup, kept as a promise so that a catch-up waits for it: a
 * grant read into the store at launch while it runs (permissionState's first
 * read lands about then) would otherwise set reminders before the reconcile
 * had adopted the ones iOS already holds, and before the switches were read.
 */
let activation: Promise<void> = Promise.resolve();

async function runActivation(): Promise<void> {
  if (!deps || !deps.notifications) return;
  installTapHandler();
  await registerCategory();

  // Seed the toggle state and react to future flips. Off cancels everything;
  // on reschedules from pending.
  // Due-day reminders need both switches (roadmap D31).
  const remindersOn = (s: { notificationsEnabled: boolean; remindersEnabled: boolean }) =>
    s.notificationsEnabled && s.remindersEnabled;
  notificationsEnabled = remindersOn(useSettingsStore.getState());
  settingsUnsub = useSettingsStore.subscribe((state, prev) => {
    const next = remindersOn(state);
    if (next !== remindersOn(prev)) {
      void applyEnabled(next);
      return;
    }
    // A new time (roadmap D38): every reminder moves to it. The words shown
    // or not (D87): every reminder is set again in the new form. That is the
    // rule's answer changing, through the switch or the app lock (the lock
    // matters only while the switch is on: none carries Happened / Didn't,
    // D79), whether the person moved it or a late settings read did
    // (settingsStore's retryLoad, a slow hydrate). One run either way.
    if (
      next &&
      (state.dueReminderTime !== prev.dueReminderTime ||
        remindersShowWords(state) !== remindersShowWords(prev))
    ) {
      void rescheduleAll();
    }
  });

  // Match the OS to the store before watching for changes. The baseline for
  // the diff is the snapshot the reconcile worked from, not the list as it
  // ends, and the diff runs once right away: a prediction answered or deleted
  // while it ran loses the reminder it set, one logged meanwhile gets one,
  // and one whose due date (or, with the words, title) changed meanwhile is
  // set again (code review of 1.2.0's release gate, round 2; with activate()
  // now reachable mid-session, an answer during it is likelier).
  lastPendingById = await reconcile();

  storeUnsub = usePredictionStore.subscribe((state, prev) => {
    if (state.pending === prev.pending) return; // referential equality fast-path
    handleStoreUpdate(state.pending);
  });
  handleStoreUpdate(usePredictionStore.getState().pending);

  // The cold-start deep link (the tap that launched the app) is handled
  // separately by routeFromLaunchNotification(), which the root layout calls
  // once the navigator has mounted. Doing it here would race that mount.
}
