// Categories' routes (app/(tabs)/you/categories/*, app/categories.tsx;
// 1.2.0): where each goes and what each passes its page. Tested from here: a
// test file under app/ would be a route. Hrefs are cast `as never`, so
// nothing type-checks them: these do.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { categoryOptions, useCategoryStore } from '@/store/categoryStore';
import { __setLogDraftPersistenceForTests } from '@/store/logDraftStore';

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
const mockRedirect = jest.fn();
jest.mock('expo-router', () => {
  const React = require('react');
  const { Text, View } = require('react-native');
  return {
    useRouter: () => mockRouter,
    useLocalSearchParams: () => mockParams,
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
