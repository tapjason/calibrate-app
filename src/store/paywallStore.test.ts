import { Linking } from 'react-native';

import {
  PRODUCT_IDS,
  __setBillingDepsForTests,
  configureBilling,
  isCancelledError,
  type BillingDeps,
  type RcCustomerInfo,
  type RcOfferings,
} from '@/billing/revenuecat';
import * as revenuecat from '@/billing/revenuecat';
import { setDbForTests } from '@/db/client';
import { getEntitlement } from '@/db/entitlements';
import { createTestDb } from '@/db/testing';
import { FREE_ENTITLEMENT } from '@/types';

import { useEntitlementStore } from './entitlementStore';
import { usePaywallStore } from './paywallStore';

const PLUS_INFO: RcCustomerInfo = {
  entitlements: {
    active: {
      plus: {
        identifier: 'plus',
        isActive: true,
        productIdentifier: PRODUCT_IDS.annual,
        expirationDate: '2099-01-01T00:00:00.000Z',
        periodType: 'NORMAL',
      },
    },
  },
};

const NO_PLUS_INFO: RcCustomerInfo = { entitlements: { active: {} } };

const OFFERINGS: RcOfferings = {
  current: {
    availablePackages: [
      {
        identifier: 'pkg_annual',
        product: { identifier: PRODUCT_IDS.annual, priceString: '$29.99' },
      },
      {
        identifier: 'pkg_monthly',
        product: { identifier: PRODUCT_IDS.monthly, priceString: '$4.99' },
      },
    ],
  },
};

function fakeDeps(overrides: Partial<BillingDeps> = {}): BillingDeps {
  return {
    configure: jest.fn(async () => {}),
    logIn: jest.fn(async () => {}),
    logOut: jest.fn(async () => {}),
    getOfferings: jest.fn(async () => OFFERINGS),
    getCustomerInfo: jest.fn(async () => PLUS_INFO),
    purchasePackage: jest.fn(async () => PLUS_INFO),
    restorePurchases: jest.fn(async () => PLUS_INFO),
    // The real check, as the real SDK seam hands it on.
    isCancelledError,
    ...overrides,
  };
}

const KEY_VAR = 'EXPO_PUBLIC_REVENUECAT_IOS_KEY';

beforeEach(async () => {
  setDbForTests(await createTestDb());
  process.env[KEY_VAR] = 'test_key';
  __setBillingDepsForTests(fakeDeps());
  usePaywallStore.getState().reset();
  useEntitlementStore.setState({
    entitlement: FREE_ENTITLEMENT,
    isPlus: false,
    hydrated: true,
  });
});

afterEach(() => {
  setDbForTests(null);
  delete process.env[KEY_VAR];
  __setBillingDepsForTests(null);
  jest.restoreAllMocks();
});

describe('loadPlans', () => {
  it('loads the offering, annual first', async () => {
    await usePaywallStore.getState().loadPlans();
    const s = usePaywallStore.getState();
    expect(s.plans.map((p) => p.plan)).toEqual(['annual', 'monthly']);
    expect(s.loadingPlans).toBe(false);
    expect(s.notice).toBeNull();
    expect(s.available).toBe(true);
  });

  it('reports unavailable — not an error — when billing is not configured', async () => {
    delete process.env[KEY_VAR];
    await usePaywallStore.getState().loadPlans();
    const s = usePaywallStore.getState();
    expect(s.available).toBe(false);
    expect(s.plans).toEqual([]);
    expect(s.loadingPlans).toBe(false);
  });

  it('ends with no plans when the offering comes back empty', async () => {
    __setBillingDepsForTests(
      fakeDeps({ getOfferings: jest.fn(async () => ({ current: null })) }),
    );
    await usePaywallStore.getState().loadPlans();
    expect(usePaywallStore.getState().plans).toEqual([]);
    expect(usePaywallStore.getState().loadingPlans).toBe(false);
  });

  // `notice` reports what happened when the user did something. An empty
  // offering is a state the screen renders on its own; setting a notice too
  // put the same sentence on screen twice.
  it('sets no notice for an empty or unavailable offering', async () => {
    __setBillingDepsForTests(
      fakeDeps({ getOfferings: jest.fn(async () => ({ current: null })) }),
    );
    await usePaywallStore.getState().loadPlans();
    expect(usePaywallStore.getState().notice).toBeNull();

    delete process.env[KEY_VAR];
    await usePaywallStore.getState().loadPlans();
    expect(usePaywallStore.getState().notice).toBeNull();
  });

  // The paywall's Try again (1.1.1) is this action again: a first ask that
  // fails ends with no plans and billing still there to ask, and the next
  // ask that works brings the plans.
  it('ends a failed load with no plans and billing still on, and the next try brings them', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const getOfferings = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(OFFERINGS);
    __setBillingDepsForTests(fakeDeps({ getOfferings }));

    await usePaywallStore.getState().loadPlans();
    let s = usePaywallStore.getState();
    expect(s.plans).toEqual([]);
    expect(s.loadingPlans).toBe(false);
    expect(s.available).toBe(true);
    expect(s.notice).toBeNull();

    await usePaywallStore.getState().loadPlans();
    s = usePaywallStore.getState();
    expect(getOfferings).toHaveBeenCalledTimes(2);
    expect(s.plans.map((p) => p.plan)).toEqual(['annual', 'monthly']);
    expect(s.loadingPlans).toBe(false);
  });

  it('never reads a failed load as Plus, in the store or the mirror', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setBillingDepsForTests(
      fakeDeps({
        getOfferings: jest.fn(async () => {
          throw new Error('offline');
        }),
      }),
    );
    await usePaywallStore.getState().loadPlans();
    expect(useEntitlementStore.getState().isPlus).toBe(false);
    expect(useEntitlementStore.getState().entitlement).toEqual(FREE_ENTITLEMENT);
    const mirror = await getEntitlement();
    expect(mirror?.is_plus ?? false).toBe(false);
  });

  // fetchPlans never throws by contract. Were it to, the load must still
  // end: a load left running keeps the spinner up and Try again away.
  it('ends the load with no plans if fetching them throws', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(revenuecat, 'fetchPlans').mockRejectedValueOnce(new Error('boom'));
    await expect(usePaywallStore.getState().loadPlans()).resolves.toBeUndefined();
    const s = usePaywallStore.getState();
    expect(s.plans).toEqual([]);
    expect(s.loadingPlans).toBe(false);
    expect(s.available).toBe(true);
    expect(useEntitlementStore.getState().isPlus).toBe(false);
  });
});

