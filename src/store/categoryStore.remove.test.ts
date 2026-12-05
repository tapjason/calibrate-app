// Deleting a category (1.2.0's You page, YOU_REDESIGN.md "Decided" 4): only
// one the person added, with no prediction of any status filed under it, and
// never the last one Log still shows. It removes the device-local row and a
// kept Log draft's category, and nothing in the record.

import { listCategoryDefs } from '@/db/categories';
import { getDb, setDbForTests } from '@/db/client';
import { deletePrediction, insertPrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import type { Category, Prediction } from '@/types';

import { useAuthStore } from './authStore';
import {
  CategoryDeleteRefused,
  categoryDeleteRefusal,
  categoryLabel,
  categoryOptions,
  isCategoryFiled,
  useCategoryStore,
} from './categoryStore';
import {
  __setLogDraftPersistenceForTests,
  useLogDraftStore,
  type LogDraft,
  type LogDraftPersistence,
} from './logDraftStore';
import { useStatsStore } from './statsStore';

/** A Log draft kept in memory, as AsyncStorage would keep it. */
function draftStorage(initial: LogDraft | null = null, options: { saveThrows?: boolean } = {}) {
  let stored = initial;
  let writes = 0;
  const persistence: LogDraftPersistence = {
    load: async () => stored,
    save: async (d) => {
      if (options.saveThrows) throw new Error('storage full');
      writes += 1;
      stored = d;
    },
  };
  return { persistence, read: () => stored, writes: () => writes };
}

const draft = (over: Partial<LogDraft> = {}): LogDraft => ({
  title: 'Submit the thesis outline',
  category: 'work',
  confidence: 65,
  dueIso: '2026-12-05T12:00:00.000Z',
  savedAt: '2026-12-04T09:00:00.000Z',
  ...over,
});

const userId = () => useAuthStore.getState().userId as string;

const prediction = (over: Partial<Prediction> & Pick<Prediction, 'id'>): Prediction => ({
  user_id: userId(),
  title: 'Finish the chapter',
  category: 'work',
  confidence: 70,
  created_at: '2026-11-01T09:00:00.000Z',
  due_date: '2026-11-03T12:00:00.000Z',
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
  ...over,
});

const store = () => useCategoryStore.getState();

/** The refusal `remove(id)` throws, or a failure if it didn't refuse. */
async function refusalOf(id: Category): Promise<CategoryDeleteRefused> {
  try {
    await store().remove(id);
  } catch (e) {
    expect(e).toBeInstanceOf(CategoryDeleteRefused);
    return e as CategoryDeleteRefused;
  }
  throw new Error(`remove(${id}) did not refuse`);
}

/** Every table the record and its counts live in, as rows. */
async function recordTables(): Promise<Record<string, unknown[]>> {
  const db = getDb();
  const tables = [
    'predictions',
    'prediction_deletions',
    'prediction_postponements',
    'prediction_refiles',
    'prediction_category_origins',
    'user_stats',
    'category_stats',
  ];
  const out: Record<string, unknown[]> = {};
  for (const t of tables) out[t] = await db.all(`SELECT * FROM ${t} ORDER BY 1, 2`);
  return out;
}

let drafts: ReturnType<typeof draftStorage>;

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  useCategoryStore.setState({ defs: [], filed: null });
  await useAuthStore.getState().initialize();
  drafts = draftStorage();
  __setLogDraftPersistenceForTests(drafts.persistence);
});

afterEach(() => {
  __setLogDraftPersistenceForTests(null);
  setDbForTests(null);
});

