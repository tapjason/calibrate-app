import { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import { protoVariant } from '@/components/ui/protoVariant';
import { colors } from '@/constants/theme';

/** The chevron's size, so a row without one can keep its place (`CategoryBadge`). */
export const FOLD_CHEVRON_SIZE = 14;

/** PROTOTYPE (`proto.fold`): how long the half turn takes. */
const TURN_MS = 200;

interface FoldChevronProps {
  /** Down while the fold is closed, up while it is open. */
  expanded: boolean;
  testID?: string;
}

/**
 * The fold pattern's chevron (DESIGN_SYSTEM §7.1, "More about your record"):
 * 14 pt in `textSecondary`, beside the words that open the fold. Decorative,
 * as every `Icon` is: the button it sits in says expanded or collapsed.
 */
export function FoldChevron({ expanded, testID }: FoldChevronProps) {
  if (protoVariant('fold') === 'anim') {
    return <TurningChevron expanded={expanded} testID={testID} />;
  }
  return (
    <Icon
      sf={expanded ? 'chevron.up' : 'chevron.down'}
      fallback={expanded ? 'chevron-up' : 'chevron-down'}
      size={FOLD_CHEVRON_SIZE}
      color={colors.textSecondary}
      testID={testID}
    />
  );
}

/** PROTOTYPE: the down chevron, turned half way round while the fold is open. */
function TurningChevron({ expanded, testID }: FoldChevronProps) {
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(expanded ? 1 : 0);
  useEffect(() => {
    const to = expanded ? 1 : 0;
    turn.value = reduceMotion
      ? to
      : withTiming(to, { duration: TURN_MS, easing: Easing.out(Easing.cubic) });
  }, [expanded, reduceMotion, turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  return (
    <Animated.View style={style}>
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
