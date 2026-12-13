import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { FoldChevron } from '@/components/ui/FoldChevron';
import { colors, space, type } from '@/constants/theme';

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
 * `subhead` semibold, the fold chevron after them; it opens in place, with no
 * motion of its own, so Reduce Motion changes nothing. The row is 28 pt tall
 * (a 20 pt line and 4 above and below) and `hitSlop` 8 makes the target 44.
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
      hitSlop={8}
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
    paddingVertical: space.xs,
  },
  label: { ...type.subhead, color: colors.actionText, fontWeight: '600', flexShrink: 1 },
});
