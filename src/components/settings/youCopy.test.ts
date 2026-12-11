import {
  APP_LOCK_FAILED,
  APP_LOCK_REMINDERS,
  appLockLabel,
  appLockLine,
  lockAfterLabel,
  lockAfterLine,
  privacyValue,
} from './lockCopy';
import {
  accountLine,
  APPEARANCE_LABELS,
  calibratingCount,
  COACH_DISCLOSURE,
  DIGEST_LINE,
  notificationsSwitchOn,
  notificationsValue,
  PERMISSION_ASK_LINE,
  PERMISSION_DENIED_LINE,
  plusLead,
  REMINDER_SHOWS,
  REMINDER_SHOWS_WORDS,
  REMINDER_WORDS_LABEL,
  REMINDER_WORDS_LINE,
  REMINDER_WORDS_LOCKED,
  reminderShowsLine,
  reminderWordsLine,
  SHARE_CARDS_LINE,
  STREAK_LINE,
  summaryLine,
  unsyncedSignOutLine,
  USAGE_LINE_GUEST,
  USAGE_LINE_SIGNED_IN,
  versionLine,
} from './youCopy';

/** The no-break space that holds a count to its unit. */
const NB = ' ';

// Inventory row 51 (revised 2026-11-30): the switch first, then what iOS allows.
describe('the Notifications row on You', () => {
  it.each([
    ['granted', 'On'],
    ['undetermined', 'Not allowed yet'],
    ['denied', 'Off in iOS Settings'],
    [null, 'On'],
  ] as const)('reads, with the setting on and iOS %s, "%s"', (permission, words) => {
    expect(notificationsValue(true, permission)).toBe(words);
  });

  it.each(['granted', 'undetermined', 'denied', null] as const)(
    'reads "Off" with the setting off, whatever iOS says (%s)',
    (permission) => {
      expect(notificationsValue(false, permission)).toBe('Off');
    },
  );
});

// The owner's note #54 (decided 2026-12-04): one switch.
describe('the Notifications switch', () => {
  it('shows on only while the setting is on and iOS allows them, or can’t be read', () => {
    expect(notificationsSwitchOn(true, 'granted')).toBe(true);
    expect(notificationsSwitchOn(true, null)).toBe(true);
    expect(notificationsSwitchOn(true, 'undetermined')).toBe(false);
    expect(notificationsSwitchOn(true, 'denied')).toBe(false);
    for (const p of ['granted', 'undetermined', 'denied', null] as const) {
      expect(notificationsSwitchOn(false, p)).toBe(false);
    }
  });
});

// Inventory row 35a (revised 2026-11-30): never "Off", never a hard-coded Face ID.
describe('the Privacy row on You', () => {
  it('reads "Lock off" while the switch is off, whatever the phone has', () => {
    expect(privacyValue(false, 'ready', 'Face ID')).toBe('Lock off');
    expect(privacyValue(false, 'ready', 'your passcode')).toBe('Lock off');
  });

  it('reads "Lock off" on a phone with no passcode, even with the switch on', () => {
    expect(privacyValue(true, 'no_passcode', 'your passcode')).toBe('Lock off');
  });

  it('names the phone’s own method once on', () => {
    expect(privacyValue(true, 'ready', 'Face ID')).toBe('Face ID on');
    expect(privacyValue(true, 'ready', 'Touch ID')).toBe('Touch ID on');
    expect(privacyValue(true, 'ready', 'your passcode')).toBe('Passcode on');
  });
});

describe('the Appearance row and page', () => {
  it('names each choice, System first', () => {
    expect(Object.entries(APPEARANCE_LABELS)).toEqual([
      ['system', 'System'],
      ['light', 'Light'],
      ['dark', 'Dark'],
    ]);
    expect(SHARE_CARDS_LINE).toBe('Share cards keep their own colours.');
  });
});

// Inventory rows 12 and 74: said once, on the summary.
describe('the account line', () => {
  it('says nothing while the sign-in state loads', () => {
    expect(accountLine('loading', null)).toBeNull();
    expect(accountLine('loading', 'a@b.co')).toBeNull();
  });

  it('reads "Guest on this phone" for a guest', () => {
    expect(accountLine('guest', null)).toBe('Guest on this phone');
  });

  it.each(['x7k2@privaterelay.appleid.com', 'x7k2@private.icloud.com'])(
    'names Sign in with Apple instead of a relay address (%s)',
    (email) => {
      expect(accountLine('authenticated', email)).toBe('Signed in with Apple');
    },
  );

  it('names an ordinary address, and reads "Signed in" with none', () => {
    expect(accountLine('authenticated', 'a@b.co')).toBe('Signed in as a@b.co');
    expect(accountLine('authenticated', null)).toBe('Signed in');
  });
});

