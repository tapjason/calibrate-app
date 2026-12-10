// You, then Categories (1.2.0; roadmap D39; inventory rows 26–27x): the
// list in each state, Edit, the swipe, VoiceOver's custom actions and Delete.

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { AccessibilityInfo, Alert, StyleSheet, View } from 'react-native';

import { space } from '@/constants/theme';
import { setDbForTests } from '@/db/client';
import { insertPrediction, updatePrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import {
  CategoryDeleteRefused,
  categoryOptions,
  isCategoryHidden,
  useCategoryStore,
} from '@/store/categoryStore';
import { useLockStore } from '@/store/lockStore';
import { __setLogDraftPersistenceForTests } from '@/store/logDraftStore';
import type { Category, Prediction } from '@/types';

import {
  DELETE_FAILED,
  DELETE_MESSAGE,
  HIDDEN_FOOTER,
  LAST_SHOWN_NOTE,
  LIST_FOOTER,
  SAVE_FAILED,
} from './categoryCopy';
import { CategoryList } from './CategoryList';
import type { PageHeader } from './pageHeader';

// The rows settle at once, as under Reduce Motion, so nothing animates after a test's act().
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: () => true,
}));

const header = ({ right }: PageHeader) => <View testID="bar">{right}</View>;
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
  setDbForTests(null);
  jest.restoreAllMocks();
});

async function renderList() {
  const onOpen = jest.fn();
  const onNew = jest.fn();
  // The list reads what is filed on opening; wait for that read, not an earlier one.
  useCategoryStore.setState({ filed: null });
  render(<CategoryList onOpen={onOpen} onNew={onNew} header={header} />);
  // Delete waits for the list's own read of what is filed.
  await waitFor(() => expect(store().filed).not.toBeNull());
  return { onOpen, onNew };
}

const rowIds = (within_: ReturnType<typeof within> | typeof screen = screen) =>
  within_.queryAllByTestId(/^category-row-/).map((r) => r.props.testID.replace('category-row-', ''));

const actionNames = (c: Category) =>
  (screen.getByTestId(`category-row-${c}`).props.accessibilityActions ?? []).map(
    (a: { name: string }) => a.name,
  );

function lastAlert() {
  const calls = alertSpy.mock.calls;
  if (calls.length === 0) throw new Error('No alert was shown');
  const [title, message, buttons] = calls[calls.length - 1];
  return { title, message, buttons: buttons ?? [] };
}

async function press(label: 'Cancel' | 'Delete') {
  const button = lastAlert().buttons.find((b) => b.text === label);
  await act(async () => {
    button?.onPress?.();
  });
}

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

/**
 * A finger on a row: down, sideways by `dx`, up, over `ms`, on a 360pt row.
 * At the test's text size (2×) an action is 122pt: -200 opens one or two,
 * -330 is a full swipe.
 */
function swipe(c: Category, dx: number, ms = 2000) {
  fireEvent(screen.getByTestId(`category-swipe-${c}`), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 48 } },
  });
  const front = screen.getByTestId(`category-swipe-${c}-front`);
  const history = (x: number, t: number) => ({
    numberActiveTouches: 1,
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: t,
    touchBank: [
      {
        touchActive: true,
        startPageX: 300,
        startPageY: 100,
        startTimeStamp: 0,
        currentPageX: x,
        currentPageY: 100,
        currentTimeStamp: t,
        previousPageX: 300,
        previousPageY: 100,
        previousTimeStamp: 0,
      },
    ],
  });
  // Called directly: React Native Testing Library sends no responder event to
  // a view that doesn't claim the touch on its start, as a swipe row doesn't.
  act(() => {
    front.props.onResponderGrant({ touchHistory: history(300, 0), nativeEvent: {} });
  });
  act(() => {
    front.props.onResponderMove({ touchHistory: history(300 + dx, ms), nativeEvent: {} });
  });
  act(() => {
    front.props.onResponderRelease({ touchHistory: history(300 + dx, ms), nativeEvent: {} });
  });
}

