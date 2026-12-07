// A category's own page (1.2.0; roadmap D39, D40; inventory rows 27d–27q,
// 27t, 27v): its name, Show when you log, its icon and Delete. Takes over
// what CategoryManager.test.tsx pinned for the sheet it replaces.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo, Alert, StyleSheet, Text } from 'react-native';

import { space } from '@/constants/theme';
import { setDbForTests } from '@/db/client';
import { insertPrediction, updatePrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { __setIconImageDepsForTests, pickIconImage } from '@/media/iconImage';
import { useAuthStore } from '@/store/authStore';
import {
  CategoryDeleteRefused,
  categoryIcon,
  categoryLabel,
  categoryOptions,
  isCategoryHidden,
  useCategoryStore,
} from '@/store/categoryStore';
import { __setLogDraftPersistenceForTests } from '@/store/logDraftStore';
import type { Category, Prediction } from '@/types';

import {
  DELETE_FAILED,
  DELETE_FOOTER,
  DELETE_MESSAGE,
  LAST_SHOWN_NOTE,
  PICTURE_FAILED,
  PICTURE_FOOTER,
  SAVE_FAILED,
  SHOW_SWITCH_LINE,
} from './categoryCopy';
import { emojiGridWidth, type PickPicture } from './CategoryIconSection';
import { CategoryPage } from './CategoryPage';
import type { PageHeader } from './pageHeader';

const store = () => useCategoryStore.getState();
const realActions = { ...useCategoryStore.getState() };

let alertSpy: jest.SpyInstance<void, Parameters<typeof Alert.alert>>;
let announce: jest.SpyInstance;

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  useCategoryStore.setState({ ...realActions, defs: [], filed: null });
  await useAuthStore.getState().initialize();
  let kept: unknown = null;
  __setLogDraftPersistenceForTests({
    load: async () => kept as never,
    save: async (d) => {
      kept = d;
    },
  });
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  // React Native's own jest mock: spyOn returns it, calls and all, so clear it.
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  announce.mockClear();
});

afterEach(() => {
  __setLogDraftPersistenceForTests(null);
  __setIconImageDepsForTests(null);
  setDbForTests(null);
  jest.restoreAllMocks();
});

const header = ({ title }: PageHeader) => <Text testID="bar-title">{title ?? '(unset)'}</Text>;

async function renderPage(
  id: string,
  options: { pickPicture?: PickPicture } = {},
): Promise<{ onDeleted: jest.Mock; onMissing: jest.Mock; unmount: () => void }> {
  const onDeleted = jest.fn();
  const onMissing = jest.fn();
  // The page reads what is filed on opening; wait for that read, not an earlier one.
  useCategoryStore.setState({ filed: null });
  const view = render(
    <CategoryPage
      id={id}
      header={header}
      pickPicture={options.pickPicture ?? pickIconImage}
      onDeleted={onDeleted}
      onMissing={onMissing}
    />,
  );
  await waitFor(() => expect(store().filed).not.toBeNull());
  return { onDeleted, onMissing, unmount: view.unmount };
}

const input = () => screen.getByTestId('category-name-input');
// The row is the switch for VoiceOver; the inner one is hidden from it.
const toggle = () => screen.getByTestId('category-shown', { includeHiddenElements: true });

function prediction(id: string, category: Category): Prediction {
  return {
    id,
    user_id: useAuthStore.getState().userId as string,
    title: 'Finish the chapter',
    category,
    confidence: 70,
    created_at: '2026-11-01T09:00:00.000Z',
    due_date: '2026-11-03T12:00:00.000Z',
    status: 'pending',
    resolved_at: null,
    reflection: null,
    integrity_bonus: false,
  };
}

function lastAlert() {
  const calls = alertSpy.mock.calls;
  if (calls.length === 0) throw new Error('No alert was shown');
  const [title, message, buttons] = calls[calls.length - 1];
  return { title, message, buttons: buttons ?? [] };
}

async function confirmDelete() {
  await act(async () => {
    lastAlert()
      .buttons.find((b) => b.text === 'Delete')
      ?.onPress?.();
  });
}

