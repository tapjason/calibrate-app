import { Pressable, StyleSheet, Text } from 'react-native';

import { chosenProps } from '@/components/ui/chosen';
import { Icon } from '@/components/ui/Icon';
import { colors, space, type } from '@/constants/theme';

interface SettingsChoiceRowProps {
  label: string;
  chosen: boolean;
  onPress: () => void;
  testID: string;
}

/**
 * One option of a single choice in a settings group (Appearance's System,
 * Light, Dark), as iOS Settings lists them: the whole row is the target, the
 * chosen one ends in an ink check. The check and the bolder label carry the
 * choice, so colour is never alone (rule 0.5), and VoiceOver hears a radio
 * button, selected or not.
 */
export function SettingsChoiceRow({ label, chosen, onPress, testID }: SettingsChoiceRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      {...chosenProps('radio', chosen)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={testID}
    >
      <Text style={[styles.label, chosen && styles.labelChosen]}>{label}</Text>
      {chosen && (
        <Icon sf="checkmark" fallback="checkmark" size={18} color={colors.actionText} testID={`${testID}-check`} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    minHeight: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  pressed: { backgroundColor: colors.surfaceSunken },
  label: { ...type.callout, color: colors.textPrimary, flex: 1, fontWeight: '500' },
  labelChosen: { fontWeight: '600' },
});
