import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { StrictMode } from 'react';
import { AccessibilityInfo, AppState, Platform, ScrollView, StyleSheet } from 'react-native';

import { useScrollReveal } from '@/components/ui/useScrollReveal';
import { space } from '@/constants/theme';
import { setDbForTests } from '@/db/client';
import {
  countPostponements,
  getPrediction,
  insertPrediction,
  listDeletions,
  listPendingDeletions,
  listPendingTombstonesSettled,
  upsertPredictionFromRemote,
} from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import type { Prediction } from '@/types';

import { REFILE_COUNTED_HINT } from './AnsweredDetails';
import {
  CATEGORY_COUNTED_IF_ANSWERED,
  categoryCountedNote,
  EDIT_NUMBER_FIX,
  EDIT_NUMBER_NOTE,
  PredictionDetails,
  REWORD_COUNTED,
  REWORD_SPOKEN,
} from './PredictionDetails';

const USER = 'local-user-v1';

const open = (overrides: Partial<Prediction> = {}): Prediction => ({
  id: 'p1',
  user_id: USER,
  title: 'Ship the beta',
  category: 'work',
  confidence: 70,
  created_at: '2026-10-04T12:00:00.000Z',
  due_date: '2099-10-16T12:00:00.000Z',
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
  ...overrides,
});

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  usePredictionStore.setState({ pending: [], resolved: [], streakCheckpoint: null, categoryOrigins: {} });
  useStatsStore.setState({ userStat: null, categoryStats: [], calibration: { rating: 0, buckets: [] } });
  // iOS has granted the permission unless a test says otherwise (1.1.2).
  useSettingsStore.setState({
    notificationsEnabled: true,
    remindersEnabled: true,
    notificationPermission: 'granted',
  });
  await useAuthStore.getState().initialize();
});

afterEach(() => {
  setDbForTests(null);
});

const renderDetails = (props: Partial<React.ComponentProps<typeof PredictionDetails>> = {}) =>
  render(
    <PredictionDetails predictionId="p1" onClose={jest.fn()} onAnswer={jest.fn()} {...props} />,
  );

// The open delete's confirmation, one per reason (review round 7).
const DELETE_LOGGED_EARLIER =
  'Delete this prediction? You logged it before today, so Insights will count it as deleted. This can’t be undone.';
const DELETE_DUE =
  'Delete this prediction? It’s due, so Insights will count it as deleted. This can’t be undone.';
const DELETE_UNCOUNTED = "Delete this prediction? It won't count anywhere, and it can't be undone.";