describe('the name', () => {
  it('shows the saved name in the field, and renames a built-in on Return, saying so', async () => {
    await renderPage('finance');
    expect(input().props.value).toBe('Finance');
    expect(input().props.placeholder).toBe('Name');
    fireEvent.changeText(input(), 'Money');
    fireEvent(input(), 'submitEditing');
    await waitFor(() => expect(categoryLabel('finance')).toBe('Money'));
    expect(input().props.value).toBe('Money');
    // Said, not only drawn (playtest 2026-11-08, finding 38).
    expect(announce).toHaveBeenCalledWith('Renamed to Money.');
  });

  it('saves on leaving the field too', async () => {
    const id = await store().add('Grad school');
    await renderPage(id);
    fireEvent.changeText(input(), 'Thesis');
    fireEvent(input(), 'blur');
    await waitFor(() => expect(categoryLabel(id)).toBe('Thesis'));
    expect(announce).toHaveBeenCalledWith('Renamed to Thesis.');
  });

  it('says nothing for a name left as it was', async () => {
    await renderPage('health');
    fireEvent.changeText(input(), 'Health');
    fireEvent(input(), 'blur');
    await waitFor(() => expect(input().props.value).toBe('Health'));
    expect(announce).not.toHaveBeenCalledWith(expect.stringMatching(/^Renamed/));
    expect(store().defs).toEqual([]);
  });

  it('says what is wrong with a name under the field', async () => {
    await renderPage('finance');
    fireEvent.changeText(input(), '');
    expect(screen.getByTestId('category-name-problem')).toHaveTextContent('Give it a name.');
    fireEvent.changeText(input(), 'health');
    expect(screen.getByTestId('category-name-problem')).toHaveTextContent(
      'Another category already has that name.',
    );
    fireEvent.changeText(input(), 'Money');
    expect(screen.queryByTestId('category-name-problem')).toBeNull();
  });

  it('keeps the saved name when a refused one is left behind, silently', async () => {
    await renderPage('finance');
    fireEvent.changeText(input(), 'health');
    fireEvent(input(), 'blur');
    await waitFor(() => expect(input().props.value).toBe('Finance'));
    expect(categoryLabel('finance')).toBe('finance');
    expect(screen.queryByTestId('category-name-problem')).toBeNull();
    expect(announce).not.toHaveBeenCalled();
  });

  it('keeps a refused name in the field on Return, with its problem', async () => {
    await renderPage('finance');
    fireEvent.changeText(input(), 'health');
    fireEvent(input(), 'submitEditing');
    expect(input().props.value).toBe('health');
    expect(screen.getByTestId('category-name-problem')).toBeTruthy();
    expect(categoryLabel('finance')).toBe('finance');
  });

  it('shows the count from 14 characters', async () => {
    await renderPage('finance');
    fireEvent.changeText(input(), 'a'.repeat(13));
    expect(screen.queryByTestId('category-name-count')).toBeNull();
    fireEvent.changeText(input(), 'a'.repeat(14));
    expect(screen.getByTestId('category-name-count')).toHaveTextContent('14 of 24');
    fireEvent.changeText(input(), 'a'.repeat(24));
    expect(screen.getByTestId('category-name-count')).toHaveTextContent(
      '24 of 24, the most it takes',
    );
    // Typing stops at 24 (fitEdit).
    fireEvent.changeText(input(), 'a'.repeat(30));
    expect(input().props.value).toBe('a'.repeat(24));
  });

  it('lets a built-in go back to its own word, keeping no name of its own (27e)', async () => {
    await store().rename('finance', 'Money');
    await renderPage('finance');
    fireEvent.changeText(input(), 'finance');
    fireEvent(input(), 'submitEditing');
    await waitFor(() => expect(input().props.value).toBe('Finance'));
    expect(store().defs.find((d) => d.id === 'finance')?.name).toBeNull();
    expect(announce).toHaveBeenCalledWith('Renamed to Finance.');
  });

  it('saves a name typed and then left by Back', async () => {
    const { unmount } = await renderPage('finance');
    fireEvent.changeText(input(), 'Money');
    unmount();
    await waitFor(() => expect(categoryLabel('finance')).toBe('Money'));
  });

  it('says a rename that failed under the field', async () => {
    useCategoryStore.setState({
      rename: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    await renderPage('finance');
    fireEvent.changeText(input(), 'Money');
    fireEvent(input(), 'submitEditing');
    expect(await screen.findByTestId('category-name-error')).toHaveTextContent(SAVE_FAILED);
  });

  it('shows the name in the bar only once its field has scrolled under it', async () => {
    await renderPage('health');
    expect(screen.getByTestId('bar-title')).toHaveTextContent('');
    fireEvent(screen.getByTestId('category-page-top'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 16, width: 360, height: 180 } },
    });
    const scroll = screen.getByTestId('category-page-scroll');
    fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 220 } } });
    expect(screen.getByTestId('bar-title')).toHaveTextContent('Health');
    fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    expect(screen.getByTestId('bar-title')).toHaveTextContent('');
  });

  it('keeps taps on the page while the keyboard is up, and moves clear of it', async () => {
    await renderPage('health');
    const scroll = screen.getByTestId('category-page-scroll');
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(true);
  });
});