describe('the list', () => {
  it('lists the five built-ins in order, then New category, with the list footer and no Hidden section', async () => {
    await renderList();
    expect(rowIds()).toEqual(['work', 'health', 'finance', 'social', 'personal']);
    expect(screen.getByText('Work')).toBeTruthy();
    const shown = within(screen.getByTestId('categories-shown'));
    expect(shown.getByTestId('categories-new')).toHaveTextContent('New category');
    expect(shown.getByText(LIST_FOOTER)).toBeTruthy();
    expect(screen.queryByTestId('categories-hidden')).toBeNull();
    expect(screen.queryByText('Hidden')).toBeNull();
  });

  it('keeps added ones after the built-ins, in the order added', async () => {
    await store().add('Grad school');
    await store().add('Family');
    await renderList();
    expect(rowIds().slice(5).map((id) => screen.getByTestId(`category-row-${id}`).props.accessibilityLabel)).toEqual([
      'Grad school',
      'Family',
    ]);
  });

  it('puts hidden ones in their own section, with its footer', async () => {
    await store().setHidden('social', true);
    await renderList();
    expect(rowIds(within(screen.getByTestId('categories-shown')))).toEqual([
      'work',
      'health',
      'finance',
      'personal',
    ]);
    const hidden = within(screen.getByTestId('categories-hidden'));
    expect(rowIds(hidden)).toEqual(['social']);
    expect(hidden.getByText(HIDDEN_FOOTER)).toBeTruthy();
    expect(screen.getByTestId('categories-hidden-header')).toHaveTextContent('Hidden');
    // At the cards' footer inset, not the card's edge (the review of 1.2.0).
    expect(StyleSheet.flatten(screen.getByTestId('categories-hidden-header').props.style)).toMatchObject({
      paddingHorizontal: space.lg,
    });
  });

  it('gives the last one shown no actions, no minus, and says why in the footer', async () => {
    for (const c of ['health', 'finance', 'social', 'personal'] as const) await store().setHidden(c, true);
    await renderList();
    expect(screen.getByText(LAST_SHOWN_NOTE)).toBeTruthy();
    expect(screen.queryByText(LIST_FOOTER)).toBeNull();
    expect(actionNames('work')).toEqual([]);
    swipe('work', -330);
    expect(isCategoryHidden('work')).toBe(false);
    fireEvent.press(screen.getByTestId('categories-edit'));
    expect(screen.queryByTestId('category-minus-work')).toBeNull();
    expect(screen.getByTestId('category-no-control-work')).toBeTruthy();
    // The hidden ones can still come back.
    expect(screen.getByTestId('category-plus-health')).toBeTruthy();
  });

  it('opens a category’s page from its row, and New category from the last row', async () => {
    const { onOpen, onNew } = await renderList();
    fireEvent.press(screen.getByTestId('category-row-health'));
    expect(onOpen).toHaveBeenCalledWith('health');
    fireEvent.press(screen.getByTestId('categories-new'));
    expect(onNew).toHaveBeenCalledTimes(1);
  });

  it('shows each category’s own icon in its row', async () => {
    await store().setIcon('work', { kind: 'emoji', emoji: '💻' });
    await renderList();
    expect(
      within(screen.getByTestId('category-row-work')).getAllByTestId('category-icon-emoji', {
        includeHiddenElements: true,
      }),
    ).toHaveLength(1);
  });
});