// Inventory rows 72–73 (revised 2026-11-30).
describe('the summary’s lines', () => {
  it('counts the scored answers to 20', () => {
    expect(calibratingCount(12, 20)).toBe('12 of 20 scored answers');
    expect(calibratingCount(0, 20)).toBe('0 of 20 scored answers');
  });

  it('joins the streak and the badges with a comma, never " · "', () => {
    expect(summaryLine({ streak: 6, streakShown: true, identity: 'Silver in health' })).toBe(
      '6-day streak, Silver in health',
    );
    expect(
      summaryLine({ streak: 6, streakShown: true, identity: 'Silver in health and finance' }),
    ).toBe('6-day streak, Silver in health and finance');
  });

  it('shows the streak alone when there is no badge, the badge alone when no streak runs or it is hidden', () => {
    expect(summaryLine({ streak: 6, streakShown: true, identity: null })).toBe('6-day streak');
    expect(summaryLine({ streak: 0, streakShown: true, identity: 'Silver in health' })).toBe('Silver in health');
    expect(summaryLine({ streak: 6, streakShown: false, identity: 'Silver in health' })).toBe('Silver in health');
  });

  it('has no line with neither', () => {
    expect(summaryLine({ streak: 0, streakShown: true, identity: null })).toBeNull();
    expect(summaryLine({ streak: 9, streakShown: false, identity: null })).toBeNull();
  });

  it('groups a long streak the English way', () => {
    expect(summaryLine({ streak: 1001, streakShown: true, identity: null })).toBe('1,001-day streak');
  });
});

describe('the footer', () => {
  it('reads the version with no build number', () => {
    expect(versionLine('1.2.0')).toBe('Fairly Sure 1.2.0');
    expect(versionLine(null)).toBeNull();
  });
});

describe('the pages’ lines, word for word', () => {
  it('keeps the inventory’s words', () => {
    expect(PERMISSION_ASK_LINE).toBe('Reminders can’t reach you until you allow them.');
    expect(PERMISSION_DENIED_LINE).toBe('Notifications are off for Fairly Sure in iOS Settings.');
    expect(REMINDER_SHOWS).toBe('Each shows your number and the day you made it, never its words.');
    // 1.3.0 B2 (the policy audit): the digest says how the week went.
    expect(DIGEST_LINE).toBe(
      'How your week went or how many are open, never their words. Stops after four weeks away.',
    );
    expect(STREAK_LINE).toBe('Off hides them; your predictions and scores are the same either way.');
  });

  // Roadmap D87 (the owner's note #64, 2026-12-06): the words in due-day
  // reminders, which show only with the switch on and the app lock off.
  it('words the reminder-words switch and its line by the lock', () => {
    expect(REMINDER_WORDS_LABEL).toBe('Show the prediction in reminders');
    expect(REMINDER_WORDS_LINE).toBe('Its words will be on your lock screen.');
    expect(REMINDER_WORDS_LOCKED).toBe('Not while the app lock is on.');
    expect(reminderWordsLine(false)).toBe(REMINDER_WORDS_LINE);
    expect(reminderWordsLine(true)).toBe(REMINDER_WORDS_LOCKED);
  });

  it('says what a reminder shows, the words only with the switch on and the lock off', () => {
    expect(REMINDER_SHOWS_WORDS).toBe('Each shows your prediction and your number.');
    expect(reminderShowsLine(true, false)).toBe(REMINDER_SHOWS_WORDS);
    expect(reminderShowsLine(false, false)).toBe(REMINDER_SHOWS);
    expect(reminderShowsLine(true, true)).toBe(REMINDER_SHOWS);
    expect(reminderShowsLine(false, true)).toBe(REMINDER_SHOWS);
  });

  // Guideline 5.1.2(i): a third-party AI service writes it, and no vendor is named.
  it('names a third-party AI service in the Coach disclosure, and no vendor', () => {
    expect(COACH_DISCLOSURE).toMatch(/to a third-party AI service/);
    expect(COACH_DISCLOSURE).not.toMatch(/OpenAI/);
  });

  it('gives the Plus page’s top line by source', () => {
    expect(plusLead('trial')).toBe('Your trial is running. Coach and Trends are unlocked.');
    for (const source of ['monthly', 'annual', 'lifetime'] as const) {
      expect(plusLead(source)).toBe('Coach and Trends are unlocked.');
    }
  });
});

// Inventory row 57 (revised 2026-11-30), from the Sign in screen's line. Policy
// audit F7 (2026-11-18): every row has a random event id, so not "no id at
// all"; re-audit N2: the events carry numbers too.
describe('the usage line', () => {
  it('says what a guest’s counts carry no id of, and that off deletes the queue', () => {
    expect(USAGE_LINE_GUEST).toBe(
      'Counts of which features you use, with numbers like the confidence you chose, never your words. Until you sign in they carry no account, device or install id; once you do, they go with your account. Only used to improve Fairly Sure. Turning this off deletes what’s queued.',
    );
    expect(USAGE_LINE_GUEST).not.toMatch(/no id at all|anonymous/i);
  });

  it('says a signed-in account’s counts go with it', () => {
    expect(USAGE_LINE_SIGNED_IN).toBe(
      'Counts of which features you use, with numbers like the confidence you chose, never your words. They go with your account. Only used to improve Fairly Sure. Turning this off deletes what’s queued.',
    );
  });

  it('has no em dash in the app’s voice', () => {
    expect(USAGE_LINE_GUEST).not.toContain('—');
    expect(USAGE_LINE_SIGNED_IN).not.toContain('—');
  });
});

