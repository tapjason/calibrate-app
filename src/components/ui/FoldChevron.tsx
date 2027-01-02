import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { colors } from '@/constants/theme';

/** The chevron's size, so a row without one can keep its place (`CategoryBadge`). */
export const FOLD_CHEVRON_SIZE = 14;

/** How long the half turn takes, either way (D97). */
export const FOLD_TURN_MS = 200;

interface FoldChevronProps {
  /** Down while the fold is closed, up while it is open. */
  expanded: boolean;
  testID?: string;
}

/**
 * The fold pattern's chevron (DESIGN_SYSTEM §7.1, "More about your record"):
 * 14 pt in `textSecondary`, beside the words that open the fold. One down
 * chevron, turned half way round while the fold is open (D97); a fold drawn
 * open starts turned, and under Reduce Motion it changes with no turn.
 * Decorative, as every `Icon` is: the button it sits in says expanded or
 * collapsed.
 */
export function FoldChevron({ expanded, testID }: FoldChevronProps) {
  const reduceMotion = useReducedMotion();
  const to = expanded ? 180 : 0;
  const turn = useSharedValue(to);
  useEffect(() => {
    turn.value = withTiming(to, { duration: FOLD_TURN_MS, easing: Easing.out(Easing.cubic) });
  }, [to, turn]);
  const turning = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View
      style={reduceMotion ? { transform: [{ rotate: `${to}deg` }] } : turning}
      testID={testID && `${testID}-turn`}
    >
      <Icon
        sf="chevron.down"
        fallback="chevron-down"
        size={FOLD_CHEVRON_SIZE}
        color={colors.textSecondary}
        testID={testID}
      />
    </Animated.View>
  );
}
