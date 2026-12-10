// The words of Categories (1.2.0, inventory rows 26–27x): the list, a
// category's own page and New category. One place, so the list, the page and
// their tests can't drift. Curly quotes and apostrophes throughout.

import type { CategoryIconChoice } from '@/types';

/** The list's footer, while more than one category is shown (27, 27b). */
export const LIST_FOOTER = 'Tap one to rename it, change its icon or hide it.';

/**
 * The last category shown (27i): it can't be hidden, and the list's footer,
 * its page's switch line say so.
 */
export const LAST_SHOWN_NOTE = 'One category stays on: logging needs one.';

/** The Hidden section's footer (27b, 27g). */
export const HIDDEN_FOOTER = 'Not offered when you log. Their predictions and record stay.';

/** The page's switch and its line (27f): today's second sentence word for word. */
export const SHOW_SWITCH_LABEL = 'Show when you log';
export const SHOW_SWITCH_LINE = 'A hidden category keeps its predictions and its record.';

/** The Icon section (27j–27o). */
export const ANY_EMOJI_PLACEHOLDER = 'Any emoji: type or paste one';
export const PICTURE_FOOTER = 'Pictures stay on this phone. Share cards keep their own look.';
export const PICTURE_FAILED = 'That picture couldn’t be used. Try another.';

/** A save that failed (27t), under the group where it happened. */
export const SAVE_FAILED = 'Couldn’t save that. Try again.';

/** Delete (27v): the page's row, its footer, the alert, a delete that didn't go through. */
export const DELETE_ROW = 'Delete category';
export const DELETE_FOOTER = 'Nothing is filed under it.';
export const DELETE_MESSAGE = 'Nothing is filed under it. This can’t be undone.';
export const DELETE_FAILED = 'Couldn’t delete that. Try again.';

/** The alert's title: "Delete “Grad school”?" */
export function deleteTitle(name: string): string {
  return `Delete “${name}”?`;
}

/** A New category that couldn't be added, for a reason other than its name. */
export const ADD_FAILED = 'Couldn’t add that. Try again.';

/**
 * The icon as said aloud on the page's tile (27q): "Icon: 🎓", "Icon: your
 * picture", "Icon: the default".
 */
export function iconWords(icon: CategoryIconChoice | null): string {
  if (icon?.kind === 'emoji') return `Icon: ${icon.emoji}`;
  if (icon?.kind === 'image') return 'Icon: your picture';
  return 'Icon: the default';
}
