// "What leaves this phone" (1.3.0, C4): a page under You, then Privacy. Plain
// statements chosen from the phone's live state, each tied to the part of
// docs/APP_PRIVACY.md that makes it true, from the policy audit's sentence
// list (docs/design/research/design-1.3.0-audit-rulings-2026-12.md, the
// Appendix). Trimmed for the app's voice (D76): long sentences split, the
// lines ordered for reading. No claim is added or strengthened and no
// qualifier that makes one true is dropped ("never your words", "not the
// address", "has expired or is about to"). If a part of APP_PRIVACY.md changes, the
// line citing it is read again against it.
//
// The audit's list of what the page must never say is held by
// leavesPhoneCopy.test.ts, which scans this whole file, comments included.
// The age rule is named only as "the age range", never by a number; the AI
// service is never named (the owner, 2026-11-17; APP_PRIVACY.md §5).

import { APP_NAME } from '@/constants/app';

/** What the page reads, each from its store. */
export interface LeavesPhoneState {
  /** The age range makes this phone local-only (`useAgeStore.localOnly`). */
  localOnly: boolean;
  /** An account is signed in here (frozen while the phone is local-only). */
  signedIn: boolean;
  /** Plus is active (`useEntitlementStore.isPlus`). */
  plus: boolean;
  /**
   * The Coach can send: the Coach panel offers "Get feedback" (`coachGate` is
   * `ready`: Plus, signed in, the Coach's switch on, not local-only). Not the
   * switch alone: a guest with Plus and the switch on can't use the Coach.
   */
  coachSends: boolean;
  /** Usage counts are on (`selectUsageStatsOn`, the setting's one reader). */
  usageCountsOn: boolean;
}

/** One heading and its statements, each statement one paragraph. */
export interface LeavesPhoneSection {
  title: string;
  lines: readonly string[];
}

/** The page's title: You's header and the Privacy page's row. */
export const LEAVES_PHONE_TITLE = 'What leaves this phone';

/** The headings. */
export const ON_THIS_PHONE = 'On this phone';
export const SENT_FROM_THIS_PHONE = 'Sent from this phone';

/** The link at the foot, to the policy, as Help's row opens it. Google's name is the policy's to say. */
export const LEAVES_PHONE_POLICY_LINK = 'Privacy policy';

// ---- On this phone ----

/**
 * A guest's record. APP_PRIVACY.md §2, Supabase: predictions go up only
 * after sign-in. §1, Photos or Videos: a category's picture stays here; the
 * categories table is device-local (CLAUDE.md, CategoryDef).
 */
export const GUEST_RECORD = 'What you log stays on this phone: predictions, notes, categories, their names and icons.';

/**
 * Signed in, the categories. §2, Supabase: a prediction syncs as
 * `PredictionWireRow`, which carries the category's id; the categories table
 * is never synced (CLAUDE.md, CategoryDef: "no name leaves the phone").
 */
export const SIGNED_IN_CATEGORIES =
  'Category names and icons stay on this phone. A prediction carries only the category’s id.';

/** §4: local notifications only, no push token, nothing server-side that sends one. */
export const REMINDERS = 'Reminders are made on this phone. Nothing is sent to send them.';

/** §4a, and §1's Other Data row (age range: not collected). */
export const AGE_RANGE = 'If this iPhone shares an age range, only the range is kept, on this phone.';

/** §4b: the phone's own check; the app gets pass or fail, no face, fingerprint or passcode data. */
export const LOCK = `The lock uses your iPhone’s own check. ${APP_NAME} learns only whether it passed.`;

/**
 * A local-only phone. The short version's paragraph on the rule: no sign-in,
 * sync, usage counts, Coach or RevenueCat, and Plus isn't offered; §2
 * (sign-in refused, a signed-in account frozen; RevenueCat never configured).
 */
export const LOCAL_ONLY = `Because of the age range this iPhone shares with ${APP_NAME}, what you log stays on this phone: there’s no sign-in, backup, usage counts, Coach or Plus.`;

// ---- Sent from this phone ----

/** Signed in. §1, Other User Content (titles and reflections); §2, Supabase (the title and the reflection sync). */
export const BACKUP =
  'Your predictions, with their words and notes, are backed up to our server so they survive a new phone.';

/** Signed in. §1, Email address; §2, Apple (a private relay address is treated as any other email). */
export const EMAIL = 'Your email address (Apple’s relay address if you chose it) signs you in.';

/**
 * Usage counts on, before sign-in. §1, Product Interaction; §3: a closed list
 * of numbers, yes/no values and fixed labels, no open string, and a guest's
 * carry no user, install or device id; `warmup_completed` carries the
 * Warm-up's score and `practice_completed` the number right.
 */
export const USAGE_GUEST =
  'A few counts of what you do, such as logging, answering and sharing, go to our server with no account, device or install id. They carry numbers like the confidence you chose, never your words. The warm-up’s score and how many trivia you got right are among them.';

/**
 * Usage counts on, signed in: the same counts, linked to the account (§1,
 * Product Interaction: "a signed-in person's are"; the audit's "Usage counts,
 * if on, go with your account", said only while they are on).
 */
export const USAGE_SIGNED_IN =
  'A few counts of what you do, such as logging, answering and sharing, go to our server with your account. They carry numbers like the confidence you chose, never your words. The warm-up’s score and how many trivia you got right are among them.';

/**
 * Usage counts off. §3: the flush checks the setting before every request,
 * and turning it off clears the queue. Says nothing of counts sent before.
 */
