import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { isReadyToResolve } from '@/components/prediction/dueGroups';
import { setDbForTests } from '@/db/client';
import { getPrediction, insertPrediction } from '@/db/predictions';
import { createTestDb } from '@/db/testing';
import { __setTimeZoneForTests } from '@/engine/localTime';
import { useAuthStore } from '@/store/authStore';
import { answerNowIsSameDay, usePredictionStore } from '@/store/predictionStore';
import { useRatingStore } from '@/store/ratingStore';
import {
  __setResolveRunPersistenceForTests,
  type KeptRun,
  useResolveRunStore,
} from '@/store/resolveRunStore';
import { answeredSameDay, useStatsStore } from '@/store/statsStore';
import type { Prediction } from '@/types';

import { RATING_WHY } from './ResolvePrompt';
import { ResolveRun, runSummary } from './ResolveRun';

const USER = 'local-user-v1';

const pending = (overrides: Partial<Prediction>): Prediction => ({
  id: 'p1',
  user_id: USER,
  title: 'Ship the prototype',
  category: 'work',
  confidence: 80,
  created_at: '2026-05-01T00:00:00.000Z',
  due_date: '2026-06-01T12:00:00.000Z',
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
  ...overrides,
});

/** Three ready (due in the past, out of order) and one that isn't due yet. */
async function seed(): Promise<void> {
  const rows: [string, string, string][] = [
    ['b', 'Second due', '2026-06-02'],
    ['a', 'First due', '2026-06-01'],
    ['c', 'Third due', '2026-06-03'],
    ['z', 'Not yet', '2099-01-01'],
  ];
  for (const [id, title, day] of rows) {
    await insertPrediction(pending({ id, title, due_date: `${day}T12:00:00.000Z` }));
  }
  await usePredictionStore.getState().loadPending();
}

async function answer(testID: 'resolve-yes' | 'resolve-no'): Promise<void> {
  await waitFor(() => expect(screen.getByTestId(testID)).toBeTruthy());
  fireEvent.press(screen.getByTestId(testID));
  await waitFor(() => expect(screen.getByTestId('resolve-recorded')).toBeTruthy());
}

// Each test starts with no kept run, in memory (step 179).
let storedRun: KeptRun | null = null;
beforeEach(() => {
  storedRun = null;
  __setResolveRunPersistenceForTests({
    load: async () => storedRun,
    save: async (run) => {
      storedRun = run;
    },
  });
});

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  usePredictionStore.setState({ pending: [], resolved: [], streakCheckpoint: null });
  useRatingStore.setState({ moment: false });
  useStatsStore.setState({
    userStat: null,
    categoryStats: [],
    calibration: { rating: 0, buckets: [] },
  });
  await useAuthStore.getState().initialize();
});

afterEach(() => setDbForTests(null));

