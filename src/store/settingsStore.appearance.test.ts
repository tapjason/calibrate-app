// The stored appearance choice (roadmap D84, the owner, 2026-12-04): System,
// Light or Dark, kept on the phone and applied again at every launch, since
// iOS holds `Appearance.setColorScheme`'s override in memory only. The
// platform call is swapped for a recorder (`__setColorSchemeApplierForTests`)
// except in the tests of the real one, which edit react-native's Appearance.

import { Appearance } from 'react-native';

import {
  __setColorSchemeApplierForTests,
  __setPersistenceForTests,
  useSettingsStore,
  type ColorSchemeOverride,
  type SettingsPersistence,
  type StoredSettings,
} from './settingsStore';

/** A record in memory; every save kept. `loadThrows` fails every read. */
function memoryRecord(
  initial: Partial<StoredSettings> | null = null,
  options: { loadThrows?: boolean } = {},
) {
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

/** The platform calls, recorded. */
function recordCalls() {
  const calls: ColorSchemeOverride[] = [];
  __setColorSchemeApplierForTests((scheme) => {
    calls.push(scheme);
  });
  return calls;
}

/** A fresh launch: a new store over `persistence`, nothing applied yet. */
function launch(persistence: SettingsPersistence): ColorSchemeOverride[] {
  __setPersistenceForTests(persistence);
  return recordCalls();
}

const store = () => useSettingsStore.getState();

let warn: jest.SpyInstance;
beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  warn.mockRestore();
  __setColorSchemeApplierForTests(null);
  __setPersistenceForTests(null);
});

