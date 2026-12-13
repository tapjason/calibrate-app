import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { SFSymbol } from 'sf-symbols-typescript';

import { Icon } from '@/components/ui/Icon';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, type } from '@/constants/theme';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

/** A symbol for a row: an SF Symbol on iOS, the matching Ionicon elsewhere (§5). */
export interface RowSymbol {
  sf: SFSymbol;
  ion: IoniconName;
}

/**
 * From this text size up a row's value goes under its label, as iOS Settings
 * sets it at the accessibility sizes: beside it, a word would have to break
 * ("Notifications" beside "Off in iOS Settings" needs about 160pt per step of
 * text size, and a row's words get the window less 136pt). On a 320pt phone
 * that is from Extra Large (about 1.12×): a label that wraps takes the whole
 * 70% on iOS (TextKit sets a wrapped text's width to its container), so
 * "Fairly Sure Plus" beside "Active" left the value too narrow for its word,
 * which broke mid-word. Wider, from the accessibility sizes.
 */
function stackAt(windowWidth: number): number {
  return windowWidth < 360 ? 1.1 : 1.5;
}

/** A leading symbol's box: 24pt, so every label in an icon group starts in line. */
const ICON_BOX = 24;

interface SettingsRowProps {
  label: string;
  /** A second line under the label ("Back up and use on another phone."). */
  sub?: string | null;
  /** `destructive` for a line that says something failed ("That picture couldn’t be used."). */
  subTone?: 'default' | 'destructive';
  /** The current setting, before the chevron ("On", "System", "Lock off"). */
  value?: string;
  /** A leading symbol, in ink: the settings rows on You. */
  icon?: RowSymbol;
  /** Opens or acts. Without it the row is a statement ("Kept on this phone"). */
  onPress?: () => void;
  /** A chevron for a row that opens something; on by default when it opens. */
  chevron?: boolean;
  /** A trailing symbol for a row that acts in place (Export), in the label's ink. */
  trailingIcon?: RowSymbol;
  /** `action`: semibold ink (Sign out, Restore); `destructive`: Erase and Delete account only. */
  tone?: 'default' | 'action' | 'destructive';
  disabled?: boolean;
  testID: string;
}

/**
 * One row of a settings group (DESIGN_SYSTEM §7.21): the whole row is the
 * target, at least 48pt tall. A row that opens something ends in its current
 * value (if any) and a chevron (HIG Lists: "use a disclosure indicator"); a
 * row that acts in place (Sign out, Export, Erase) leaves the chevron off and
 * says so in its label's weight and colour. VoiceOver hears one button, its
 * name, then its line and its value.
 *
 * Nothing clips. The label keeps its own width beside a value, and a long
 * value ("Off in iOS Settings" at 320pt) wraps beside it, never pushing the
 * chevron off; a label with no value wraps by word. At large text sizes
 * (`stackAt`) the value goes under the label instead.
 */
export function SettingsRow({
  label,
  sub,
  subTone = 'default',
  value,
  icon,
  onPress,
  chevron = onPress !== undefined,
  trailingIcon,
  tone = 'default',
  disabled,
  testID,
}: SettingsRowProps) {
  const { fontScale, width } = useWindowDimensions();
  const stacked = value !== undefined && fontScale >= stackAt(width);
  const spoken = [label, sub, value].filter(Boolean).join(', ');

  const content = (
    <>
      {icon && (
        <View style={styles.icon}>
          <Icon sf={icon.sf} fallback={icon.ion} size={22} color={colors.textPrimary} />
        </View>
      )}
      <View style={[styles.body, stacked && styles.bodyStacked]} testID={`${testID}-body`}>
        <View
          style={[
            styles.words,
            value === undefined && styles.wordsAlone,
            value !== undefined && !stacked && styles.wordsBesideValue,
          ]}
          testID={`${testID}-words`}
        >
          <Text
            style={[
              styles.label,
              tone === 'action' && styles.labelAction,
              tone === 'destructive' && styles.labelDestructive,
            ]}
          >
            {label}
          </Text>
          {sub ? (
            <Text
              style={[styles.sub, subTone === 'destructive' && styles.subDestructive]}
              testID={`${testID}-sub`}
            >
              {sub}
            </Text>
          ) : null}
        </View>
        {value !== undefined && (
          <Text style={[styles.value, stacked && styles.valueStacked]} testID={`${testID}-value`}>
            {value}
          </Text>
        )}
      </View>
      {chevron && (
        <Icon sf="chevron.right" fallback="chevron-forward" size={16} color={colors.textTertiary} />
      )}
      {trailingIcon && (
        <Icon
          sf={trailingIcon.sf}
          fallback={trailingIcon.ion}
          size={18}
          color={tone === 'destructive' ? colors.destructive : colors.actionText}
          testID={`${testID}-icon`}
        />
      )}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      testID={testID}
    >
      {content}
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
  rowPressed: { backgroundColor: colors.surfaceSunken },
  icon: { alignItems: 'center', flexShrink: 0, width: ICON_BOX },
  // The label and the value, side by side: the rest of the row's width.
  body: { alignItems: 'center', columnGap: space.sm, flex: 1, flexDirection: 'row', minWidth: 0 },
  bodyStacked: { alignItems: 'flex-start', flexDirection: 'column', rowGap: space.xxs },
  words: { minWidth: 0 },
  // Alone, the label takes the row and wraps by word. `flex` only here: on the
  // iPhone it is a basis of 0 that no other flex property in the same array
  // undoes, so beside a value the label was 0 wide (build 28, app-profile §18).
  wordsAlone: { flex: 1 },
  // Beside a value, as wide as its text (up to 70%), so the value wraps first:
  // longhands only, the basis left at its default. Stacked, no flex at all: in
  // a column a basis of 0 would be a height of 0.
  wordsBesideValue: { flexGrow: 0, flexShrink: 0, maxWidth: '70%' },
  // `lastLineSlack` on each text: rows sit far down long pages (You, Help,
  // What leaves this phone), where iOS could leave a line undrawn (1.3.0).
  label: { ...type.callout, ...lastLineSlack, color: colors.textPrimary, fontWeight: '500' },
  labelAction: { color: colors.actionText, fontWeight: '600' },
  labelDestructive: { color: colors.destructive },
  sub: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.xxs },
  subDestructive: { color: colors.destructive },
  // Grows into the rest of the row, so right-aligned text ends against the chevron.
  value: {
    ...type.callout,
    ...lastLineSlack,
    color: colors.textSecondary,
    flexGrow: 1,
    flexShrink: 1,
    textAlign: 'right',
  },
  // Under the label the main axis is the height: neither grows nor gives way.
  valueStacked: { flexGrow: 0, flexShrink: 0, textAlign: 'left' },
});