describe('ResolveRun (roadmap step 18)', () => {
  it('steps through the ready predictions in due order, then closes', async () => {
    await seed();
    const onClose = jest.fn();
    // Blind playtest 2026-11-13, run 1: each step starts at the top.
    const onStep = jest.fn();
    render(<ResolveRun onClose={onClose} onStep={onStep} />);

    await waitFor(() => expect(screen.getByText('First due')).toBeTruthy());
    expect(screen.getByText('1 of 3')).toBeTruthy();
    await answer('resolve-yes');
    fireEvent.press(screen.getByText('Next'));

    await waitFor(() => expect(screen.getByText('Second due')).toBeTruthy());
    expect(screen.getByText('2 of 3')).toBeTruthy();
    await answer('resolve-no');
    fireEvent.press(screen.getByText('Next'));

    await waitFor(() => expect(screen.getByText('Third due')).toBeTruthy());
    await answer('resolve-yes');
    // The last card finishes rather than promising a next one.
    fireEvent.press(screen.getByText('Finish'));

    await waitFor(() => expect(screen.getByTestId('resolve-run-done')).toBeTruthy());
    expect(onStep).toHaveBeenCalledTimes(3);
    // Roadmap step 65: what the run came to, and the day it made count.
    expect(screen.getByTestId('resolve-run-summary')).toHaveTextContent(
      '3 answered. 2 happened. You expected 2\u00A0or\u00A03.',
    );
    expect(screen.getByTestId('resolve-run-streak').props.accessibilityLabel).toBe(
      // Three answers meet the day's goal (D17). No rest-day line on day 1
      // (D76: it waits for day 3).
      "1-day streak. Today’s goal met. Next milestone: 7\u00A0days.",
    );
    // A natural stopping point: Today may ask for a rating once this closes (D15).
    expect(useRatingStore.getState().moment).toBe(true);
    fireEvent.press(screen.getByTestId('resolve-run-close'));
    expect(onClose).toHaveBeenCalledTimes(1);

    expect((await getPrediction('a'))?.status).toBe('resolved_yes');
    expect((await getPrediction('b'))?.status).toBe('resolved_no');
    // Not due yet, so never part of the run.
    expect((await getPrediction('z'))?.status).toBe('pending');
  });

  it('says why the rating moves little once a run, on the first card that shows a move (code review 2026-11-13)', async () => {
    // 24 scored answers already, so the rating is unlocked.
    for (let i = 0; i < 24; i += 1) {
      await insertPrediction(
        pending({
          id: `r${i}`,
          confidence: 60,
          status: i % 2 === 0 ? 'resolved_yes' : 'resolved_no',
          created_at: '2026-04-01T08:00:00.000Z',
          due_date: '2026-04-05T12:00:00.000Z',
          resolved_at: '2026-04-06T08:00:00.000Z',
        }),
      );
    }
    await seed();
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().userStat?.rating_is_provisional).toBe(false);
    render(<ResolveRun onClose={jest.fn()} />);

    // A skip first says nothing about the rating, so it mustn't use up the why.
    await waitFor(() => expect(screen.getByTestId('resolve-skip')).toBeTruthy());
    fireEvent.press(screen.getByTestId('resolve-skip'));
    await waitFor(() => expect(screen.getByText('Second due')).toBeTruthy());
    await answer('resolve-no');
    expect(screen.getByText(new RegExp(RATING_WHY.replace(/[.;]/g, '.')))).toBeTruthy();
    fireEvent.press(screen.getByText('Next'));

    await waitFor(() => expect(screen.getByText('Third due')).toBeTruthy());
    await answer('resolve-yes');
    expect(screen.getByText(/Your rating (went|stays)/)).toBeTruthy();
    expect(screen.queryByText(new RegExp(RATING_WHY.replace(/[.;]/g, '.')))).toBeNull();
  });

  it('moves straight on after a skip', async () => {
    await seed();
    render(<ResolveRun onClose={jest.fn()} />);
    await waitFor(() => expect(screen.getByTestId('resolve-skip')).toBeTruthy());
    fireEvent.press(screen.getByTestId('resolve-skip'));
    await waitFor(() => expect(screen.getByText('Second due')).toBeTruthy());
    expect((await getPrediction('a'))?.status).toBe('skipped');
    // Said on screen, as Yes and No are (blind playtest 2026-11-13c, 21).
    expect(screen.getByTestId('resolve-run-skip-notice')).toHaveTextContent(
      'Last one recorded: can’t tell.',
    );
    // Gone once the next answer lands (D62): two "recorded" lines showed.
    // Once the next card's buttons take a press: one pressed while the card
    // was still loading was ignored, under the full suite's load (2026-11-14).
    await waitFor(() => expect(screen.getByTestId('resolve-yes')).toBeEnabled());
    fireEvent.press(screen.getByTestId('resolve-yes'));
    await waitFor(() => expect(screen.queryByTestId('resolve-run-skip-notice')).toBeNull());
  });

  it('keeps the reflection one tap away instead of in the way', async () => {
    await seed();
    render(<ResolveRun onClose={jest.fn()} />);
    await answer('resolve-yes');
    expect(screen.queryByTestId('reflection-field')).toBeNull();
    fireEvent.press(screen.getByTestId('resolve-add-reflection'));
    expect(screen.getByTestId('reflection-field')).toBeTruthy();
  });

  it('passes over a card that was resolved elsewhere meanwhile', async () => {
    await seed();
    render(<ResolveRun onClose={jest.fn()} />);
    await answer('resolve-yes');
    // The second card gets answered from somewhere else (a notification, a sync).
    await usePredictionStore.getState().resolve('b', 'resolved_no');
    fireEvent.press(screen.getByText('Next'));
    await waitFor(() => expect(screen.getByText('Third due')).toBeTruthy());
    await answer('resolve-yes');
    fireEvent.press(screen.getByText('Finish'));
    await waitFor(() => expect(screen.getByTestId('resolve-run-done')).toBeTruthy());
    // The summary is the two answered here; b's No belongs to wherever it was given.
    expect(screen.getByTestId('resolve-run-summary')).toHaveTextContent(/^2 answered\. 2 happened\./);
  });

  // Roadmap step 79: a visible way out mid-run, beside the progress.
  it('can be left mid-run from the × beside the progress', async () => {
    await seed();
    const onDismiss = jest.fn();
    render(<ResolveRun onClose={jest.fn()} onDismiss={onDismiss} />);
    await waitFor(() => expect(screen.getByText('First due')).toBeTruthy());
    const close = screen.getByTestId('resolve-run-dismiss');
    expect(close.props.accessibilityLabel).toBe('Close');
    fireEvent.press(close);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    // Leaving answers nothing.
    expect((await getPrediction('a'))?.status).toBe('pending');
  });

  it('says so when nothing is ready, with no tally or streak to show', async () => {
    render(<ResolveRun onClose={jest.fn()} />);
    // Nothing answered here: no moment for a rating ask.
    expect(useRatingStore.getState().moment).toBe(false);
    expect(screen.getByText('Nothing is ready to answer right now.')).toBeTruthy();
    expect(screen.queryByTestId('resolve-run-summary')).toBeNull();
    expect(screen.queryByTestId('resolve-run-streak')).toBeNull();
  });
});

