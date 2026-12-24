import { useEffect, useRef, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/** How long what a fold holds takes to fade in (D97). */
export const FOLD_FADE_MS = 180;

interface FoldBodyProps {
  expanded: boolean;
  /**
   * False where nothing folds the children: they are drawn as the container's
   * own, with no view around them and no fade. The record on Insights folds
   * only while the rating calibrates (D85); unlocked, it would fade in as the
   * stats are read, though nobody opened it. True when left out.
   */
  folds?: boolean;
  /**
   * The gap its children had from the container around the fold, where that
   * container set one: they sit in a view of their own here.
   */
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

/**
 * What a fold opens onto (D97), beside `FoldToggle` and `FoldChevron`: all
 * there at once when it opens, fading in where it stands, and gone at once
 * when it closes, so nothing half shut lingers for VoiceOver. Open the first
 * time it is drawn, it is shown as it is: nobody has just opened it. Under
 * Reduce Motion it never fades.
 *
 * Its height never moves: a height between two would be a fraction of a point
 * far down a long page, where iOS can leave a line undrawn (`lastLineSlack`).
 */
export function FoldBody({ expanded, folds = true, style, children }: FoldBodyProps) {
  const seenClosed = useRef(!expanded);
  useEffect(() => {
    if (!expanded) seenClosed.current = true;
  }, [expanded]);
  if (!folds) return children;
  if (!expanded) return null;
  return (
    <OpenBody fades={seenClosed.current} style={style}>
      {children}
    </OpenBody>
  );
}

/**
 * Mounted afresh by each opening, so each fade starts from nothing. The view
 * carries only an opacity: no height, no flex and nothing clipped, so a column
 * of children lies in it as it lay in the parent, and iOS draws their text in
 * the same frames.
 */
function OpenBody({
  fades,
  style,
  children,
}: {
  fades: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduceMotion = useReducedMotion();
  const moves = fades && !reduceMotion;
  const shown = useSharedValue(moves ? 0 : 1);
  useEffect(() => {
    if (moves) {
      shown.value = withTiming(1, { duration: FOLD_FADE_MS, easing: Easing.out(Easing.cubic) });
    }
  }, [moves, shown]);
  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  return <Animated.View style={style ? [style, fade] : fade}>{children}</Animated.View>;
}
