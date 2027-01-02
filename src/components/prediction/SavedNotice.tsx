import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, elevation, radius, space, type } from '@/constants/theme';

/** How long the sign stays, in ms: long enough to read twice. */
export const SAVED_NOTICE_MS = 3500;
/**
 * When VoiceOver hears it: after the sheet has finished closing, so Log's own
 * "Saved." and the screen change don't cut it off (code review 2026-11-12).
 */
export const SAVED_NOTICE_ANNOUNCE_MS = 700;
/** How long the sign takes to fade in, and out again, inside its own time (D97). */
export const SAVED_NOTICE_FADE_MS = 180;

/**
 * "Saved, due tomorrow." over the tab a Log sheet closed back to, when that
 * tab isn't Today (History from its empty state, You after a reminder's
 * Resolve and "Log it again"; Insights and History from their "+" until
 * 2026-11-25) (Today scrolls to the new card instead, D48). Blind
 * playtests 2026-11-12c and -12d: a save from Insights or History closed to an
 * unchanged screen, and four testers didn't know whether it had worked.
 * Not pressable and not in the way: it sits above the tab bar and goes by
 * itself; VoiceOver hears it once. Under Reduce Motion it comes and goes with
 * no fade.
 */
export function SavedNotice({
  text,
  bottom,
  onDone,
}: {
  text: string;
  /** Distance from the screen's bottom edge, above the tab bar. */
  bottom: number;
  onDone: () => void;
}) {
  const fades = !useReducedMotion();
  const shown = useSharedValue(fades ? 0 : 1);
  useEffect(() => {
    if (fades) {
      const fadeTo = (opacity: number) =>
        withTiming(opacity, { duration: SAVED_NOTICE_FADE_MS, easing: Easing.out(Easing.cubic) });
      // Gone as `onDone` takes it away.
      shown.value = withSequence(
        fadeTo(1),
        withDelay(SAVED_NOTICE_MS - 2 * SAVED_NOTICE_FADE_MS, fadeTo(0)),
      );
    }
    const said = setTimeout(
      () => AccessibilityInfo.announceForAccessibility(text),
      SAVED_NOTICE_ANNOUNCE_MS,
    );
    const t = setTimeout(onDone, SAVED_NOTICE_MS);
    return () => {
      clearTimeout(said);
      clearTimeout(t);
    };
  }, [text, onDone, fades, shown]);
  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.wrap, { bottom }, fade]}
      testID="saved-notice"
      // Announced above; the view itself stays out of the reading order.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.pill}>
        <Text style={styles.text}>{text}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    alignItems: 'center',
  },
  pill: {
    ...elevation.e1,
    backgroundColor: colors.action,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    maxWidth: '100%',
  },
  text: {
    ...type.body,
    color: colors.onAction,
    textAlign: 'center',
  },
});