describe('runSummary (roadmap step 65)', () => {
  const tally = (resolved: number, happened: number, expected: number, skipped = 0) => ({
    resolved,
    happened,
    expected,
    skipped,
  });

  it('sets what happened against what the numbers expected', () => {
    expect(runSummary(tally(5, 4, 2.6))).toBe('5 answered. 4 happened. You expected 2\u00A0or\u00A03.');
    expect(runSummary(tally(3, 0, 0.9))).toBe('3 answered. None happened. You expected about\u00A01.');
  });

  it("counts a can't-tell apart", () => {
    expect(runSummary(tally(2, 1, 1.2, 1))).toBe(
      "2 answered, 1 can’t tell. 1 happened. You expected about\u00A01.",
    );
    expect(runSummary(tally(0, 0, 0, 3))).toBe("3 marked can’t tell.");
  });

  // Owner, 2026-12-30: a same-day answer is in neither side of the line.
  it('names same-day answers as not scored, before the can’t-tells', () => {
    expect(runSummary({ ...tally(2, 1, 1.4), notScored: 1 })).toBe(
      '3 answered, 1 not scored. 1 happened. You expected 1\u00A0or\u00A02.',
    );
    expect(runSummary({ ...tally(2, 0, 1.4, 1), notScored: 1 })).toBe(
      '3 answered, 1 not scored, 1 can’t tell. None happened. You expected 1\u00A0or\u00A02.',
    );
  });

  it('gives only the counts when nothing was scored, or one was', () => {
    expect(runSummary({ ...tally(0, 0, 0), notScored: 3 })).toBe('3 answered, 3 not scored.');
    expect(runSummary({ ...tally(0, 0, 0, 1), notScored: 2 })).toBe(
      '2 answered, 2 not scored, 1 can’t tell.',
    );
    // One scored: its own card said how it went, as with a run of one.
    expect(runSummary({ ...tally(1, 1, 0.7), notScored: 2 })).toBe('3 answered, 2 not scored.');
  });

  it('leaves one answer to the line its card already showed, and nothing to nothing', () => {
    expect(runSummary(tally(1, 1, 0.7))).toBe('1 answered.');
    expect(runSummary(tally(0, 0, 0))).toBeNull();
  });
});

