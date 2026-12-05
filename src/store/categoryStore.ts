// Category store (roadmap D39, decided 2026-11-01): the person renames any
// category, adds their own and hides one from Log's choices; since D40
// (2026-11-03) they also give any of them an emoji or a picture. Holds the
// local `categories` rows; predictions only ever carry the id, so a rename
// touches none of them. Since 1.2.0 (YOU_REDESIGN.md, "Decided" 4) one the
// person added can be deleted while nothing is filed under it (`remove`).
//
// Layer rule: L4. Reads and writes through @/db; no business math.

import { create } from 'zustand';

import {
  deleteUnfiledCategoryDef,
  hasPredictionsInCategory,
  listCategoryDefs,
  listFiledCategoryIds,
  upsertCategoryDef,
} from '@/db/categories';
import { afterQueuedTransactions, withTransaction } from '@/db/client';
import { graphemeLength, splitGraphemes } from '@/engine/graphemes';
import {
  CATEGORIES,
  isBuiltInCategory,
  type Category,
  type CategoryDef,
  type CategoryDeleteRefusal,
  type CategoryIconChoice,
} from '@/types';

import { useAuthStore } from './authStore';
import { useLogDraftStore } from './logDraftStore';

const LAST_CATEGORY = 'Keep at least one category on: logging needs one.';

/** Each refusal in plain words, for a caller that shows the message as it is. */
const REFUSAL_SENTENCES: Record<CategoryDeleteRefusal, string> = {
  'built-in': 'A built-in category can be hidden, not deleted.',
  'not-found': 'That category is already gone.',
  filed: 'Something is filed under it, so it can be hidden but not deleted.',
  'last-shown': LAST_CATEGORY,
};

/**
 * Why `remove` changed nothing (`CategoryDeleteRefusal` in @/types), thrown
 * by it, with the reason in plain words as its message. A failure (the
 * database, or the kept Log draft that couldn't be written) is a plain Error
 * instead, and also changes nothing.
 */
export class CategoryDeleteRefused extends Error {
  readonly reason: CategoryDeleteRefusal;

  constructor(reason: CategoryDeleteRefusal) {
    super(REFUSAL_SENTENCES[reason]);
    this.name = 'CategoryDeleteRefused';
    this.reason = reason;
    // So `instanceof` holds where a class extending Error is compiled down.
    Object.setPrototypeOf(this, CategoryDeleteRefused.prototype);
  }
}

/** A delete that failed part-way and was undone. */
const DELETE_FAILED = "Couldn't delete that. Try again.";

/** Long enough for "Grad school" or "Side project", short enough for a chip. */
export const CATEGORY_NAME_MAX = 24;

/**
 * A picked picture is about 120 pixels square (src/media/iconImage.ts), a few
 * kilobytes; anything far bigger isn't one of ours and isn't stored.
 */
export const CATEGORY_ICON_IMAGE_MAX_CHARS = 400_000;

interface CategoryState {
  defs: CategoryDef[];
  /**
   * Every category id a prediction on this phone is filed under, of any
   * status (open, Yes, No, Can't tell), read from the database; null until
   * read. Refreshed by `load` and `loadFiled`, and after `remove`. A
   * prediction saved since the last read isn't in it, so a screen that
   * offers Delete reads it again when it opens (`loadFiled`); `remove`
   * checks the database itself either way.
   */
  filed: Category[] | null;
  /**
   * Read this user's rows, and `filed`. Safe to call again after a sign-in
   * or erase.
   */
  load: () => Promise<void>;
  /**
   * Read `filed` again from the database, after any transaction already
   * queued has settled, and return it. For the Categories list and a
   * category's page before they offer Delete.
   */
  loadFiled: () => Promise<Category[]>;
  /** Add a category; returns its id. Throws with a sentence for a bad name. */
  add: (name: string) => Promise<Category>;
  /** Rename any category, a built-in included. Throws for a bad name. */
  rename: (id: Category, name: string) => Promise<void>;
  /** Hide from Log's choices, or show again. Its predictions stay. */
  setHidden: (id: Category, hidden: boolean) => Promise<void>;
  /**
   * Give any category its own icon (D40), or null for its default symbol.
   * Throws with a sentence for an emoji or picture that won't do.
   */
  setIcon: (id: Category, icon: CategoryIconChoice | null) => Promise<void>;
  /**
   * Delete a category the person added (1.2.0's You page): its device-local
   * row goes, the name, hidden flag and icon (a picture included), and a kept
   * Log draft filed under it loses only its category. No prediction, score,
   * badge or count changes, since none carries its id.
   *
   * Only when all hold, checked against the database inside one transaction:
   * it isn't a built-in, this phone has its row, no prediction of any status
   * carries its id, and it isn't the last category Log still shows. Otherwise
   * it throws `CategoryDeleteRefused` (`reason`: 'built-in', 'not-found',
   * 'filed', 'last-shown') and changes nothing. A failure part-way (the
   * draft's write included) is undone and throws a plain Error.
   */
  remove: (id: Category) => Promise<void>;
}

