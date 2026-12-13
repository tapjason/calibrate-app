import { StyleSheet, Text, View } from 'react-native';

import { colors, space, tabularNums, type } from '@/constants/theme';

import { localCount } from './count';
import { lastLineSlack } from './lastLineSlack';

interface SectionHeaderProps {
  title: string;
  /** How many the section holds, set apart on the right rather than joined with a dot. */
  count?: number;
  /** What the count counts, spoken with it: "Next 7 days, 7 predictions". */
  unit?: { one: string; other: string };
  /**
   * Over a settings card (You's pages): the heading starts where the card's
   * footer and its rows' words do, as iOS insets a group's header, not at the
   * card's edge. Lists on Today, History and Insights leave it out.
   */
  inset?: boolean;
  testID?: string;
}

/**
 * A list section's heading (roadmap D33): the title in the face's own
 * weight, the count in its own column at the right edge, where a column of
 * numbers belongs. It replaced "Ready to answer · 10", the small grey label
 * with a middle dot that sat above most lists.
 */
export function SectionHeader({ title, count, unit, inset = false, testID }: SectionHeaderProps) {
  // A bare number after the title said nothing of what it counted (playtest
  // 2026-11-08b, finding 29).
  // Grouped like every other count, "1,001" (blind playtest 2026-11-12,
  // finding 17).
  const shown = count === undefined ? '' : localCount(count);
  const counted =
    count === undefined ? '' : `, ${shown}${unit ? ` ${count === 1 ? unit.one : unit.other}` : ''}`;
  return (
    <View
      style={[styles.row, inset && styles.inset]}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${title}${counted}`}
      testID={testID}
    >
      <Text style={styles.title}>{title}</Text>
      {count !== undefined && <Text style={styles.count}>{shown}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: space.sm,
    marginTop: space.lg,
  },
  // A settings card's footer inset (SettingsGroup's `footer`).
  inset: { paddingHorizontal: space.lg },
  // `lastLineSlack`: headers sit far down long lists (History, Insights),
  // where iOS could leave a line undrawn (How scoring works, 1.3.0).
  title: { ...type.headline, ...lastLineSlack, color: colors.textPrimary, flexShrink: 1 },
  count: { ...type.subhead, ...tabularNums, ...lastLineSlack, color: colors.textSecondary },
});