describe('sign-out’s question', () => {
  const line = (unsynced: number, localCategories: number) =>
    unsyncedSignOutLine({ unsynced, localCategories });

  it('names only what is above zero, with plurals, grouping large counts', () => {
    expect(line(1, 0)).toBe("1 change hasn’t reached the server yet and may not if you sign out now.");
    expect(line(2, 0)).toBe("2 changes haven’t reached the server yet and may not if you sign out now.");
    expect(line(1234, 0)).toBe(
      "1,234 changes haven’t reached the server yet and may not if you sign out now.",
    );
    expect(line(0, 1)).toBe('1 category you added or changed lives only on this phone and will be removed.');
    expect(line(0, 2)).toBe('2 categories you added or changed live only on this phone and will be removed.');
    expect(line(0, 1001)).toBe(
      '1,001 categories you added or changed live only on this phone and will be removed.',
    );
    expect(line(5, 3)).toBe(
      "5 changes haven’t reached the server yet and may not if you sign out now. 3 categories you added or changed live only on this phone and will be removed.",
    );
    // A deletion not yet sent stays on this phone through a sign-out.
    expect(line(2, 0)).not.toMatch(/removes|won['’]t/);
  });

  it('never asks with an empty question', () => {
    expect(line(0, 0)).toBe(
      "Something on this phone hasn’t reached the server yet and may not if you sign out now.",
    );
  });
});

// Inventory rows 30–36: the lock's words on the Privacy page.
describe('the lock in words', () => {
  it('never names Face ID on a phone without it', () => {
    expect(appLockLabel('Face ID')).toBe('Lock with Face ID');
    expect(appLockLabel('Touch ID')).toBe('Lock with Touch ID');
    expect(appLockLabel('your passcode')).toBe('Lock with iPhone passcode');
  });

  // Row 31: the reminders sentence only (CLAUDE.md D64 requires the switch to say so).
  // "While the lock is on" since D87: with the lock off, the words switch can show them.
  it('says reminders are not covered, and never show the words while the lock is on', () => {
    expect(APP_LOCK_REMINDERS).toBe(
      'Reminders aren’t covered, but they never show a prediction’s words while the lock is on.',
    );
    expect(appLockLine('ready', false)).toBe(APP_LOCK_REMINDERS);
    expect(appLockLine('ready', false)).not.toMatch(/Happened|own switch|app switcher|Unlock opens/);
  });

  // Row 33: the failed check first.
  it('puts the failed check first', () => {
    expect(APP_LOCK_FAILED).toBe('That didn’t go through, so nothing changed.');
    expect(appLockLine('ready', true)).toBe(`${APP_LOCK_FAILED} ${APP_LOCK_REMINDERS}`);
  });

  // Row 34: the path in words, no arrow.
  it('says where to set a passcode, in words, naming the page it is given', () => {
    expect(appLockLine('no_passcode', false)).toBe(
      'This iPhone has no passcode, so there is nothing to lock with. Set one in Settings, then Face ID & Passcode, and turn this on.',
    );
    expect(appLockLine('no_passcode', false, 'Touch ID & Passcode')).toMatch(
      /Settings, then Touch ID & Passcode, and turn this on\.$/,
    );
    expect(appLockLine('no_passcode', true)).not.toContain('→');
  });

  it('names each Lock after choice, its count held to its unit', () => {
    expect(lockAfterLabel(0)).toBe('Immediately');
    expect(lockAfterLabel(1)).toBe(`1${NB}minute`);
    expect(lockAfterLabel(5)).toBe(`5${NB}minutes`);
    expect(lockAfterLabel(15)).toBe(`15${NB}minutes`);
  });

  it('says what each choice does, under the label', () => {
    expect(lockAfterLine(0)).toBe('It locks every time you leave it.');
    expect(lockAfterLine(1)).toBe(`Come back within 1${NB}minute and it opens without asking.`);
    expect(lockAfterLine(5)).toBe(`Come back within 5${NB}minutes and it opens without asking.`);
    expect(lockAfterLine(15)).toBe(`Come back within 15${NB}minutes and it opens without asking.`);
  });

  // As the lock store reads it: a value that isn't a choice is Immediately.
  it('reads a value that is not a choice as Immediately', () => {
    const odd = 7 as unknown as Parameters<typeof lockAfterLabel>[0];
    expect(lockAfterLabel(odd)).toBe('Immediately');
    expect(lockAfterLine(odd)).toBe('It locks every time you leave it.');
  });
});
