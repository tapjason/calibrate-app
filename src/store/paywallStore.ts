// Paywall store (L4). Owns the purchase flow's state and is the one place
// that orchestrates billing.
//
// Layer note: like authStore → @/supabase and coachStore → @/ai/coach, this
// store calls an L5 service and holds none of its logic. The split matters
// here specifically: entitlementStore must stay a dumb, always-safe mirror of
// "is this user Plus?", so the SDK calls, the plan list, and the in-flight
// purchase state live in this store instead, and the only thing that crosses
// over is a finished Entitlement pushed through setEntitlement().
//
// Nothing in the app blocks on this store. The core loop and every shareable
// artifact are free (CLAUDE.md), so a paywall that can't load its plans
// degrades to a screen that says so — never to a broken app.

import { create } from 'zustand';

import { track } from '@/analytics/track';

import {
  fetchEntitlement,
  fetchPlans,
  isBillingAvailable,
  openManageSubscriptions,
  purchasePlan,
  restorePurchases,
  type PlusPlan,
  type RestoreResult,
} from '@/billing/revenuecat';
import { refreshTrialReminder } from '@/notifications/trialReminder';

import { useEntitlementStore } from './entitlementStore';

/** What the paywall should tell the user after an action. */
export type PaywallNotice =
  | null
  | 'purchased'
  /** Charged, but the account on the phone changed while it finished (review round 1, item 1). */
  | 'purchased_elsewhere'
  | 'restored'
  | 'nothing_to_restore'
  | 'unavailable'
  /**
   * A purchase didn't go through, and certainly nothing was charged: the store
   * refused it before payment or never saw it (src/billing decides). Only a
   * purchase sets it.
   */
  | 'failed'
  /**
   * A purchase didn't go through, and the store may have taken payment (a
   * network drop or a store problem after the sheet was confirmed, an unknown
   * error). Never worded as "nothing was charged".
   */
  | 'failed_maybe_charged'
  /**
   * A restore didn't go through (offline, a store error, no answer for this
   * account). Its words make no claim about money: it often comes right after
   * `failed_maybe_charged`, where "Nothing was charged." would read as said of
   * the purchase (1.2.1 release gate).
   */
  | 'restore_failed';

interface PaywallState {
  /** Purchasable plans, annual first. Empty until loadPlans() succeeds. */
  plans: PlusPlan[];
  /** True while offerings are being fetched. */
  loadingPlans: boolean;
  /** packageId of the purchase in flight, or null. Disables the buttons. */
  purchasing: string | null;
  /** True while a restore is in flight. */
  restoring: boolean;
  /**
   * Outcome of the last action, for the screen to render. A user cancelling
   * the store sheet clears it — backing out is not an error and must not
   * leave a message on screen.
   */
  notice: PaywallNotice;
  /** False when the build has no billing SDK or no API key configured. */
  available: boolean;

  /**
   * Ask the store for the plans. On opening the paywall, and again from its
   * Try again button (1.1.1). Never rejects; never touches the entitlement.
   */
  loadPlans: () => Promise<void>;
  /** Buy a plan. Returns true when the user is Plus afterwards. */
  purchase: (packageId: string) => Promise<boolean>;
  /** Restore prior purchases. Returns true when the user is Plus afterwards. */
  restore: () => Promise<boolean>;
  /**
   * Open where the subscription is managed: Apple's sheet in the app, or
   * Apple's page when billing can't show it (1.2.0's Plus page). Never
   * rejects; touches no state and no entitlement.
   */
  manageSubscription: () => Promise<void>;
  /**
   * Ask RevenueCat what this user owns and push it into entitlementStore.
   * Called at startup and after sign-in — it is what catches a subscription
   * that lapsed, was refunded, or was bought on another device.
   */
  refreshEntitlement: () => Promise<void>;
  clearNotice: () => void;
  reset: () => void;
}

/**
 * The notice for a restore that restored nothing. A failed one gets its own
 * words (`restore_failed`), never `failed`'s, which say nothing was charged.
 * Exhaustive: a result billing adds without a notice here fails to compile.
 */
const RESTORE_NOTICE: Record<Exclude<RestoreResult['status'], 'restored'>, PaywallNotice> = {
  nothing_to_restore: 'nothing_to_restore',
  unavailable: 'unavailable',
  failed: 'restore_failed',
};

