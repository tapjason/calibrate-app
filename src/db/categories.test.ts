// countLocalOnlyCategories (review round 6): what the sign-out question
// counts before it removes the person's own categories, which live only on
// this phone (roadmap D39, D40).

import type { CategoryDef, Prediction } from '@/types';

import {
  countLocalOnlyCategories,
  deleteUnfiledCategoryDef,
  hasPredictionsInCategory,
  listCategoryDefs,
  listFiledCategoryIds,
  upsertCategoryDef,
} from './categories';
import { getDb, setDbForTests } from './client';
import { deletePrediction, insertPrediction } from './predictions';
import { createTestDb } from './testing';

const def = (over: Partial<CategoryDef> & Pick<CategoryDef, 'id'>): CategoryDef => ({
  user_id: 'me',
  name: null,
  icon: null,
  hidden: false,
  position: 0,
  created_at: '2026-11-01T00:00:00.000Z',
  ...over,
});

beforeEach(async () => {
  setDbForTests(await createTestDb());
});

afterEach(() => {
  setDbForTests(null);
});

describe('countLocalOnlyCategories', () => {
  it('is 0 with no rows', async () => {
    expect(await countLocalOnlyCategories('me')).toBe(0);
  });

  it('counts one added, renamed, given an emoji or a picture, or hidden', async () => {
    await upsertCategoryDef(def({ id: 'c-thesis0001', name: 'Thesis', position: 1 }));
    await upsertCategoryDef(def({ id: 'health', name: 'Body' }));
    await upsertCategoryDef(def({ id: 'work', icon: { kind: 'emoji', emoji: '💼' } }));
    await upsertCategoryDef(
      def({ id: 'finance', icon: { kind: 'image', uri: 'data:image/png;base64,AAAA' } }),
    );
    await upsertCategoryDef(def({ id: 'social', hidden: true }));
    expect(await listCategoryDefs('me')).toHaveLength(5);
    expect(await countLocalOnlyCategories('me')).toBe(5);
  });

  it('leaves out a built-in back to its own word, default symbol and shown', async () => {
    await upsertCategoryDef(def({ id: 'personal' }));
    // An empty name or icon reads as none, as the category list reads it.
    await getDb().run(
      `INSERT INTO categories (id, user_id, name, hidden, position, created_at, icon_emoji, icon_image)
         VALUES ('health', 'me', '', 0, 0, '2026-11-01T00:00:00.000Z', '', '')`,
    );
    expect(await countLocalOnlyCategories('me')).toBe(0);
  });

  it('counts an added one even without a name: its id never leaves the phone either', async () => {
    await getDb().run(
      `INSERT INTO categories (id, user_id, name, hidden, position, created_at)
         VALUES ('c-noname0001', 'me', NULL, 0, 1, '2026-11-01T00:00:00.000Z')`,
    );
    expect(await countLocalOnlyCategories('me')).toBe(1);
  });

  it("counts only this account's", async () => {
    await upsertCategoryDef(def({ id: 'c-mine000001', name: 'Mine', position: 1 }));
    await upsertCategoryDef(def({ id: 'c-theirs0001', user_id: 'them', name: 'Theirs', position: 1 }));
    await upsertCategoryDef(def({ id: 'health', user_id: 'them', hidden: true }));
    expect(await countLocalOnlyCategories('me')).toBe(1);
    expect(await countLocalOnlyCategories('them')).toBe(2);
    expect(await countLocalOnlyCategories('nobody')).toBe(0);
  });
});