describe('PredictionDetails (roadmap D25)', () => {
  it('says what you said first, then the title and the due date', async () => {
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(screen.getByTestId('details-stated')).toHaveTextContent(/you said 70%/);
    expect(screen.getByTestId('details-title')).toHaveTextContent('Ship the beta');
    // The screen's heading (playtest 2026-11-09b, finding 18).
    expect(screen.getByRole('header', { name: 'Ship the beta' })).toBeTruthy();
    expect(screen.getByTestId('details-due')).toHaveTextContent(/^Due .+, with a reminder at 7:00\sPM$/);
  });

  // The owner, 2026-11-24: "Due in * days", the full date only further out.
  it('names a due day within the week from today', async () => {
    const inThree = new Date();
    inThree.setDate(inThree.getDate() + 3);
    inThree.setHours(12, 0, 0, 0);
    await insertPrediction(open({ due_date: inThree.toISOString() }));
    renderDetails();
    await waitFor(() =>
      expect(screen.getByTestId('details-due')).toHaveTextContent(/^Due in\s3\sdays, with a reminder/),
    );
  });

  it('says reminders are off when they are', async () => {
    useSettingsStore.setState({ notificationsEnabled: false });
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-due')).toHaveTextContent(/reminders off$/));
  });

  it('says reminders are off with the due-day switch off, whatever iOS allows', async () => {
    useSettingsStore.setState({ remindersEnabled: false, notificationPermission: null });
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-due')).toHaveTextContent(/reminders off$/));
  });

  // Simulator run 4 (2026-11-22): "with a reminder at 7:00 PM" before iOS had
  // been asked. The scheduler sets nothing without permission, so with the
  // switches on and none granted (not asked yet, refused, or not read) the
  // line gives the date alone, no new words.
  it.each([
    ['not asked yet', 'undetermined' as const],
    ['refused', 'denied' as const],
    ['not read', null],
  ])('promises no reminder while iOS permission is %s', async (_what, permission) => {
    useSettingsStore.setState({ notificationPermission: permission });
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(screen.getByTestId('details-due')).toHaveTextContent(/^Due Oct\s16,\s2099 \(Friday\)$/);
    expect(screen.getByTestId('details-due')).not.toHaveTextContent(/reminder/);
  });

  it('promises the reminder once iOS grants the permission while it is open', async () => {
    useSettingsStore.setState({ notificationPermission: 'undetermined' });
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(screen.getByTestId('details-due')).not.toHaveTextContent(/reminder/);
    act(() => useSettingsStore.setState({ notificationPermission: 'granted' }));
    expect(screen.getByTestId('details-due')).toHaveTextContent(/, with a reminder at 7:00\sPM$/);
  });

  it('edits the title and category, never the confidence', async () => {
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));

    expect(screen.queryByTestId('confidence-readout')).toBeNull();
    // Made days ago: the number is the record, and nothing points at
    // swapping it (record audit 2026-11-13).
    expect(screen.getByText(EDIT_NUMBER_NOTE)).toBeTruthy();
    expect(screen.queryByText(new RegExp(EDIT_NUMBER_FIX.slice(0, 20)))).toBeNull();
    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Ship the beta to ten people');
    fireEvent.press(screen.getByTestId('category-personal'));
    fireEvent.press(screen.getByTestId('details-save'));

    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect(screen.getByTestId('details-title')).toHaveTextContent('Ship the beta to ten people');
    const saved = await getPrediction('p1');
    expect(saved).toMatchObject({ category: 'personal', confidence: 70 });
  });

  // Blind playtest 2026-11-13c, finding 24: on the day it was made, Edit
  // says how to use another number.
  it('offers another number on the day it was made (D62)', async () => {
    await insertPrediction(open({ created_at: new Date().toISOString() }));
    const onRenumber = jest.fn();
    renderDetails({ onRenumber });
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    // One message on the day it was made (step 179), not a no and a yes.
    expect(screen.getByTestId('details-number-note')).toHaveTextContent(EDIT_NUMBER_FIX);
    expect(screen.queryByText(EDIT_NUMBER_NOTE)).toBeNull();
    // Words typed in Edit go with it (step 179; blind playtest 2026-11-13e, run 2).
    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Ship the beta to ten people');
    fireEvent.press(screen.getByTestId('details-renumber'));
    expect(onRenumber).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'p1' }),
      expect.objectContaining({ title: 'Ship the beta to ten people', category: 'work' }),
    );
  });

  it('keeps the number as the record from the next day', async () => {
    await insertPrediction(open());
    renderDetails({ onRenumber: jest.fn() });
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.getByText(EDIT_NUMBER_NOTE)).toBeTruthy();
    expect(screen.queryByTestId('details-renumber')).toBeNull();
  });

  // Playtest 2026-11-08b, finding 20: the sheet's draft guard needs to know.
  it('reports unsaved changes while editing, and none once they are undone', async () => {
    await insertPrediction(open());
    const onDirtyChange = jest.fn();
    renderDetails({ onDirtyChange });
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Ship the beta to ten people');
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    fireEvent.press(screen.getByTestId('details-cancel-edit'));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });

  // Review 2026-11-25: Edit opened on a picked date with the whole month
  // grid showing, which pushed Save changes off the sheet. The calendar
  // waits for a tap on "Pick a date" (D78: at once, when tapped); the chip
  // stays chosen and the date is said in words meanwhile, so it isn't a
  // chosen chip with nothing beside it (blind playtest 2026-11-01).
  it('opens Edit on a picked due date folded, and a tap on Pick a date opens it', async () => {
    const inTen = new Date();
    inTen.setDate(inTen.getDate() + 10);
    inTen.setHours(12, 0, 0, 0);
    await insertPrediction(open({ due_date: inTen.toISOString() }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.getByTestId('due-pick').props.accessibilityState.selected).toBe(true);
    expect(screen.queryByTestId('due-picker')).toBeNull();
    expect(screen.getByTestId('due-sentence')).toHaveTextContent(/^Due (?!in\s|today|tomorrow)\S/);
    expect(screen.getByTestId('details-save')).toBeTruthy();
    fireEvent.press(screen.getByTestId('due-pick'));
    expect(screen.getByTestId('due-picker')).toBeTruthy();
    expect(screen.getByTestId('due-pick').props.accessibilityState.selected).toBe(true);
  });

  // Record audit 2026-11-25 (minor 1): new words move the earliest due day to
  // tomorrow (D45) and `update` stores tomorrow, but Edit still said the day
  // chosen before. The line names what Save keeps, as Log's does at midnight.
  it('moves a date new words rule out up to the earliest, and says what Save keeps', async () => {
    const todayNoon = new Date();
    todayNoon.setHours(12, 0, 0, 0);
    const tomorrowNoon = new Date(todayNoon);
    tomorrowNoon.setDate(tomorrowNoon.getDate() + 1);
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    await insertPrediction(
      open({ created_at: threeDaysAgo.toISOString(), due_date: todayNoon.toISOString() }),
    );
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.getByTestId('due-sentence')).toHaveTextContent(/^Due today by /);

    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Ship the beta to ten people');
    expect(screen.getByTestId('due-sentence')).toHaveTextContent(/^Due tomorrow$/);
    expect(screen.getByTestId('due-tomorrow').props.accessibilityState.selected).toBe(true);

    // The words put back bring the day chosen back, not a later one counted
    // as a late move; an empty field moves nothing either (Save waits).
    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Ship the beta');
    expect(screen.getByTestId('due-sentence')).toHaveTextContent(/^Due today by /);
    expect(screen.queryByTestId('details-late-move')).toBeNull();
    fireEvent.changeText(screen.getByTestId('details-title-field'), '');
    expect(screen.getByTestId('due-sentence')).toHaveTextContent(/^Due today by /);

    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Ship the beta to ten people');
    await waitFor(() => expect(screen.getByTestId('details-save')).toBeEnabled());
    fireEvent.press(screen.getByTestId('details-save'));
    await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
    expect((await getPrediction('p1'))?.due_date).toBe(tomorrowNoon.toISOString());
  });

  // The owner, 2026-11-24: the inline calendar shows at once; the sheet
  // brings it into view, only when a tap brings it in.
  it('asks the sheet to bring the calendar into view when Pick a date opens it', async () => {
    const tomorrowNoon = new Date();
    tomorrowNoon.setDate(tomorrowNoon.getDate() + 1);
    tomorrowNoon.setHours(12, 0, 0, 0);
    await insertPrediction(open({ due_date: tomorrowNoon.toISOString() }));
    const dateReveal = {
      scrollRef: { current: null },
      onViewportLayout: jest.fn(),
      onScroll: jest.fn(),
      onScrollBeginDrag: jest.fn(),
      onParentLayout: jest.fn(),
      onTargetLayout: jest.fn(),
      reveal: jest.fn(),
      reset: jest.fn(),
    };
    renderDetails({ dateReveal });
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.queryByTestId('due-picker')).toBeNull();
    const layout = { nativeEvent: { layout: { x: 0, y: 40, width: 375, height: 120 } } };
    fireEvent(screen.getByTestId('details-edit'), 'layout', layout);
    fireEvent(screen.getByTestId('details-due-block'), 'layout', layout);
    expect(dateReveal.onParentLayout).toHaveBeenCalled();
    expect(dateReveal.onTargetLayout).toHaveBeenCalled();
    // The target is the date through Save changes (simulator 2026-11-25), so
    // revealing it brings Save changes into view.
    const block = screen.getByTestId('details-due-block');
    expect(within(block).getByTestId('details-save')).toBeTruthy();
    expect(within(block).getByTestId('due-pick')).toBeTruthy();
    fireEvent.press(screen.getByTestId('due-pick'));
    expect(screen.getByTestId('due-picker')).toBeTruthy();
    expect(dateReveal.reveal).toHaveBeenCalledTimes(1);
    // Already showing: nothing grows, so nothing to bring into view.
    fireEvent.press(screen.getByTestId('due-pick'));
    expect(dateReveal.reveal).toHaveBeenCalledTimes(1);
  });

  // Web playtest 2026-11-24: one tap on "Pick a date" in Edit called
  // showPicker twice (Log once). Under StrictMode, which runs each new effect
  // twice and gave the same two calls, with the sheet's reveal wired as in
  // the route.
  it('opens the web calendar exactly once per tap', async () => {
    const tomorrowNoon = new Date();
    tomorrowNoon.setDate(tomorrowNoon.getDate() + 1);
    tomorrowNoon.setHours(12, 0, 0, 0);
    await insertPrediction(open({ due_date: tomorrowNoon.toISOString() }));
    const realOS = Platform.OS;
    Platform.OS = 'web';
    const showPicker = jest.fn();
    function Sheet() {
      const dateReveal = useScrollReveal({ nested: true });
      return (
        <ScrollView ref={dateReveal.scrollRef} onLayout={dateReveal.onViewportLayout}>
          <PredictionDetails
            predictionId="p1"
            onClose={jest.fn()}
            onAnswer={jest.fn()}
            dateReveal={dateReveal}
          />
        </ScrollView>
      );
    }
    try {
      render(
        <StrictMode>
          <Sheet />
        </StrictMode>,
        { createNodeMock: (el: { type: unknown }) => (el.type === 'input' ? { showPicker } : null) },
      );
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      fireEvent.press(screen.getByTestId('due-pick'));
      expect(showPicker).toHaveBeenCalledTimes(1);
      // A second tap with the field showing opens nothing more.
      fireEvent.press(screen.getByTestId('due-pick'));
      expect(showPicker).toHaveBeenCalledTimes(1);
      // Closed by a preset, then a new tap: one more.
      fireEvent.press(screen.getByTestId('due-tomorrow'));
      fireEvent.press(screen.getByTestId('due-pick'));
      expect(showPicker).toHaveBeenCalledTimes(2);
    } finally {
      Platform.OS = realOS;
    }
  });

  it('keeps Save changes waiting for a title', async () => {
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.queryByTestId('details-needs')).toBeNull();
    fireEvent.changeText(screen.getByTestId('details-title-field'), '   ');
    expect(screen.getByTestId('details-save').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    // And says so (blind playtest 2026-11-01).
    expect(screen.getByTestId('details-needs')).toHaveTextContent('To save, add the prediction.');
  });

  it('deletes only after a confirmation, and closes', async () => {
    await insertPrediction(open());
    const onClose = jest.fn();
    renderDetails({ onClose });
    await waitFor(() => expect(screen.getByTestId('details-delete')).toBeTruthy());

    fireEvent.press(screen.getByTestId('details-delete'));
    // Logged on Oct 4, before today, so since review round 7 the delete is
    // counted, though it isn't due until 2099; the confirmation says so, and
    // why, before anything happens.
    expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_LOGGED_EARLIER);
    expect(screen.getByTestId('details-delete-confirm')).toHaveTextContent(/This can’t be undone\./);
    expect(await getPrediction('p1')).not.toBeNull();

    fireEvent.press(screen.getByTestId('details-delete-yes'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(await getPrediction('p1')).toBeNull();
    expect(await listPendingDeletions(USER)).toEqual(['p1']);
    // What it said is what the store recorded.
    expect(await listDeletions(USER)).toEqual([
      expect.objectContaining({ id: 'p1', counted: true }),
    ]);
  });

  // Review round 7 (owner decision 2026-11-19): an open prediction deleted on
  // any day after the day it was logged is counted, not only from the eve of
  // its due day; on the day it was logged, only once it's due. The
  // confirmation gives the reason that holds, and what it says is what the
  // store records.
  describe('the delete confirmation', () => {
    const askToDelete = async () => {
      await waitFor(() => expect(screen.getByTestId('details-delete')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-delete'));
    };
    const deleteAndReadCounted = async () => {
      fireEvent.press(screen.getByTestId('details-delete-yes'));
      await waitFor(async () => expect(await getPrediction('p1')).toBeNull());
      const [tombstone] = await listDeletions(USER);
      return tombstone?.counted;
    };

    it('says it was logged before today when its words changed today: new words don’t move that day', async () => {
      await insertPrediction(open({ title_edited_at: new Date().toISOString() }));
      renderDetails();
      await askToDelete();
      expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_LOGGED_EARLIER);
      expect(await deleteAndReadCounted()).toBe(true);
    });

    // Both reasons hold; the store's contract tells them apart by the day it
    // was logged (`canRenumber`), so this one gives that reason.
    it('gives the logged-before reason when it is also due', async () => {
      await insertPrediction(open({ due_date: new Date().toISOString() }));
      renderDetails();
      await askToDelete();
      expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_LOGGED_EARLIER);
      expect(await deleteAndReadCounted()).toBe(true);
    });

    // Logged today and already due: 'says a delete is counted once the
    // prediction is due', below.

    // A slip fixed on the day it was logged, before it's due, counts nowhere.
    it('says it counts nowhere on the day it was logged, before it is due', async () => {
      await insertPrediction(
        open({
          created_at: new Date().toISOString(),
          due_date: new Date(Date.now() + 86_400_000).toISOString(),
        }),
      );
      renderDetails();
      await askToDelete();
      expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_UNCOUNTED);
      expect(screen.queryByText(/Insights will count it/)).toBeNull();
      expect(await deleteAndReadCounted()).toBe(false);
    });

    // Review round 7: the delete records the copy this screen showed, so an
    // answer that reached this phone from another one while the confirmation
    // was up comes back with the next sync instead of being deleted
    // everywhere. Without it, the store would record the answer it read.
    it('records the open copy it showed, not an answer pulled since', async () => {
      const shown = open();
      await insertPrediction(shown);
      const onClose = jest.fn();
      renderDetails({ onClose });
      await askToDelete();
      await upsertPredictionFromRemote({
        ...shown,
        status: 'resolved_no',
        resolved_at: new Date(Date.now() - 60_000).toISOString(),
        updated_at: '2099-01-01T00:00:00.000Z',
      });
      expect((await getPrediction('p1'))?.status).toBe('resolved_no');

      fireEvent.press(screen.getByTestId('details-delete-yes'));
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
      expect(await listPendingTombstonesSettled(USER)).toEqual([
        expect.objectContaining({ id: 'p1', deleted_status: 'pending', deleted_resolved_at: null }),
      ]);
    });

    // The owner's list item 20 (2026-11-19): a Can't tell is counted on an
    // open one's days. Marked Can't tell on another phone while this
    // confirmation was up, the delete is recorded as the words said; until
    // then the screen promised a count the store didn't keep.
    describe("marked Can't tell on another phone meanwhile", () => {
      const skippedElsewhere = async (shown: Prediction) => {
        await upsertPredictionFromRemote({
          ...shown,
          status: 'skipped',
          resolved_at: new Date(Date.now() - 60_000).toISOString(),
          updated_at: '2099-01-01T00:00:00.000Z',
        });
        expect((await getPrediction('p1'))?.status).toBe('skipped');
      };
      const deleteWhenReady = async () => {
        await waitFor(() => expect(screen.getByTestId('details-delete-yes')).toBeEnabled());
        return deleteAndReadCounted();
      };

      it('records the count it promised, logged before today', async () => {
        const shown = open();
        await insertPrediction(shown);
        renderDetails();
        await askToDelete();
        expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_LOGGED_EARLIER);
        await skippedElsewhere(shown);
        expect(await deleteWhenReady()).toBe(true);
        expect(await listDeletions(USER)).toHaveLength(1);
      });

      it('records none on the day it was logged, before it is due, as it said', async () => {
        const shown = open({
          created_at: new Date().toISOString(),
          due_date: new Date(Date.now() + 86_400_000).toISOString(),
        });
        await insertPrediction(shown);
        renderDetails();
        await askToDelete();
        expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_UNCOUNTED);
        await skippedElsewhere(shown);
        expect(await deleteWhenReady()).toBe(false);
      });
    });
  });

  // Step 181 (blind playtest 2026-11-14, finding 15): on the day it was logged
  // new words change nothing it could be told, and the note read as a mistake.
  it('says nothing about new words on the day it was logged', async () => {
    await insertPrediction(open({ created_at: new Date().toISOString() }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    fireEvent.changeText(screen.getByTestId('details-title-field'), "Don't ship the beta");
    expect(screen.queryByTestId('details-reword-note')).toBeNull();

    fireEvent.press(screen.getByTestId('details-save'));
    await waitFor(() => expect(screen.getByText("Don't ship the beta")).toBeTruthy());
    expect((await getPrediction('p1'))?.title_edited_at).toBeTruthy();
    expect(screen.queryByTestId('details-reworded')).toBeNull();
  });

  // Record audit, round 2: an answer given the day it was logged isn't scored,
  // so switching it moves nothing, rating unlocked or not.
  it('says nothing about ratings after switching a same-day answer', async () => {
    const at = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    await insertPrediction(
      open({ created_at: at, status: 'resolved_no', resolved_at: at, due_date: at }),
    );
    const real = useStatsStore.getState().recomputeForUser;
    const unlocked = {
      user_id: USER,
      calibration_rating: 88,
      total_predictions: 30,
      total_resolved: 30,
      current_streak: 1,
      rating_is_provisional: false,
    };
    useStatsStore.setState({
      userStat: unlocked,
      recomputeForUser: async (userId: string) => {
        await real(userId);
        useStatsStore.setState({ userStat: unlocked });
      },
    });
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    try {
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('answered-same-day')).toBeTruthy());
      // Moving one that was never scored isn't counted (step 184).
      expect(screen.queryByTestId('answered-refile-hint')).toBeNull();
      fireEvent.press(screen.getByTestId('answered-switch'));
      await waitFor(() =>
        expect(screen.getByTestId('answered-outcome')).toHaveTextContent(/^It happened/),
      );
      await waitFor(() => expect(announce).toHaveBeenCalledWith('Changed to: it happened.'));
      expect(screen.queryByTestId('answered-corrected')).toBeNull();
    } finally {
      announce.mockRestore();
      useStatsStore.setState({ recomputeForUser: real, userStat: null });
    }
  });

  // Record audit, round 2: moving a scored answer to another category takes
  // it out of one score and into another, and said nothing.
  it('says each category follows where an answer is filed, after a move', async () => {
    const at = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    await insertPrediction(open({ status: 'resolved_no', resolved_at: at, due_date: at }));
    const real = useStatsStore.getState().recomputeForUser;
    const unlocked = {
      user_id: USER,
      calibration_rating: 88,
      total_predictions: 30,
      total_resolved: 30,
      current_streak: 1,
      rating_is_provisional: false,
    };
    useStatsStore.setState({
      userStat: unlocked,
      recomputeForUser: async (userId: string) => {
        await real(userId);
        useStatsStore.setState({ userStat: unlocked });
      },
    });
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const moved = 'Each category’s score and badge now follow where this is filed, so they may have moved.';
    try {
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('answered-window')).toBeTruthy());
      expect(screen.queryByTestId('answered-refiled')).toBeNull();
      // Said before the move (step 184, D65), and still there after it.
      expect(screen.getByTestId('answered-refile-hint')).toHaveTextContent(REFILE_COUNTED_HINT);
      // D76 (the voice pass, 2026-11-23): one sentence here; review round
      // 7's full rule is said in How scoring works.
      expect(REFILE_COUNTED_HINT).toBe(
        'Moving a scored answer to another category is counted on Insights.',
      );
      fireEvent.press(screen.getByTestId('category-health'));
      await waitFor(() => expect(screen.getByTestId('answered-category')).toHaveTextContent('Health'));
      await waitFor(() => expect(screen.getByTestId('answered-refiled')).toHaveTextContent(moved));
      expect(announce).toHaveBeenCalledWith(`Moved to Health. ${moved}`);
      expect(screen.getByTestId('answered-refile-hint')).toBeTruthy();
      // A move isn't a change of answer.
      expect(screen.queryByTestId('answered-corrected')).toBeNull();
    } finally {
      announce.mockRestore();
      useStatsStore.setState({ recomputeForUser: real, userStat: null });
    }
  });

  // Review round 6: the hint says what Insights counts for an answer moved
  // before it was answered too. Logged days ago in work, moved to personal
  // early (work remembered), answered in personal: counted at once. Back in
  // work, the category it had at the end of the day it was logged, it comes
  // off; in personal again, where it was answered, it's counted again.
  it('says what Insights counts for an answer moved before it was answered', async () => {
    await insertPrediction(open());
    await usePredictionStore.getState().update('p1', {
      title: 'Ship the beta',
      category: 'personal',
      due_date: '2099-10-16T12:00:00.000Z',
    });
    await usePredictionStore.getState().resolve('p1', 'resolved_no');
    expect(usePredictionStore.getState().refiledCount).toBe(1);

    renderDetails();
    await waitFor(() =>
      expect(screen.getByTestId('answered-refile-hint')).toHaveTextContent(REFILE_COUNTED_HINT),
    );

    fireEvent.press(screen.getByTestId('category-work'));
    await waitFor(() => expect(screen.getByTestId('answered-category')).toHaveTextContent('Work'));
    await waitFor(() => expect(usePredictionStore.getState().refiledCount).toBe(0));

    fireEvent.press(screen.getByTestId('category-personal'));
    await waitFor(() =>
      expect(screen.getByTestId('answered-category')).toHaveTextContent('Personal'),
    );
    await waitFor(() => expect(usePredictionStore.getState().refiledCount).toBe(1));
  });

  // Review round 7, case C: moved on the eve of its due day (counted then, as
  // a late change), answered, then moved back to the category it had at the
  // end of the day it was logged: counted once, as a late change, and
  // nothing on the moved-answers line. Moved on to a category that is
  // neither, a moved answer too. (The rule is How scoring works' since D76;
  // the hint here says only that a move is counted.)
  it('says a category change on the eve is counted once, as a late change (case C)', async () => {
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
    await insertPrediction(open({ due_date: tomorrow }));
    await usePredictionStore.getState().update('p1', {
      title: 'Ship the beta',
      category: 'personal',
      due_date: tomorrow,
    });
    expect(usePredictionStore.getState().postponedCount).toBe(1);
    await usePredictionStore.getState().resolve('p1', 'resolved_no');
    // Answered in personal, away from work: left to the late-changes line.
    expect(usePredictionStore.getState().refiledCount).toBe(0);

    renderDetails();
    await waitFor(() =>
      expect(screen.getByTestId('answered-refile-hint')).toHaveTextContent(REFILE_COUNTED_HINT),
    );

    fireEvent.press(screen.getByTestId('category-work'));
    await waitFor(() => expect(screen.getByTestId('answered-category')).toHaveTextContent('Work'));
    expect(usePredictionStore.getState().refiledCount).toBe(0);
    expect(await countPostponements(USER)).toBe(1);

    fireEvent.press(screen.getByTestId('category-health'));
    await waitFor(() => expect(screen.getByTestId('answered-category')).toHaveTextContent('Health'));
    await waitFor(() => expect(usePredictionStore.getState().refiledCount).toBe(1));
    expect(await countPostponements(USER)).toBe(1);
  });

  // Record audit of step 181: before the rating unlocks nothing on screen can
  // move, so the line isn't shown or spoken.
  it('says nothing about ratings after a switch while the rating is locked', async () => {
    const at = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    await insertPrediction(open({ status: 'resolved_no', resolved_at: at, due_date: at }));
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-switch')).toBeTruthy());
    fireEvent.press(screen.getByTestId('answered-switch'));
    await waitFor(() =>
      expect(screen.getByTestId('answered-outcome')).toHaveTextContent(/^It happened/),
    );
    await waitFor(() => expect(announce).toHaveBeenCalledWith('Changed to: it happened.'));
    expect(screen.queryByTestId('answered-corrected')).toBeNull();
    announce.mockRestore();
  });

  // Roadmap D45: new words make a new prediction from today, said before Save.
  it('warns that new words make it a new prediction, not a fixed full stop', async () => {
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.queryByTestId('details-reword-note')).toBeNull();
    fireEvent.changeText(screen.getByTestId('details-title-field'), 'ship the beta.');
    expect(screen.queryByTestId('details-reword-note')).toBeNull();
    fireEvent.changeText(screen.getByTestId('details-title-field'), "Don't ship the beta");
    expect(screen.getByTestId('details-reword-note')).toHaveTextContent(/new prediction from today/);

    fireEvent.press(screen.getByTestId('details-save'));
    await waitFor(() => expect(screen.getByTestId('details-reworded')).toBeTruthy());
    expect((await getPrediction('p1'))?.title_edited_at).toBeTruthy();
  });

  // Review round 3 (2026-11-25): VoiceOver hears the printed note whole,
  // the earliest due date included.
  it('says the rewording note aloud as printed, the earliest due date too', async () => {
    await insertPrediction(open());
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    announce.mockClear();
    try {
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      fireEvent.changeText(screen.getByTestId('details-title-field'), "Don't ship the beta");
      const NOTE =
        'Changing the words makes this a new prediction from today: an answer today isn’t scored, and the earliest due date is tomorrow.';
      expect(REWORD_SPOKEN).toBe(NOTE);
      expect(screen.getByTestId('details-reword-note')).toHaveTextContent(NOTE);
      await waitFor(() => expect(announce).toHaveBeenCalledWith(NOTE));
    } finally {
      announce.mockRestore();
    }
  });

  // Review round 3 (2026-11-25): Edit reads the clock at render, so it
  // re-renders when the day turns (useLocalDay, as Log does): a move later
  // that wasn't counted yesterday is said once it's the eve of the due day.
  it('follows the clock when the day turns while Edit is open', async () => {
    // The listeners are kept and passed on: a spy's restore would leave the
    // setup's AppState mock with no implementation for the tests after this.
    const listeners: ((state: string) => void)[] = [];
    const realAdd = AppState.addEventListener;
    AppState.addEventListener = ((type, listener) => {
      if (type === 'change') listeners.push(listener as (state: string) => void);
      return realAdd.call(AppState, type, listener);
    }) as typeof AppState.addEventListener;
    // Only the clock is faked: the database and waitFor keep real timers.
    jest.useFakeTimers({
      now: new Date(2026, 10, 25, 10, 0, 0),
      doNotFake: [
        'hrtime',
        'nextTick',
        'performance',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
        'setImmediate',
        'clearImmediate',
        'setInterval',
        'clearInterval',
        'setTimeout',
        'clearTimeout',
      ],
    });
    try {
      await insertPrediction(open({ due_date: new Date(2026, 10, 27, 12, 0, 0).toISOString() }));
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      fireEvent.press(screen.getByTestId('due-week'));
      // Due in two days: not yet the eve, so nothing is counted.
      expect(screen.queryByTestId('details-late-move')).toBeNull();

      // The phone comes back the next morning, the eve of its due day.
      jest.setSystemTime(new Date(2026, 10, 26, 9, 0, 0));
      act(() => listeners.forEach((listener) => listener('active')));
      expect(screen.getByTestId('details-late-move')).toHaveTextContent(
        'It’s due tomorrow, so moving it later is counted on Insights: the outcome may already be known. It doesn’t change your score.',
      );
    } finally {
      jest.useRealTimers();
      AppState.addEventListener = realAdd;
    }
  });

  // Step 173 (aggregate B1): a move later on the eve or after is counted.
  it('says a move later is counted when it is due tomorrow, and not when far off', async () => {
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
    await insertPrediction(open({ due_date: tomorrow }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    expect(screen.queryByTestId('details-late-move')).toBeNull();
    fireEvent.press(screen.getByTestId('due-week'));
    expect(screen.getByTestId('details-late-move')).toHaveTextContent(
      'It’s due tomorrow, so moving it later is counted on Insights: the outcome may already be known. It doesn’t change your score.',
    );
  });

  // D69 (e): another category from the eve of its due day is counted, said
  // before Save under the chips, in the late move's words.
  describe('a category change close to its due day', () => {
    const DUE_TOMORROW =
      'It’s due tomorrow, so changing its category is counted on Insights: the outcome may already be known. It doesn’t change your score.';

    it('is said under the chips when it is due tomorrow, aloud too, and counted on Save', async () => {
      const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
      await insertPrediction(open({ due_date: tomorrow }));
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
      // The setup's mock keeps calls from earlier tests: only this one's count.
      announce.mockClear();
      try {
        renderDetails();
        await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
        fireEvent.press(screen.getByTestId('details-edit-button'));
        expect(screen.queryByTestId('details-category-counted')).toBeNull();

        fireEvent.press(screen.getByTestId('category-personal'));
        expect(screen.getByTestId('details-category-counted')).toHaveTextContent(DUE_TOMORROW);
        expect(categoryCountedNote(1)).toBe(DUE_TOMORROW);
        await waitFor(() =>
          expect(announce).toHaveBeenCalledWith(
            'Changing its category is counted on Insights: the outcome may already be known. It doesn’t change your score.',
          ),
        );
        // Counted now, so never the note for a move counted at the answer
        // (review round 6), on screen or aloud.
        expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
        expect(announce).not.toHaveBeenCalledWith(CATEGORY_COUNTED_IF_ANSWERED);
        // Back to its own category: nothing to count, nothing said.
        fireEvent.press(screen.getByTestId('category-work'));
        expect(screen.queryByTestId('details-category-counted')).toBeNull();

        // What it says is what Save records (the store's own rule).
        fireEvent.press(screen.getByTestId('category-personal'));
        await waitFor(() => expect(screen.getByTestId('details-save')).toBeEnabled());
        fireEvent.press(screen.getByTestId('details-save'));
        await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
        expect(usePredictionStore.getState().postponedCount).toBe(1);
        expect((await getPrediction('p1'))?.category).toBe('personal');
      } finally {
        announce.mockRestore();
      }
    });

    // Further off, the move isn't counted now; since review round 6 it is
    // counted if a scored answer comes in the new category, which the other
    // note says (below).
    it('has no eve note when it is further off', async () => {
      await insertPrediction(open());
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      fireEvent.press(screen.getByTestId('category-personal'));
      expect(screen.queryByTestId('details-category-counted')).toBeNull();
      expect(screen.getByTestId('details-category-counted-if-answered')).toBeTruthy();
    });

    // A change on the day it was made is a slip fixed (D62), even due tomorrow.
    it('says nothing on the day it was made', async () => {
      const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
      await insertPrediction(open({ created_at: new Date().toISOString(), due_date: tomorrow }));
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      fireEvent.press(screen.getByTestId('category-personal'));
      expect(screen.queryByTestId('details-category-counted')).toBeNull();
      expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
    });

    it('names the day as the late move does', () => {
      expect(categoryCountedNote(0)).toBe(
        'It’s due today, so changing its category is counted on Insights: the outcome may already be known. It doesn’t change your score.',
      );
      expect(categoryCountedNote(-3)).toBe(
        'It’s past its due day, so changing its category is counted on Insights: the outcome may already be known. It doesn’t change your score.',
      );
    });
  });

  // Review round 6, widening D69 (e): a move after the day it was made and
  // before the eve is counted with the moved answers if a scored answer comes
  // in the new category. Edit says so before Save, under the chips, in the
  // eve note's style, and never beside it.
  describe('an earlier category change, counted if answered there', () => {
    const origin = (from: Prediction['category'], countedLate = false) => ({
      p1: {
        prediction_id: 'p1',
        user_id: USER,
        from_category: from,
        changed_at: '2026-10-06T12:00:00.000Z',
        counted_late: countedLate,
      },
    });

    it('is the eve note’s kind of sentence, and says a scored answer', () => {
      expect(CATEGORY_COUNTED_IF_ANSWERED).toBe(
        'If it gets a scored answer in this category, the move is counted on Insights. It doesn’t change your score.',
      );
    });

    it('is said under the chips, aloud too, and goes when the category goes back', async () => {
      await insertPrediction(open());
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
      announce.mockClear();
      try {
        renderDetails();
        await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
        fireEvent.press(screen.getByTestId('details-edit-button'));
        expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
        expect(announce).not.toHaveBeenCalledWith(CATEGORY_COUNTED_IF_ANSWERED);

        fireEvent.press(screen.getByTestId('category-personal'));
        const note = screen.getByTestId('details-category-counted-if-answered');
        expect(note).toHaveTextContent(CATEGORY_COUNTED_IF_ANSWERED);
        // Announced as the eve note is, and set as a live region like it.
        expect(note.props.accessibilityLiveRegion).toBe('polite');
        await waitFor(() => expect(announce).toHaveBeenCalledWith(CATEGORY_COUNTED_IF_ANSWERED));
        expect(screen.queryByTestId('details-category-counted')).toBeNull();

        // Back to its own category: not a move, nothing to say.
        fireEvent.press(screen.getByTestId('category-work'));
        expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
      } finally {
        announce.mockRestore();
      }
    });

    it('is said against the category Save remembers, and not for a move back to it', async () => {
      await insertPrediction(open());
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      fireEvent.press(screen.getByTestId('category-personal'));
      await waitFor(() => expect(screen.getByTestId('details-save')).toBeEnabled());
      fireEvent.press(screen.getByTestId('details-save'));
      await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
      // Not counted at Save: further off than the eve.
      expect(await countPostponements(USER)).toBe(0);
      expect(usePredictionStore.getState().categoryOrigins.p1).toMatchObject({
        from_category: 'work',
        counted_late: false,
      });

      fireEvent.press(screen.getByTestId('details-edit-button'));
      // Now in personal: back to work, where it was, is nothing to count.
      fireEvent.press(screen.getByTestId('category-work'));
      expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
      // Anywhere else still is.
      fireEvent.press(screen.getByTestId('category-health'));
      expect(screen.getByTestId('details-category-counted-if-answered')).toHaveTextContent(
        CATEGORY_COUNTED_IF_ANSWERED,
      );
    });

    it('reads the remembered category from the store', async () => {
      await insertPrediction(open());
      usePredictionStore.setState({ categoryOrigins: origin('health') });
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      // Filed in work now, remembered from health: health is a move back.
      fireEvent.press(screen.getByTestId('category-health'));
      expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
      fireEvent.press(screen.getByTestId('category-personal'));
      expect(screen.getByTestId('details-category-counted-if-answered')).toBeTruthy();
    });

    it('is not said when a category change on it was already counted as late', async () => {
      await insertPrediction(open());
      usePredictionStore.setState({ categoryOrigins: origin('health', true) });
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
      announce.mockClear();
      try {
        renderDetails();
        await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
        fireEvent.press(screen.getByTestId('details-edit-button'));
        fireEvent.press(screen.getByTestId('category-personal'));
        expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
        expect(screen.queryByTestId('details-category-counted')).toBeNull();
        expect(announce).not.toHaveBeenCalledWith(CATEGORY_COUNTED_IF_ANSWERED);
      } finally {
        announce.mockRestore();
      }
    });

    // From the eve the move is counted at once, which the eve note says; a
    // remembered category doesn't bring the other note beside it.
    it('gives way to the eve note, even with a category remembered', async () => {
      const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
      await insertPrediction(open({ due_date: tomorrow }));
      usePredictionStore.setState({ categoryOrigins: origin('health') });
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
      fireEvent.press(screen.getByTestId('details-edit-button'));
      for (const id of ['category-personal', 'category-health', 'category-finance']) {
        fireEvent.press(screen.getByTestId(id));
        expect(screen.getByTestId('details-category-counted')).toBeTruthy();
        expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
      }
    });

    it('is not said outside Edit', async () => {
      await insertPrediction(open());
      usePredictionStore.setState({ categoryOrigins: origin('health') });
      renderDetails();
      await waitFor(() => expect(screen.getByTestId('details')).toBeTruthy());
      expect(screen.queryByTestId('details-category-counted-if-answered')).toBeNull();
    });
  });

  // Logged today, so the only reason it's counted is that it's due (a
  // time-zone change, a synced row). Review round 7: logged before today, as
  // this fixture was, it is counted for that, and says so instead.
  it('says a delete is counted once the prediction is due', async () => {
    const now = new Date().toISOString();
    await insertPrediction(open({ created_at: now, due_date: now }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-delete')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-delete'));
    expect(screen.getByTestId('details-delete-text')).toHaveTextContent(DELETE_DUE);
    // Spaced over its button as the early note is (1.1.2).
    expect(
      StyleSheet.flatten(screen.getByTestId('details-delete-confirm').props.style).gap +
        StyleSheet.flatten(screen.getByTestId('details-delete-text').props.style).marginBottom,
    ).toBe(space.md);
    fireEvent.press(screen.getByTestId('details-delete-yes'));
    await waitFor(async () => expect(await getPrediction('p1')).toBeNull());
    expect(await listDeletions(USER)).toEqual([
      expect.objectContaining({ id: 'p1', counted: true }),
    ]);
  });

  it('cancels a delete', async () => {
    await insertPrediction(open());
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-delete')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-delete'));
    fireEvent.press(screen.getByTestId('details-delete-cancel'));
    expect(screen.queryByTestId('details-delete-confirm')).toBeNull();
    expect(await getPrediction('p1')).not.toBeNull();
  });

  // Roadmap D41: logged today, an answer today isn't scored; it says so first.
  it('warns that an answer the day it was logged is not scored', async () => {
    await insertPrediction(open({ created_at: new Date().toISOString() }));
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-answer')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-answer'));
    // Roadmap D56: said once, here, and without the early line beside it, in
    // D76's words.
    expect(screen.getByTestId('details-early-text')).toHaveTextContent(
      "Heads up: an answer today won’t be scored, because you logged it today. Tomorrow it will.",
    );
    expect(screen.getByTestId('details-early')).not.toHaveTextContent(/Go ahead/);
    // The habit tip only on a repeat (D62): this one is a one-off.
    expect(screen.getByTestId('details-early')).not.toHaveTextContent(/evening before/);
    // Said aloud too: it appears in place of the button (playtest 2026-11-04b, run 2).
    expect(announce).toHaveBeenCalledWith(expect.stringMatching(/Tomorrow it will\.$/));
    announce.mockRestore();
  });

  it('gives the habit tip when the same words were answered before (D62)', async () => {
    await insertPrediction(open({ created_at: new Date().toISOString() }));
    usePredictionStore.setState({
      resolved: [
        open({ id: 'old', status: 'resolved_yes', resolved_at: '2026-10-05T18:00:00.000Z' }),
      ],
    });
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-answer')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-answer'));
    expect(screen.getByTestId('details-early-text')).toHaveTextContent(
      "Heads up: an answer today won’t be scored, because you logged it today. Tomorrow it will. For something you do every day, log the next one the evening before.",
    );
  });

  // Roadmap D56: Resolve doesn't repeat the warning when opened from here.
  it('tells Resolve the warning was given, only when it was', async () => {
    await insertPrediction(open({ created_at: new Date().toISOString() }));
    const onAnswer = jest.fn();
    renderDetails({ onAnswer });
    await waitFor(() => expect(screen.getByTestId('details-answer')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-answer'));
    fireEvent.press(screen.getByTestId('details-answer-now'));
    expect(onAnswer).toHaveBeenCalledWith('p1', { warned: true });
  });

  it('says it is early before answering, then hands over to Resolve', async () => {
    await insertPrediction(open());
    const onAnswer = jest.fn();
    renderDetails({ onAnswer });
    await waitFor(() => expect(screen.getByTestId('details-answer')).toBeTruthy());

    fireEvent.press(screen.getByTestId('details-answer'));
    // D76's line, the date in the owner's words (2026-11-24): "It’s due
    // Oct 16, 2099 (Friday). Know already? Go ahead."
    expect(screen.getByTestId('details-early-text')).toHaveTextContent(
      /^It’s due Oct\s16,\s2099 \(Friday\)\. Know already\? Go ahead\.$/,
    );
    // Not logged today, so no same-day "Heads up".
    expect(screen.getByTestId('details-early')).not.toHaveTextContent(/Heads up/);
    // 12 pt above its button, the gap and the line's own margin together, as
    // Resolve's advice over its button (simulator run 3: it crowded it at 8).
    const confirmGap = StyleSheet.flatten(screen.getByTestId('details-early').props.style).gap;
    const textMargin = StyleSheet.flatten(
      screen.getByTestId('details-early-text').props.style,
    ).marginBottom;
    expect(confirmGap + textMargin).toBe(space.md);
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId('details-answer-now'));
    expect(onAnswer).toHaveBeenCalledWith('p1', { warned: false });
  });

  it('goes straight to Resolve once it is due, as after an edit to today', async () => {
    const noonToday = new Date();
    noonToday.setHours(12, 0, 0, 0);
    await insertPrediction(open({ due_date: noonToday.toISOString() }));
    const onAnswer = jest.fn();
    renderDetails({ onAnswer });
    await waitFor(() => expect(screen.getByTestId('details-due')).toHaveTextContent(/^Due today/));

    fireEvent.press(screen.getByTestId('details-answer'));
    expect(screen.queryByTestId('details-early')).toBeNull();
    expect(onAnswer).toHaveBeenCalledWith('p1');
  });

  it('promises no reminder for a due day that has passed', async () => {
    await insertPrediction(open({ due_date: '2020-10-16T12:00:00.000Z' }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-due')).toHaveTextContent(/^Due [^·]+$/));
  });

  // A Yes or No has its own details since D34; a skip is answered in Resolve.
  it('says so when the prediction is no longer open', async () => {
    await insertPrediction(open({ status: 'skipped', resolved_at: '2026-10-09T12:00:00.000Z' }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-missing')).toBeTruthy());
  });
});

// Roadmap D34: an answered prediction opens its details from History, and for
// a day can be switched, moved or deleted; after that it's the record.
describe('PredictionDetails, answered (roadmap D34)', () => {
  const answered = (hoursAgo: number, over: Partial<Prediction> = {}) => {
    const at = new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
    return open({ status: 'resolved_no', resolved_at: at, due_date: at, ...over });
  };

  it('switches the answer, moves it and keeps when it was answered', async () => {
    const p = answered(1);
    await insertPrediction(p);
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    // With a rating on screen, there is something for the answer to move.
    const real = useStatsStore.getState().recomputeForUser;
    const unlocked = {
      user_id: USER,
      calibration_rating: 88,
      total_predictions: 30,
      total_resolved: 30,
      current_streak: 1,
      rating_is_provisional: false,
    };
    useStatsStore.setState({
      userStat: unlocked,
      recomputeForUser: async (userId: string) => {
        await real(userId);
        useStatsStore.setState({ userStat: unlocked });
      },
    });
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-window')).toBeTruthy());
    expect(screen.getByTestId('answered-outcome')).toHaveTextContent(/^It didn’t happen/);
    expect(screen.queryByTestId('answered-corrected')).toBeNull();

    fireEvent.press(screen.getByTestId('answered-switch'));
    await waitFor(() =>
      expect(screen.getByTestId('answered-outcome')).toHaveTextContent(/^It happened/),
    );
    // Step 181: what follows a correction is said, with no figures (D50).
    await waitFor(() =>
      expect(screen.getByTestId('answered-corrected')).toHaveTextContent(
        'Your rating and badges now follow this answer, so they may have moved.',
      ),
    );
    expect(announce).toHaveBeenCalledWith(
      'Changed to: it happened. Your rating and badges now follow this answer, so they may have moved.',
    );
    announce.mockRestore();
    useStatsStore.setState({ recomputeForUser: real, userStat: null });
    fireEvent.press(screen.getByTestId('category-health'));
    await waitFor(() => expect(screen.getByTestId('answered-category')).toHaveTextContent('Health'));

    const saved = await getPrediction('p1');
    expect(saved).toMatchObject({ status: 'resolved_yes', category: 'health', confidence: 70 });
    expect(saved?.resolved_at).toBe(p.resolved_at);
  });

  it('deletes one only after a confirmation', async () => {
    await insertPrediction(answered(2));
    const onClose = jest.fn();
    renderDetails({ onClose });
    await waitFor(() => expect(screen.getByTestId('answered-delete')).toBeTruthy());
    fireEvent.press(screen.getByTestId('answered-delete'));
    fireEvent.press(screen.getByTestId('answered-delete-yes'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(await getPrediction('p1')).toBeNull();
  });

  // Review round 7: the delete records the answer this screen showed, so a
  // different answer given on another phone while the confirmation was up
  // comes back with the next sync instead of being deleted everywhere.
  // Without it, the store would record the answer it read.
  it('records the answer it showed, not another phone’s switch since', async () => {
    const shown = answered(2);
    await insertPrediction(shown);
    const onClose = jest.fn();
    renderDetails({ onClose });
    await waitFor(() => expect(screen.getByTestId('answered-delete')).toBeTruthy());
    fireEvent.press(screen.getByTestId('answered-delete'));
    // Switched to Yes elsewhere; a correction keeps when it was answered.
    await upsertPredictionFromRemote({
      ...shown,
      status: 'resolved_yes',
      updated_at: '2099-01-01T00:00:00.000Z',
    });
    expect((await getPrediction('p1'))?.status).toBe('resolved_yes');

    fireEvent.press(screen.getByTestId('answered-delete-yes'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(await getPrediction('p1')).toBeNull();
    expect(await listPendingTombstonesSettled(USER)).toEqual([
      expect.objectContaining({
        id: 'p1',
        deleted_status: 'resolved_no',
        deleted_resolved_at: shown.resolved_at,
      }),
    ]);
  });

  it('says an answer older than a day is the record, and offers nothing to change', async () => {
    await insertPrediction(answered(30));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-locked')).toBeTruthy());
    // D76 (the voice pass, 2026-11-23).
    expect(screen.getByTestId('answered-locked')).toHaveTextContent(
      'This one’s locked in. Answers can be changed for a day, then they’re part of your record.',
    );
    expect(screen.queryByTestId('answered-switch')).toBeNull();
    expect(screen.queryByTestId('answered-delete')).toBeNull();
    expect(screen.queryByTestId('category-health')).toBeNull();
  });

  // Blind playtest 2026-11-04, second round, run 3: after a switch the note
  // read as the opposite of the answer, with no way to take it off.
  it('removes a note at any time, the record locked or not', async () => {
    await insertPrediction(answered(30, { reflection: 'Holiday helps.' }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-reflection')).toBeTruthy());
    expect(screen.getByTestId('answered-locked')).toBeTruthy();
    fireEvent.press(screen.getByTestId('answered-remove-note'));
    await waitFor(async () => expect((await getPrediction('p1'))?.reflection).toBeNull());
    await waitFor(() => expect(screen.queryByTestId('answered-reflection')).toBeNull());
    expect((await getPrediction('p1'))?.status).toBe('resolved_no');
  });
});

// Review 2026-11-01: a window that closes while the sheet is open says so in
// the store's words, and the controls go.
describe('PredictionDetails, answered, window closed while open', () => {
  it('shows the record sentence and drops the controls', async () => {
    const at = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString();
    const p = open({ status: 'resolved_no', resolved_at: at, due_date: at });
    await insertPrediction(p);
    const { AnsweredDetails } = jest.requireActual('./AnsweredDetails');
    // The sheet believes it's an hour after the answer; the store knows better.
    const onePastAnswer = new Date(Date.parse(at) + 60 * 60 * 1000);
    const { rerender } = render(
      <AnsweredDetails prediction={p} onChanged={jest.fn()} onClose={jest.fn()} now={onePastAnswer} />,
    );
    fireEvent.press(screen.getByTestId('answered-switch'));
    await waitFor(() => expect(screen.getByText(/part of the record now/)).toBeTruthy());
    rerender(<AnsweredDetails prediction={p} onChanged={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByTestId('answered-switch')).toBeNull();
    expect((await getPrediction('p1'))?.status).toBe('resolved_no');
  });
});

// Roadmap D56 (blind playtest 2026-11-10, run 2): repeating a daily walk meant
// retyping it, since "Log it again" was only on Resolve right after an answer.
describe('PredictionDetails, answered: Log it again (roadmap D56)', () => {
  const answeredDaysAgo = (days: number, over: Partial<Prediction> = {}) => {
    const at = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const made = new Date(at.getTime() - 24 * 60 * 60 * 1000);
    return open({
      status: 'resolved_yes',
      created_at: made.toISOString(),
      due_date: at.toISOString(),
      resolved_at: at.toISOString(),
      ...over,
    });
  };

  it('offers it at any time, naming its date, and hands the prediction over', async () => {
    await insertPrediction(answeredDaysAgo(5)); // past the correction window
    const onPredictAgain = jest.fn();
    renderDetails({ onPredictAgain });
    await waitFor(() => expect(screen.getByTestId('answered-locked')).toBeTruthy());
    // Logged a day before it was due, so it comes back due tomorrow.
    expect(screen.getByTestId('answered-again')).toHaveTextContent('Log it again, due tomorrow');
    fireEvent.press(screen.getByTestId('answered-again'));
    expect(onPredictAgain).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }));
  });

  it('says it is logged again instead while the same words are open', async () => {
    await insertPrediction(answeredDaysAgo(1));
    const later = new Date();
    later.setDate(later.getDate() + 3);
    later.setHours(12, 0, 0, 0);
    usePredictionStore.setState({
      pending: [open({ id: 'p2', title: 'ship the beta.', due_date: later.toISOString() })],
      resolved: [],
    });
    renderDetails({ onPredictAgain: jest.fn() });
    await waitFor(() => expect(screen.getByTestId('answered-logged-again')).toBeTruthy());
    expect(screen.getByTestId('answered-logged-again')).toHaveTextContent(
      /^Logged again, due in\s3\sdays\.$/,
    );
    expect(screen.queryByTestId('answered-again')).toBeNull();
  });

  it('is not offered where the screen gives no way to log', async () => {
    await insertPrediction(answeredDaysAgo(1));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-outcome')).toBeTruthy());
    expect(screen.queryByTestId('answered-again')).toBeNull();
  });

  it('says the words changed that day for a reworded one answered the same day', async () => {
    const now = new Date().toISOString();
    await insertPrediction(
      open({
        status: 'resolved_yes',
        title_edited_at: now,
        resolved_at: now,
        due_date: now,
      }),
    );
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-same-day')).toBeTruthy());
    expect(screen.getByTestId('answered-same-day')).toHaveTextContent(
      'Answered the day its words changed, so it isn’t scored: new words count as a new prediction, and a call made and settled in one day says little.',
    );
  });

  // Blind playtest 2026-11-12c, finding 17: the what without the why.
  it('says why a same-day answer is not scored, and what to do', async () => {
    const now = new Date().toISOString();
    await insertPrediction(
      open({ status: 'resolved_yes', created_at: now, resolved_at: now, due_date: now }),
    );
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-same-day')).toBeTruthy());
    // A one-off: no habit tip (D62).
    expect(screen.getByTestId('answered-same-day')).toHaveTextContent(
      'Answered the day it was logged, so it isn’t scored: a call made and settled in one day says little. From the next day, an answer is scored.',
    );
  });

  it('adds the habit tip to a same-day answer when the words repeat (D62)', async () => {
    const now = new Date().toISOString();
    await insertPrediction(
      open({ status: 'resolved_yes', created_at: now, resolved_at: now, due_date: now }),
    );
    usePredictionStore.setState({
      resolved: [
        open({ id: 'old', status: 'resolved_no', resolved_at: '2026-10-05T18:00:00.000Z' }),
      ],
    });
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-same-day')).toBeTruthy());
    expect(screen.getByTestId('answered-same-day')).toHaveTextContent(
      /log the next one the evening before\.$/,
    );
  });
});

describe('PredictionDetails, D56 edges (code review 2026-11-10)', () => {
  it('says a repeat due today is ready to answer, not a bare date', async () => {
    const at = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await insertPrediction(
      open({
        status: 'resolved_yes',
        created_at: new Date(at.getTime() - 24 * 60 * 60 * 1000).toISOString(),
        due_date: at.toISOString(),
        resolved_at: at.toISOString(),
      }),
    );
    const noon = new Date();
    noon.setHours(12, 0, 0, 0);
    usePredictionStore.setState({
      pending: [open({ id: 'p2', due_date: noon.toISOString() })],
      resolved: [],
    });
    renderDetails({ onPredictAgain: jest.fn() });
    await waitFor(() => expect(screen.getByTestId('answered-logged-again')).toBeTruthy());
    expect(screen.getByTestId('answered-logged-again')).toHaveTextContent(
      'Logged again, ready to answer.',
    );
  });

  it('says the words changed today, without the evening advice, for a reworded one', async () => {
    await insertPrediction(open({ title_edited_at: new Date().toISOString() }));
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-answer')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-answer'));
    expect(screen.getByTestId('details-early-text')).toHaveTextContent(
      "Heads up: an answer today won’t be scored, because you reworded it today. Tomorrow it will.",
    );
    expect(screen.getByTestId('details-early')).not.toHaveTextContent(/evening before/);
  });
});

// D62: a note added or changed after the answer; new words on the eve counted.
describe('PredictionDetails, D62', () => {
  it('adds a note to an answered prediction', async () => {
    await insertPrediction(
      open({ status: 'resolved_no', resolved_at: '2026-10-05T18:00:00.000Z', due_date: '2026-10-05T12:00:00.000Z' }),
    );
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('answered-add-note')).toBeTruthy());
    fireEvent.press(screen.getByTestId('answered-add-note'));
    fireEvent.changeText(screen.getByTestId('answered-note-field'), 'Rain came early');
    fireEvent.press(screen.getByTestId('answered-note-save'));
    await waitFor(() => expect(screen.getByTestId('answered-reflection')).toHaveTextContent(/Rain came early/));
    expect((await getPrediction('p1'))?.reflection).toBe('Rain came early');
  });

  it('says new words on the eve are counted', async () => {
    const day = 24 * 60 * 60 * 1000;
    await insertPrediction(
      open({
        created_at: new Date(Date.now() - day).toISOString(),
        due_date: new Date(Date.now() + day).toISOString(),
      }),
    );
    renderDetails();
    await waitFor(() => expect(screen.getByTestId('details-edit-button')).toBeTruthy());
    fireEvent.press(screen.getByTestId('details-edit-button'));
    fireEvent.changeText(screen.getByTestId('details-title-field'), 'Not ship the beta');
    expect(screen.getByTestId('details-reword-note')).toHaveTextContent(/changing its words is counted on Insights/);
    expect(REWORD_COUNTED).toMatch(/as moving it later would be/);
  });
});
