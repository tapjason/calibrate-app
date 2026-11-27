import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { track } from '@/analytics/track';
import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';
import { useAuthStore } from '@/store/authStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';
import { useWarmupStore } from '@/store/warmupStore';
import type { WarmupQuestion } from '@/types';

import WarmupScreen from '../../../app/warmup/index';

import { usageCountsMayGoUp } from './usageNotice';
import { WARMUP_USAGE_NOTE } from './UsageStatsNotice';
import { WARMUP_INTRO_BODY } from './WarmupIntro';

// The Warm-up route (app/warmup/index.tsx). Since 1.1.2 (the owner,
// 2026-11-27: "way too much text for first screen") it opens on an intro page
// with the usage line and its switch (D69 (b)), and the questions follow on
// their own screen. Tested from here: a test file under app/ could be read as
// a route.

const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
}));
// Queued on the phone, never sent from here: the route only records it.
jest.mock('@/analytics/track', () => ({ track: jest.fn(async () => {}) }));

const QUESTIONS: readonly WarmupQuestion[] = [
  { id: 'q1', prompt: 'Which is longer?', options: ['A', 'B'], correctIndex: 1, fact: 'B.' },
  { id: 'q2', prompt: 'Which is deeper?', options: ['C', 'D'], correctIndex: 1, fact: 'D.' },
];

/** What `screen.toJSON()` holds: host elements and their text. */
type JsonNode = { props?: { testID?: unknown }; children?: (JsonNode | string)[] | null };

/** Every testID on screen, in the order a reader (and VoiceOver) meets them. */
function testIdsInOrder(): string[] {
  const ids: string[] = [];
  const walk = (node: JsonNode | JsonNode[] | string | null) => {
    if (node === null || typeof node === 'string') return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const id = node.props?.testID;
    if (typeof id === 'string') ids.push(id);
    (node.children ?? []).forEach(walk);
  };
  walk(screen.toJSON() as unknown as JsonNode | JsonNode[] | null);
  return ids;
}

const startedCalls = () =>
  (track as jest.Mock).mock.calls.filter(([name]) => name === 'warmup_started').length;

beforeEach(async () => {
  setDbForTests(await createTestDb());
  // Also every setting back to a fresh install's: the line never shown.
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useSettingsStore.setState({ analyticsEnabled: true });
  useAuthStore.setState({ status: 'guest', userId: 'local-user-v1' });
  useWarmupStore.setState({
    questions: QUESTIONS,
    index: 0,
    answers: [],
    result: null,
    completedAt: null,
    hydrated: true,
    pick: null,
  });
  (track as jest.Mock).mockClear();
  mockReplace.mockClear();
  mockPush.mockClear();
});

afterEach(() => {
  __setPersistenceForTests(null);
  setDbForTests(null);
});

