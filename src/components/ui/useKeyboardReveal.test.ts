import { act, renderHook } from '@testing-library/react-native';
import { Keyboard, Platform, type KeyboardEvent } from 'react-native';

import { keyboardRevealY, useKeyboardReveal, type KeyboardReveal } from './useKeyboardReveal';

// The sign-in screen, 1.1.2 (the owner, 2026-11-27): the keyboard covered the
// field being typed in. The scroll view's own inset brings the field up; this
// takes the rest of the form, its button included, above the keyboard too.
describe('keyboardRevealY', () => {
  const at = (p: Partial<Parameters<typeof keyboardRevealY>[0]>) =>
    keyboardRevealY({ top: 300, bottom: 550, scrollY: 0, visible: 438, margin: 16, ...p });

  it('scrolls just far enough for the block to end above the keyboard, with a margin', () => {
    expect(at({})).toBe(550 - 438 + 16);
  });

  it('leaves a block that already shows whole', () => {
    expect(at({ visible: 600 })).toBeNull();
    expect(at({ scrollY: 128 })).toBeNull();
  });

  // Scrolling to its top could take the focused field, lower down, under
  // the keyboard; the scroll view's own move keeps that field's caret in view.
  it('leaves a block too tall to show whole above the keyboard', () => {
    expect(at({ visible: 250 })).toBeNull();
    expect(at({ top: 100, bottom: 900 })).toBeNull();
  });

  it('never scrolls up', () => {
    expect(at({ scrollY: 200 })).toBeNull();
  });
});

describe('useKeyboardReveal', () => {
  const originalOS = Platform.OS;
  const setOS = (os: typeof Platform.OS) =>
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

  let shown: ((e: KeyboardEvent) => void) | null = null;
  const remove = jest.fn();
  beforeEach(() => {
    shown = null;
    remove.mockClear();
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, listener: (e: KeyboardEvent) => void) => {
      if (name === 'keyboardDidShow') shown = listener;
      return { remove } as unknown as ReturnType<typeof Keyboard.addListener>;
    }) as typeof Keyboard.addListener);
  });
  afterEach(() => {
    jest.restoreAllMocks();
    setOS(originalOS);
  });

  const layout = (y: number, height = 0) =>
    ({ nativeEvent: { layout: { x: 0, y, width: 402, height } } }) as never;
  const scrolledTo = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } }) as never;
  const keyboardAt = (screenY: number) =>
    ({ endCoordinates: { screenX: 0, screenY, width: 402, height: 874 - screenY } }) as KeyboardEvent;

  /** A scroll view whose top is at `top` in the window and `height` tall. */
  function attach(reveal: KeyboardReveal, top = 100, height = 700) {
    const scrollTo = jest.fn();
    (reveal.scrollRef as { current: unknown }).current = {
      scrollTo,
      getNativeScrollRef: () => ({
        measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) =>
          cb(0, top, 402, height),
      }),
    };
    return scrollTo;
  }

  /** The sign-in form laid out: its block at 300–550 in the content. */
  function laidOut(reveal: KeyboardReveal) {
    reveal.onContainerLayout(layout(0));
    reveal.onTargetLayout(layout(300, 250));
    reveal.onScroll(scrolledTo(0));
  }

  it('scrolls the block above the keyboard once it is up, while a field has focus', () => {
    setOS('ios');
    const { result } = renderHook(() => useKeyboardReveal());
    const scrollTo = attach(result.current);
    laidOut(result.current);
    result.current.onFieldFocus();

    // The keyboard's top at 538 in the window; the view's at 100: 438 show.
    act(() => shown?.(keyboardAt(538)));
    expect(scrollTo).toHaveBeenCalledWith({ y: 550 - 438 + 16, animated: true });
  });

  it('measures the block from the top of the scroll content', () => {
    setOS('ios');
    const { result } = renderHook(() => useKeyboardReveal());
    const scrollTo = attach(result.current);
    result.current.onContainerLayout(layout(40));
    result.current.onTargetLayout(layout(300, 250));
    result.current.onFieldFocus();
    act(() => shown?.(keyboardAt(538)));
    expect(scrollTo).toHaveBeenCalledWith({ y: 590 - 438 + 16, animated: true });
  });

  it('does nothing for a keyboard no field of the block brought up', () => {
    setOS('ios');
    const { result } = renderHook(() => useKeyboardReveal());
    const scrollTo = attach(result.current);
    laidOut(result.current);

    act(() => shown?.(keyboardAt(538)));
    expect(scrollTo).not.toHaveBeenCalled();

    result.current.onFieldFocus();
    result.current.onFieldBlur();
    act(() => shown?.(keyboardAt(538)));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('leaves the view where it is when the block already shows', () => {
    setOS('ios');
    const { result } = renderHook(() => useKeyboardReveal());
    const scrollTo = attach(result.current);
    laidOut(result.current);
    result.current.onScroll(scrolledTo(200));
    result.current.onFieldFocus();
    act(() => shown?.(keyboardAt(538)));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does nothing before the form is laid out', () => {
    setOS('ios');
    const { result } = renderHook(() => useKeyboardReveal());
    const scrollTo = attach(result.current);
    result.current.onFieldFocus();
    act(() => shown?.(keyboardAt(538)));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('listens only on iOS, and stops when it goes', () => {
    setOS('web');
    renderHook(() => useKeyboardReveal());
    expect(shown).toBeNull();

    setOS('ios');
    const { unmount } = renderHook(() => useKeyboardReveal());
    expect(shown).not.toBeNull();
    unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
