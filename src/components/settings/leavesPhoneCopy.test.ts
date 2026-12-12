import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  AGE_RANGE,
  BACKUP,
  COACH,
  EMAIL,
  FROZEN_ACCOUNT,
  GUEST_RECORD,
  IP_ADDRESS,
  LOCAL_ONLY,
  LOCK,
  NO_TRACKING,
  PLUS_PAYMENT,
  REMINDERS,
  REVENUECAT_GUEST,
  REVENUECAT_SIGNED_IN,
  SHARING,
  SIGNED_IN_CATEGORIES,
  USAGE_GUEST,
  USAGE_OFF,
  USAGE_SIGNED_IN,
  leavesPhoneSections,
  type LeavesPhoneState,
} from './leavesPhoneCopy';

// 1.3.0 C4: "What leaves this phone", its statements by the phone's state, as
// the policy audit's sentence list has them (the rulings' Appendix). Every
// sentence is pinned word for word: the policy auditor reads these.

const GUEST: LeavesPhoneState = {
  localOnly: false,
  signedIn: false,
  plus: false,
  coachSends: false,
  usageCountsOn: true,
};

/** The page as one list of [heading, statement] pairs. */
const page = (state: LeavesPhoneState) =>
  leavesPhoneSections(state).flatMap((s) => s.lines.map((line) => [s.title, line]));

/** Every statement the page can show, in any state. */
const EVERY_STATE: LeavesPhoneState[] = [true, false].flatMap((localOnly) =>
  [true, false].flatMap((signedIn) =>
    [true, false].flatMap((plus) =>
      [true, false].flatMap((coachSends) =>
        [true, false].map((usageCountsOn) => ({ localOnly, signedIn, plus, coachSends, usageCountsOn })),
      ),
    ),
  ),
);

describe('What leaves this phone: the words', () => {
  it('pins every sentence, word for word', () => {
    expect(GUEST_RECORD).toBe('What you log stays on this phone: predictions, notes, categories, their names and icons.');
    expect(SIGNED_IN_CATEGORIES).toBe(
      'Category names and icons stay on this phone. A prediction carries only the category’s id.',
    );
    expect(REMINDERS).toBe('Reminders are made on this phone. Nothing is sent to send them.');
    expect(AGE_RANGE).toBe('If this iPhone shares an age range, only the range is kept, on this phone.');
    expect(LOCK).toBe('The lock uses your iPhone’s own check. Fairly Sure learns only whether it passed.');
    expect(LOCAL_ONLY).toBe(
      'Because of the age range this iPhone shares with Fairly Sure, what you log stays on this phone: there’s no sign-in, backup, usage counts, Coach or Plus.',
    );
    expect(BACKUP).toBe(
      'Your predictions, with their words and notes, are backed up to our server so they survive a new phone.',
    );
    expect(EMAIL).toBe('Your email address (Apple’s relay address if you chose it) signs you in.');
    expect(USAGE_GUEST).toBe(
      'A few counts of what you do, such as logging, answering and sharing, go to our server with no account, device or install id. They carry numbers like the confidence you chose, never your words. The warm-up’s score and how many trivia you got right are among them.',
    );
    expect(USAGE_SIGNED_IN).toBe(
      'A few counts of what you do, such as logging, answering and sharing, go to our server with your account. They carry numbers like the confidence you chose, never your words. The warm-up’s score and how many trivia you got right are among them.',
    );
    expect(USAGE_OFF).toBe('Usage counts are off. None are sent.');
    expect(REVENUECAT_GUEST).toBe(
      'Each time it opens, Fairly Sure asks RevenueCat, which handles subscriptions, whether you have Plus. That request carries an id RevenueCat makes for this install and Apple’s id for this iPhone’s apps from one developer, never anything you typed. RevenueCat keeps the country it works out from the request, not the address.',
    );
    expect(REVENUECAT_SIGNED_IN).toBe(
      'Each time it opens, Fairly Sure asks RevenueCat, which handles subscriptions, whether you have Plus. That request carries your account’s id and Apple’s id for this iPhone’s apps from one developer, never anything you typed. RevenueCat keeps the country it works out from the request, not the address.',
    );
    expect(PLUS_PAYMENT).toBe('Apple handles payment. We learn whether you have Plus, which plan and when it renews.');
    expect(COACH).toBe(
      'Coach sends nothing until you tap Get feedback. Then your calibration numbers go through our server to a third-party AI service, which writes the feedback. They are scores, counts, average confidence, how often things happened, whether each built-in category leans and a few patterns: never your words, and never the names of categories you added. No account id or email goes on to that service. It may keep them up to 30 days, or longer if the law requires it or to protect against harm.',
    );
    expect(IP_ADDRESS).toBe('Like any internet request, these arrive with your IP address.');
    expect(SHARING).toBe('Anything you share goes only where you send it.');
    expect(NO_TRACKING).toBe('No ads, and no tracking across other companies’ apps or websites.');
    expect(FROZEN_ACCOUNT).toBe(
      'This iPhone is still signed in, but nothing new is backed up. If the sign-in has expired or is about to when the app opens, it is renewed. That sends the sign-in’s token and, like any request, your IP address, never your predictions.',
    );
  });
});