describe('Edit', () => {
  it('puts an ink minus before each row that can hide, a plus before each hidden one, and fades the chevrons', async () => {
    await store().setHidden('social', true);
    const { onOpen } = await renderList();
    expect(screen.getByTestId('categories-edit')).toHaveTextContent('Edit');
    expect(screen.queryByTestId('category-minus-work')).toBeNull();
    fireEvent.press(screen.getByTestId('categories-edit'));
    expect(screen.getByTestId('categories-edit')).toHaveTextContent('Done');
    expect(screen.getByTestId('category-minus-work').props.accessibilityLabel).toBe('Hide Work');
    expect(screen.getByTestId('category-plus-social').props.accessibilityLabel).toBe('Show Social');
    expect(screen.getByTestId('category-chevron-work', { includeHiddenElements: true })).toHaveStyle({
      opacity: 0,
    });
    // A row still opens its page (Reminders).
    fireEvent.press(screen.getByTestId('category-row-health'));
    expect(onOpen).toHaveBeenCalledWith('health');
    fireEvent.press(screen.getByTestId('categories-edit'));
    expect(screen.getByTestId('categories-edit')).toHaveTextContent('Edit');
    expect(screen.queryByTestId('category-minus-work')).toBeNull();
  });

  // The review of 1.2.0: in Edit the rows move right for their minus, and New
  // category, with none, fell out of line. Hidden while editing, as Reminders
  // hides Add List.
  it('takes New category away while editing and brings it back on Done', async () => {
    const { onNew } = await renderList();
    const shown = () => within(screen.getByTestId('categories-shown'));
    expect(shown().getByTestId('categories-new')).toBeTruthy();
    fireEvent.press(screen.getByTestId('categories-edit'));
    expect(screen.queryByTestId('categories-new')).toBeNull();
    // The rows and the footer stay.
    expect(rowIds(shown())).toEqual(['work', 'health', 'finance', 'social', 'personal']);
    expect(shown().getByText(LIST_FOOTER)).toBeTruthy();
    fireEvent.press(screen.getByTestId('categories-edit'));
    fireEvent.press(shown().getByTestId('categories-new'));
    expect(onNew).toHaveBeenCalledTimes(1);
  });

  it('hides from the minus: it opens the row’s actions, then Hide', async () => {
    await renderList();
    fireEvent.press(screen.getByTestId('categories-edit'));
    expect(screen.queryByTestId('category-hide-health')).toBeNull();
    fireEvent.press(screen.getByTestId('category-minus-health'));
    expect(screen.getByTestId('category-minus-health').props.accessibilityState).toMatchObject({
      expanded: true,
    });
    fireEvent.press(screen.getByTestId('category-hide-health'));
    await waitFor(() => expect(isCategoryHidden('health')).toBe(true));
    expect(announce).toHaveBeenCalledWith('Health hidden.');
    expect(rowIds(within(screen.getByTestId('categories-hidden')))).toEqual(['health']);
  });

  it('shows a hidden one at once from its plus', async () => {
    await store().setHidden('social', true);
    await renderList();
    fireEvent.press(screen.getByTestId('categories-edit'));
    fireEvent.press(screen.getByTestId('category-plus-social'));
    await waitFor(() => expect(isCategoryHidden('social')).toBe(false));
    expect(announce).toHaveBeenCalledWith('Social shown.');
    expect(screen.queryByTestId('categories-hidden')).toBeNull();
  });

  it('names Delete in the minus where it is offered', async () => {
    const id = await store().add('Grad school');
    await renderList();
    fireEvent.press(screen.getByTestId('categories-edit'));
    expect(screen.getByTestId(`category-minus-${id}`).props.accessibilityLabel).toBe(
      'Hide or delete Grad school',
    );
    fireEvent.press(screen.getByTestId(`category-minus-${id}`));
    expect(screen.getByTestId(`category-hide-${id}`)).toBeTruthy();
    expect(screen.getByTestId(`category-delete-${id}`)).toBeTruthy();
  });
});

