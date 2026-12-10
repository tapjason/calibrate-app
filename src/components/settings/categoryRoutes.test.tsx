// Categories' routes (app/(tabs)/you/categories/*, app/categories.tsx;
// 1.2.0): where each goes and what each passes its page. Tested from here: a
// test file under app/ would be a route. Hrefs are cast `as never`, so
// nothing type-checks them: these do.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { setDbForTests } from '@/db/client';
import { insertPrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { categoryOptions, useCategoryStore } from '@/store/categoryStore';
import { __setLogDraftPersistenceForTests } from '@/store/logDraftStore';
import type { Category, Prediction } from '@/types';

import CategoryScreen from '../../../app/(tabs)/you/categories/[id]';
import CategoriesScreen from '../../../app/(tabs)/you/categories/index';
import NewCategoryScreen from '../../../app/(tabs)/you/categories/new';
import CategoriesRedirect from '../../../app/categories';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  canGoBack: jest.fn(() => true),
};
let mockParams: Record<string, string | undefined> = {};
// Whether the route is the page in view: the You tab keeps its pages mounted.
let mockFocused = true;
const mockRedirect = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  const { Text, View } = require('react-native');
  return {
    useRouter: () => mockRouter,
    useLocalSearchParams: () => mockParams,
    useIsFocused: () => mockFocused,
    Redirect: (props: { href: string; withAnchor?: boolean }) => {
      mockRedirect(props);
      return null;
    },
    // The screen's options drawn in place: its title and its bar's right
    // side, read as You's header reads it.
    Stack: {
      Screen: ({ options }: { options: { title?: string } }) => {
        const { pageHeaderRight } = require('@/components/settings/pageHeader');
        return React.createElement(
          View,
          { testID: 'screen-options' },
          React.createElement(Text, { testID: 'screen-title' }, options.title ?? '(unset)'),
          pageHeaderRight(options),
        );
      },
    },
  };
});

const realActions = { ...useCategoryStore.getState() };

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  mockFocused = true;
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
});

afterEach(() => {
  __setLogDraftPersistenceForTests(null);
  setDbForTests(null);
  jest.restoreAllMocks();
});

const bar = () => within(screen.getByTestId('screen-options'));

/** An open prediction filed under `category`. */
function filedUnder(category: Category): Prediction {
  return {
    id: 'p1',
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

describe('the Categories list route', () => {
  it('puts Edit in the bar, and pushes a category’s page and New category in the tab', async () => {
    render(<CategoriesScreen />);
    await waitFor(() => expect(useCategoryStore.getState().filed).not.toBeNull());
    expect(bar().getByTestId('categories-edit')).toHaveTextContent('Edit');
    // The list keeps the layout's title.
    expect(bar().getByTestId('screen-title')).toHaveTextContent('(unset)');
    fireEvent.press(screen.getByTestId('category-row-health'));
    expect(mockRouter.push).toHaveBeenCalledWith('/you/categories/health');
    fireEvent.press(screen.getByTestId('categories-new'));
    expect(mockRouter.push).toHaveBeenCalledWith('/you/categories/new');
    fireEvent.press(bar().getByTestId('categories-edit'));
    expect(bar().getByTestId('categories-edit')).toHaveTextContent('Done');
  });

  // The review of 1.2.0: the list reads what is filed each time it is back in view.
  it('passes whether it is in view, so the list reads what is filed again on coming back', async () => {
    const id = await useCategoryStore.getState().add('Grad school');
    const read = jest.spyOn(useCategoryStore.getState(), 'loadFiled');
    const view = render(<CategoriesScreen />);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByTestId(`category-row-${id}`).props.accessibilityActions).toHaveLength(2),
    );
    mockFocused = false;
    view.rerender(<CategoriesScreen />);
    await insertPrediction(filedUnder(id));
    mockFocused = true;
    view.rerender(<CategoriesScreen />);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByTestId(`category-row-${id}`).props.accessibilityActions).toEqual([
        { name: 'hide', label: 'Hide' },
      ]),
    );
  });
});

describe('a category’s route', () => {
  it('opens the category in the address, with no title until its name scrolls under the bar', async () => {
    mockParams = { id: 'health' };
    render(<CategoryScreen />);
    await waitFor(() => expect(useCategoryStore.getState().filed).not.toBeNull());
    expect(screen.getByTestId('category-name-input').props.value).toBe('Health');
    expect(bar().getByTestId('screen-title')).toHaveTextContent('');
  });

  it('goes back to the list for a category this phone doesn’t have', async () => {
    mockParams = { id: 'c-gone1234' };
    render(<CategoryScreen />);
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/you/categories');
    await waitFor(() => expect(useCategoryStore.getState().filed).not.toBeNull());
  });

  it('goes back to the list after a delete', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const id = await useCategoryStore.getState().add('Grad school');
    useCategoryStore.setState({ filed: null });
    mockParams = { id };
    render(<CategoryScreen />);
    fireEvent.press(await screen.findByTestId('category-delete'));
    const buttons = alert.mock.calls[0][2] ?? [];
    await act(async () => {
      buttons.find((b) => b.text === 'Delete')?.onPress?.();
    });
    await waitFor(() => expect(mockRouter.dismissTo).toHaveBeenCalledWith('/you/categories'));
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
    expect(categoryOptions({ includeHidden: true })).not.toContain(id);
  });

  // The review of 1.2.0: the page reads what is filed each time it is back in view.
  it('passes whether it is in view, so the page reads what is filed again on coming back', async () => {
    const id = await useCategoryStore.getState().add('Grad school');
    mockParams = { id };
    const view = render(<CategoryScreen />);
    expect(await screen.findByTestId('category-delete')).toBeTruthy();
    mockFocused = false;
    view.rerender(<CategoryScreen />);
    await insertPrediction(filedUnder(id));
    expect(screen.getByTestId('category-delete')).toBeTruthy();
    mockFocused = true;
    view.rerender(<CategoryScreen />);
    await waitFor(() => expect(screen.queryByTestId('category-delete')).toBeNull());
  });
});

describe('New category’s route', () => {
  it('puts Add in the bar and goes back to the list once added', async () => {
    render(<NewCategoryScreen />);
    const add = () => bar().getByTestId('category-add');
    expect(add()).toBeDisabled();
    fireEvent.changeText(screen.getByTestId('category-name-input'), 'Grad school');
    await waitFor(() => expect(add()).toBeEnabled());
    fireEvent.press(add());
    await waitFor(() => expect(mockRouter.dismissTo).toHaveBeenCalledWith('/you/categories'));
    expect(categoryOptions()).toHaveLength(6);
  });
});

describe('the old Categories sheet’s address', () => {
  it('sends /categories on to the list, with You under it', () => {
    render(<CategoriesRedirect />);
    expect(mockRedirect).toHaveBeenCalledWith({ href: '/you/categories', withAnchor: true });
  });
});