describe('What leaves this phone: by state', () => {
  const HERE = 'On this phone';
  const SENT = 'Sent from this phone';

  it('a guest with usage counts on', () => {
    expect(page(GUEST)).toEqual([
      [HERE, GUEST_RECORD],
      [HERE, REMINDERS],
      [HERE, AGE_RANGE],
      [HERE, LOCK],
      [SENT, USAGE_GUEST],
      [SENT, REVENUECAT_GUEST],
      [SENT, IP_ADDRESS],
      [SENT, SHARING],
      [SENT, NO_TRACKING],
    ]);
  });

  it('a guest with usage counts off', () => {
    expect(page({ ...GUEST, usageCountsOn: false })).toEqual([
      [HERE, GUEST_RECORD],
      [HERE, REMINDERS],
      [HERE, AGE_RANGE],
      [HERE, LOCK],
      [SENT, USAGE_OFF],
      [SENT, REVENUECAT_GUEST],
      [SENT, IP_ADDRESS],
      [SENT, SHARING],
      [SENT, NO_TRACKING],
    ]);
  });

  it('signed in, free, usage counts on and off', () => {
    const signedIn = { ...GUEST, signedIn: true };
    const expected = (usage: string) => [
      [HERE, SIGNED_IN_CATEGORIES],
      [HERE, REMINDERS],
      [HERE, AGE_RANGE],
      [HERE, LOCK],
      [SENT, BACKUP],
      [SENT, EMAIL],
      [SENT, usage],
      [SENT, REVENUECAT_SIGNED_IN],
      [SENT, IP_ADDRESS],
      [SENT, SHARING],
      [SENT, NO_TRACKING],
    ];
    expect(page(signedIn)).toEqual(expected(USAGE_SIGNED_IN));
    expect(page({ ...signedIn, usageCountsOn: false })).toEqual(expected(USAGE_OFF));
  });

  it('Plus with a Coach that can send: payment, then the Coach, before the IP address', () => {
    expect(page({ ...GUEST, signedIn: true, plus: true, coachSends: true })).toEqual([
      [HERE, SIGNED_IN_CATEGORIES],
      [HERE, REMINDERS],
      [HERE, AGE_RANGE],
      [HERE, LOCK],
      [SENT, BACKUP],
      [SENT, EMAIL],
      [SENT, USAGE_SIGNED_IN],
      [SENT, REVENUECAT_SIGNED_IN],
      [SENT, PLUS_PAYMENT],
      [SENT, COACH],
      [SENT, IP_ADDRESS],
      [SENT, SHARING],
      [SENT, NO_TRACKING],
    ]);
  });

  // Whether it can send is the Coach panel's rule (coachGate): a guest with
  // Plus and the switch on, or a lapsed subscription with the switch left on,
  // arrives here as false (LeavesPhonePage.test.tsx).
  it('Plus with a Coach that can’t send: payment, no Coach', () => {
    for (const signedIn of [true, false]) {
      const lines = page({ ...GUEST, signedIn, plus: true, coachSends: false }).map(([, l]) => l);
      expect(lines).toContain(PLUS_PAYMENT);
      expect(lines).not.toContain(COACH);
    }
  });

  it('a local-only phone: the local-only lines, nothing that does not run there', () => {
    expect(page({ ...GUEST, localOnly: true })).toEqual([
      [HERE, LOCAL_ONLY],
      [HERE, REMINDERS],
      [HERE, AGE_RANGE],
      [HERE, LOCK],
      [SENT, SHARING],
    ]);
  });

  it('a local-only phone with a frozen account: its sentence too', () => {
    expect(page({ ...GUEST, localOnly: true, signedIn: true, plus: true, coachSends: true })).toEqual([
      [HERE, LOCAL_ONLY],
      [HERE, REMINDERS],
      [HERE, AGE_RANGE],
      [HERE, LOCK],
      [SENT, FROZEN_ACCOUNT],
      [SENT, SHARING],
    ]);
  });

  it('never gives a local-only phone an account, usage-count, RevenueCat, Plus or Coach line, in any state', () => {
    const banned = [
      GUEST_RECORD,
      SIGNED_IN_CATEGORIES,
      BACKUP,
      EMAIL,
      USAGE_GUEST,
      USAGE_SIGNED_IN,
      USAGE_OFF,
      REVENUECAT_GUEST,
      REVENUECAT_SIGNED_IN,
      PLUS_PAYMENT,
      COACH,
      IP_ADDRESS,
    ];
    for (const state of EVERY_STATE.filter((s) => s.localOnly)) {
      const lines = page(state).map(([, l]) => l);
      for (const line of banned) expect(lines).not.toContain(line);
      expect(lines.includes(FROZEN_ACCOUNT)).toBe(state.signedIn);
    }
  });

  it('says the IP address after every request it covers, and only once', () => {
    for (const state of EVERY_STATE.filter((s) => !s.localOnly)) {
      const lines = page(state).map(([, l]) => l);
      const ip = lines.indexOf(IP_ADDRESS);
      expect(lines.filter((l) => l === IP_ADDRESS)).toHaveLength(1);
      for (const request of [BACKUP, EMAIL, USAGE_GUEST, USAGE_SIGNED_IN, REVENUECAT_GUEST, REVENUECAT_SIGNED_IN, COACH]) {
        const at = lines.indexOf(request);
        if (at >= 0) expect(at).toBeLessThan(ip);
      }
    }
  });

  it('keeps to two headings, each with a line, in every state', () => {
    for (const state of EVERY_STATE) {
      const sections = leavesPhoneSections(state);
      expect(sections.map((s) => s.title)).toEqual([HERE, SENT]);
      for (const s of sections) expect(s.lines.length).toBeGreaterThan(0);
    }
  });
});