describe('purchase', () => {
  it('grants Plus and mirrors it to SQLite', async () => {
    await expect(usePaywallStore.getState().purchase('pkg_annual')).resolves.toBe(true);

    expect(useEntitlementStore.getState().isPlus).toBe(true);
    expect(useEntitlementStore.getState().entitlement.source).toBe('annual');
    // The mirror is what gates Plus on the next cold start, offline.
    await expect(getEntitlement()).resolves.toMatchObject({ is_plus: true });

    const s = usePaywallStore.getState();
    expect(s.purchasing).toBeNull();
    expect(s.notice).toBe('purchased');
  });

  // Backing out of the store sheet is a normal thing to do. It must not leave
  // an error on screen.
  it('leaves no notice when the user cancels', async () => {
    __setBillingDepsForTests(
      fakeDeps({
        purchasePackage: jest.fn(async () => {
          throw { userCancelled: true };
        }),
      }),
    );
    await expect(usePaywallStore.getState().purchase('pkg_annual')).resolves.toBe(false);
    const s = usePaywallStore.getState();
    expect(s.notice).toBeNull();
    expect(s.purchasing).toBeNull();
    expect(useEntitlementStore.getState().isPlus).toBe(false);
  });

  // A thrown purchase with no code can't say whether the store took payment
  // (it used to say "Nothing was charged": HANDOFF, "Known and left").
  it('surfaces a failure with no code as maybe charged, and stays free', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setBillingDepsForTests(
      fakeDeps({
        purchasePackage: jest.fn(async () => {
          throw new Error('declined');
        }),
      }),
    );
    await expect(usePaywallStore.getState().purchase('pkg_annual')).resolves.toBe(false);
    expect(usePaywallStore.getState().notice).toBe('failed_maybe_charged');
    expect(useEntitlementStore.getState().isPlus).toBe(false);
  });

  // Built inside each test, so no earlier test's restoreAllMocks touches it.
  const rejectWith =
    (code: string) => (): Partial<BillingDeps> => ({
      purchasePackage: jest.fn(async (): Promise<RcCustomerInfo> => {
        throw Object.assign(new Error(`code ${code}`), { code, userCancelled: false });
      }),
    });

  // Each way a purchase can fail, the notice it leaves, and never Plus: not in
  // the store, not in the mirror.
  it.each<[string, () => Partial<BillingDeps>, 'failed' | 'failed_maybe_charged']>([
    ['refused before payment (code 3)', rejectWith('3'), 'failed'],
    ['not for sale (code 5)', rejectWith('5'), 'failed'],
    ["the Test Store's simulated failure (code 42)", rejectWith('42'), 'failed'],
    [
      'the offering failing before the sheet opens',
      () => ({
        getOfferings: jest.fn(async (): Promise<RcOfferings> => {
          throw new Error('offline');
        }),
      }),
      'failed',
    ],
    ['a network error (code 10)', rejectWith('10'), 'failed_maybe_charged'],
    ['a store problem (code 2)', rejectWith('2'), 'failed_maybe_charged'],
    ['a pending payment (code 20)', rejectWith('20'), 'failed_maybe_charged'],
    ['a code nobody knows', rejectWith('999'), 'failed_maybe_charged'],
    [
      'a thrown value that is not an error',
      () => ({
        purchasePackage: jest.fn(async (): Promise<RcCustomerInfo> => {
          throw 'boom';
        }),
      }),
      'failed_maybe_charged',
    ],
    [
      'a completed purchase that grants no Plus',
      () => ({ purchasePackage: jest.fn(async () => NO_PLUS_INFO) }),
      'failed_maybe_charged',
    ],
  ])('%s leaves its notice and stays free', async (_what, overrides, notice) => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setBillingDepsForTests(fakeDeps(overrides()));
    await expect(usePaywallStore.getState().purchase('pkg_annual')).resolves.toBe(false);
    const s = usePaywallStore.getState();
    expect(s.notice).toBe(notice);
    expect(s.purchasing).toBeNull();
    expect(useEntitlementStore.getState().isPlus).toBe(false);
    expect(useEntitlementStore.getState().entitlement).toEqual(FREE_ENTITLEMENT);
    const mirror = await getEntitlement();
    expect(mirror?.is_plus ?? false).toBe(false);
  });
});

