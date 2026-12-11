// The in-app privacy notice's store side (1.3.0, plan A4; PRIVACY_POLICY.md
// §11): the version this phone acknowledged, kept with the settings, and
// whether the notice is due. A fresh install records the current version
// without showing anything; an existing install updating has none stored, and
// the notice is due for it. Erase, sign-out and account deletion are in
// authStore.erase.test.ts.
//
// The build's version is raised to 3 here, so a lower stored version (2) is a
// real version and not one that reads as none. The real constant is checked
// below.

import { saveWarmupRecord } from '@/db/warmup';
import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';

import { useAgeStore } from './ageStore';
import {
  __setEarlierUseProbeForTests,
  __setPersistenceForTests,
  selectPrivacyNoticeDue,
  useSettingsStore,
  type SettingsPersistence,
  type StoredSettings,
} from './settingsStore';

jest.mock('@/constants/app', () => ({
  ...jest.requireActual('@/constants/app'),
  PRIVACY_NOTICE_VERSION: 3,
}));
// Watched, to show the notice counts nothing (policy §2.3's list is unchanged).
jest.mock('@/analytics/track', () => ({ track: jest.fn() }));

const CURRENT = 3;

/** A record in memory, every save kept; `loadThrows` fails every read until `heal`. */
function memoryRecord(initial: Partial<StoredSettings> | null, options: { loadThrows?: boolean } = {}) {
  let stored = initial;
  let loadThrows = options.loadThrows ?? false;
  const saved: StoredSettings[] = [];
  const persistence: SettingsPersistence = {
    async load() {
      if (loadThrows) throw new Error('read failed');
      return stored;
    },
    async save(s) {
      saved.push(s);
      stored = s;
    },
  };
  return {
    persistence,
    saved,
    stored: () => stored,
    heal: () => {
      loadThrows = false;
    },
  };
}

const store = () => useSettingsStore.getState();
const due = () => selectPrivacyNoticeDue(store());

/** A launch: a new store over `persistence`, then the settings read. */
async function launch(persistence: SettingsPersistence): Promise<void> {
  __setPersistenceForTests(persistence);
  await store().hydrate();
}

/** The probe: whether the database shows the app was used here before. */
function earlierUse(answer: boolean | Error): jest.Mock {
  const probe = jest.fn(async () => {
    if (answer instanceof Error) throw answer;
    return answer;
  });
  __setEarlierUseProbeForTests(probe);
  return probe;
}

afterEach(() => {
  __setPersistenceForTests(null);
  __setEarlierUseProbeForTests(null);
  jest.restoreAllMocks();
});

describe('the build’s privacy notice version', () => {
  it('is 1 for 1.3.0', () => {
    expect(jest.requireActual('@/constants/app').PRIVACY_NOTICE_VERSION).toBe(1);
  });
});

describe('a fresh install', () => {
  it('records the current version at hydrate, shows nothing, and keeps it after a restart', async () => {
    const probe = earlierUse(false);
    const rec = memoryRecord(null);
    await launch(rec.persistence);

    expect(probe).toHaveBeenCalledTimes(1);
    expect(store().privacyNoticeAcknowledged).toBe(CURRENT);
    expect(due()).toBe(false);
    expect(rec.saved).toHaveLength(1);
    expect(rec.saved[0]).toMatchObject({ privacyNoticeAcknowledged: CURRENT });

    // The next launch reads the record: the probe isn't asked again.
    await launch(rec.persistence);
    expect(probe).toHaveBeenCalledTimes(1);
    expect(due()).toBe(false);
    expect(rec.saved).toHaveLength(1);
  });

  it('is told apart by the database itself: empty is fresh, a Warm-up is not', async () => {
    __setEarlierUseProbeForTests(null);
    setDbForTests(await createTestDb());
    try {
      await launch(memoryRecord(null).persistence);
      expect(due()).toBe(false);

      await saveWarmupRecord({ completed_at: '2026-11-01T09:00:00.000Z', answers: [{ confidence: 70, correct: true }] });
      await launch(memoryRecord(null).persistence);
      expect(due()).toBe(true);
    } finally {
      setDbForTests(null);
    }
  });
});

