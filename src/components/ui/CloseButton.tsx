import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, space } from '@/constants/theme';

import { Icon } from './Icon';

interface CloseButtonProps {
  onPress: () => void;
  testID?: string;
  /** Where it sits: the paywall floats it over its title; Account gives it a row. */
  style?: StyleProp<ViewStyle>;
}

/**
 * The way out of a screen with no header (roadmap step 30): a 44pt sunken
 * circle with an ×, labelled "Close" for a screen reader. One look for every
 * such screen, so leaving never has to be found twice.
 */
export function CloseButton({ onPress, testID, style }: CloseButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={8}
      style={[styles.button, style]}
      testID={testID}
    >
      <Icon sf="xmark" fallback="close" size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

/** Its side, for a screen that keeps text clear of it. */
export const CLOSE_BUTTON_SIZE = 44;
const SIZE = CLOSE_BUTTON_SIZE;

/**
 * How far below a sheet's top edge (under any safe-area inset) every × sits,
 * one inset on every sheet: it was 16 on Log, Share, the paywall and Sign in
 * and 12 on Resolve, details and How scoring works (the review of 1.2.0). A
 * title on the ×'s row is centred on it (`sheetTitleInset`).
 */
export const SHEET_CLOSE_TOP = space.lg;

/**
 * How far below the ×'s top a sheet's title starts, so that its first line is
 * centred on the × (it sat about 8pt off on Log, Share and the paywall, the
 * review of 1.2.0): half what the ×'s 44pt has over the title's line, at the
 * phone's text size, and none once the line is as tall as the × (the title
 * then starts level with it). The first line, not the block: a note under the
 * title keeps its own spacing, and the × is never centred on a block
 * (docs/app-profile.md §18).
 */
export function sheetTitleInset(lineHeight: number, fontScale: number): number {
  return Math.max(0, (CLOSE_BUTTON_SIZE - lineHeight * Math.max(fontScale, 0)) / 2);
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.pill,
    height: SIZE,
    justifyContent: 'center',
    width: SIZE,
  },
});