describe('the swipe', () => {
  it('opens a row’s actions on a swipe left, and hides from Hide', async () => {
    await renderList();
    expect(screen.queryByTestId('category-hide-finance')).toBeNull();
    swipe('finance', -200);
    expect(screen.getByTestId('category-hide-finance')).toBeTruthy();
    fireEvent.press(screen.getByTestId('category-hide-finance'));
    await waitFor(() => expect(isCategoryHidden('finance')).toBe(true));
  });

  it('shows a hidden one from Show behind its row', async () => {
    await store().setHidden('social', true);
    await renderList();
    swipe('social', -200);
    fireEvent.press(screen.getByTestId('category-show-social'));
    await waitFor(() => expect(isCategoryHidden('social')).toBe(false));
  });

  it('closes again on a short swipe back, and stays shut on a short one', async () => {
    await renderList();
    swipe('finance', -10);
    expect(screen.queryByTestId('category-hide-finance')).toBeNull();
    swipe('finance', -200);
    expect(screen.getByTestId('category-hide-finance')).toBeTruthy();
    swipe('finance', 200);
    expect(screen.queryByTestId('category-hide-finance')).toBeNull();
  });

  it('runs Hide at once on a full swipe', async () => {
    await renderList();
    swipe('personal', -330);
    await waitFor(() => expect(isCategoryHidden('personal')).toBe(true));
  });

  it('asks before Delete on a full swipe, and closes the row on Cancel', async () => {
    const id = await store().add('Grad school');
    await renderList();
    swipe(id, -330);
    expect(lastAlert().title).toBe('Delete “Grad school”?');
    await press('Cancel');
    expect(categoryOptions({ includeHidden: true })).toContain(id);
    expect(screen.queryByTestId(`category-delete-${id}`)).toBeNull();
  });

  it('closes an open row on a tap on another row, without opening that one', async () => {
    const { onOpen } = await renderList();
    swipe('finance', -200);
    fireEvent.press(screen.getByTestId('category-row-health'));
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.queryByTestId('category-hide-finance')).toBeNull();
    fireEvent.press(screen.getByTestId('category-row-health'));
    expect(onOpen).toHaveBeenCalledWith('health');
  });

  it('closes an open row on a tap elsewhere on the page, and on a scroll', async () => {
    await renderList();
    swipe('finance', -200);
    const list = screen.getByTestId('categories-list');
    expect(list.props.onStartShouldSetResponder()).toBe(true);
    fireEvent(list, 'responderRelease');
    expect(screen.queryByTestId('category-hide-finance')).toBeNull();
    expect(list.props.onStartShouldSetResponder()).toBe(false);
    swipe('finance', -200);
    fireEvent(screen.getByTestId('categories-scroll'), 'scrollBeginDrag');
    expect(screen.queryByTestId('category-hide-finance')).toBeNull();
  });
});

describe('VoiceOver’s custom actions', () => {
  it('offers Hide on a shown row and Show on a hidden one, and runs them', async () => {
    await store().setHidden('social', true);
    await renderList();
    expect(actionNames('health')).toEqual(['hide']);
    expect(actionNames('social')).toEqual(['show']);
    fireEvent(screen.getByTestId('category-row-health'), 'accessibilityAction', {
      nativeEvent: { actionName: 'hide' },
    });
    await waitFor(() => expect(isCategoryHidden('health')).toBe(true));
    fireEvent(screen.getByTestId('category-row-social'), 'accessibilityAction', {
      nativeEvent: { actionName: 'show' },
    });
    await waitFor(() => expect(isCategoryHidden('social')).toBe(false));
  });

  it('labels each action in words', async () => {
    const id = await store().add('Grad school');
    await renderList();
    expect(screen.getByTestId(`category-row-${id}`).props.accessibilityActions).toEqual([
      { name: 'hide', label: 'Hide' },
      { name: 'delete', label: 'Delete' },
    ]);
  });
});