describe('an existing install', () => {
  it('updating to this build with a settings record and no version stored: due, nothing written', async () => {
    const probe = earlierUse(false);
    const rec = memoryRecord({ notificationsEnabled: false, usageNoticeShownAt: '2026-11-19T09:00:00.000Z' });
    await launch(rec.persistence);

    expect(probe).not.toHaveBeenCalled();
    expect(store().privacyNoticeAcknowledged).toBeNull();
    expect(due()).toBe(true);
    expect(rec.saved).toHaveLength(0);
  });

  it('with no settings record but earlier use in the database: due, nothing written', async () => {
    earlierUse(true);
    const rec = memoryRecord(null);
    await launch(rec.persistence);

    expect(due()).toBe(true);
    expect(rec.saved).toHaveLength(0);
  });

  it('when the database can’t say: due, the safe way to be wrong, and the settings read as usual', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    earlierUse(new Error('no database'));
    const rec = memoryRecord(null);
    await launch(rec.persistence);

    expect(due()).toBe(true);
    expect(store().loadFailed).toBe(false);
    expect(store().hydrated).toBe(true);
    expect(rec.saved).toHaveLength(0);
    expect(warn).toHaveBeenCalled();
  });

  it('a stored version lower than the build’s: due', async () => {
    await launch(memoryRecord({ privacyNoticeAcknowledged: CURRENT - 1 }).persistence);
    expect(due()).toBe(true);
  });

  it('a stored version equal to or higher than the build’s: not due', async () => {
    await launch(memoryRecord({ privacyNoticeAcknowledged: CURRENT }).persistence);
    expect(due()).toBe(false);
    await launch(memoryRecord({ privacyNoticeAcknowledged: CURRENT + 1 }).persistence);
    expect(due()).toBe(false);
  });

  it('anything stored that isn’t a version reads as none: due', async () => {
    for (const value of ['3', 2.5, 0, -1, true, {}]) {
      await launch(memoryRecord({ privacyNoticeAcknowledged: value } as unknown as Partial<StoredSettings>).persistence);
      expect(store().privacyNoticeAcknowledged).toBeNull();
      expect(due()).toBe(true);
    }
  });
});

describe('never before hydrate', () => {
  it('is not due until the settings have been read, whatever is in memory', () => {
    __setPersistenceForTests(memoryRecord(null).persistence);
    expect(store().hydrated).toBe(false);
    expect(store().privacyNoticeAcknowledged).toBeNull();
    expect(due()).toBe(false);
    expect(selectPrivacyNoticeDue({ hydrated: false, privacyNoticeAcknowledged: null })).toBe(false);
    expect(selectPrivacyNoticeDue({ hydrated: true, privacyNoticeAcknowledged: null })).toBe(true);
  });

  it('a fresh install is never due on the way: hydrated is set only after the version is recorded', async () => {
    let release: ((v: boolean) => void) | null = null;
    __setEarlierUseProbeForTests(() => new Promise<boolean>((r) => (release = r)));
    __setPersistenceForTests(memoryRecord(null).persistence);
    const hydrating = store().hydrate();
    // Until the probe is asked (the record's read comes first).
    for (let i = 0; i < 50 && release === null; i++) await Promise.resolve();
    expect(release).not.toBeNull();
    expect(store().hydrated).toBe(false);
    expect(due()).toBe(false);
    release!(false);
    await hydrating;
    expect(store().hydrated).toBe(true);
    expect(due()).toBe(false);
  });
});

