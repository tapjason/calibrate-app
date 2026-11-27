import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors, type } from '@/constants/theme';
import { setDbForTests } from '@/db/client';
import { createTestDb } from '@/db/testing';
import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';

import { WARMUP_INTRO_BODY, WarmupIntro } from './WarmupIntro';

// The Warm-up's first page (the owner, 2026-11-27: "way too much text for
// first screen"): the title, one line, the usage line and Start.

/** What `screen.toJSON()` holds: host elements and their text. */
type JsonNode = { props?: { testID?: unknown }; children?: (JsonNode | string)[] | null };

/** Every testID and text on screen, in the order a reader (and VoiceOver) meets them. */
function inReadingOrder(): string[] {
  const marks: string[] = [];
  const walk = (node: JsonNode | JsonNode[] | string | null) => {
    if (node === null) return;
    if (typeof node === 'string') {
      marks.push(node);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    const id = node.props?.testID;
    if (typeof id === 'string') marks.push(id);
    (node.children ?? []).forEach(walk);
  };
  walk(screen.toJSON() as unknown as JsonNode | JsonNode[] | null);
  return marks;
}

beforeEach(async () => {
  setDbForTests(await createTestDb());
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useSettingsStore.setState({ analyticsEnabled: true });
  useAuthStore.setState({ status: 'guest', userId: 'local-user-v1' });
});

afterEach(() => {
  __setPersistenceForTests(null);
  setDbForTests(null);
});

describe('WarmupIntro', () => {
  it('says what the warm-up is in one line, word for word', () => {
    expect(WARMUP_INTRO_BODY).toBe(
      'Ten quick questions. Pick an answer, then say how sure you are.',
    );
    render(<WarmupIntro onStart={() => {}} />);
    const body = screen.getByTestId('warmup-intro-body');
    expect(body).toHaveTextContent(WARMUP_INTRO_BODY);
    expect(StyleSheet.flatten(body.props.style)).toMatchObject({
      fontSize: type.body.fontSize,
      color: colors.textSecondary,
    });
  });

  // VoiceOver: the title is the page's heading, Start and Skip are buttons,
  // met in reading order (title, line, usage switch, Start, Skip).
  it('reads in order, with the title as its heading and Start a button', () => {
    render(<WarmupIntro onStart={() => {}} onSkip={() => {}} />);
    const heading = screen.getByRole('header');
    expect(heading).toHaveTextContent('How sure are you, really?');
    expect(screen.getAllByRole('header')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Start' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Skip for now' })).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Usage stats' })).toBeTruthy();

    const seen = inReadingOrder();
    const order = [
      'A 60-second warm-up',
      'How sure are you, really?',
      'warmup-intro-body',
      'warmup-usage-row',
      'warmup-start',
      'warmup-skip',
    ].map((mark) => seen.indexOf(mark));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('calls Start and Skip', () => {
    const onStart = jest.fn();
    const onSkip = jest.fn();
    render(<WarmupIntro onStart={onStart} onSkip={onSkip} />);
    fireEvent.press(screen.getByTestId('warmup-start'));
    expect(onStart).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByTestId('warmup-skip'));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('has no Skip when none is given', () => {
    render(<WarmupIntro onStart={() => {}} />);
    expect(screen.queryByTestId('warmup-skip')).toBeNull();
  });

  // The intro in the middle of the page, the usage line at its foot over
  // Start. The middle grows, never `flex: 1`: Yoga squashes a child with a
  // basis of 0 under its text (docs/app-profile.md §18).
  it('fills the page above the bar, the usage line at its foot', () => {
    render(<WarmupIntro onStart={() => {}} />);
    const scroll = screen.getByTestId('warmup-intro-scroll');
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle)).toMatchObject({ flexGrow: 1 });
    const middle = StyleSheet.flatten(screen.getByTestId('warmup-intro-middle').props.style);
    expect(middle).toMatchObject({ flexGrow: 1, justifyContent: 'center' });
    expect(middle.flex).toBeUndefined();
    expect(middle.flexBasis).toBeUndefined();
    // No margin of its own: the page spaces it.
    const row = StyleSheet.flatten(screen.getByTestId('warmup-usage-row').props.style);
    expect(row.marginTop ?? 0).toBe(0);
  });

  // The under-13 rule (D70): no count is ever sent, so no line; the page
  // still opens the warm-up.
  describe('under the under-13 rule', () => {
    afterEach(() => act(() => __resetAgeStoreForTests()));

    it('has no usage line, and Start still works', async () => {
      useAgeStore.setState({ localOnly: true, settled: true });
      const onStart = jest.fn();
      render(<WarmupIntro onStart={onStart} />);
      await act(async () => {});
      expect(screen.queryByTestId('warmup-usage-row')).toBeNull();
      expect(screen.getByRole('header')).toHaveTextContent('How sure are you, really?');
      fireEvent.press(screen.getByTestId('warmup-start'));
      expect(onStart).toHaveBeenCalledTimes(1);
    });
  });
});
