import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { FoldChevron } from '@/components/ui/FoldChevron';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, type } from '@/constants/theme';

/**
 * How far a fold's touch reaches past its row (`hitSlop`), on every side. Two
 * folds one under the other need twice this between them, or their targets
 * overlap and the later one takes the touch (Trends, D94).
 */
export const FOLD_HIT_SLOP = space.sm;

interface FoldToggleProps {
  /** The fold's name while it is closed. */
  label: string;
  /**
   * Its name while open, where it has its own undo ("Show less"); left out,
   * the same name in both states, the chevron and the expanded state saying
   * which.
   */
  openLabel?: string;
  expanded: boolean;
  onPress: () => void;
  /** Margins only: where it sits is the caller's. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * The app's one fold (DESIGN_SYSTEM §7.1): "More about your record", "See
 * what’s here so far" on Insights, and Trends' sections (D94). Ink words in
 * `subhead` semibold, the fold chevron after them. It opens in place (D97): the
 * chevron turns half way round (`FoldChevron`) and what it held fades in where
 * it stands (`FoldBody`), closing at once; under Reduce Motion, neither moves.
 * The row is 28 pt tall (a 20 pt line and 4 above and below), and never less
 * at a smaller text size; `FOLD_HIT_SLOP` (8) above and below makes the
 * target 44.
 *
 * Sized by its content (`alignSelf: 'flex-start'`, no flex basis): the words
 * shrink and wrap before the chevron is pushed off the row at large text.
 */
export function FoldToggle({ label, openLabel, expanded, onPress, style, testID }: FoldToggleProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      // The cross-platform prop as well: react-native-web maps this one (step 96).
      aria-expanded={expanded}
      hitSlop={FOLD_HIT_SLOP}
      style={[styles.toggle, style]}
      testID={testID}
    >
      <Text style={styles.label}>{expanded && openLabel ? openLabel : label}</Text>
      <FoldChevron expanded={expanded} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggle: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: space.xs,
    // Below the default text size the line is under 20 pt; the row keeps 28,
    // so the target stays 44 with the slop.
    minHeight: 44 - 2 * FOLD_HIT_SLOP,
    paddingVertical: space.xs,
  },
  // `lastLineSlack`: folds sit far down long pages (Insights, Trends), where
  // iOS could leave a line undrawn (How scoring works, 1.3.0).
  label: { ...type.subhead, ...lastLineSlack, color: colors.actionText, fontWeight: '600', flexShrink: 1 },
});