describe('acknowledgePrivacyNotice', () => {
  it('stores the build’s version: not due now, nor after a restart', async () => {
    const rec = memoryRecord({ notificationsEnabled: false });
    await launch(rec.persistence);
    expect(due()).toBe(true);

    await expect(store().acknowledgePrivacyNotice()).resolves.toBe(true);
    expect(due()).toBe(false);
    expect(rec.saved.at(-1)).toMatchObject({ privacyNoticeAcknowledged: CURRENT, notificationsEnabled: false });

    await launch(rec.persistence);
    expect(store().privacyNoticeAcknowledged).toBe(CURRENT);
    expect(due()).toBe(false);
  });

  it('raises a lower stored version, and keeps a higher one', async () => {
    const lower = memoryRecord({ privacyNoticeAcknowledged: CURRENT - 1 });
    await launch(lower.persistence);
    await store().acknowledgePrivacyNotice();
    expect(lower.stored()).toMatchObject({ privacyNoticeAcknowledged: CURRENT });

    const higher = memoryRecord({ privacyNoticeAcknowledged: CURRENT + 1 });
    await launch(higher.persistence);
    await store().acknowledgePrivacyNotice();
    expect(higher.stored()).toMatchObject({ privacyNoticeAcknowledged: CURRENT + 1 });
  });

  it('resolves false when the write doesn’t land, and still turns the notice off for this run', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setPersistenceForTests({
      load: async () => ({ notificationsEnabled: false }),
      save: async () => {
        throw new Error('storage');
      },
    });
    await store().hydrate();
    await expect(store().acknowledgePrivacyNotice()).resolves.toBe(false);
    expect(due()).toBe(false);
  });

  it('while the record can’t be read: due, and the acknowledgement lands once it reads', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const rec = memoryRecord({ notificationsEnabled: false }, { loadThrows: true });
    await launch(rec.persistence);
    expect(store().loadFailed).toBe(true);
    expect(due()).toBe(true);

    await expect(store().acknowledgePrivacyNotice()).resolves.toBe(true);
    expect(due()).toBe(false);
    // Held: nothing written over a record that may only have failed to read.
    expect(rec.saved).toHaveLength(0);

    rec.heal();
    await store().retryLoad();
    expect(rec.stored()).toMatchObject({ notificationsEnabled: false, privacyNoticeAcknowledged: CURRENT });
    expect(due()).toBe(false);
  });

  it('counts nothing: no usage event, at a fresh install’s hydrate or an acknowledgement; only the record is written', async () => {
    const { track } = jest.requireMock('@/analytics/track') as { track: jest.Mock };
    earlierUse(false);
    const rec = memoryRecord(null);
    await launch(rec.persistence);
    __setPersistenceForTests(memoryRecord({}).persistence);
    await store().hydrate();
    await store().acknowledgePrivacyNotice();
    expect(track).not.toHaveBeenCalled();
    expect(rec.saved).toHaveLength(1);
  });
});

describe('the record keeps its shape until there is a version', () => {
  it('a write with none leaves the key out, as earlier builds wrote it', async () => {
    const rec = memoryRecord({});
    await launch(rec.persistence);
    await store().setStreakShown(false);
    expect(rec.saved.at(-1)).not.toHaveProperty('privacyNoticeAcknowledged');
  });
});

describe('resetToDefaults (the playtest loader)', () => {
  it('starts as a fresh install does: the version recorded, nothing shown', async () => {
    const rec = memoryRecord({ notificationsEnabled: false });
    await launch(rec.persistence);
    expect(due()).toBe(true);
    await store().resetToDefaults();
    expect(due()).toBe(false);
    expect(rec.saved.at(-1)).toMatchObject({ privacyNoticeAcknowledged: CURRENT });
  });
});

describe('everyone alike', () => {
  afterEach(() => useAgeStore.setState({ bucket: null, localOnly: false, settled: true }));

  it('an under-13 (local-only) phone: due exactly as for anyone, and the acknowledgement works the same', async () => {
    useAgeStore.setState({ bucket: { lowerBound: null, upperBound: 12 }, localOnly: true, settled: true });
    const rec = memoryRecord({ notificationsEnabled: false });
    await launch(rec.persistence);
    expect(due()).toBe(true);
    await store().acknowledgePrivacyNotice();
    expect(due()).toBe(false);
    expect(rec.saved.at(-1)).toMatchObject({ privacyNoticeAcknowledged: CURRENT });
  });

  it('an under-13 fresh install records the version without showing anything', async () => {
    useAgeStore.setState({ bucket: { lowerBound: null, upperBound: 12 }, localOnly: true, settled: true });
    earlierUse(false);
    await launch(memoryRecord(null).persistence);
    expect(due()).toBe(false);
  });
});