describe('restore', () => {
  it('restores a prior purchase', async () => {
    await expect(usePaywallStore.getState().restore()).resolves.toBe(true);
    expect(useEntitlementStore.getState().isPlus).toBe(true);
    expect(usePaywallStore.getState().notice).toBe('restored');
  });

  it('says so when the account owns nothing', async () => {
    __setBillingDepsForTests(
      fakeDeps({ restorePurchases: jest.fn(async () => NO_PLUS_INFO) }),
    );
    await expect(usePaywallStore.getState().restore()).resolves.toBe(false);
    expect(usePaywallStore.getState().notice).toBe('nothing_to_restore');
    expect(useEntitlementStore.getState().isPlus).toBe(false);
  });

  // Built inside each test, so no earlier test's restoreAllMocks touches it.
  const restoreThrows =
    (thrown: unknown) => (): Partial<BillingDeps> => ({
      restorePurchases: jest.fn(async (): Promise<RcCustomerInfo> => {
        throw thrown;
      }),
    });

  // A failed restore has its own notice, never `failed` ("Nothing was
  // charged."): it often follows a purchase that may have charged, where that
  // sentence would read as said of the purchase (1.2.1 release gate).
  it.each<[string, () => Partial<BillingDeps>]>([
    ['offline (code 10)', restoreThrows(Object.assign(new Error('network'), { code: '10' }))],
    ['a store problem (code 2)', restoreThrows(Object.assign(new Error('store'), { code: '2' }))],
    [
      'a code a purchase reads as nothing charged (code 3)',
      restoreThrows(Object.assign(new Error('not allowed'), { code: '3' })),
    ],
    ['an error with no code', restoreThrows(new Error('boom'))],
    ['a thrown value that is not an error', restoreThrows('boom')],
  ])('a restore that fails, %s, says restore_failed, never failed, and stays free', async (_what, overrides) => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setBillingDepsForTests(fakeDeps(overrides()));
    await expect(usePaywallStore.getState().restore()).resolves.toBe(false);
    const s = usePaywallStore.getState();
    expect(s.notice).toBe('restore_failed');
    expect(s.notice).not.toBe('failed');
    expect(s.restoring).toBe(false);
    expect(useEntitlementStore.getState().isPlus).toBe(false);
    expect(useEntitlementStore.getState().entitlement).toEqual(FREE_ENTITLEMENT);
    const mirror = await getEntitlement();
    expect(mirror?.is_plus ?? false).toBe(false);
  });

  // The finding itself: a purchase that may have charged points to Restore;
  // that restore failing must not then say nothing was charged.
  it('replaces failed_maybe_charged with restore_failed when the restore it points to fails', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setBillingDepsForTests(
      fakeDeps({
        purchasePackage: jest.fn(async (): Promise<RcCustomerInfo> => {
          throw Object.assign(new Error('network'), { code: '10', userCancelled: false });
        }),
        restorePurchases: jest.fn(async (): Promise<RcCustomerInfo> => {
          throw Object.assign(new Error('network'), { code: '10' });
        }),
      }),
    );
    await usePaywallStore.getState().purchase('pkg_annual');
    expect(usePaywallStore.getState().notice).toBe('failed_maybe_charged');

    await expect(usePaywallStore.getState().restore()).resolves.toBe(false);
    expect(usePaywallStore.getState().notice).toBe('restore_failed');
    expect(useEntitlementStore.getState().isPlus).toBe(false);
    const mirror = await getEntitlement();
    expect(mirror?.is_plus ?? false).toBe(false);
  });

  // Every outcome but a restore: no Plus, in the store or the mirror.
  it.each<[string, () => void, string]>([
    [
      'nothing owned',
      () => __setBillingDepsForTests(fakeDeps({ restorePurchases: jest.fn(async () => NO_PLUS_INFO) })),
      'nothing_to_restore',
    ],
    ['no billing on this build', () => delete process.env[KEY_VAR], 'unavailable'],
    [
      'a failure',
      () => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        __setBillingDepsForTests(fakeDeps(restoreThrows(new Error('offline'))()));
      },
      'restore_failed',
    ],
  ])('a restore that finds %s grants no Plus and writes none to the mirror', async (_what, arrange, notice) => {
    arrange();
    await expect(usePaywallStore.getState().restore()).resolves.toBe(false);
    expect(usePaywallStore.getState().notice).toBe(notice);
    expect(useEntitlementStore.getState().isPlus).toBe(false);
    expect(useEntitlementStore.getState().entitlement).toEqual(FREE_ENTITLEMENT);
    const mirror = await getEntitlement();
    expect(mirror?.is_plus ?? false).toBe(false);
  });
});

