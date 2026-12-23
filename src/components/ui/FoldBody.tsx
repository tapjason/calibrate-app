import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { protoVariant } from '@/components/ui/protoVariant';

interface FoldBodyProps {
  expanded: boolean;
  children: ReactNode;
}

const OPEN_MS = 220;
const CLOSE_MS = 180;
/** Two frames past the close, so what's unmounted is already out of sight. */
const UNMOUNT_AFTER_MS = CLOSE_MS + 34;

/**
 * What a fold opens onto (PROTOTYPE, `proto.fold`): shown or not mounted at
 * all, as it is today; with `anim`, its height and opacity run between the
 * two. Under Reduce Motion it is today's either way.
 */
export function FoldBody({ expanded, children }: FoldBodyProps) {
  const reduceMotion = useReducedMotion();
  if (protoVariant('fold') === 'anim' && !reduceMotion) {
    return <MovingFoldBody expanded={expanded}>{children}</MovingFoldBody>;
  }
  return expanded ? <>{children}</> : null;
}

/**
 * The body laid out at its own height, out of flow (Yoga squashes an in-flow
 * child of a short wrapper, app-profile §18), inside a wrapper as tall as the
 * part of it that shows. The wrapper keeps following the body's height once
 * open, so there is no switch back to an automatic height at the end: on web
 * Reanimated writes to the element itself, and a style taken away again would
 * stay behind on it.
 */
function MovingFoldBody({ expanded, children }: FoldBodyProps) {
  // Mounted while open and until a close has played out, never while closed.
  const [mounted, setMounted] = useState(expanded);
  const [measured, setMeasured] = useState(false);
  const bodyHeight = useSharedValue(0);
  const shown = useSharedValue(expanded ? 1 : 0);
  if (expanded && !mounted) setMounted(true);

  useEffect(() => {
    if (!expanded) {
      shown.value = withTiming(0, { duration: CLOSE_MS, easing: Easing.out(Easing.cubic) });
      const timer = setTimeout(() => setMounted(false), UNMOUNT_AFTER_MS);
      return () => clearTimeout(timer);
    }
    // The first opening waits for the body's height; a later one starts from
    // the last height, and follows the new one as it lands.
    if (measured) {
      shown.value = withTiming(1, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) });
    }
  }, [expanded, measured, shown]);

  const style = useAnimatedStyle(() => ({
    height: bodyHeight.value * shown.value,
    opacity: shown.value,
  }));

  if (!mounted) return null;
  return (
    <Animated.View style={[styles.clip, style]}>
      <View
        style={styles.body}
        onLayout={(e: LayoutChangeEvent) => {
          bodyHeight.value = e.nativeEvent.layout.height;
          setMeasured(true);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  body: { left: 0, position: 'absolute', right: 0, top: 0 },
});