function requireUserId(): string {
  const { userId } = useAuthStore.getState();
  if (!userId) throw new Error('No active user');
  return userId;
}

/** "c-" and ten random lowercase letters and digits: an id, never the name. */
function newCategoryId(): Category {
  let s = '';
  while (s.length < 10) s += Math.random().toString(36).slice(2);
  return `c-${s.slice(0, 10)}`;
}

const tidy = (name: string) => name.trim().replace(/\s+/g, ' ');

/** A category's row as it stands, or a fresh one for a built-in without one. */
function currentDef(defs: CategoryDef[], id: Category, userId: string): CategoryDef {
  return (
    defs.find((d) => d.id === id) ?? {
      id,
      user_id: userId,
      name: null,
      icon: null,
      hidden: false,
      position: 0,
      created_at: new Date().toISOString(),
    }
  );
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  defs: [],
  filed: null,

  load: async () => {
    const { userId } = useAuthStore.getState();
    if (!userId) {
      set({ defs: [], filed: null });
      return;
    }
    const defs = await listCategoryDefs(userId);
    const filed = await listFiledCategoryIds();
    set({ defs, filed });
  },

  loadFiled: async () => {
    // Only committed rows: a transaction mid-way (a sync, a save) has settled.
    const filed = await afterQueuedTransactions(() => listFiledCategoryIds());
    set({ filed });
    return filed;
  },

  add: async (name) => {
    const userId = requireUserId();
    // "🍸 Nights out": the emoji becomes the icon and the rest the name, so it
    // isn't shown twice (roadmap D60 (i); blind playtest 2026-11-13b, run 5).
    const lead = leadingEmoji(tidy(name));
    const clean = lead ? lead.rest : tidy(name);
    const problem = categoryNameProblem(clean);
    if (problem) throw new Error(problem);
    const added = get().defs.filter((d) => !isBuiltInCategory(d.id));
    const def: CategoryDef = {
      id: newCategoryId(),
      user_id: userId,
      name: clean,
      icon: lead ? { kind: 'emoji', emoji: lead.emoji } : null,
      hidden: false,
      position: added.reduce((max, d) => Math.max(max, d.position), 0) + 1,
      created_at: new Date().toISOString(),
    };
    await upsertCategoryDef(def);
    await get().load();
    return def.id;
  },

  rename: async (id, name) => {
    const userId = requireUserId();
    const clean = tidy(name);
    const problem = categoryNameProblem(clean, id);
    if (problem) throw new Error(problem);
    // A built-in renamed back to its own name needs no name of its own.
    const ownName = isBuiltInCategory(id) && clean.toLowerCase() === id ? null : clean;
    await upsertCategoryDef({ ...currentDef(get().defs, id, userId), name: ownName });
    await get().load();
  },

  setHidden: async (id, hidden) => {
    const userId = requireUserId();
    // Log needs a category to save (D29), so the last one offered stays.
    if (hidden && categoryOptions().filter((c) => c !== id).length === 0) {
      throw new Error(LAST_CATEGORY);
    }
    await upsertCategoryDef({ ...currentDef(get().defs, id, userId), hidden });
    await get().load();
  },

  setIcon: async (id, icon) => {
    const userId = requireUserId();
    let clean: CategoryIconChoice | null = icon;
    if (icon?.kind === 'emoji') {
      const emoji = icon.emoji.trim();
      const problem = categoryEmojiProblem(emoji);
      if (problem) throw new Error(problem);
      clean = { kind: 'emoji', emoji };
    } else if (icon?.kind === 'image') {
      if (!icon.uri.startsWith('data:image/') || icon.uri.length > CATEGORY_ICON_IMAGE_MAX_CHARS) {
        throw new Error("That picture couldn't be used. Try another.");
      }
    }
    await upsertCategoryDef({ ...currentDef(get().defs, id, userId), icon: clean });
    await get().load();
  },

  remove: async (id) => {
    const userId = requireUserId();
    if (isBuiltInCategory(id)) throw new CategoryDeleteRefused('built-in');
    await withTransaction(async () => {
      // Every check against the database, not this store's lists, inside the
      // transaction that deletes.
      const defs = await listCategoryDefs(userId);
      if (!defs.some((d) => d.id === id)) throw new CategoryDeleteRefused('not-found');
      // Any status counts: open, Yes, No, Can't tell. A tombstone holds no
      // category, so a deleted prediction files nothing.
      if (await hasPredictionsInCategory(id)) throw new CategoryDeleteRefused('filed');
      // Log needs a category to save (D29), so the last one offered stays.
      if (optionsFrom(defs).filter((c) => c !== id).length === 0) {
        throw new CategoryDeleteRefused('last-shown');
      }
      // The delete re-checks in its own statement; a row still there means
      // something was filed under it after all.
      if (!(await deleteUnfiledCategoryDef(userId, id))) throw new CategoryDeleteRefused('filed');
      // Last, so the row's delete commits only once a kept Log draft no
      // longer holds the id: a draft that can't be written rolls it back.
      if (!(await useLogDraftStore.getState().forgetCategory(id))) throw new Error(DELETE_FAILED);
    });
    await get().load();
  },
}));