describe('refreshEntitlement', () => {
  it('picks up a subscription bought on another device', async () => {
    await usePaywallStore.getState().refreshEntitlement();
    expect(useEntitlementStore.getState().isPlus).toBe(true);
  });

  it('downgrades when RevenueCat says the subscription is gone', async () => {
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'annual', expires_at: null },
      isPlus: true,
    });
    __setBillingDepsForTests(
      fakeDeps({ getCustomerInfo: jest.fn(async () => NO_PLUS_INFO) }),
    );
    await usePaywallStore.getState().refreshEntitlement();
    expect(useEntitlementStore.getState().isPlus).toBe(false);
  });

  // A failed refresh is not evidence of anything. Stripping Plus from a paying
  // subscriber because their plane had no wifi is the failure mode this guards.
  it('leaves a paying user alone when the call fails', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'annual', expires_at: null },
      isPlus: true,
    });
    __setBillingDepsForTests(
      fakeDeps({
        getCustomerInfo: jest.fn(async () => {
          throw new Error('offline');
        }),
      }),
    );
    await usePaywallStore.getState().refreshEntitlement();
    expect(useEntitlementStore.getState().isPlus).toBe(true);
  });

  it('leaves the mirror alone on a build with no billing SDK', async () => {
    delete process.env[KEY_VAR];
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'lifetime', expires_at: null },
      isPlus: true,
    });
    await usePaywallStore.getState().refreshEntitlement();
    expect(useEntitlementStore.getState().isPlus).toBe(true);
    expect(usePaywallStore.getState().available).toBe(false);
  });
});

// 1.2.0's Plus page, "Manage subscription".
describe('manageSubscription', () => {
  // React Native's Jest setup already makes openURL a mock, which spyOn hands
  // back as it is and restoreAllMocks leaves alone: start each test clean.
  let openURL: jest.SpyInstance;
  beforeEach(() => {
    openURL = jest.spyOn(Linking, 'openURL');
    openURL.mockReset();
    openURL.mockResolvedValue(true);
  });

  it('calls through to billing, once', async () => {
    const open = jest.spyOn(revenuecat, 'openManageSubscriptions').mockResolvedValue();
    await expect(usePaywallStore.getState().manageSubscription()).resolves.toBeUndefined();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("opens the store sheet when billing is configured, and leaves the store's state and the entitlement alone", async () => {
    const show = jest.fn(async () => {});
    __setBillingDepsForTests(fakeDeps({ showManageSubscriptions: show }));
    await configureBilling('user-1');
    const before = usePaywallStore.getState();

    await usePaywallStore.getState().manageSubscription();

    expect(show).toHaveBeenCalledTimes(1);
    expect(openURL).not.toHaveBeenCalled();
    const after = usePaywallStore.getState();
    expect(after.notice).toBe(before.notice);
    expect(after.restoring).toBe(before.restoring);
    expect(after.plans).toBe(before.plans);
    expect(useEntitlementStore.getState().isPlus).toBe(false);
  });

  it("with no billing, opens Apple's page", async () => {
    delete process.env[KEY_VAR];

    await usePaywallStore.getState().manageSubscription();

    expect(openURL).toHaveBeenCalledWith('https://apps.apple.com/account/subscriptions');
  });
});
