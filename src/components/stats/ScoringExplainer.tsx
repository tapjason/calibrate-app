import { StyleSheet, Text, View } from 'react-native';

import { holdRanges } from '@/components/ui/holdRanges';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { LensEmblem } from '@/components/ui/LensEmblem';
import { colors, radius, space, type } from '@/constants/theme';

import { badgeRows, scoringSections } from './scoringCopy';

/**
 * "How scoring works" (roadmap step 29): the math in plain words, on demand.
 * The product pitch is identity, not statistics (CLAUDE.md), so this never
 * appears unasked; it is one tap away from the number it explains, for anyone
 * who wants to check it. Calibrated trust, not maximum trust.
 */
export function ScoringExplainer({
  onSectionLayout,
}: {
  /**
   * Where each section starts, so the sheet can open at one: Badges from
   * Today's identity line (roadmap D27), Your streak from the streak row.
   */
  onSectionLayout?: (title: string, y: number) => void;
}) {
  const sections = scoringSections();
  return (
    <View style={styles.wrap} testID="scoring-explainer">
      {/* The way out is the sheet's, on a bar pinned above this (ScoringSheet):
          inside the scroll it was six screens up when the sheet opened at
          Badges (blind playtest 2026-11-12e, finding 1). */}
      <Text style={styles.title} accessibilityRole="header">
        How scoring works
      </Text>
      {sections.map((section) => (
        <View
          key={section.title}
          style={styles.section}
          onLayout={
            onSectionLayout
              ? (e) => onSectionLayout(section.title, e.nativeEvent.layout.y)
              : undefined
          }
          testID={section.title === 'Badges' ? 'scoring-section-badges' : undefined}
        >
          <Text style={styles.heading} accessibilityRole="header">
            {section.title}
          </Text>
          {section.paragraphs.map((p) => (
            <Text key={p} style={styles.body}>
              {holdRanges(p)}
            </Text>
          ))}
          {section.title === 'Badges' && (
            <View style={styles.badges}>
              {badgeRows().map((row) => (
                <View
                  key={row.badge}
                  style={styles.badgeRow}
                  accessible
                  accessibilityLabel={`${row.label}: ${row.criteria}`}
                  testID={`scoring-badge-${row.badge}`}
                >
                  <LensEmblem tier={row.badge} size={28} />
                  <View style={styles.badgeText}>
                    <Text style={styles.badgeLabel}>{row.label}</Text>
                    <Text style={styles.badgeCriteria}>{row.criteria}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

// Every text style carries `lastLineSlack`: far down this long page, a
// paragraph's frame could come out a hair under its lines and iOS left the
// last one undrawn (the Badges intro, 1.3.0).
const styles = StyleSheet.create({
  wrap: { gap: space.xl, padding: space.lg, paddingBottom: space.xxxl },
  title: { ...type.title1, ...lastLineSlack, color: colors.textPrimary },
  section: { gap: space.sm },
  heading: { ...type.headline, ...lastLineSlack, color: colors.textPrimary },
  body: { ...type.body, ...lastLineSlack, color: colors.textSecondary },
  badges: {
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.md,
    marginTop: space.xs,
    padding: space.lg,
  },
  badgeRow: { alignItems: 'center', flexDirection: 'row', gap: space.md },
  badgeText: { flex: 1 },
  badgeLabel: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary, fontWeight: '600' },
  badgeCriteria: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
});