/**
 * The categories to offer from `defs`, in order: the built-ins, then the
 * added ones in the order they were added. Hidden ones are left out unless
 * asked for, or unless one is the current choice.
 */
function optionsFrom(
  defs: readonly CategoryDef[],
  opts: { includeHidden?: boolean; keep?: Category | null } = {},
): Category[] {
  const hidden = new Set(defs.filter((d) => d.hidden).map((d) => d.id));
  const added = defs
    .filter((d) => !isBuiltInCategory(d.id))
    .sort((a, b) => a.position - b.position)
    .map((d) => d.id);
  return [...CATEGORIES, ...added].filter(
    (c) => opts.includeHidden || !hidden.has(c) || c === opts.keep,
  );
}

/**
 * Whether a prediction on this phone is filed under a category, from the
 * last database read (`filed`): null until that read has happened.
 */
export function isCategoryFiled(id: Category): boolean | null {
  const { filed } = useCategoryStore.getState();
  return filed === null ? null : filed.includes(id);
}

/**
 * Why `remove` would refuse a category now, or null when Delete can be
 * offered, from this store's lists: the same rules `remove` checks against
 * the database. Until `filed` has been read it says 'filed', so nothing is
 * offered before the database has said nothing is filed under it.
 */
export function categoryDeleteRefusal(id: Category): CategoryDeleteRefusal | null {
  if (isBuiltInCategory(id)) return 'built-in';
  const { defs } = useCategoryStore.getState();
  if (!defs.some((d) => d.id === id)) return 'not-found';
  if (isCategoryFiled(id) !== false) return 'filed';
  if (optionsFrom(defs).filter((c) => c !== id).length === 0) return 'last-shown';
  return null;
}

/**
 * The name a category shows under: its own name if the person gave it one,
 * the built-in's word otherwise ("health", lowercase as it sits in a
 * sentence; chips capitalise it). An added one with no row (a prediction
 * synced from elsewhere, say) reads "Other".
 */