describe('Delete', () => {
  it('is offered only for an added category with nothing filed under it', async () => {
    const free = await store().add('Grad school');
    const filed = await store().add('Family');
    await insertPrediction(prediction('p1', filed));
    await renderList();
    expect(actionNames(free)).toEqual(['hide', 'delete']);
    expect(actionNames(filed)).toEqual(['hide']);
    expect(actionNames('health')).toEqual(['hide']);
  });

  it('isn’t offered before the list has read what is filed', async () => {
    const id = await store().add('Grad school');
    // Adding read it; a fresh launch hasn't yet.
    useCategoryStore.setState({ filed: null, loadFiled: () => new Promise(() => {}) });
    render(<CategoryList onOpen={jest.fn()} onNew={jest.fn()} header={header} />);
    expect(actionNames(id)).toEqual(['hide']);
  });

  it('asks in the alert’s words, then deletes and says so', async () => {
    const id = await store().add('Grad school');
    await renderList();
    fireEvent(screen.getByTestId(`category-row-${id}`), 'accessibilityAction', {
      nativeEvent: { actionName: 'delete' },
    });
    const { title, message, buttons } = lastAlert();
    expect(title).toBe('Delete “Grad school”?');
    expect(message).toBe(DELETE_MESSAGE);
    expect(message).toBe('Nothing is filed under it. This can’t be undone.');
    expect(buttons.map(({ text, style }) => ({ text, style }))).toEqual([
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive' },
    ]);
    expect(categoryOptions({ includeHidden: true })).toContain(id);
    await press('Delete');
    await waitFor(() => expect(categoryOptions({ includeHidden: true })).not.toContain(id));
    expect(announce).toHaveBeenCalledWith('Grad school deleted.');
    expect(screen.queryByTestId(`category-row-${id}`)).toBeNull();
  });

  it('deletes from the Hidden section too', async () => {
    const id = await store().add('Grad school');
    await store().setHidden(id, true);
    await renderList();
    expect(actionNames(id)).toEqual(['show', 'delete']);
    swipe(id, -200);
    fireEvent.press(screen.getByTestId(`category-delete-${id}`));
    await press('Delete');
    await waitFor(() => expect(categoryOptions({ includeHidden: true })).not.toContain(id));
  });

  // The review of 1.2.0: a refusal said "Couldn’t delete that. Try again.",
  // though trying again could only be refused again. It says why instead.
  it('says a refused delete under the group in the refusal’s own words, deletes nothing, and stops offering it', async () => {
    const id = await store().add('Grad school');
    await renderList();
    swipe(id, -200);
    fireEvent.press(screen.getByTestId(`category-delete-${id}`));
    // Something is filed under it before the alert is answered.
    await insertPrediction(prediction('p1', id));
    await press('Delete');
    expect(await screen.findByTestId('categories-error')).toHaveTextContent(
      new CategoryDeleteRefused('filed').message,
    );
    expect(screen.getByTestId('categories-error')).toHaveTextContent(
      'Something is filed under it, so it can be hidden but not deleted.',
    );
    expect(screen.queryByText(DELETE_FAILED)).toBeNull();
    // Said as well as shown, as a delete that goes through is (round 2).
    expect(announce).toHaveBeenCalledWith(
      'Something is filed under it, so it can be hidden but not deleted.',
    );
    expect(announce).not.toHaveBeenCalledWith('Grad school deleted.');
    expect(categoryOptions({ includeHidden: true })).toContain(id);
    await waitFor(() => expect(actionNames(id)).toEqual(['hide']));
  });

  // Round 2 of the review of 1.2.0: a refusal shown on one visit was still
  // under the group on the next, right below a Delete offered again.
  it('clears a refusal once the list is left, and offers Delete again once nothing is filed', async () => {
    const id = await store().add('Grad school');
    const props = { onOpen: jest.fn(), onNew: jest.fn(), header };
    useCategoryStore.setState({ filed: null });
    const view = render(<CategoryList {...props} focused />);
    await waitFor(() => expect(actionNames(id)).toEqual(['hide', 'delete']));
    swipe(id, -200);
    fireEvent.press(screen.getByTestId(`category-delete-${id}`));
    await insertPrediction(prediction('p1', id));
    await press('Delete');
    expect(await screen.findByTestId('categories-error')).toHaveTextContent(
      new CategoryDeleteRefused('filed').message,
    );
    await waitFor(() => expect(actionNames(id)).toEqual(['hide']));

    // Away: the prediction moves to another category, and the line goes.
    view.rerender(<CategoryList {...props} focused={false} />);
    expect(screen.queryByTestId('categories-error')).toBeNull();
    const p = prediction('p1', id);
    await updatePrediction('p1', { title: p.title, category: 'work', due_date: p.due_date });

    // Back: Delete is offered again, with no refusal above or below it.
    view.rerender(<CategoryList {...props} focused />);
    await waitFor(() => expect(actionNames(id)).toEqual(['hide', 'delete']));
    expect(screen.queryByTestId('categories-error')).toBeNull();
  });

  // The review of 1.2.0: the You tab keeps the list mounted, so a prediction
  // logged on Today under a category it offered to delete went unseen until
  // the delete was refused.
  it('reads what is filed again each time the list comes back into view', async () => {
    const id = await store().add('Grad school');
    const read = jest.spyOn(useCategoryStore.getState(), 'loadFiled');
    useCategoryStore.setState({ filed: null });
    const props = { onOpen: jest.fn(), onNew: jest.fn(), header };
    const view = render(<CategoryList {...props} focused />);
    await waitFor(() => expect(store().filed).not.toBeNull());
    expect(actionNames(id)).toEqual(['hide', 'delete']);
    expect(read).toHaveBeenCalledTimes(1);

    // Away (another tab), something is filed under it, and nothing is read.
    view.rerender(<CategoryList {...props} focused={false} />);
    await insertPrediction(prediction('p1', id));
    expect(read).toHaveBeenCalledTimes(1);
    expect(actionNames(id)).toEqual(['hide', 'delete']);

    // Back: read again, and Delete is no longer offered.
    view.rerender(<CategoryList {...props} focused />);
    await waitFor(() => expect(actionNames(id)).toEqual(['hide']));
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('says a failed delete under the group and deletes nothing', async () => {
    const id = await store().add('Grad school');
    useCategoryStore.setState({
      remove: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    await renderList();
    fireEvent(screen.getByTestId(`category-row-${id}`), 'accessibilityAction', {
      nativeEvent: { actionName: 'delete' },
    });
    await press('Delete');
    expect(await screen.findByTestId('categories-error')).toHaveTextContent(DELETE_FAILED);
    // Said as well as shown (round 2).
    expect(announce).toHaveBeenCalledWith(DELETE_FAILED);
    expect(within(screen.getByTestId('category-row-' + id)).getByText('Grad school')).toBeTruthy();
  });

  it('does nothing while the app lock is up', async () => {
    const id = await store().add('Grad school');
    await renderList();
    fireEvent(screen.getByTestId(`category-row-${id}`), 'accessibilityAction', {
      nativeEvent: { actionName: 'delete' },
    });
    useLockStore.setState({ locked: true });
    try {
      await press('Delete');
      expect(categoryOptions({ includeHidden: true })).toContain(id);
    } finally {
      useLockStore.setState({ locked: false });
    }
  });
});

describe('a save that fails', () => {
  it('is said under the group where it happened', async () => {
    useCategoryStore.setState({
      setHidden: jest.fn(async () => {
        throw new Error('disk I/O error');
      }),
    });
    await renderList();
    fireEvent(screen.getByTestId('category-row-health'), 'accessibilityAction', {
      nativeEvent: { actionName: 'hide' },
    });
    expect(await screen.findByTestId('categories-error')).toHaveTextContent(SAVE_FAILED);
    expect(
      within(screen.getByTestId('categories-shown')).queryByTestId('categories-error'),
    ).toBeNull();
  });
});