describe('settingsStore: appearance (D84)', () => {
  it("is 'system' by default, and a launch with nothing chosen makes no platform call", async () => {
    const calls = launch(memoryRecord(null).persistence);
    expect(store().appearance).toBe('system');

    await store().hydrate();
    expect(store().appearance).toBe('system');
    expect(calls).toEqual([]);
  });

  it("reads 'system' from a record an earlier build wrote, with no call, and keeps its shape on the next write", async () => {
    const rec = memoryRecord({ notificationsEnabled: false, streakShown: false });
    const calls = launch(rec.persistence);
    await store().hydrate();

    expect(store().appearance).toBe('system');
    expect(calls).toEqual([]);
    // Another setting's write leaves it out: nothing chosen, nothing written.
    await store().setDigestEnabled(false);
    expect(rec.saved.at(-1)).not.toHaveProperty('appearance');
    expect(rec.saved.at(-1)).toMatchObject({ notificationsEnabled: false, streakShown: false });
  });

  it.each<['light' | 'dark' | 'system', ColorSchemeOverride]>([
    ['light', 'light'],
    ['dark', 'dark'],
    ['system', 'unspecified'],
  ])('setAppearance(%s) hands the platform %s, and never null', async (choice, scheme) => {
    const rec = memoryRecord(null);
    const calls = launch(rec.persistence);
    await store().hydrate();

    await store().setAppearance(choice);

    expect(store().appearance).toBe(choice);
    expect(calls).toEqual([scheme]);
    expect(calls).not.toContain(null);
  });

  it('applies the choice before the write', async () => {
    const order: string[] = [];
    __setPersistenceForTests({
      load: async () => null,
      save: async () => {
        order.push('write');
      },
    });
    __setColorSchemeApplierForTests((scheme) => {
      order.push(`apply ${scheme}`);
    });

    await store().setAppearance('dark');
    expect(order).toEqual(['apply dark', 'write']);
  });

  it("stores 'light' and 'dark', and leaves 'system' out of the record", async () => {
    const rec = memoryRecord(null);
    launch(rec.persistence);
    await store().hydrate();

    await store().setAppearance('dark');
    expect(rec.saved.at(-1)?.appearance).toBe('dark');
    await store().setAppearance('light');
    expect(rec.saved.at(-1)?.appearance).toBe('light');
    await store().setAppearance('system');
    expect(rec.saved.at(-1)).not.toHaveProperty('appearance');
  });

  it('is applied again at the next launch, inside hydrate, before it resolves', async () => {
    const rec = memoryRecord(null);
    launch(rec.persistence);
    await store().hydrate();
    await store().setAppearance('dark');

    // A new launch over the same record: iOS has forgotten the override.
    const calls = launch(rec.persistence);
    expect(store().appearance).toBe('system');
    const hydrating = store().hydrate();
    await hydrating;
    expect(store().appearance).toBe('dark');
    expect(calls).toEqual(['dark']);
    // Nothing written just for reading it.
    expect(rec.saved).toHaveLength(1);
  });

  it('a light choice survives a launch too', async () => {
    const calls = launch(memoryRecord({ appearance: 'light' }).persistence);
    await store().hydrate();
    expect(store().appearance).toBe('light');
    expect(calls).toEqual(['light']);
  });

  it.each<[string, unknown]>([
    ['a word that is not a choice', 'sepia'],
    ['the platform value', 'unspecified'],
    ['a number', 2],
    ['null', null],
    ['an object', { scheme: 'dark' }],
    ['different case', 'Dark'],
  ])("reads %s as 'system', with no call", async (_name, value) => {
    const rec = memoryRecord({ appearance: value } as unknown as Partial<StoredSettings>);
    const calls = launch(rec.persistence);
    await store().hydrate();

    expect(store().appearance).toBe('system');
    expect(calls).toEqual([]);
    // The next write leaves the bad value out.
    await store().setStreakShown(false);
    expect(rec.saved.at(-1)).not.toHaveProperty('appearance');
  });

  it("stores 'system' for anything setAppearance is handed that isn't a choice", async () => {
    const rec = memoryRecord({ appearance: 'dark' });
    const calls = launch(rec.persistence);
    await store().hydrate();

    await store().setAppearance('sepia' as never);
    expect(store().appearance).toBe('system');
    expect(calls).toEqual(['dark', 'unspecified']);
    expect(rec.saved.at(-1)).not.toHaveProperty('appearance');
  });

  it('a failing platform call never breaks hydrate, and the next apply tries again', async () => {
    const rec = memoryRecord({ appearance: 'dark', streakShown: false });
    __setPersistenceForTests(rec.persistence);
    const tries: ColorSchemeOverride[] = [];
    __setColorSchemeApplierForTests((scheme) => {
      tries.push(scheme);
      throw new Error('no native module');
    });

    await expect(store().hydrate()).resolves.toBeUndefined();

    expect(store()).toMatchObject({
      hydrated: true,
      loadFailed: false,
      appearance: 'dark',
      streakShown: false,
    });
    expect(tries).toEqual(['dark']);
    expect(warn).toHaveBeenCalledWith('[settings] could not apply the appearance:', 'no native module');

    // The choice is still the person's: a setter stores it, and tries again.
    await expect(store().setAppearance('light')).resolves.toBeUndefined();
    expect(store().appearance).toBe('light');
    expect(rec.saved.at(-1)?.appearance).toBe('light');
    expect(tries).toEqual(['dark', 'light']);
  });

  it('a failed call is not taken as applied: a later hydrate tries again', async () => {
    const rec = memoryRecord({ appearance: 'dark' });
    __setPersistenceForTests(rec.persistence);
    let fail = true;
    const tries: ColorSchemeOverride[] = [];
    __setColorSchemeApplierForTests((scheme) => {
      tries.push(scheme);
      if (fail) throw new Error('not yet');
    });
    await store().hydrate();
    fail = false;

    useSettingsStore.setState({ hydrated: false });
    await store().hydrate();
    expect(tries).toEqual(['dark', 'dark']);

    // Applied now: a third read of the same record makes no call.
    await store().hydrate();
    expect(tries).toEqual(['dark', 'dark']);
  });

  it('a record that reads late (retryLoad) brings its appearance to the screen', async () => {
    const rec = memoryRecord({ appearance: 'dark' }, { loadThrows: true });
    const calls = launch(rec.persistence);
    await store().hydrate();
    expect(store()).toMatchObject({ loadFailed: true, appearance: 'system' });
    expect(calls).toEqual([]);

    rec.heal();
    await store().retryLoad();
    expect(store()).toMatchObject({ loadFailed: false, appearance: 'dark' });
    expect(calls).toEqual(['dark']);
  });

  it('a choice made while the record cannot be read is stored and applied', async () => {
    const rec = memoryRecord(null, { loadThrows: true });
    const calls = launch(rec.persistence);
    await store().hydrate();

    await store().setAppearance('light');
    expect(calls).toEqual(['light']);
    // The person's own choice: stored, starting a new record.
    expect(rec.saved.at(-1)?.appearance).toBe('light');
    expect(store().loadFailed).toBe(false);
  });

  it('resetToDefaults goes back to following the phone', async () => {
    const rec = memoryRecord({ appearance: 'dark' });
    const calls = launch(rec.persistence);
    await store().hydrate();

    await store().resetToDefaults();
    expect(store().appearance).toBe('system');
    expect(calls).toEqual(['dark', 'unspecified']);
    expect(rec.saved.at(-1)).not.toHaveProperty('appearance');
  });

  it('is never synced or cleared by the resets Erase and account deletion make', async () => {
    const rec = memoryRecord({ appearance: 'dark' });
    launch(rec.persistence);
    await store().hydrate();

    // What Erase and a confirmed deletion reset in settings (authStore).
    await store().setCardHiddenCategories([]);
    await store().setStreakMomentDay(null);
    await store().forgetUsageNoticeShown();

    expect(store().appearance).toBe('dark');
    expect(rec.saved.at(-1)?.appearance).toBe('dark');
  });
});