export function categoryLabel(id: Category): string {
  const def = useCategoryStore.getState().defs.find((d) => d.id === id);
  if (def?.name) return def.name;
  return isBuiltInCategory(id) ? id : 'Other';
}

/**
 * The name as a title, for a chip, a row or a card: a name the person gave
 * shows exactly as they typed it ("Grad school"); a built-in's own word is
 * capitalised ("Health"). Style-level capitalising turned "Grad school" into
 * "Grad School". 'overall' (a Coach card about everything) reads "Overall".
 */
export function categoryTitle(id: Category | 'overall'): string {
  if (id === 'overall') return 'Overall';
  const def = useCategoryStore.getState().defs.find((d) => d.id === id);
  if (def?.name) return def.name;
  const word = categoryLabel(id);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** The person's own icon for a category (D40), or null for its default symbol. */
export function categoryIcon(id: Category): CategoryIconChoice | null {
  return useCategoryStore.getState().defs.find((d) => d.id === id)?.icon ?? null;
}

/**
 * The categories to offer, in order: the built-ins, then the added ones in
 * the order they were added. Hidden ones are left out unless asked for, or
 * unless one is the current choice (an edit keeps the category it has).
 */
export function categoryOptions(
  opts: { includeHidden?: boolean; keep?: Category | null } = {},
): Category[] {
  return optionsFrom(useCategoryStore.getState().defs, opts);
}

/** Whether a category is hidden from Log's choices. */
export function isCategoryHidden(id: Category): boolean {
  return useCategoryStore.getState().defs.some((d) => d.id === id && d.hidden);
}

/**
 * What's wrong with a name, as a sentence, or null: empty, too long, or
 * already another category's name (any case).
 */
export function categoryNameProblem(name: string, renaming?: Category): string | null {
  const clean = tidy(name);
  if (clean.length === 0) return 'Give it a name.';
  if (graphemeLength(clean) > CATEGORY_NAME_MAX) return `Keep it to ${CATEGORY_NAME_MAX} characters.`;
  const lower = clean.toLowerCase();
  const taken =
    categoryOptions({ includeHidden: true }).some(
      (c) => c !== renaming && categoryLabel(c).toLowerCase() === lower,
    ) ||
    // A built-in can always go back to its own word, so nothing else takes it.
    CATEGORIES.some((c) => c !== renaming && c === lower);
  return taken ? 'Another category already has that name.' : null;
}

/** Emoji by Unicode property, where the engine supports it; null where not. */
const PICTOGRAPHIC: RegExp | null = (() => {
  try {
    return new RegExp('\\p{Extended_Pictographic}|\\p{Regional_Indicator}|\\u20E3', 'u');
  } catch {
    return null;
  }
})();

/**
 * A new category's name that starts with one emoji and a space, then words:
 * the emoji and the words, or null (roadmap D60 (i)). A name that is only an
 * emoji, or has none in front, stays as typed.
 */
export function leadingEmoji(name: string): { emoji: string; rest: string } | null {
  const space = name.indexOf(' ');
  if (space <= 0) return null;
  const head = name.slice(0, space);
  const rest = name.slice(space + 1).trim();
  if (rest.length === 0 || splitGraphemes(head).length !== 1) return null;
  return categoryEmojiProblem(head) === null ? { emoji: head, rest } : null;
}

/**
 * What's wrong with an emoji for an icon (D40), as a sentence, or null: it
 * must be exactly one emoji, not a letter, a word or several.
 */
export function categoryEmojiProblem(text: string): string | null {
  const clean = text.trim();
  if (clean.length === 0) return 'Pick an emoji.';
  if (/\s/.test(clean) || graphemeLength(clean) !== 1) return 'Use just one emoji.';
  const pictographic = PICTOGRAPHIC ? PICTOGRAPHIC.test(clean) : !/[A-Za-z0-9]/.test(clean);
  return pictographic ? null : 'Use an emoji, not a letter.';
}