const INITIAL = {
  plans: [] as PlusPlan[],
  loadingPlans: false,
  purchasing: null as string | null,
  restoring: false,
  notice: null as PaywallNotice,
  available: true,
};

export const usePaywallStore = create<PaywallState>((set) => ({
  ...INITIAL,

  loadPlans: async () => {
    set({ loadingPlans: true });
    const available = isBillingAvailable();
    if (!available) {
      // Expo Go, web, or a build with no API key. Calling into the SDK from
      // here would just log the same warning again.
      set({ ...INITIAL, available: false });
      return;
    }
    let plans: PlusPlan[] = [];
    try {
      plans = await fetchPlans(); // never throws; [] on any failure
    } catch (e) {
      // Belt and braces: were it to throw, the load would never end, and the
      // paywall would spin on with no Try again (1.1.1). Nothing reads as Plus.
      // eslint-disable-next-line no-console
      console.warn('[paywall] plans failed:', e);
    }
    // No notice on an empty offering. `notice` reports the outcome of
    // something the user *did*; the screen renders its own unavailable line
    // from an empty plan list, and setting both stacked the same sentence
    // twice.
    set({ plans, loadingPlans: false, available: true });
  },

  purchase: async (packageId) => {
    set({ purchasing: packageId, notice: null });
    const result = await purchasePlan(packageId);

    if (result.status === 'purchased') {
      // Push the entitlement before clearing the in-flight flag so the screen
      // never repaints as "free, idle" for a frame between the two.
      await useEntitlementStore.getState().setEntitlement(result.entitlement);
      set({ purchasing: null, notice: 'purchased' });
      // A trial just started: schedule its reminder (roadmap D16).
      void refreshTrialReminder();
      // Booleans rather than a plan string: the event catalogue has no open
      // string type, by design (src/analytics/events.ts).
      void track('purchase_completed', {
        plan_annual: result.entitlement.source === 'annual',
        plan_monthly: result.entitlement.source === 'monthly',
        plan_lifetime: result.entitlement.source === 'lifetime',
        trial: result.entitlement.source === 'trial',
      });
      return true;
    }

    if (result.status === 'purchased_elsewhere') {
      // Apple charged, but the purchase went to the account that was signed
      // in when it started (the one on the phone changed while it finished).
      // Nothing is written: no entitlement on this identity, so no trial
      // reminder either (`refreshTrialReminder` isn't called). Not a backed-out
      // purchase, so not `purchase_abandoned`, and the event catalogue is
      // closed: nothing is counted for it.
      set({ purchasing: null, notice: 'purchased_elsewhere' });
      return false;
    }

    // 'cancelled' leaves no notice: the user chose to back out.
    set({
      purchasing: null,
      notice: result.status === 'cancelled' ? null : result.status,
    });
    if (result.status === 'cancelled') void track('purchase_abandoned');
    return false;
  },

  restore: async () => {
    set({ restoring: true, notice: null });
    const result = await restorePurchases();

    if (result.status === 'restored') {
      await useEntitlementStore.getState().setEntitlement(result.entitlement);
      set({ restoring: false, notice: 'restored' });
      return true;
    }

    set({ restoring: false, notice: RESTORE_NOTICE[result.status] });
    return false;
  },

  manageSubscription: async () => {
    await openManageSubscriptions(); // never throws
  },

  refreshEntitlement: async () => {
    if (!isBillingAvailable()) {
      // No SDK to ask. Leave the local mirror alone rather than downgrading —
      // entitlementStore.hydrate() already expires a stale one on its own, and
      // an Expo Go session must not wipe a real subscriber's mirror.
      set({ available: false });
      return;
    }
    // null means "couldn't find out", not "free" — see fetchEntitlement. Only
    // an actual answer overwrites the mirror; a refund or a lapse comes back
    // as a real free entitlement and does downgrade it.
    const entitlement = await fetchEntitlement();
    if (!entitlement) return;
    await useEntitlementStore.getState().setEntitlement(entitlement);
    // A trial cancelled in iOS Settings, or one that ended, shows up here:
    // keep the reminder before it renews in step (roadmap D16).
    void refreshTrialReminder();
  },

  clearNotice: () => set({ notice: null }),

  reset: () => set({ ...INITIAL }),
}));
