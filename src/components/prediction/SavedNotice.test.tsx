import { useCallback, useState } from 'react';
import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { getAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import {
  SAVED_NOTICE_ANNOUNCE_MS,
  SAVED_NOTICE_FADE_MS,
  SAVED_NOTICE_MS,
  SavedNotice,
} from './SavedNotice';

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    __esModule: true,
    ...actual,
    default: actual.default,
    useReducedMotion: jest.fn(() => false),
  };
});

const opts = { includeHiddenElements: true } as const;
const notice = () => screen.getByTestId('saved-notice', opts);
const opacity = () => getAnimatedStyle(notice()).opacity;
const later = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

/** As the tab layout holds it: taken away when it says it's done. */
function Host() {
  const [on, setOn] = useState(true);
  const done = useCallback(() => setOn(false), []);
  return on ? <SavedNotice text="Saved, due tomorrow." bottom={80} onDone={done} /> : null;
}

describe('SavedNotice', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });
  afterEach(() => jest.useRealTimers());

  // D97: the fade is inside the sign's own time, so nothing about when it is
  // there, said or gone depends on it.
  it.each([
    ['with its fade', false],
    ['under Reduce Motion', true],
  ])('is said once to VoiceOver and goes by itself, %s', (_case, reduced) => {
    jest.mocked(useReducedMotion).mockReturnValue(reduced);
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const onDone = jest.fn();
    render(<SavedNotice text="Saved, due tomorrow." bottom={80} onDone={onDone} />);
    expect(screen.getByText('Saved, due tomorrow.', opts)).toBeTruthy();
    expect(announce).not.toHaveBeenCalled();
    later(SAVED_NOTICE_ANNOUNCE_MS);
    expect(announce).toHaveBeenCalledWith('Saved, due tomorrow.');
    later(SAVED_NOTICE_MS - SAVED_NOTICE_ANNOUNCE_MS - 1);
    expect(onDone).not.toHaveBeenCalled();
    later(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledTimes(1);
    announce.mockRestore();
  });

  it('fades in where it stands, and out by the moment it goes', () => {
    render(<Host />);
    expect(notice()).toBeTruthy();
    expect(opacity()).toBe(0);
    later(SAVED_NOTICE_FADE_MS / 2);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    // Two frames over: Reanimated starts a timing on its next frame.
    later(SAVED_NOTICE_FADE_MS / 2 + 34);
    expect(opacity()).toBe(1);
    later(SAVED_NOTICE_MS - 2 * SAVED_NOTICE_FADE_MS - 34);
    expect(opacity()).toBe(1);
    later(SAVED_NOTICE_FADE_MS / 2 + 34);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    later(SAVED_NOTICE_FADE_MS / 2 - 35);
    expect(opacity()).toBeLessThan(0.05);
    expect(notice()).toBeTruthy();
    later(1);
    expect(screen.toJSON()).toBeNull();
    expect(SAVED_NOTICE_FADE_MS).toBe(180);
  });

  it('is all there from the first frame to the last under Reduce Motion', () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    render(<Host />);
    expect(opacity()).toBe(1);
    later(SAVED_NOTICE_FADE_MS / 2);
    expect(opacity()).toBe(1);
    later(SAVED_NOTICE_MS - SAVED_NOTICE_FADE_MS / 2 - 1);
    expect(opacity()).toBe(1);
    later(1);
    expect(screen.toJSON()).toBeNull();
  });

  it('never takes a touch, and stays out of the reading order', () => {
    render(<Host />);
    expect(notice().props.pointerEvents).toBe('none');
    expect(notice().props.accessibilityElementsHidden).toBe(true);
    expect(notice().props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.queryByTestId('saved-notice')).toBeNull();
  });
});
