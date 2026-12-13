import { Pressable, StyleSheet, Text, View } from 'react-native';

import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, space, type } from '@/constants/theme';

interface SettingsToggleRowProps {
  label: string;
  /** The line under the label, and VoiceOver's hint. */
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** The switch can't move now (the last category shown); its line says why. */
  disabled?: boolean;
  /** The row is `${testID}-row`; the inner switch `testID`. */
  testID: string;
}

/**
 * An on/off row (DESIGN_SYSTEM §7.21): the label with the switch on its line,
 * the description full width under both.
 *
 * One switch element for the whole row (roadmap step 41): VoiceOver doesn't
 * attach nearby text to a bare Switch, so on its own it was an unnamed
 * "switch, on". The row carries the name, state and description; the inner
 * Switch is hidden from assistive tech and still works by touch.
 *
 * The switch sits on the label's line, not centred on label and description
 * together, where it floated between the two lines and lined up with neither
 * (first device run, 2026-11-07, iOS 26). When the label can't sit on one
 * line beside it, the switch goes under the label instead of the label
 * breaking mid-word (playtest 2026-11-08b, finding 14).
 */
export function SettingsToggleRow({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
  testID,
}: SettingsToggleRowProps) {
  return (
    <Pressable
      style={styles.row}
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={description}
      accessibilityState={{ checked: value, disabled }}
      // The cross-platform prop as well: react-native-web maps this one.
      aria-checked={value}
      testID={`${testID}-row`}
    >
      <View style={styles.head}>
        <Text style={styles.label}>{label}</Text>
        <ToggleSwitch
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          testID={testID}
          style={styles.switch}
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      </View>
      {description ? <Text style={styles.description}>{description}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  head: {
    alignItems: 'center',
    columnGap: space.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space.sm,
  },
  // Its own width first, so a label too long for the line wraps the switch
  // under it; past the whole row it wraps by word. `lastLineSlack` on each
  // text, as in SettingsRow.
  label: {
    ...type.callout,
    ...lastLineSlack,
    color: colors.textPrimary,
    flexGrow: 1,
    flexShrink: 1,
    fontWeight: '500',
  },
  // At the trailing edge on either line, as iOS keeps switches.
  switch: { flexShrink: 0, marginLeft: 'auto' },
  description: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.xs },
});
