import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { colors, radius, space, type } from '@/constants/theme';

type IconProps = ComponentProps<typeof Icon>;

interface DailyRowProps {
  onPress: () => void;
  /** The row as one spoken sentence. */
  label: string;
  hint?: string;
  symbol: { sf: IconProps['sf']; fallback: IconProps['fallback'] };
  title: string;
  detail: string;
  /** A word in ink before the chevron ("Start"), or none: the chevron alone. */
  action?: string | null;
  /** The space under it, when not the trivia row's 16. */
  style?: StyleProp<ViewStyle>;
  testID: string;
}

/**
 * One of Today's daily rows under the streak (DESIGN_SYSTEM §7.11, §7.22): a
 * symbol in ink, a title over a line of detail, and a chevron, the whole row
 * one button (§7.21: no capsule inside a row). Trivia's row (step 88) and,
 * since 1.3.0 B2, "Your week".
 */
export function DailyRow({
  onPress,
  label,
  hint,
  symbol,
  title,
  detail,
  action = null,
  style,
  testID,
}: DailyRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.row, style, pressed && styles.pressed]}
      testID={testID}
    >
      <Icon sf={symbol.sf} fallback={symbol.fallback} size={18} color={colors.action} />
      <View style={styles.text}>
        <Text style={styles.title} testID={`${testID}-title`}>
          {title}
        </Text>
        <Text style={styles.detail} testID={`${testID}-detail`}>
          {detail}
        </Text>
      </View>
      <View style={styles.end}>
        {action && (
          <Text style={styles.action} testID={`${testID}-action`}>
            {action}
          </Text>
        )}
        <Icon sf="chevron.right" fallback="chevron-forward" size={14} color={colors.textTertiary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The streak row's shape, so the rows read as a set (StreakLine).
  row: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
    marginBottom: space.lg,
    minHeight: 56,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  pressed: { backgroundColor: colors.surfaceSunken },
  // The words keep a readable width: at large text the action and the
  // chevron wrap under them, at the right, instead of squeezing them to "T /
  // o / d / ay" (playtest 2026-11-08, finding 2).
  text: { flexBasis: 140, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  end: { alignItems: 'center', flexDirection: 'row', gap: space.md, marginLeft: 'auto' },
  title: { ...type.headline, color: colors.textPrimary },
  detail: { ...type.footnote, color: colors.textSecondary },
  action: { ...type.subhead, color: colors.actionText, fontWeight: '600' },
});
