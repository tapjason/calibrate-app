import {
  __setLogDraftPersistenceForTests,
  freshDraft,
  LOG_DRAFT_HOURS,
  useLogDraftStore,
  type LogDraft,
  type LogDraftPersistence,
} from './logDraftStore';

// Step 173 (aggregate B11): a half-typed prediction survives an interruption
// for a day.
const memory = () => {
  let stored: LogDraft | null = null;
  const persistence: LogDraftPersistence = {
    load: async () => stored,
    save: async (d) => {
      stored = d;
    },
  };
  return { persistence, read: () => stored };
};

const now = new Date('2026-11-12T10:00:00.000Z');
const draft = (over: Partial<LogDraft> = {}): LogDraft => ({
  title: 'Rain by Friday',
  category: 'work',
  confidence: 60,
  dueIso: '2026-11-13T12:00:00.000Z',
  savedAt: '2026-11-12T09:00:00.000Z',
  ...over,
});

describe('freshDraft', () => {
  it('offers a draft from within the day', () => {
    expect(freshDraft(draft(), now)).toEqual(draft());
    expect(LOG_DRAFT_HOURS).toBe(24);
  });
  it('drops one past its day, with no words, or of the wrong shape', () => {
    expect(freshDraft(draft({ savedAt: '2026-11-11T09:59:00.000Z' }), now)).toBeNull();
    expect(freshDraft(draft({ title: '  ' }), now)).toBeNull();
    expect(freshDraft({ title: 'x' }, now)).toBeNull();
    expect(freshDraft(null, now)).toBeNull();
  });
  it('keeps the words but not a number that could never be saved', () => {
    expect(freshDraft(draft({ confidence: 101 }), now)?.confidence).toBeNull();
    expect(freshDraft(draft({ confidence: 62.5 }), now)?.confidence).toBeNull();
  });
});

describe('useLogDraftStore', () => {
  afterEach(() => __setLogDraftPersistenceForTests(null));

  it('keeps a draft, offers it back, and clears it', async () => {
    const m = memory();
    __setLogDraftPersistenceForTests(m.persistence);
    const { savedAt: _s, ...rest } = draft();
    await useLogDraftStore.getState().save(rest, now);
    expect(m.read()?.title).toBe('Rain by Friday');
    useLogDraftStore.setState({ draft: null });
    await useLogDraftStore.getState().hydrate(now);
    expect(useLogDraftStore.getState().draft?.title).toBe('Rain by Friday');
    await expect(useLogDraftStore.getState().clear()).resolves.toBe(true);
    expect(m.read()).toBeNull();
  });

  // Re-review round two, 2026-11-19: Erase reads whether the words left the
  // phone; `clear` swallowed a failed removal and said nothing.
  it('says when the stored draft could not be removed, leaving it for the next launch', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const kept = draft();
    __setLogDraftPersistenceForTests({
      load: async () => kept,
      save: async () => {
        throw new Error('storage');
      },
    });
    useLogDraftStore.setState({ draft: kept });

    await expect(useLogDraftStore.getState().clear()).resolves.toBe(false);
    expect(useLogDraftStore.getState().draft).toBeNull();
    await useLogDraftStore.getState().hydrate(now);
    expect(useLogDraftStore.getState().draft?.title).toBe('Rain by Friday');
    warn.mockRestore();
  });

  it('a blank title clears it, and a stale one is dropped on load', async () => {
    const m = memory();
    __setLogDraftPersistenceForTests(m.persistence);
    await useLogDraftStore.getState().save({ ...draft(), title: '' }, now);
    expect(m.read()).toBeNull();
    await m.persistence.save(draft({ savedAt: '2026-11-10T09:00:00.000Z' }));
    await useLogDraftStore.getState().hydrate(now);
    expect(useLogDraftStore.getState().draft).toBeNull();
    expect(m.read()).toBeNull();
  });
});

// 1.2.0's You page: a deleted category leaves a kept draft without it.
describe('useLogDraftStore.forgetCategory', () => {
  afterEach(() => __setLogDraftPersistenceForTests(null));

  const counting = (initial: LogDraft | null, options: { saveThrows?: boolean; loadThrows?: boolean } = {}) => {
    let stored = initial;
    let writes = 0;
    const persistence: LogDraftPersistence = {
      load: async () => {
        if (options.loadThrows) throw new Error('unreadable');
        return stored;
      },
      save: async (d) => {
        if (options.saveThrows) throw new Error('storage');
        writes += 1;
        stored = d;
      },
    };
    return { persistence, read: () => stored, writes: () => writes };
  };

  it('clears the category of the draft in memory and stored, keeping everything else', async () => {
    const kept = draft({ category: 'c-gradschool1' });
    const m = counting(kept);
    __setLogDraftPersistenceForTests(m.persistence);
    useLogDraftStore.setState({ draft: kept });

    await expect(useLogDraftStore.getState().forgetCategory('c-gradschool1')).resolves.toBe(true);

    expect(useLogDraftStore.getState().draft).toEqual({ ...kept, category: null });
    expect(m.read()).toEqual({ ...kept, category: null });
  });

  it('clears it in a stored draft not yet in memory, leaving memory empty', async () => {
    const kept = draft({ category: 'c-gradschool1' });
    const m = counting(kept);
    __setLogDraftPersistenceForTests(m.persistence);

    await expect(useLogDraftStore.getState().forgetCategory('c-gradschool1')).resolves.toBe(true);
    expect(m.read()).toEqual({ ...kept, category: null });
    expect(useLogDraftStore.getState().draft).toBeNull();
  });

  it('writes nothing for a draft under another category, or no draft', async () => {
    const kept = draft({ category: 'health' });
    const m = counting(kept);
    __setLogDraftPersistenceForTests(m.persistence);
    useLogDraftStore.setState({ draft: kept });
    await expect(useLogDraftStore.getState().forgetCategory('c-gradschool1')).resolves.toBe(true);
    expect(useLogDraftStore.getState().draft).toEqual(kept);

    const empty = counting(null);
    __setLogDraftPersistenceForTests(empty.persistence);
    await expect(useLogDraftStore.getState().forgetCategory('c-gradschool1')).resolves.toBe(true);
    expect(m.writes() + empty.writes()).toBe(0);
  });

  it('says so when the write fails, and memory keeps the draft as stored', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const kept = draft({ category: 'c-gradschool1' });
    __setLogDraftPersistenceForTests(counting(kept, { saveThrows: true }).persistence);
    useLogDraftStore.setState({ draft: kept });

    await expect(useLogDraftStore.getState().forgetCategory('c-gradschool1')).resolves.toBe(false);
    expect(useLogDraftStore.getState().draft).toEqual(kept);
    warn.mockRestore();
  });

  it('a stored draft that cannot be read holds nothing to clear', async () => {
    const m = counting(null, { loadThrows: true });
    __setLogDraftPersistenceForTests(m.persistence);
    await expect(useLogDraftStore.getState().forgetCategory('c-gradschool1')).resolves.toBe(true);
    expect(m.writes()).toBe(0);
  });
});
