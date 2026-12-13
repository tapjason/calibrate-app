import { StyleSheet, Text, View } from 'react-native';

import type { CoachSample } from '@/components/stats/patternCopy';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { PLUS_NAME } from '@/constants/app';
import { colors, FONT_FAMILY, radius, space, tabularNums, type } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';

/** `monthsOnFileWords` for exactly one whole month. */
const ONE_MONTH = '1 month';

interface PlusTeaserProps {
  onUpgrade: () => void;
  /**
   * The months since the first answer in words (monthsOnFileWords: "3
   * months", "nearly 5 months"), so the Trends hook gets more concrete; null
   * under a month, which names no number.
   */
  monthsOnFile?: string | null;
  /**
   * One Coach card written by the app from the person's own record (roadmap
   * D37), shown as a sample of what Coach does, or null.
   */
  sample?: CoachSample | null;
}

/**
 * The one Plus teaser on Stats (DESIGN_SYSTEM §7.1/§7.6; baseline 05 had two
 * grey "See Plus" slabs that read as disabled buttons). It sits below the
 * user's own rating, chart and badges — all free — and never over them.
 *
 * One card, one button, two benefits in a line each, the way the paywall
 * itself will read.
 *
 * Not drawn while the under-13 rule applies (roadmap D70): Plus isn't
 * offered on this phone.
 */
export function PlusTeaser({ onUpgrade, monthsOnFile = null, sample = null }: PlusTeaserProps) {
  const localOnly = useAgeStore((s) => s.localOnly);
  // The owner's words (A3, 2026-12-10): the correction table needs a range
  // with 10 answers, so the 80% clause says so, in both forms. "has 10" is
  // held together: at 320 pt "10." stood alone on the last line (web playtest
  // of 1.3.0). "your 1 month on file" read oddly, so the months are named
  // from two (or "nearly 2"); one month takes the month-by-month line.
  const months = monthsOnFile && monthsOnFile !== ONE_MONTH ? monthsOnFile : null;
  // "your" only before a bare count: "your 3 months", but "nearly 5 months"
  // (web playtest of 1.3.0 read "your nearly 5 months"). monthsOnFileWords
  // gives a count or "nearly"; any qualifier it may gain drops "your" too.
  const trendsLine = months
    ? `Trends: ${/^\d/.test(months) ? 'your ' : ''}${months} on file, and what your 80% really means once a range has\u00A010.`
    : 'Trends: your answers month by month, and what your 80% really means once a range has\u00A010.';

  if (localOnly) return null;

  return (
    <View style={styles.card} testID="plus-teaser">
      <Text style={styles.eyebrow}>{PLUS_NAME}</Text>
      <Text accessibilityRole="header" style={styles.title}>Go deeper on your own numbers</Text>

      <View style={styles.benefit}>
        <Icon sf="text.bubble" fallback="chatbubble-ellipses-outline" size={18} color={colors.action} />
        <Text style={styles.benefitText}>
          Coach: an AI read of what your calibration numbers mean.
        </Text>
      </View>
      {sample && (
        <View style={styles.sample} testID="plus-teaser-sample">
          <Text style={styles.sampleLabel}>A sample, on your own numbers</Text>
          <View
            style={styles.sampleReceipt}
            accessible
            accessibilityLabel={`${sample.figure}, ${sample.label}`}
          >
            <Text style={styles.sampleFigure}>{sample.figure}</Text>
            <Text style={styles.sampleReceiptLabel}>{sample.label}</Text>
          </View>
          <Text style={styles.sampleMessage}>{sample.message}</Text>
          {/* Honest about who wrote it: the app, from the record. Coach itself
              needs Plus and a sign-in, and writes its own. */}
          <Text style={styles.sampleNote}>
            Written by the app from your record. With Plus, Coach writes cards like this when you
            ask.
          </Text>
        </View>
      )}
      <View style={styles.benefit}>
        <Icon
          sf="chart.line.uptrend.xyaxis"
          fallback="trending-up"
          size={18}
          color={colors.action}
        />
        <Text style={styles.benefitText}>{trendsLine}</Text>
      </View>

      <Text style={styles.free}>Your rating, chart, badges and cards stay free.</Text>

      <Button
        label="See Plus"
        variant="secondary"
        onPress={onUpgrade}
        testID="plus-teaser-cta"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: space.md,
    marginHorizontal: space.lg,
    marginBottom: space.lg,
    padding: space.lg,
  },
  // Each text carries `lastLineSlack`: far down Insights, where iOS could
  // leave a line undrawn (How scoring works, 1.3.0).
  eyebrow: { ...type.eyebrow, ...lastLineSlack, color: colors.actionText },
  title: { ...type.title3, ...lastLineSlack, color: colors.textPrimary },
  benefit: { alignItems: 'flex-start', flexDirection: 'row', gap: space.sm },
  benefitText: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary, flex: 1 },
  free: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
  // The Coach card's look (CoachPanel), sunken so it reads as an example
  // inside the card rather than a second card.
  sample: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
    gap: space.xs,
    padding: space.md,
  },
  sampleLabel: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, fontWeight: '600' },
  sampleReceipt: { alignItems: 'baseline', flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  sampleFigure: {
    ...type.title2,
    ...tabularNums,
    ...lastLineSlack,
    color: colors.textPrimary,
    fontFamily: FONT_FAMILY,
  },
  sampleReceiptLabel: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
  sampleMessage: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary },
  sampleNote: { ...type.caption, ...lastLineSlack, color: colors.textSecondary },
});