describe('Show when you log', () => {
  it('hides one from the choices when logging, and shows it again', async () => {
    await renderPage('social');
    const row = screen.getByTestId('category-shown-row');
    expect(row.props.accessibilityLabel).toBe('Show when you log');
    expect(row.props.accessibilityHint).toBe(SHOW_SWITCH_LINE);
    expect(toggle().props.value).toBe(true);
    fireEvent(toggle(), 'valueChange', false);
    await waitFor(() => expect(categoryOptions()).not.toContain('social'));
    expect(toggle().props.value).toBe(false);
    fireEvent.press(screen.getByTestId('category-shown-row'));
    await waitFor(() => expect(isCategoryHidden('social')).toBe(false));
  });

  it('can’t be turned off on the last one shown, and says why', async () => {
    for (const c of ['health', 'finance', 'social', 'personal'] as const) await store().setHidden(c, true);
    await renderPage('work');
    expect(toggle().props.disabled).toBe(true);
    expect(screen.getByTestId('category-shown-row').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(screen.getByText(LAST_SHOWN_NOTE)).toBeTruthy();
  });

  it('says a save that failed under its group', async () => {
    useCategoryStore.setState({
      setHidden: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    await renderPage('social');
    fireEvent(toggle(), 'valueChange', false);
    expect(await screen.findByTestId('category-shown-error')).toHaveTextContent(SAVE_FAILED);
  });
});

// Roadmap D40: icons for any category, a built-in included.
describe('the icon', () => {
  it('gives a built-in a suggested emoji at a tap, shown on the tile, and goes back to the default', async () => {
    await renderPage('work');
    expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe('Icon: the default');
    expect(screen.queryByTestId('category-default')).toBeNull();
    fireEvent.press(screen.getByTestId('category-emoji-💻'));
    await waitFor(() => expect(categoryIcon('work')).toEqual({ kind: 'emoji', emoji: '💻' }));
    expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe('Icon: 💻');
    expect(screen.getByTestId('category-emoji-💻').props.accessibilityState).toMatchObject({
      selected: true,
    });
    expect(
      within(screen.getByTestId('category-tile')).getAllByTestId('category-icon-emoji', {
        includeHiddenElements: true,
      }),
    ).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId('category-default')).toBeEnabled());
    // Said as every radio is said (`chosenProps`), the others unchosen.
    expect(screen.getByTestId('category-emoji-💻').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    expect(screen.getByTestId('category-emoji-🎓').props.accessibilityState).toEqual({
      selected: false,
      disabled: false,
    });
    fireEvent.press(screen.getByTestId('category-default'));
    await waitFor(() => expect(categoryIcon('work')).toBeNull());
    expect(screen.queryByTestId('category-default')).toBeNull();
  });

  it('takes one emoji as soon as it’s typed, and says why it waits for one', async () => {
    await renderPage('health');
    const field = () => screen.getByTestId('category-emoji-input');
    expect(field().props.placeholder).toBe('Any emoji: type or paste one');
    fireEvent.changeText(field(), 'run');
    expect(screen.getByTestId('category-emoji-problem')).toHaveTextContent('Use just one emoji.');
    fireEvent.changeText(field(), 'r');
    expect(screen.getByTestId('category-emoji-problem')).toHaveTextContent(
      'Use an emoji, not a letter.',
    );
    expect(categoryIcon('health')).toBeNull();
    fireEvent.changeText(field(), '🚴');
    await waitFor(() => expect(categoryIcon('health')).toEqual({ kind: 'emoji', emoji: '🚴' }));
    expect(field().props.value).toBe('');
    expect(announce).toHaveBeenCalledWith('Icon set to 🚴.');
  });

  it('uses a picked picture, and keeps it when a later pick fails', async () => {
    __setIconImageDepsForTests({
      pick: async () => ({ uri: 'file:///photo.jpg', width: 800, height: 600 }),
      squarePng: async () => 'iVBORw0KGgo=',
    });
    await renderPage('finance');
    expect(screen.getByTestId('category-picture')).toHaveTextContent('Choose a picture');
    expect(screen.getByText(PICTURE_FOOTER)).toBeTruthy();
    fireEvent.press(screen.getByTestId('category-picture'));
    await waitFor(() =>
      expect(categoryIcon('finance')).toEqual({
        kind: 'image',
        uri: 'data:image/png;base64,iVBORw0KGgo=',
      }),
    );
    expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe('Icon: your picture');
    expect(screen.getByTestId('category-picture')).toHaveTextContent('Choose another picture');

    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setIconImageDepsForTests({
      pick: async () => ({ uri: 'file:///broken.heic', width: 10, height: 10 }),
      squarePng: async () => {
        throw new Error('decode failed');
      },
    });
    await waitFor(() => expect(screen.getByTestId('category-picture')).toBeEnabled());
    fireEvent.press(screen.getByTestId('category-picture'));
    expect(await screen.findByTestId('category-picture-sub')).toHaveTextContent(PICTURE_FAILED);
    expect(PICTURE_FAILED).toBe('That picture couldn’t be used. Try another.');
    expect(categoryIcon('finance')?.kind).toBe('image');
  });

  it('changes nothing when the library is closed without a pick', async () => {
    await renderPage('finance', { pickPicture: async () => ({ status: 'cancelled' }) });
    fireEvent.press(screen.getByTestId('category-picture'));
    await waitFor(() => expect(screen.getByTestId('category-picture')).toBeEnabled());
    expect(categoryIcon('finance')).toBeNull();
    expect(screen.queryByTestId('category-picture-sub')).toBeNull();
  });

  // The review of 1.2.0: each glyph's text frame is wider than its 44pt cell,
  // and on the New Architecture iOS hit-tests a child past its parent, so a
  // tap at a cell's right edge chose the emoji to its right, which saves at once.
  it('keeps the glyphs out of hit-testing, so a tap chooses the cell it lands in', async () => {
    await renderPage('work');
    for (const emoji of ['💻', '🎓']) {
      const glyph = screen.getByTestId(`category-emoji-glyph-${emoji}`);
      expect(glyph.props.pointerEvents).toBe('none');
      // Inside its own cell.
      expect(screen.getByTestId(`category-emoji-${emoji}`)).toContainElement(glyph);
    }
  });

  // The review of 1.2.0: left-aligned, the grid left 8pt on the left of an
  // iPhone 17's card (402pt wide) and 28 on the right (49 at 375).
  it('centres the grid in its card, its last row still starting at the grid’s left', async () => {
    await renderPage('work');
    const cells = () => StyleSheet.flatten(screen.getByTestId('category-emoji-cells').props.style);
    // Before the card is measured, the cells simply wrap.
    expect(cells().width).toBeUndefined();
    // An iPhone 17, 402pt: the card's inside is 368 wide, 352 inside the
    // grid's padding; seven to a row, 332, so 18 either side.
    fireEvent(screen.getByTestId('category-emoji-grid'), 'layout', {
      nativeEvent: { layout: { width: 368, height: 200, x: 0, y: 0 } },
    });
    expect(cells()).toMatchObject({ alignSelf: 'center', width: 7 * 44 + 6 * 4, flexWrap: 'wrap' });
    expect(cells().justifyContent).toBeUndefined();
    expect(emojiGridWidth(352)).toBe(332);
    // A 393pt phone (the iPhone 16): seven too, 332 of 343.
    expect(emojiGridWidth(343)).toBe(332);
    // A 375pt phone: six to a row, 284 of 325.
    expect(emojiGridWidth(325)).toBe(6 * 44 + 5 * 4);
    // Never under one cell.
    expect(emojiGridWidth(10)).toBe(44);
    // Its heading at the card's footer inset, not the card's edge.
    expect(StyleSheet.flatten(screen.getByTestId('category-icon-header').props.style)).toMatchObject({
      paddingHorizontal: space.lg,
    });
  });

  it('says an icon that couldn’t be saved under the card', async () => {
    useCategoryStore.setState({
      setIcon: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    await renderPage('work');
    fireEvent.press(screen.getByTestId('category-emoji-💻'));
    expect(await screen.findByTestId('category-icon-error')).toHaveTextContent(SAVE_FAILED);
  });
});

describe('Delete category', () => {
  it('is offered for an added category with nothing filed under it, with its footer', async () => {
    const id = await store().add('Grad school');
    await renderPage(id);
    expect(screen.getByTestId('category-delete')).toHaveTextContent('Delete category');
    expect(screen.getByText(DELETE_FOOTER)).toBeTruthy();
  });

  it('isn’t offered for a built-in or a category with predictions, with no line saying why', async () => {
    const filed = await store().add('Family');
    await insertPrediction(prediction('p1', filed));
    const view = await renderPage(filed);
    expect(screen.queryByTestId('category-delete')).toBeNull();
    expect(screen.queryByText(DELETE_FOOTER)).toBeNull();
    view.unmount();
    await renderPage('health');
    expect(screen.queryByTestId('category-delete')).toBeNull();
  });

  it('asks in the alert’s words, then deletes, says so and goes back to the list', async () => {
    const id = await store().add('Grad school');
    const { onDeleted, onMissing } = await renderPage(id);
    fireEvent.press(screen.getByTestId('category-delete'));
    const { title, message, buttons } = lastAlert();
    expect(title).toBe('Delete “Grad school”?');
    expect(message).toBe(DELETE_MESSAGE);
    expect(buttons.map(({ text, style }) => ({ text, style }))).toEqual([
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive' },
    ]);
    expect(onDeleted).not.toHaveBeenCalled();
    await confirmDelete();
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(categoryOptions({ includeHidden: true })).not.toContain(id);
    expect(announce).toHaveBeenCalledWith('Grad school deleted.');
    // Back once, not twice: the page doesn't also treat it as missing.
    expect(onMissing).not.toHaveBeenCalled();
  });

  // The review of 1.2.0: a refusal said "Couldn’t delete that. Try again.",
  // though trying again could only be refused again. It says why instead.
  it('says a refused delete under the group in the refusal’s own words, and deletes nothing', async () => {
    const id = await store().add('Grad school');
    const { onDeleted } = await renderPage(id);
    fireEvent.press(screen.getByTestId('category-delete'));
    await insertPrediction(prediction('p1', id));
    await confirmDelete();
    expect(await screen.findByTestId('category-delete-error')).toHaveTextContent(
      new CategoryDeleteRefused('filed').message,
    );
    expect(screen.getByTestId('category-delete-error')).toHaveTextContent(
      'Something is filed under it, so it can be hidden but not deleted.',
    );
    expect(screen.queryByText(DELETE_FAILED)).toBeNull();
    // Said as well as shown, as a delete that goes through is (round 2).
    expect(announce).toHaveBeenCalledWith(
      'Something is filed under it, so it can be hidden but not deleted.',
    );
    expect(announce).not.toHaveBeenCalledWith('Grad school deleted.');
    expect(onDeleted).not.toHaveBeenCalled();
    expect(categoryOptions({ includeHidden: true })).toContain(id);
    await waitFor(() => expect(screen.queryByTestId('category-delete')).toBeNull());
    // The sentence stays where Delete was.
    expect(screen.getByTestId('category-delete-error')).toBeTruthy();
  });

  // Round 2 of the review of 1.2.0: a refusal shown on one visit was still
  // there on the next, right under a Delete offered again.
  it('clears a refusal once the page is left, and offers Delete again once nothing is filed', async () => {
    const id = await store().add('Grad school');
    const props = {
      id,
      header,
      pickPicture: pickIconImage,
      onDeleted: jest.fn(),
      onMissing: jest.fn(),
    };
    useCategoryStore.setState({ filed: null });
    const view = render(<CategoryPage {...props} focused />);
    fireEvent.press(await screen.findByTestId('category-delete'));
    await insertPrediction(prediction('p1', id));
    await confirmDelete();
    expect(await screen.findByTestId('category-delete-error')).toHaveTextContent(
      new CategoryDeleteRefused('filed').message,
    );
    await waitFor(() => expect(screen.queryByTestId('category-delete')).toBeNull());

    // Away: the prediction moves to another category, and the line goes.
    view.rerender(<CategoryPage {...props} focused={false} />);
    expect(screen.queryByTestId('category-delete-error')).toBeNull();
    const p = prediction('p1', id);
    await updatePrediction('p1', { title: p.title, category: 'work', due_date: p.due_date });

    // Back: Delete is offered again, with its footer and no refusal under it.
    view.rerender(<CategoryPage {...props} focused />);
    expect(await screen.findByTestId('category-delete')).toBeTruthy();
    expect(screen.getByText(DELETE_FOOTER)).toBeTruthy();
    expect(screen.queryByTestId('category-delete-error')).toBeNull();
  });

  // The review of 1.2.0: the You tab keeps the page mounted, so a prediction
  // logged on Today under it went unseen until the delete was refused.
  it('reads what is filed again each time the page comes back into view', async () => {
    const id = await store().add('Grad school');
    const read = jest.spyOn(useCategoryStore.getState(), 'loadFiled');
    useCategoryStore.setState({ filed: null });
    const props = {
      id,
      header,
      pickPicture: pickIconImage,
      onDeleted: jest.fn(),
      onMissing: jest.fn(),
    };
    const view = render(<CategoryPage {...props} focused />);
    await waitFor(() => expect(store().filed).not.toBeNull());
    expect(screen.getByTestId('category-delete')).toBeTruthy();
    expect(read).toHaveBeenCalledTimes(1);

    // Away (another tab), something is filed under it, and nothing is read.
    view.rerender(<CategoryPage {...props} focused={false} />);
    await insertPrediction(prediction('p1', id));
    expect(read).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('category-delete')).toBeTruthy();

    // Back: read again, and Delete is no longer offered, with no line saying why.
    view.rerender(<CategoryPage {...props} focused />);
    await waitFor(() => expect(screen.queryByTestId('category-delete')).toBeNull());
    expect(read).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(DELETE_FOOTER)).toBeNull();
    expect(screen.queryByTestId('category-delete-error')).toBeNull();
  });

  it('says a failed delete under the group and deletes nothing', async () => {
    const id = await store().add('Grad school');
    useCategoryStore.setState({
      remove: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    const { onDeleted } = await renderPage(id);
    fireEvent.press(screen.getByTestId('category-delete'));
    await confirmDelete();
    expect(await screen.findByTestId('category-delete-error')).toHaveTextContent(DELETE_FAILED);
    // Said as well as shown (round 2).
    expect(announce).toHaveBeenCalledWith(DELETE_FAILED);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(screen.getByTestId('category-delete')).toBeTruthy();
  });
});

describe('a category that isn’t there', () => {
  it.each(['c-gone1234', 'not-an-id', ''])('goes back to the list for %p', async (id) => {
    const onMissing = jest.fn();
    render(
      <CategoryPage
        id={id}
        header={header}
        pickPicture={pickIconImage}
        onDeleted={jest.fn()}
        onMissing={onMissing}
      />,
    );
    expect(onMissing).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('category-page-scroll')).toBeNull();
    await waitFor(() => expect(store().filed).not.toBeNull());
  });
});