// The rulings' Appendix, "Never on the page", and the brief's list. The whole
// copy file is scanned, comments included, and so is every line the page can
// show in any state.
describe('What leaves this phone: what it never says', () => {
  const NEVER: [string, RegExp][] = [
    ['anonymous', /anonymous/i],
    ['nothing leaves', /nothing leaves/i],
    ['no location', /no location/i],
    ['can’t see your predictions', /can[’']?t see your predictions|cannot see your predictions/i],
    ['end to end', /end to end/i],
    ['end-to-end', /end-to-end/i],
    ['the number 13', /13/],
    ['an age in years', /\b\d+\s*(years?|yrs?)\b|\b(age|aged|ages)\s+\d|\bunder\s+\d|\b\d+\s*(\+|or older|and (over|older|up))/i],
    ['the AI provider’s name', /openai|gpt|chatgpt/i],
    ['health data', /health data/i],
    ['wellness', /wellness/i],
    ['HIPAA', /hipaa/i],
    ['deleted everywhere', /deleted everywhere/i],
  ];

  const file = readFileSync(join(__dirname, 'leavesPhoneCopy.ts'), 'utf8');
  const shown = [...new Set(EVERY_STATE.flatMap((s) => page(s).flat()))].join('\n');

  it.each(NEVER)('the copy file never says %s', (_name, pattern) => {
    expect(file).not.toMatch(pattern);
  });

  it.each(NEVER)('the page never shows %s, in any state', (_name, pattern) => {
    expect(shown).not.toMatch(pattern);
  });

  it('never says usage counts off deletes what was sent, or that the Coach sends nothing about added categories', () => {
    expect(shown).not.toMatch(/delet/i);
    expect(shown).not.toMatch(/nothing about (the )?categories you added/i);
  });

  it('names a location only as never precise, if at all', () => {
    expect(shown).not.toMatch(/location/i);
  });
});
