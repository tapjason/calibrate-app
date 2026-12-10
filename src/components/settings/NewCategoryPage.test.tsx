// New category (1.2.0; inventory rows 27r, 27s): Add waits for a free name,
// Back discards, a leading emoji becomes the icon unless one was chosen
// here first. Takes over CategoryManager.test.tsx's "Add a category".

import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, View } from 'react-native';

import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import {
  categoryIcon,
  categoryLabel,
  categoryOptions,
  useCategoryStore,
} from '@/store/categoryStore';

import { ADD_FAILED } from './categoryCopy';
import type { PickPicture } from './CategoryIconSection';
import { NewCategoryPage } from './NewCategoryPage';
import type { PageHeader } from './pageHeader';

const store = () => useCategoryStore.getState();
const realActions = { ...useCategoryStore.getState() };
let announce: jest.SpyInstance;

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  useCategoryStore.setState({ ...realActions, defs: [], filed: null });
  await useAuthStore.getState().initialize();
  // React Native's own jest mock: spyOn returns it, calls and all, so clear it.
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  announce.mockClear();
});

afterEach(() => {
  setDbForTests(null);
  jest.restoreAllMocks();
});

const header = ({ right }: PageHeader) => <View testID="bar">{right}</View>;

function renderNew(pickPicture: PickPicture = async () => ({ status: 'cancelled' })) {
  const onAdded = jest.fn();
  const view = render(<NewCategoryPage header={header} pickPicture={pickPicture} onAdded={onAdded} />);
  return { onAdded, unmount: view.unmount };
}

const input = () => screen.getByTestId('category-name-input');
const addButton = () => screen.getByTestId('category-add');
/** The one category added, if any. */
const added = () => categoryOptions({ includeHidden: true }).slice(5);

describe('New category', () => {
  it('opens with the name field focused and empty, and Add waiting', () => {
    renderNew();
    expect(input().props.autoFocus).toBe(true);
    expect(input().props.placeholder).toBe('Name');
    expect(input().props.value).toBe('');
    expect(addButton()).toHaveTextContent('Add');
    expect(addButton()).toBeDisabled();
    // Not "Give it a name." on a new, empty one.
    expect(screen.queryByTestId('category-name-problem')).toBeNull();
    expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe('Icon: the default');
    // A new one has no switch or Delete yet.
    expect(screen.queryByTestId('category-shown-row')).toBeNull();
    expect(screen.queryByTestId('category-delete')).toBeNull();
  });

  it('waits for a name that is free, then adds it, says so and goes back to the list', async () => {
    const { onAdded } = renderNew();
    fireEvent.changeText(input(), 'health');
    expect(screen.getByTestId('category-name-problem')).toHaveTextContent(
      'Another category already has that name.',
    );
    expect(addButton()).toBeDisabled();
    fireEvent.changeText(input(), 'Grad school');
    expect(screen.queryByTestId('category-name-problem')).toBeNull();
    await waitFor(() => expect(addButton()).toBeEnabled());
    fireEvent.press(addButton());
    await waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
    expect(added()).toHaveLength(1);
    expect(categoryLabel(added()[0])).toBe('Grad school');
    expect(announce).toHaveBeenCalledWith('Added Grad school.');
  });

  it('adds on Return', async () => {
    const { onAdded } = renderNew();
    fireEvent.changeText(input(), 'Family');
    fireEvent(input(), 'submitEditing');
    await waitFor(() => expect(onAdded).toHaveBeenCalledTimes(1));
    expect(categoryLabel(added()[0])).toBe('Family');
  });

  it('adds nothing when left by Back', () => {
    const { unmount } = renderNew();
    fireEvent.changeText(input(), 'Grad school');
    fireEvent.press(screen.getByTestId('category-emoji-🎓'));
    unmount();
    expect(added()).toEqual([]);
    expect(store().defs).toEqual([]);
  });

  // Roadmap D60 (i).
  it('makes a leading emoji the icon and the rest the name', async () => {
    const { onAdded } = renderNew();
    fireEvent.changeText(input(), '🍸 Nights out');
    await waitFor(() => expect(addButton()).toBeEnabled());
    fireEvent.press(addButton());
    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    const id = added()[0];
    expect(categoryLabel(id)).toBe('Nights out');
    expect(categoryIcon(id)).toEqual({ kind: 'emoji', emoji: '🍸' });
    expect(announce).toHaveBeenCalledWith('Added Nights out.');
  });

  it('keeps an icon chosen first, and then the name as typed', async () => {
    const { onAdded } = renderNew();
    fireEvent.press(screen.getByTestId('category-emoji-💻'));
    await waitFor(() =>
      expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe('Icon: 💻'),
    );
    fireEvent.changeText(input(), '🍸 Nights out');
    fireEvent.press(addButton());
    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    const id = added()[0];
    expect(categoryLabel(id)).toBe('🍸 Nights out');
    expect(categoryIcon(id)).toEqual({ kind: 'emoji', emoji: '💻' });
  });

  it('gives a plain name the icon chosen first: a suggested emoji, one typed, or a picture', async () => {
    const pick: PickPicture = async () => ({ status: 'picked', uri: 'data:image/png;base64,iVBORw0KGgo=' });
    const { onAdded } = renderNew(pick);
    fireEvent.changeText(screen.getByTestId('category-emoji-input'), '🚴');
    await waitFor(() =>
      expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe('Icon: 🚴'),
    );
    await waitFor(() => expect(screen.getByTestId('category-picture')).toBeEnabled());
    fireEvent.press(screen.getByTestId('category-picture'));
    await waitFor(() =>
      expect(screen.getByTestId('category-tile').props.accessibilityLabel).toBe(
        'Icon: your picture',
      ),
    );
    // Nothing is saved before Add.
    expect(store().defs).toEqual([]);
    fireEvent.changeText(input(), 'Cycling');
    fireEvent.press(addButton());
    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(categoryIcon(added()[0])).toEqual({
      kind: 'image',
      uri: 'data:image/png;base64,iVBORw0KGgo=',
    });
  });

  it('goes back to the default before Add', async () => {
    const { onAdded } = renderNew();
    fireEvent.press(screen.getByTestId('category-emoji-🎓'));
    await waitFor(() => expect(screen.getByTestId('category-default')).toBeEnabled());
    fireEvent.press(screen.getByTestId('category-default'));
    await waitFor(() => expect(screen.queryByTestId('category-default')).toBeNull());
    fireEvent.changeText(input(), 'Grad school');
    fireEvent.press(addButton());
    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(categoryIcon(added()[0])).toBeNull();
  });

  it('says why when the name the store keeps is taken', async () => {
    await store().add('Nights out');
    const { onAdded } = renderNew();
    fireEvent.changeText(input(), '🍸 Nights out');
    fireEvent.press(addButton());
    expect(await screen.findByTestId('category-name-error')).toHaveTextContent(
      'Another category already has that name.',
    );
    expect(onAdded).not.toHaveBeenCalled();
  });

  it('says a failed add under the field and stays', async () => {
    useCategoryStore.setState({
      add: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    const { onAdded } = renderNew();
    fireEvent.changeText(input(), 'Grad school');
    fireEvent.press(addButton());
    expect(await screen.findByTestId('category-name-error')).toHaveTextContent(ADD_FAILED);
    expect(onAdded).not.toHaveBeenCalled();
    await waitFor(() => expect(addButton()).toBeEnabled());
  });
});