describe('categoryStore.remove: allowed', () => {
  it('deletes an added category with nothing filed under it: its row, name and icon', async () => {
    const id = await store().add('Grad school');
    await store().setIcon(id, { kind: 'image', uri: 'data:image/png;base64,iVBORw0KGgo=' });
    const other = await store().add('Family');

    await store().remove(id);

    expect((await listCategoryDefs(userId())).map((d) => d.id)).toEqual([other]);
    expect(store().defs.map((d) => d.id)).toEqual([other]);
    expect(categoryOptions()).not.toContain(id);
    // Nothing carries the id, but were one to reach the phone it reads as
    // any id with no row does.
    expect(categoryLabel(id)).toBe('Other');
    expect(await getDb().all(`SELECT * FROM categories WHERE id = ?`, [id])).toEqual([]);
  });

  it('deletes a hidden added category', async () => {
    const id = await store().add('Old job');
    await store().setHidden(id, true);
    await store().remove(id);
    expect(store().defs).toEqual([]);
  });

  it('deletes one whose predictions were all deleted: a tombstone files nothing', async () => {
    const id = await store().add('Grad school');
    await insertPrediction(prediction({ id: 'p1', category: id }));
    await deletePrediction('p1', { counted: true });

    await store().remove(id);
    expect(store().defs).toEqual([]);
  });

  it('deletes an added category that is shown while others are too', async () => {
    for (const c of ['work', 'health', 'finance', 'social'] as const) {
      await store().setHidden(c, true);
    }
    const id = await store().add('Grad school');
    // 'personal' is still shown, so this one isn't the last.
    await store().remove(id);
    expect(categoryOptions()).toEqual(['personal']);
  });

  it('refreshes what is filed afterwards', async () => {
    const id = await store().add('Grad school');
    await insertPrediction(prediction({ id: 'p1', category: 'health' }));
    await store().remove(id);
    expect(store().filed).toEqual(['health']);
  });
});

describe('categoryStore.remove: refused, changing nothing', () => {
  it.each(['work', 'health', 'finance', 'social', 'personal'] as const)(
    'refuses the built-in %s, even renamed and hidden',
    async (id) => {
      await store().rename(id, 'Renamed one');
      await store().setHidden(id, true);
      const before = await listCategoryDefs(userId());

      const refusal = await refusalOf(id);
      expect(refusal.reason).toBe('built-in');
      expect(refusal.name).toBe('CategoryDeleteRefused');
      expect(refusal.message).toBe('A built-in category can be hidden, not deleted.');
      expect(await listCategoryDefs(userId())).toEqual(before);
    },
  );

  it('refuses an id with no row on this phone', async () => {
    const refusal = await refusalOf('c-neveradded');
    expect(refusal.reason).toBe('not-found');
    expect(refusal.message).toBe('That category is already gone.');
  });

  it("refuses another account's category: this account has no row for it", async () => {
    const id = await store().add('Grad school');
    const mine = userId();
    await getDb().run(`UPDATE categories SET user_id = 'someone-else' WHERE user_id = ?`, [mine]);
    expect((await refusalOf(id)).reason).toBe('not-found');
    expect(await listCategoryDefs('someone-else')).toHaveLength(1);
  });

  it.each<[string, Partial<Prediction>]>([
    ['open', { status: 'pending' }],
    ['answered Yes', { status: 'resolved_yes', resolved_at: '2026-11-03T19:00:00.000Z' }],
    ['answered No', { status: 'resolved_no', resolved_at: '2026-11-03T19:00:00.000Z' }],
    ["answered Can't tell", { status: 'skipped', resolved_at: '2026-11-03T19:00:00.000Z' }],
  ])('refuses one with a prediction %s filed under it', async (_name, over) => {
    const id = await store().add('Grad school');
    await insertPrediction(prediction({ id: 'p1', category: id, ...over }));
    const before = await recordTables();

    const refusal = await refusalOf(id);
    expect(refusal.reason).toBe('filed');
    expect(refusal.message).toBe('Something is filed under it, so it can be hidden but not deleted.');
    expect(store().defs.map((d) => d.name)).toEqual(['Grad school']);
    expect(await listCategoryDefs(userId())).toHaveLength(1);
    expect(await recordTables()).toEqual(before);
  });

  it('checks the database, not a list read before a prediction was saved', async () => {
    const id = await store().add('Grad school');
    // Read while nothing was filed: Delete would have been offered.
    await store().loadFiled();
    expect(categoryDeleteRefusal(id)).toBeNull();
    // Then a prediction is saved under it, and the list isn't read again.
    await insertPrediction(prediction({ id: 'p1', category: id }));

    expect((await refusalOf(id)).reason).toBe('filed');
    expect(await listCategoryDefs(userId())).toHaveLength(1);
  });

  it('refuses the last category Log still shows', async () => {
    const id = await store().add('Grad school');
    for (const c of ['work', 'health', 'finance', 'social', 'personal'] as const) {
      await store().setHidden(c, true);
    }
    expect(categoryOptions()).toEqual([id]);

    const refusal = await refusalOf(id);
    expect(refusal.reason).toBe('last-shown');
    expect(refusal.message).toBe('Keep at least one category on: logging needs one.');
    expect(categoryOptions()).toEqual([id]);
  });

  it('leaves a kept Log draft alone when it refuses', async () => {
    const id = await store().add('Grad school');
    await insertPrediction(prediction({ id: 'p1', category: id }));
    const kept = draft({ category: id });
    useLogDraftStore.setState({ draft: kept });
    await drafts.persistence.save(kept);
    const writes = drafts.writes();

    await refusalOf(id);
    expect(useLogDraftStore.getState().draft).toEqual(kept);
    expect(drafts.read()).toEqual(kept);
    expect(drafts.writes()).toBe(writes);
  });
});