/** Only the clock is faked: the database and waitFor keep real timers. */
function clockAt(iso: string): void {
  jest.useFakeTimers({
    now: new Date(iso),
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
}

// Owner, 2026-12-30 (R5, R11): a run of a scored Yes, a scored No and a
// same-day Yes at 70% ended "3 answered. 2 happened. You expected about 2.",
// where Insights counts 1 of 2. Due the next day at the earliest, a
// prediction is ready on the day it was logged only when the phone has moved
// east: logged Wed Nov 18 at 20:00 in New York, due Thursday, answered Thu
// before 05:00 in London, still Wednesday in New York. Jest's clock is UTC,
// which is London's in November.
describe('a run with same-day answers in it (D41, D69 (f))', () => {
  const NEW_YORK_8PM = '2026-11-19T01:00:00.000Z';
  /** 23:00 Wednesday in London: the day before, had the phone's zone been read. */
  const NEW_YORK_6PM = '2026-11-18T23:00:00.000Z';
  const LONDON_4_30AM = '2026-11-19T04:30:00.000Z';
  /** Noon Thursday in New York. */
  const DUE_THURSDAY = '2026-11-19T17:00:00.000Z';

  const log = (title: string) =>
    usePredictionStore.getState().create({
      title,
      category: 'work',
      confidence: 70,
      due_date: DUE_THURSDAY,
    });
  /** Logged Sunday, due Monday: scored whenever it's answered now. */
  const old = (id: string, title: string) =>
    insertPrediction(
      pending({
        id,
        title,
        confidence: 70,
        created_at: '2026-11-15T14:00:00.000Z',
        created_utc_offset_min: -300,
        due_date: '2026-11-16T17:00:00.000Z',
      }),
    );

  /** Answer the cards in order, and finish. */
  async function run(answers: ('resolve-yes' | 'resolve-no')[]): Promise<void> {
    render(<ResolveRun onClose={jest.fn()} />);
    for (const [i, one] of answers.entries()) {
      await waitFor(() => expect(screen.getByText(`${i + 1} of ${answers.length}`)).toBeTruthy());
      await waitFor(() => expect(screen.getByTestId(one)).toBeEnabled());
      await answer(one);
      fireEvent.press(screen.getByText(i === answers.length - 1 ? 'Finish' : 'Next'));
    }
    await waitFor(() => expect(screen.getByTestId('resolve-run-done')).toBeTruthy());
  }

  afterEach(() => {
    jest.useRealTimers();
    __setTimeZoneForTests(null);
  });

  it('leaves the same-day Yes out of both, logged in New York and answered before 05:00 in London', async () => {
    __setTimeZoneForTests('America/New_York');
    clockAt(NEW_YORK_8PM);
    await old('yes', 'Scored yes');
    await old('no', 'Scored no');
    const travelled = await log('Lands on time');
    // Tomorrow's, as Log saves it, with New York's offset.
    expect(travelled).toMatchObject({ due_date: DUE_THURSDAY, created_utc_offset_min: -300 });

    __setTimeZoneForTests('Europe/London');
    clockAt(LONDON_4_30AM);
    // Ready on the phone's Thursday, and still the day it was logged.
    expect(isReadyToResolve(travelled, new Date())).toBe(true);
    expect(answerNowIsSameDay(travelled)).toBe(true);
    // Half an hour on, midnight has passed in New York: scored.
    expect(answerNowIsSameDay(travelled, new Date('2026-11-19T05:00:00.000Z'))).toBe(false);

    await usePredictionStore.getState().loadPending();
    await run(['resolve-yes', 'resolve-no', 'resolve-yes']);

    const summary = screen.getByTestId('resolve-run-summary');
    expect(summary).toHaveTextContent(
      '3 answered, 1 not scored. 1 happened. You expected 1\u00A0or\u00A02.',
    );
    // Read out as it is written.
    expect(summary.props.accessibilityLabel).toBeUndefined();
    const saved = await getPrediction(travelled.id);
    expect(saved).toMatchObject({ status: 'resolved_yes', resolved_at: LONDON_4_30AM });
    expect(answeredSameDay(saved!)).toBe(true);
    // The rating's own count of the same run.
    expect(useStatsStore.getState().userStat?.total_resolved).toBe(2);
  });

  it('gives only the counts when every answer in the run is same-day, Yes and No alike', async () => {
    __setTimeZoneForTests('America/New_York');
    clockAt(NEW_YORK_6PM);
    for (const title of ['One', 'Two', 'Three']) await log(title);
    __setTimeZoneForTests('Europe/London');
    clockAt(LONDON_4_30AM);
    await run(['resolve-yes', 'resolve-no', 'resolve-yes']);
    expect(screen.getByTestId('resolve-run-summary')).toHaveTextContent(
      '3 answered, 3 not scored.',
    );
    expect(useStatsStore.getState().userStat?.total_resolved).toBe(0);
  });
});

// Step 179 (blind playtest 2026-11-13e, run 2): a reload mid-run.
describe('ResolveRun across a reload', () => {
  it('comes back where it was, and its summary counts the answers before', async () => {
    await seed();
    const first = render(<ResolveRun onClose={jest.fn()} />);
    await waitFor(() => expect(screen.getByText('First due')).toBeTruthy());
    await answer('resolve-yes');
    fireEvent.press(screen.getByText('Next'));
    await waitFor(() => expect(screen.getByText('Second due')).toBeTruthy());
    expect(useResolveRunStore.getState().run?.answered).toEqual(['a']);
    // The app is killed and reopened: a kill runs no cleanup, so what was
    // stored stays, and the store comes back from it.
    const killed = storedRun;
    first.unmount();
    storedRun = killed;
    useResolveRunStore.setState({ run: null });
    await useResolveRunStore.getState().hydrate();

    render(<ResolveRun onClose={jest.fn()} />);
    await waitFor(() => expect(screen.getByText('Second due')).toBeTruthy());
    expect(screen.getByText('2 of 3')).toBeTruthy();
    await answer('resolve-no');
    fireEvent.press(screen.getByText('Next'));
    await waitFor(() => expect(screen.getByText('Third due')).toBeTruthy());
    await answer('resolve-yes');
    fireEvent.press(screen.getByText('Finish'));
    await waitFor(() => expect(screen.getByTestId('resolve-run-done')).toBeTruthy());
    expect(screen.getByTestId('resolve-run-summary')).toHaveTextContent(/^3 answered\. 2 happened\./);
    // Over: nothing left to resume.
    await waitFor(() => expect(useResolveRunStore.getState().run).toBeNull());
  });

  it('starts fresh when something new came due since', async () => {
    await seed();
    useResolveRunStore.setState({
      run: { queue: ['b'], answered: ['b'], startedAt: new Date().toISOString() },
    });
    render(<ResolveRun onClose={jest.fn()} />);
    await waitFor(() => expect(screen.getByText('First due')).toBeTruthy());
    expect(screen.getByText('1 of 3')).toBeTruthy();
  });
});

// Code review of step 179.
describe('ResolveRun, kept and not kept', () => {
  it('keeps an answer as it lands, before Next', async () => {
    await seed();
    render(<ResolveRun onClose={jest.fn()} />);
    await waitFor(() => expect(screen.getByText('First due')).toBeTruthy());
    await answer('resolve-yes');
    expect(storedRun?.answered).toEqual(['a']);
  });

  it('starts fresh after a close on screen, × or swipe alike', async () => {
    await seed();
    const onDismiss = jest.fn();
    const view = render(<ResolveRun onClose={jest.fn()} onDismiss={onDismiss} />);
    await waitFor(() => expect(screen.getByText('First due')).toBeTruthy());
    await answer('resolve-yes');
    fireEvent.press(screen.getByTestId('resolve-run-dismiss'));
    expect(onDismiss).toHaveBeenCalled();
    // The × only asks; the sheet going away (or a swipe) unmounts the run.
    expect(storedRun?.answered).toEqual(['a']);
    view.unmount();
    expect(useResolveRunStore.getState().run).toBeNull();
    await waitFor(() => expect(storedRun).toBeNull());
  });
});
