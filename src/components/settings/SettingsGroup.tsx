import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, radius, space, type } from '@/constants/theme';

/** Where a separator starts: under the label of a row with a leading icon. */
export const ICON_ROW_INSET = space.lg + 24 + space.md;

interface SettingsGroupProps {
  children: ReactNode;
  /** One line, or several, each its own paragraph, under the card. */
  footer?: string | readonly (string | null | undefined)[] | null;
  /**
   * Where the hairline between rows starts: the rows' own padding by default,
   * past the icon for a group whose rows lead with one (`ICON_ROW_INSET`), as
   * iOS insets them.
   */
  separatorInset?: number;
  /** The rows are one choice (Appearance): the card is a radio group by this name. */
  radioGroupLabel?: string;
  testID?: string;
}

/**
 * One inset card of rows on the canvas (DESIGN_SYSTEM §7.21): `surface`,
 * `radius.md`, a hairline edge, and a hairline between rows, inset to where
 * the words start. Rows that aren't drawn (null, false) leave no line. With
 * no row at all, nothing is drawn. The footer explains the rows, one line or
 * several.
 */
export function SettingsGroup({
  children,
  footer,
  separatorInset = space.lg,
  radioGroupLabel,
  testID,
}: SettingsGroupProps) {
  const rows = Children.toArray(children).filter(isValidElement);
  if (rows.length === 0) return null;
  const lines = (footer === undefined || footer === null ? [] : typeof footer === 'string' ? [footer] : footer).filter(
    (line): line is string => !!line,
  );
  return (
    <View style={styles.group} testID={testID}>
      <View
        style={styles.card}
        accessibilityRole={radioGroupLabel ? 'radiogroup' : undefined}
        accessibilityLabel={radioGroupLabel}
        testID={testID ? `${testID}-card` : undefined}
      >
        {rows.map((row, i) => (
          <View key={row.key ?? i}>
            {i > 0 && <View style={[styles.separator, { marginLeft: separatorInset }]} />}
            {row}
          </View>
        ))}
      </View>
      {/* Keyed by place: two equal lines would share a key by text. */}
      {lines.map((line, i) => (
        <Text key={i} style={styles.footer}>
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  separator: { backgroundColor: colors.hairline, height: StyleSheet.hairlineWidth },
  // `lastLineSlack`, as in SettingsRow: horizontal padding only, so the
  // bottom edge is the slack's.
  footer: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, paddingHorizontal: space.lg },
});