describe('categoryStore.remove: the kept Log draft', () => {
  it("clears a kept draft's category and keeps its words, number, date and day", async () => {
    const id = await store().add('Grad school');
    const kept = draft({ category: id });
    useLogDraftStore.setState({ draft: kept });
    await drafts.persistence.save(kept);

    await store().remove(id);

    const expected = { ...kept, category: null };
    expect(useLogDraftStore.getState().draft).toEqual(expected);
    expect(drafts.read()).toEqual(expected);
  });

  it('clears it in a stored draft that has not been read into memory yet', async () => {
    const id = await store().add('Grad school');
    const kept = draft({ category: id });
    await drafts.persistence.save(kept);
    expect(useLogDraftStore.getState().draft).toBeNull();

    await store().remove(id);

    expect(drafts.read()).toEqual({ ...kept, category: null });
    // Offered back at the next read as it was, with no category.
    await useLogDraftStore.getState().hydrate(new Date('2026-12-04T10:00:00.000Z'));
    expect(useLogDraftStore.getState().draft).toEqual({ ...kept, category: null });
  });

  it('leaves a draft filed under another category untouched, with no write', async () => {
    const id = await store().add('Grad school');
    const kept = draft({ category: 'health' });
    useLogDraftStore.setState({ draft: kept });
    await drafts.persistence.save(kept);
    const writes = drafts.writes();

    await store().remove(id);

    expect(useLogDraftStore.getState().draft).toEqual(kept);
    expect(drafts.writes()).toBe(writes);
  });

  it('a draft that cannot be written undoes the delete: a plain failure, the row and draft as they were', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const id = await store().add('Grad school');
    const kept = draft({ category: id });
    const failing = draftStorage(kept, { saveThrows: true });
    __setLogDraftPersistenceForTests(failing.persistence);
    useLogDraftStore.setState({ draft: kept });

    let thrown: unknown = null;
    try {
      await store().remove(id);
    } catch (e) {
      thrown = e;
    }

    expect(thrown).toBeInstanceOf(Error);
    expect(thrown).not.toBeInstanceOf(CategoryDeleteRefused);
    expect((thrown as Error).message).toBe("Couldn't delete that. Try again.");
    // Rolled back: the row is still on the phone, and still offered.
    expect((await listCategoryDefs(userId())).map((d) => d.id)).toEqual([id]);
    expect(categoryLabel(id)).toBe('Grad school');
    // The draft keeps the category it still has a row for.
    expect(useLogDraftStore.getState().draft).toEqual(kept);
    expect(failing.read()).toEqual(kept);
    warn.mockRestore();
  });
});