describe('the Warm-up route: the intro page (1.1.2)', () => {
  it('opens on the intro, with no question under it', () => {
    render(<WarmupScreen />);
    expect(screen.getByText('A 60-second warm-up')).toBeTruthy();
    expect(screen.getByText('How sure are you, really?')).toBeTruthy();
    expect(screen.getByTestId('warmup-intro-body')).toHaveTextContent(WARMUP_INTRO_BODY);
    expect(screen.getByTestId('warmup-start')).toHaveTextContent('Start');
    expect(screen.getByTestId('warmup-skip')).toHaveTextContent('Skip for now');
    // The questions wait for Start.
    expect(screen.queryByTestId('warmup-quiz')).toBeNull();
    expect(screen.queryByTestId('warmup-prompt')).toBeNull();
    expect(screen.queryByTestId('warmup-confidence-block')).toBeNull();
    expect(screen.queryByText(/Question 1 of/, { includeHiddenElements: true })).toBeNull();
  });

  it('opens question 1 on Start, with nothing above it but the progress', async () => {
    render(<WarmupScreen />);
    fireEvent.press(screen.getByTestId('warmup-start'));
    await waitFor(() => expect(screen.getByTestId('warmup-prompt')).toHaveTextContent('Which is longer?'));
    expect(screen.queryByTestId('warmup-intro')).toBeNull();
    expect(screen.queryByTestId('warmup-usage-row')).toBeNull();
    expect(screen.queryByText('How sure are you, really?')).toBeNull();
    const ids = testIdsInOrder();
    expect(ids.indexOf('warmup-progress')).toBeLessThan(ids.indexOf('warmup-prompt'));
    expect(ids.slice(0, ids.indexOf('warmup-progress'))).not.toContain('warmup-intro');
    // Next waits for an answer and a number, as before.
    expect(screen.getByTestId('warmup-next').props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  // Start's button is gone once question 1 is up, so VoiceOver hears the
  // question, as it does after Next.
  it('says question 1 to VoiceOver after Start', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    // jest-expo's AccessibilityInfo is a mock already, so spyOn returns it
    // with the calls an earlier Start made.
    announce.mockClear();
    render(<WarmupScreen />);
    expect(announce).not.toHaveBeenCalled();
    fireEvent.press(screen.getByTestId('warmup-start'));
    await waitFor(() =>
      expect(announce).toHaveBeenCalledWith('Question 1 of 2. Which is longer?'),
    );
    announce.mockRestore();
  });

  it('goes to Today from Skip for now, on the intro', () => {
    render(<WarmupScreen />);
    fireEvent.press(screen.getByTestId('warmup-skip'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('keeps Skip for now under every question too', async () => {
    render(<WarmupScreen />);
    fireEvent.press(screen.getByTestId('warmup-start'));
    await waitFor(() => expect(screen.getByTestId('warmup-prompt')).toBeTruthy());
    fireEvent.press(screen.getByTestId('warmup-skip'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});

describe('the Warm-up route: usage counts (D69 (b))', () => {
  it('says what goes up on the intro, before Start', () => {
    render(<WarmupScreen />);
    expect(screen.getByTestId('warmup-usage-note')).toHaveTextContent(WARMUP_USAGE_NOTE);

    const ids = testIdsInOrder();
    const body = ids.indexOf('warmup-intro-body');
    const notice = ids.indexOf('warmup-usage-row');
    const start = ids.indexOf('warmup-start');
    expect(body).toBeGreaterThanOrEqual(0);
    expect(notice).toBeGreaterThan(body);
    expect(start).toBeGreaterThan(notice);
  });

  it('lets a guest’s counts go up once the intro is drawn, and keeps when', () => {
    expect(usageCountsMayGoUp()).toBe(false);
    render(<WarmupScreen />);
    expect(usageCountsMayGoUp()).toBe(true);
    expect(useSettingsStore.getState().usageNoticeShownAt).not.toBeNull();
  });

  it('is not repeated on a quiz reopened part-way', () => {
    useWarmupStore.setState({ index: 1, answers: [{ confidence: 70, correct: true }] });
    render(<WarmupScreen />);
    expect(screen.getByTestId('warmup-prompt')).toHaveTextContent('Which is deeper?');
    expect(screen.queryByTestId('warmup-usage-row')).toBeNull();
    expect(screen.queryByTestId('warmup-intro-body')).toBeNull();
    // A later question doesn't stand in for having seen it.
    expect(usageCountsMayGoUp()).toBe(false);
  });
});

describe('the Warm-up route: reopened mid-quiz', () => {
  // Answers are kept as they're given (playtest 2026-11-09b): a reload opens
  // on the next question, never on the intro.
  it('opens on the next question, its answers kept', () => {
    useWarmupStore.setState({ index: 1, answers: [{ confidence: 70, correct: true }] });
    render(<WarmupScreen />);
    expect(screen.queryByTestId('warmup-start')).toBeNull();
    expect(screen.getByText('Question 2 of 2', { includeHiddenElements: true })).toBeTruthy();
    expect(useWarmupStore.getState().answers).toEqual([{ confidence: 70, correct: true }]);
  });

  // A pick kept on question 1 (blind playtest 2026-11-12c, finding 19) means
  // Start was tapped: the question opens with it, not the intro.
  it('opens on question 1 with a kept pick', () => {
    useWarmupStore.setState({ pick: { option: 1, confidence: 60 } });
    render(<WarmupScreen />);
    expect(screen.queryByTestId('warmup-start')).toBeNull();
    expect(screen.getByTestId('warmup-prompt')).toHaveTextContent('Which is longer?');
    expect(screen.getByTestId('warmup-confidence-readout')).toHaveTextContent('60%');
  });

  it('opens on the intro again on question 1 with nothing picked', () => {
    render(<WarmupScreen />);
    expect(screen.getByTestId('warmup-start')).toBeTruthy();
  });
});

describe('the Warm-up route: warmup_started', () => {
  // The funnel's denominator (GROWTH §7) counts everyone who reached the
  // Warm-up: fired when the intro opens, never again at Start.
  it('fires once, when the intro opens, and not again at Start', async () => {
    render(<WarmupScreen />);
    expect(startedCalls()).toBe(1);
    fireEvent.press(screen.getByTestId('warmup-start'));
    await waitFor(() => expect(screen.getByTestId('warmup-prompt')).toBeTruthy());
    expect(startedCalls()).toBe(1);
  });

  it('isn’t counted again for a quiz reopened part-way', () => {
    useWarmupStore.setState({ index: 1, answers: [{ confidence: 70, correct: true }] });
    render(<WarmupScreen />);
    expect(startedCalls()).toBe(0);
  });
});
