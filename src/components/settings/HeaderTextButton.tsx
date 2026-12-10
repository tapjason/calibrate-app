import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, DISPLAY_MAX_SCALE, space, type } from '@/constants/theme';

interface HeaderTextButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID: string;
}

/**
 * A word at the right of You's bar (1.2.0): Categories' **Edit** / **Done**
 * and New category's **Add**. Semibold ink, as iOS sets a bar's main button;
 * `textTertiary` while it waits (Add before a free name). At least 44pt each
 * way. Capped at 1.6× text size like the bar's title, so it can't push the
 * title off a 320pt bar.
 */
export function HeaderTextButton({ label, onPress, disabled = false, testID }: HeaderTextButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.button, pressed && !disabled && styles.pressed]}
      testID={testID}
    >
      <Text
        maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
        style={[styles.label, disabled && styles.labelDisabled]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: space.lg,
  },
  pressed: { opacity: 0.6 },
  label: { ...type.headline, color: colors.actionText },
  labelDisabled: { color: colors.textTertiary },
});
