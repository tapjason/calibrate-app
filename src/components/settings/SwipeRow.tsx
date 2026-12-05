import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { haptics } from '@/components/ui/haptics';
import { colors, DISPLAY_MAX_SCALE, space, type } from '@/constants/theme';

import { clampOffset, isFullSwipe, isSideways, swipeOutcome } from './swipe';

/** One action behind a row: Hide, Show, Delete. */
export interface SwipeAction {
  /** Also its VoiceOver custom action's name. */
  key: string;
  label: string;
  /** Ink for Hide and Show; `destructive` for Delete only. */
  tone: 'ink' | 'destructive';
  onPress: () => void;
  testID: string;
}

interface SwipeRowProps {
  /**
   * Inner to outer: the last sits at the trailing edge and runs on a full
   * swipe. None: the row doesn't swipe.
   */
  actions: readonly SwipeAction[];
  /** Whether the actions show. The list holds it, so one row is open at a time. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A swipe starts (true) and ends (false): the list holds its scroll still meanwhile. */
  onSwipingChange?: (swiping: boolean) => void;
  /** Off in Edit, where the minus opens the actions instead. */
  swipeEnabled?: boolean;
  /** The row itself. */
  children: ReactNode;
  testID: string;
}

/** An action's width at the standard text size, as iOS draws them (about 76pt). */
const ACTION_MIN = 76;

/**
 * A row that swipes left to the actions behind it (Categories, inventory row
 * 27w), as iOS lists do: let go past half of them and they stay open; a full
 * swipe runs the outer one (Hide or Show at once, Delete through its alert,
 * which the action itself asks), with a detent at the point it would. The
 * list closes an open row on a tap elsewhere or a scroll.
 *
 * Never the only way: every action is also on the category's page and in
 * Edit, and the row gives VoiceOver the same ones as custom actions. Under
 * Reduce Motion the row settles without sliding. Built on React Native's own
 * PanResponder and Animated: no gesture package.
 */