describe('settingsStore: the platform appearance call', () => {
  // The real applier (`__setColorSchemeApplierForTests(null)`), over
  // react-native's Appearance as the test runner provides it.
  const original = Object.getOwnPropertyDescriptor(Appearance, 'setColorScheme');

  afterEach(() => {
    if (original) Object.defineProperty(Appearance, 'setColorScheme', original);
  });

  function replaceSetColorScheme(value: unknown): void {
    Object.defineProperty(Appearance, 'setColorScheme', {
      value,
      configurable: true,
      writable: true,
    });
  }

  it("calls Appearance.setColorScheme with the platform's value", async () => {
    const setColorScheme = jest.fn();
    replaceSetColorScheme(setColorScheme);
    const rec = memoryRecord({ appearance: 'dark' });
    __setPersistenceForTests(rec.persistence);
    __setColorSchemeApplierForTests(null);

    await store().hydrate();
    expect(setColorScheme).toHaveBeenCalledWith('dark');

    await store().setAppearance('system');
    expect(setColorScheme).toHaveBeenLastCalledWith('unspecified');
    expect(setColorScheme).not.toHaveBeenCalledWith(null);
  });

  it('on web, where Appearance has no setColorScheme, calls nothing and still stores the choice', async () => {
    replaceSetColorScheme(undefined);
    const rec = memoryRecord({ appearance: 'light' });
    __setPersistenceForTests(rec.persistence);
    __setColorSchemeApplierForTests(null);

    await expect(store().hydrate()).resolves.toBeUndefined();
    expect(store()).toMatchObject({ hydrated: true, loadFailed: false, appearance: 'light' });

    await expect(store().setAppearance('dark')).resolves.toBeUndefined();
    expect(store().appearance).toBe('dark');
    expect(rec.saved.at(-1)?.appearance).toBe('dark');
    // Nothing went wrong, so nothing is logged.
    expect(warn).not.toHaveBeenCalled();
  });

  it('a throw from Appearance.setColorScheme never breaks hydrate', async () => {
    replaceSetColorScheme(() => {
      throw new Error('native module missing');
    });
    const rec = memoryRecord({ appearance: 'dark', notificationsEnabled: false });
    __setPersistenceForTests(rec.persistence);
    __setColorSchemeApplierForTests(null);

    await expect(store().hydrate()).resolves.toBeUndefined();
    expect(store()).toMatchObject({
      hydrated: true,
      loadFailed: false,
      appearance: 'dark',
      notificationsEnabled: false,
    });
    expect(warn).toHaveBeenCalledWith(
      '[settings] could not apply the appearance:',
      'native module missing',
    );
  });
});