export const USAGE_OFF = 'Usage counts are off. None are sent.';

/**
 * A guest. §2, RevenueCat: configured at launch to read the entitlement, with
 * the id its SDK makes for this install and the vendor identifier on every
 * request (§1, Device ID; User ID); no prediction data, no email. §1, the IP
 * address row: RevenueCat works out a country and drops the address (Coarse
 * Location, the owner's ruling of 2026-12-10).
 */
export const REVENUECAT_GUEST = `Each time it opens, ${APP_NAME} asks RevenueCat, which handles subscriptions, whether you have Plus. That request carries an id RevenueCat makes for this install and Apple’s id for this iPhone’s apps from one developer, never anything you typed. RevenueCat keeps the country it works out from the request, not the address.`;

/**
 * Signed in: the same, with the account's id in place of the install's (§1,
 * User ID: the Supabase user id once signed in, `appUserIdFor`).
 */
export const REVENUECAT_SIGNED_IN = `Each time it opens, ${APP_NAME} asks RevenueCat, which handles subscriptions, whether you have Plus. That request carries your account’s id and Apple’s id for this iPhone’s apps from one developer, never anything you typed. RevenueCat keeps the country it works out from the request, not the address.`;

/** Plus. §1, Purchase History; §2, RevenueCat (its webhook writes the entitlement); Apple handles the purchase. */
export const PLUS_PAYMENT = 'Apple handles payment. We learn whether you have Plus, which plan and when it renews.';

/**
 * The Coach can send (`coachSends`). §2, the Coach row: aggregated numbers only, built-in
 * category ids, an added category left out, sent on the "Get feedback" tap;
 * no account id or email goes on to the AI service (§1, the note on the
 * Coach's summary; the policy's §3: the server forwards the summary "without
 * your account id or email"). The request to our own server carries the
 * sign-in token, which the server checks (§2: the Edge Functions verify the
 * caller's JWT), so the line says "on to that service", not "with them". The
 * AI service may keep them up to 30 days, or longer under either of the two
 * exceptions in its terms: where the law requires it, or to protect against
 * harm (§1, the note on the Coach's summary; the policy's §3, from the
 * service's published API data controls). §5, the in-app disclosure (a third-party AI
 * service, never named). Its answers in an added category still count in the overall
 * figures, so the line says only that the names never go.
 */
export const COACH =
  'Coach sends nothing until you tap Get feedback. Then your calibration numbers go through our server to a third-party AI service, which writes the feedback. They are scores, counts, average confidence, how often things happened, whether each built-in category leans and a few patterns: never your words, and never the names of categories you added. No account id or email goes on to that service. It may keep them up to 30 days, or longer if the law requires it or to protect against harm.';

/** §1, the IP address row (Supabase's logs; RevenueCat's requests carry one too). After every request named above it. */
export const IP_ADDRESS = 'Like any internet request, these arrive with your IP address.';

/** §3, share links carry only a campaign name; a card or text goes where the share sheet sends it. */
export const SHARING = 'Anything you share goes only where you send it.';

/** The short version: nothing is used for tracking; no ad network, no IDFA, no ATT prompt. */
export const NO_TRACKING = 'No ads, and no tracking across other companies’ apps or websites.';

/**
 * An account signed in before the phone became local-only (frozen). §2,
 * Supabase (sync sends nothing); the short version's residuals: an expired
 * stored session is renewed at launch, with a refresh token and the IP
 * address, no predictions. The policy's §9: each time the app starts and the
 * sign-in "has expired or is about to", the app renews it, which sends the
 * refresh token and, like any request, the IP address, and none of the
 * predictions.
 */
export const FROZEN_ACCOUNT =
  'This iPhone is still signed in, but nothing new is backed up. If the sign-in has expired or is about to when the app opens, it is renewed. That sends the sign-in’s token and, like any request, your IP address, never your predictions.';

/**
 * The page's statements for the phone as it is. A local-only phone gets the
 * local-only line and the ones that hold there (reminders, the age range,
 * the lock, sharing), the frozen account's if one is signed in, and nothing
 * about an account, usage counts, RevenueCat or the Coach, none of which run
 * there. Everyone else: what stays, then what is sent, by sign-in, Plus,
 * whether the Coach can send and usage counts; the IP address line after
 * every request it covers.
 */
export function leavesPhoneSections(state: LeavesPhoneState): LeavesPhoneSection[] {
  if (state.localOnly) {
    return [
      { title: ON_THIS_PHONE, lines: [LOCAL_ONLY, REMINDERS, AGE_RANGE, LOCK] },
      { title: SENT_FROM_THIS_PHONE, lines: [...(state.signedIn ? [FROZEN_ACCOUNT] : []), SHARING] },
    ];
  }
  const usage = state.usageCountsOn ? (state.signedIn ? USAGE_SIGNED_IN : USAGE_GUEST) : USAGE_OFF;
  return [
    {
      title: ON_THIS_PHONE,
      lines: [state.signedIn ? SIGNED_IN_CATEGORIES : GUEST_RECORD, REMINDERS, AGE_RANGE, LOCK],
    },
    {
      title: SENT_FROM_THIS_PHONE,
      lines: [
        ...(state.signedIn ? [BACKUP, EMAIL] : []),
        usage,
        state.signedIn ? REVENUECAT_SIGNED_IN : REVENUECAT_GUEST,
        ...(state.plus ? [PLUS_PAYMENT] : []),
        ...(state.coachSends ? [COACH] : []),
        IP_ADDRESS,
        SHARING,
        NO_TRACKING,
      ],
    },
  ];
}