export function SwipeRow({
  actions,
  open,
  onOpenChange,
  onSwipingChange,
  swipeEnabled = true,
  children,
  testID,
}: SwipeRowProps) {
  const { fontScale } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  // Their words are capped at 1.6× text size: a fixed strip, like a card.
  const actionWidth = Math.round(ACTION_MIN * Math.min(Math.max(fontScale, 1), DISPLAY_MAX_SCALE));
  const actionsWidth = actions.length * actionWidth;
  const offset = useRef(new Animated.Value(0)).current;
  const at = useRef(0);
  const start = useRef(0);
  const fullRef = useRef(false);
  const [rowWidth, setRowWidth] = useState(0);
  const [full, setFull] = useState(false);

  // The pan handlers are made once; they read the row as it is now.
  const latest = useRef({
    open,
    actions,
    actionsWidth,
    rowWidth,
    swipeEnabled,
    reduceMotion,
    onOpenChange,
    onSwipingChange,
  });
  latest.current = {
    open,
    actions,
    actionsWidth,
    rowWidth,
    swipeEnabled,
    reduceMotion,
    onOpenChange,
    onSwipingChange,
  };

  const settle = (to: number) => {
    at.current = to;
    if (latest.current.reduceMotion) {
      offset.stopAnimation();
      offset.setValue(to);
      return;
    }
    Animated.spring(offset, {
      toValue: to,
      useNativeDriver: false,
      bounciness: 0,
      speed: 20,
    }).start();
  };
  const settleRef = useRef(settle);
  settleRef.current = settle;

  const markFull = (next: boolean) => {
    if (next === fullRef.current) return;
    fullRef.current = next;
    setFull(next);
    // The point past which letting go runs the outer action.
    if (next) haptics.detent();
  };
  const markFullRef = useRef(markFull);
  markFullRef.current = markFull;

  // Opened or closed from outside: the minus, a tap elsewhere, the keyboard,
  // an action that ran.
  const target = open && actions.length > 0 ? -actionsWidth : 0;
  useEffect(() => {
    settleRef.current(target);
    if (target === 0) markFullRef.current(false);
  }, [target]);

  const finish = (velocity: number) => {
    const l = latest.current;
    l.onSwipingChange?.(false);
    const outcome = swipeOutcome({
      offset: at.current,
      velocity,
      actionsWidth: l.actionsWidth,
      rowWidth: l.rowWidth,
    });
    markFullRef.current(false);
    if (outcome === 'full') {
      settleRef.current(0);
      if (l.open) l.onOpenChange(false);
      l.actions[l.actions.length - 1]?.onPress();
      return;
    }
    const nowOpen = outcome === 'open';
    settleRef.current(nowOpen ? -l.actionsWidth : 0);
    if (nowOpen !== l.open) l.onOpenChange(nowOpen);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => {
        const l = latest.current;
        return l.swipeEnabled && l.actions.length > 0 && isSideways(g.dx, g.dy);
      },
      onPanResponderGrant: () => {
        start.current = at.current;
        // From wherever a settling row has got to.
        offset.stopAnimation((value) => {
          start.current = value;
          at.current = value;
        });
        latest.current.onSwipingChange?.(true);
      },
      onPanResponderMove: (_, g) => {
        const l = latest.current;
        const x = clampOffset(start.current + g.dx, l.rowWidth);
        at.current = x;
        offset.setValue(x);
        markFullRef.current(isFullSwipe(x, l.actionsWidth, l.rowWidth));
      },
      onPanResponderRelease: (_, g) => finishRef.current(g.vx),
      onPanResponderTerminate: (_, g) => finishRef.current(g.vx),
      // Once a row is moving sideways it keeps the touch.
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
    }),
  ).current;

  // The strip is exactly as wide as the row has moved, so its outer action
  // grows with a full swipe; until then the actions keep their own widths.
  const widest = Math.max(rowWidth, actionsWidth, 1);
  const shown = offset.interpolate({
    inputRange: [-widest, 0],
    outputRange: [widest, 0],
    extrapolate: 'clamp',
  });

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
      testID={testID}
    >
      {/* The row first, so VoiceOver and the web's Tab reach it before its
          actions; drawn over them. */}
      <Animated.View
        style={[styles.front, { transform: [{ translateX: offset }] }]}
        testID={`${testID}-front`}
        {...pan.panHandlers}
      >
        {children}
      </Animated.View>
      {actions.length > 0 && (
        <Animated.View
          style={[styles.actions, { width: shown }]}
          pointerEvents={open ? 'auto' : 'none'}
          // Closed, they aren't there for VoiceOver: the row's own custom
          // actions are.
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
          aria-hidden={!open}
          testID={`${testID}-actions`}
        >
          {actions.map((a, i) => {
            const outer = i === actions.length - 1;
            // On a full swipe the outer action takes the whole strip.
            if (full && !outer) return null;
            return (
              <Pressable
                key={a.key}
                onPress={a.onPress}
                accessibilityRole="button"
                accessibilityLabel={a.label}
                style={({ pressed }) => [
                  styles.action,
                  { minWidth: actionWidth },
                  outer && styles.outer,
                  outer && full && styles.outerFull,
                  a.tone === 'destructive' ? styles.destructive : styles.ink,
                  pressed && styles.pressed,
                ]}
                testID={a.testID}
              >
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
                  style={styles.actionLabel}
                >
                  {a.label}
                </Text>
              </Pressable>
            );
          })}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  // Over the actions, and opaque, so they show only where the row has moved.
  front: { backgroundColor: colors.surface, zIndex: 1 },
  actions: {
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 0,
  },
  action: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  outer: { flexGrow: 1 },
  // As iOS sets a full swipe's word: at the action's leading edge.
  outerFull: { alignItems: 'flex-start', paddingLeft: space.xl },
  ink: { backgroundColor: colors.action },
  destructive: { backgroundColor: colors.destructive },
  pressed: { opacity: 0.8 },
  actionLabel: { ...type.subhead, color: colors.onAction, fontWeight: '600' },
});