describe('categoryStore.remove: the record', () => {
  it('changes no prediction, score, badge or count', async () => {
    const id = await store().add('Grad school');
    const family = await store().add('Family');
    // A record in other categories: answered, open, moved and deleted ones.
    for (let i = 0; i < 25; i += 1) {
      await insertPrediction(
        prediction({
          id: `h${i}`,
          category: i % 2 ? 'health' : family,
          confidence: 60 + (i % 4) * 10,
          status: i % 3 ? 'resolved_yes' : 'resolved_no',
          resolved_at: '2026-11-03T19:00:00.000Z',
        }),
      );
    }
    await insertPrediction(prediction({ id: 'open1', category: family }));
    await insertPrediction(prediction({ id: 'gone1', category: 'work' }));
    await deletePrediction('gone1', { counted: true });
    await getDb().run(
      `INSERT INTO prediction_refiles (prediction_id, user_id, moved_at, from_category, to_category)
         VALUES ('h1', ?, '2026-11-03T20:00:00.000Z', ?, 'health')`,
      [userId(), id],
    );
    await getDb().run(
      `INSERT INTO prediction_category_origins (prediction_id, user_id, from_category, changed_at)
         VALUES ('open1', ?, ?, '2026-11-02T08:00:00.000Z')`,
      [userId(), id],
    );
    await useStatsStore.getState().recomputeForUser(userId());
    const before = await recordTables();
    const statsBefore = useStatsStore.getState().categoryStats;
    expect(before.predictions).toHaveLength(26);
    expect(before.category_stats.length).toBeGreaterThan(0);

    await store().remove(id);

    // The integrity counts remember the deleted id as a "from" category, and
    // compare ids only: they stay exactly as they were.
    expect(await recordTables()).toEqual(before);
    expect(useStatsStore.getState().categoryStats).toEqual(statsBefore);
  });
});

describe('what is filed, for offering Delete', () => {
  it('is unknown until read, then per id from the database', async () => {
    const id = await store().add('Grad school');
    useCategoryStore.setState({ filed: null });
    expect(isCategoryFiled(id)).toBeNull();
    // Nothing is offered before the database has answered.
    expect(categoryDeleteRefusal(id)).toBe('filed');

    await insertPrediction(prediction({ id: 'p1', category: 'health', status: 'skipped' }));
    await expect(store().loadFiled()).resolves.toEqual(['health']);
    expect(isCategoryFiled('health')).toBe(true);
    expect(isCategoryFiled(id)).toBe(false);
    expect(categoryDeleteRefusal(id)).toBeNull();
  });

  it('is read with the rows by load, and dropped with no user', async () => {
    await insertPrediction(prediction({ id: 'p1', category: 'finance' }));
    await store().load();
    expect(store().filed).toEqual(['finance']);

    useAuthStore.setState({ userId: null });
    await store().load();
    expect(store().filed).toBeNull();
  });

  it('gives the same reasons remove would, from the lists in memory', async () => {
    const id = await store().add('Grad school');
    const used = await store().add('Family');
    await insertPrediction(prediction({ id: 'p1', category: used }));
    await store().loadFiled();

    expect(categoryDeleteRefusal('health')).toBe('built-in');
    expect(categoryDeleteRefusal('c-neveradded')).toBe('not-found');
    expect(categoryDeleteRefusal(used)).toBe('filed');
    expect(categoryDeleteRefusal(id)).toBeNull();

    for (const c of ['work', 'health', 'finance', 'social', 'personal'] as const) {
      await store().setHidden(c, true);
    }
    await store().setHidden(used, true);
    expect(categoryDeleteRefusal(id)).toBe('last-shown');
  });
});