// 1.2.0's You page (YOU_REDESIGN.md, "Decided" 4): a category the person added
// can be deleted while nothing is filed under it.
describe('deleting a category', () => {
  const prediction = (over: Partial<Prediction> & Pick<Prediction, 'id'>): Prediction => ({
    user_id: 'me',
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

  const ADDED = 'c-gradschool1';

  describe('listFiledCategoryIds and hasPredictionsInCategory', () => {
    it('are empty with no predictions', async () => {
      expect(await listFiledCategoryIds()).toEqual([]);
      expect(await hasPredictionsInCategory(ADDED)).toBe(false);
    });

    it.each<[string, Partial<Prediction>]>([
      ['open', { status: 'pending' }],
      ['answered Yes', { status: 'resolved_yes', resolved_at: '2026-11-03T19:00:00.000Z' }],
      ['answered No', { status: 'resolved_no', resolved_at: '2026-11-03T19:00:00.000Z' }],
      ["answered Can't tell", { status: 'skipped', resolved_at: '2026-11-03T19:00:00.000Z' }],
    ])('count a prediction %s', async (_name, over) => {
      await insertPrediction(prediction({ id: 'p1', category: ADDED, ...over }));
      expect(await listFiledCategoryIds()).toEqual([ADDED]);
      expect(await hasPredictionsInCategory(ADDED)).toBe(true);
    });

    it("list each id once, any account's, and nothing that isn't filed", async () => {
      await insertPrediction(prediction({ id: 'p1', category: ADDED }));
      await insertPrediction(prediction({ id: 'p2', category: ADDED, status: 'resolved_yes' }));
      await insertPrediction(prediction({ id: 'p3', category: 'health', user_id: 'someone-else' }));
      expect((await listFiledCategoryIds()).sort()).toEqual([ADDED, 'health'].sort());
      expect(await hasPredictionsInCategory('health')).toBe(true);
      expect(await hasPredictionsInCategory('c-otherone01')).toBe(false);
    });

    it('a deleted prediction (a tombstone) files nothing', async () => {
      await insertPrediction(prediction({ id: 'p1', category: ADDED }));
      await deletePrediction('p1', { counted: true });
      expect(await listFiledCategoryIds()).toEqual([]);
      expect(await hasPredictionsInCategory(ADDED)).toBe(false);
    });
  });

  describe('deleteUnfiledCategoryDef', () => {
    it('removes the row whole, its name and picture with it, and only that row', async () => {
      await upsertCategoryDef(
        def({
          id: ADDED,
          name: 'Grad school',
          position: 1,
          icon: { kind: 'image', uri: 'data:image/png;base64,AAAA' },
        }),
      );
      await upsertCategoryDef(def({ id: 'c-family0001', name: 'Family', position: 2 }));
      await upsertCategoryDef(def({ id: 'health', name: 'Body' }));
      await insertPrediction(prediction({ id: 'p1', category: 'c-family0001' }));

      expect(await deleteUnfiledCategoryDef('me', ADDED)).toBe(true);

      expect((await listCategoryDefs('me')).map((d) => d.id)).toEqual(['health', 'c-family0001']);
      const raw = await getDb().all(`SELECT * FROM categories WHERE id = ?`, [ADDED]);
      expect(raw).toEqual([]);
      // The prediction filed elsewhere is untouched.
      expect(await hasPredictionsInCategory('c-family0001')).toBe(true);
    });

    it('keeps a row with anything filed under it', async () => {
      await upsertCategoryDef(def({ id: ADDED, name: 'Grad school', position: 1 }));
      await insertPrediction(prediction({ id: 'p1', category: ADDED, status: 'skipped' }));

      expect(await deleteUnfiledCategoryDef('me', ADDED)).toBe(false);
      expect((await listCategoryDefs('me')).map((d) => d.name)).toEqual(['Grad school']);
    });

    it("keeps it while another account's prediction on this phone carries the id", async () => {
      await upsertCategoryDef(def({ id: ADDED, name: 'Grad school', position: 1 }));
      await insertPrediction(prediction({ id: 'p1', category: ADDED, user_id: 'guest' }));
      expect(await deleteUnfiledCategoryDef('me', ADDED)).toBe(false);
    });

    it("never deletes a built-in's row", async () => {
      await upsertCategoryDef(def({ id: 'health', name: 'Body', hidden: true }));
      expect(await deleteUnfiledCategoryDef('me', 'health')).toBe(false);
      expect(await listCategoryDefs('me')).toHaveLength(1);
    });

    it("deletes only this account's row", async () => {
      await upsertCategoryDef(def({ id: ADDED, name: 'Mine', position: 1 }));
      await upsertCategoryDef(def({ id: ADDED, user_id: 'them', name: 'Theirs', position: 1 }));
      expect(await deleteUnfiledCategoryDef('me', ADDED)).toBe(true);
      expect(await listCategoryDefs('me')).toEqual([]);
      expect((await listCategoryDefs('them')).map((d) => d.name)).toEqual(['Theirs']);
    });

    it('says no row is left when there was none', async () => {
      expect(await deleteUnfiledCategoryDef('me', ADDED)).toBe(true);
    });
  });
});
