import { useEffect, useMemo, useRef, type RefObject } from 'react';
import {
  Keyboard,
  Platform,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { space } from '@/constants/theme';

import { revealScrollY } from './useScrollReveal';

/**
 * Where to scroll so a block shows whole above the keyboard, with `margin`
 * under it, no further than needed; null when it already shows, or when it
 * can't show whole in what the keyboard leaves (`visible`). Then the scroll
 * view's own move (`automaticallyAdjustKeyboardInsets`), which keeps the
 * focused field's caret in view, is left alone: scrolling to the block's top
 * could take that field under the keyboard. Only ever down, as
 * `revealScrollY`.
 */
export function keyboardRevealY({
  top,
  bottom,
  scrollY,
  visible,
  margin,
}: {
  top: number;
  bottom: number;
  scrollY: number;
  visible: number;
  margin: number;
}): number | null {
  if (bottom - top + margin > visible) return null;
  return revealScrollY({ top, bottom, scrollY, viewport: visible, margin });
}

export interface KeyboardReveal {
  scrollRef: RefObject<ScrollView | null>;
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /** The target's parent, a direct child of the scroll view's content. */
  onContainerLayout: (e: LayoutChangeEvent) => void;
  /** The block to keep above the keyboard, laid out in that parent. */
  onTargetLayout: (e: LayoutChangeEvent) => void;
  /** A field inside the block took focus, or let it go. */
  onFieldFocus: () => void;
  onFieldBlur: () => void;
}

/**
 * Keeps a form's block (its fields and its button) above the keyboard on iOS
 * while one of its fields has focus (the sign-in screen, 1.1.2: the owner
 * couldn't see what he typed). The scroll view's
 * `automaticallyAdjustKeyboardInsets` does the first part, as on Log, Edit and
 * Resolve: it makes room under the content and brings the focused field's
 * caret above the keyboard. Once the keyboard is up this scrolls on, no
 * further than needed, so the rest of the block, the button included, shows
 * too. With no motion under Reduce Motion. Nothing on web or Android, where
 * the keyboard's events differ and there's no person to see it on (iPhone
 * only).
 */
export function useKeyboardReveal(): KeyboardReveal {
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const parentY = useRef(0);
  const box = useRef<{ y: number; height: number } | null>(null);
  const focused = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const sub = Keyboard.addListener('keyboardDidShow', (e) => {
      const view = scrollRef.current;
      const target = box.current;
      if (!focused.current || !view || !target) return;
      // What shows of the scroll view above the keyboard, both in window
      // points.
      view.getNativeScrollRef()?.measureInWindow((_x, viewTop, _width, viewHeight) => {
        const visible = Math.min(viewHeight, e.endCoordinates.screenY - viewTop);
        const top = parentY.current + target.y;
        const y = keyboardRevealY({
          top,
          bottom: top + target.height,
          scrollY: scrollY.current,
          visible,
          margin: space.lg,
        });
        if (y !== null) view.scrollTo({ y, animated: !reduceMotion });
      });
    });
    return () => sub.remove();
  }, [reduceMotion]);

  return useMemo<KeyboardReveal>(
    () => ({
      scrollRef,
      onScroll: (e) => {
        scrollY.current = e.nativeEvent.contentOffset.y;
      },
      onContainerLayout: (e) => {
        parentY.current = e.nativeEvent.layout.y;
      },
      onTargetLayout: (e) => {
        const { y, height } = e.nativeEvent.layout;
        box.current = { y, height };
      },
      onFieldFocus: () => {
        focused.current = true;
      },
      onFieldBlur: () => {
        focused.current = false;
      },
    }),
    [],
  );
}
