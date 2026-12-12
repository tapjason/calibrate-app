import { StyleSheet, Text, View } from 'react-native';

import { accountLine, calibratingCount, summaryLine } from '@/components/settings/youCopy';
import { homeIdentity } from '@/components/stats/IdentityLine';
import { ratingHeadline } from '@/components/stats/ratingHeadline';
import { UnlockProgress } from '@/components/stats/UnlockProgress';
import { useStreakNow } from '@/components/stats/useStreakNow';
import { Button } from '@/components/ui/Button';
import { colors, DISPLAY_MAX_SCALE, radius, space, tabularNums, type } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { useCategoryStore } from '@/store/categoryStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { selectScoredCount, useStatsStore } from '@/store/statsStore';
import { MIN_N_OVERALL } from '@/types';

/**
 * The profile summary at the top of You (1.2.0, inventory rows 71–75): the
 * rating in large type, the page's one hero number, or while it's
 * provisional Today's calibrating bar over "12 of 20 scored answers", never a
 * number (DESIGN_SYSTEM §0 rules 2 and 3); one line of streak and badges;
 * who is signed in; and the page's one filled button, Share.
 *
 * Every figure is what Today shows, from the same reads: the rating through
 * `ratingHeadline` (its unlock gate), the badges through `homeIdentity` (the
 * share card's helpers: D27's gate, every category at the top tier together,
 * D54), the streak through `useStreakNow` and the streak switch, and the
 * scored count under the bar through `selectScoredCount` (record audit N1).
 * Nothing is computed here.
 */
export function YouSummary({ onShare }: { onShare: () => void }) {
  const userStat = useStatsStore((s) => s.userStat);
  const categoryStats = useStatsStore((s) => s.categoryStats);
  // Scored answers, as Today's bar reads them (R11): set on every load,
  // including one with no stored user stat.
  const scored = useStatsStore(selectScoredCount);
  const pendingCount = usePredictionStore((s) => s.pending.length);
  const streakShown = useSettingsStore((s) => s.streakShown);
  const status = useAuthStore((s) => s.status);
  const email = useAuthStore((s) => s.email);
  // A rename re-draws the badge line (playtest 2026-11-08b, finding 3).
  useCategoryStore((s) => s.defs);
  const streak = useStreakNow().streak;

  const headline = ratingHeadline(userStat);
  const identity = homeIdentity(userStat, categoryStats)?.identity ?? null;
  const line = summaryLine({ streak, streakShown, identity });
  const account = accountLine(status, email);

  return (
    <View style={styles.card} testID="you-summary">
      {headline && !headline.provisional ? (
        // Number and label as one stop for a screen reader (roadmap step 43).
        <View
          style={styles.receipt}
          accessible
          accessibilityLabel={`Your rating, ${headline.rating} out of 100.`}
          testID="you-rating"
        >
          <Text
            style={styles.rating}
            maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
            testID="you-rating-number"
          >
            {headline.rating}
          </Text>
          <Text style={styles.ratingLabel}>your rating</Text>
        </View>
      ) : (
        // Today's bar: solid scored, dashed on the way, hollow to go.
        <UnlockProgress
          resolved={scored}
          pending={pendingCount}
          total={MIN_N_OVERALL}
          caption={calibratingCount(scored, MIN_N_OVERALL)}
          testID="you-calibrating"
        />
      )}
      {(line || account) && (
        <View style={styles.lines}>
          {line && (
            <Text style={styles.line} testID="you-summary-line">
              {line}
            </Text>
          )}
          {account && (
            <Text style={styles.account} testID="you-account-line">
              {account}
            </Text>
          )}
        </View>
      )}
      <View style={styles.share}>
        <Button label="Share" onPress={onShare} testID="you-share" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.md,
    padding: space.lg,
  },
  receipt: { alignItems: 'baseline', columnGap: space.md, flexDirection: 'row', flexWrap: 'wrap' },
  // The hero numeral is always ink (DESIGN_SYSTEM §2.4).
  rating: { ...type.readout, ...tabularNums, color: colors.textPrimary },
  ratingLabel: { ...type.subhead, color: colors.textSecondary, flexShrink: 1 },
  lines: { gap: space.xxs },
  line: { ...type.callout, color: colors.textPrimary },
  account: { ...type.subhead, color: colors.textSecondary },
  share: { marginTop: space.xs },
});
