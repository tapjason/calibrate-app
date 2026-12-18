import { useNavigationState, useRoute, useScrollToTop } from '@react-navigation/native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { nextDueLine } from '@/components/prediction/dueGroups';
import { unlockEstimateLine } from '@/components/stats/beforeScoreCopy';
import { CalibrationView } from '@/components/stats/CalibrationView';
import { CoachPanel } from '@/components/stats/CoachPanel';
import { asksForEarly, EARLY_PARAM } from '@/components/stats/insightsRoute';
import { coachSample } from '@/components/stats/patternCopy';
import { PlusTeaser } from '@/components/stats/PlusTeaser';
import { TrendsPanel } from '@/components/stats/TrendsPanel';
import { monthsOnFileWords } from '@/components/stats/wholeMonthsSince';
import { Button } from '@/components/ui/Button';
import { useLocalDay } from '@/components/ui/useLocalDay';
import { space } from '@/constants/theme';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePredictionStore } from '@/store/predictionStore';
import {
  sameDayAnswerCount,
  unlockEstimateFor,
  useStatsStore,
  weekChangeFor,
} from '@/store/statsStore';
import { MIN_N_BAND } from '@/types';

export default function InsightsScreen() {
  const router = useRouter();
  const scroll = useRef<ScrollView>(null);
  // A second tap on the tab scrolls back to the top, as iOS tabs do
  // (playtest 2026-11-08b, finding 13).
  useScrollToTop(scroll);
  // The tab stays mounted: the record's calibrating fold closes when another
  // tab is chosen, so it is closed on every visit (D85). Whether Insights is
  // the tab bar's choice, not whether it has focus: a sheet over it (Share,
  // How scoring works) takes focus but isn't a new visit, and closing the fold
  // behind one lost the person's place (code review of 1.2.0, round 2).
  const route = useRoute();
  const tabChosen = useNavigationState((s) => s.routes[s.index]?.key === route.key);
  // Today's own line opens the fold (1.3.0 B1): read once, then cleared, as
  // History clears `range`, so a visit from the tab bar still opens closed.
  const navigation = useNavigation();
  const openEarly = asksForEarly(useLocalSearchParams<{ early?: string }>()[EARLY_PARAM]);
  const earlyOpened = useCallback(() => {
    navigation.setParams({ [EARLY_PARAM]: undefined } as never);
  }, [navigation]);
  // The calibrating caption names the next due date: keep it to the calendar
  // (the day is read below, for "since last week").
  const userStat = useStatsStore((s) => s.userStat);
  const categoryStats = useStatsStore((s) => s.categoryStats);
  const calibration = useStatsStore((s) => s.calibration);
  const ratingRange = useStatsStore((s) => s.ratingRange);
  const brier = useStatsStore((s) => s.brier);
  const brierBaseline = useStatsStore((s) => s.brierBaseline);
  const brierEdge = useStatsStore((s) => s.brierEdge);
  const perfect = useStatsStore((s) => s.perfect);
  const overallCounts = useStatsStore((s) => s.overallCounts);
  const categoryRanges = useStatsStore((s) => s.categoryRanges);
  const furthestOff = useStatsStore((s) => s.furthestOff);
  const categoryCounts = useStatsStore((s) => s.categoryCounts);
  const resolved = usePredictionStore((s) => s.resolved);
  // "Since last week" depends on the day (roadmap D37): recomputed when the
  // answers or the local day change, not on every render.
  const day = useLocalDay();
  const weekChange = useMemo(() => weekChangeFor(resolved, new Date()), [resolved, day]);
  // One Coach card on the person's own numbers, once the rating is unlocked
  // (roadmap D37): a power user wouldn't pay for Coach unseen.
  const unlocked = !!userStat && !userStat.rating_is_provisional;
  const sample = useMemo(
    () => (unlocked ? coachSample(calibration.buckets, MIN_N_BAND) : null),
    [unlocked, calibration.buckets],
  );
  const nextBadges = useStatsStore((s) => s.nextBadges);
  const pending = usePredictionStore((s) => s.pending);
  // When the rating could unlock at the recent pace (roadmap D53).
  const estimate = useMemo(() => {
    if (unlocked) return null;
    const now = new Date();
    const e = unlockEstimateFor(resolved, pending, now);
    return e ? unlockEstimateLine(e, now) : null;
  }, [unlocked, resolved, pending, day]);
  // "Can't tell" answers, said beside the rating (roadmap D34).
  const skippedCount = usePredictionStore(
    (s) => s.resolved.filter((p) => p.status === 'skipped').length,
  );
  // Answers given the day they were logged, which aren't scored (D41).
  const sameDayCount = usePredictionStore((s) => sameDayAnswerCount(s.resolved));
  // Deleted after their answer or due day, on this phone (roadmap D45).
  const deletedCount = usePredictionStore((s) => s.deletedCount);
  // Due dates moved later on the eve or after (step 173).
  const postponedCount = usePredictionStore((s) => s.postponedCount);
  // Scored answers moved to another category (step 184).
  const refiledCount = usePredictionStore((s) => s.refiledCount);
  const isPlus = useEntitlementStore((s) => s.isPlus);
  // Time since the first answer, not the calendar months with one in them.
  const firstResolvedAt = useStatsStore((s) => s.trends.first_resolved_at);
  const monthsOnFile = monthsOnFileWords(firstResolvedAt, new Date());

  return (
    <ScrollView ref={scroll}>
      <CalibrationView
        userStat={userStat}
        calibration={calibration}
        categoryStats={categoryStats}
        nextBadges={nextBadges}
        pendingCount={pending.length}
        nextDue={nextDueLine(pending, new Date(), {
          first: (userStat?.total_resolved ?? 0) === 0,
        })}
        // How scoring works with the person's own lines on top, the ones the
        // rating's block left out (D76): from "What does this mean?" while
        // the rating calibrates, from the rating's own line once unlocked (D95).
        onExplain={() => router.push('/scoring?section=rating' as never)}
        // "How badges work": How scoring works at Badges, as from Today's
        // identity line (D94).
        onExplainBadges={() => router.push('/scoring?section=badges' as never)}
        // The predictions behind a range, in History (roadmap step 51).
        onSelectRange={(low) => router.push(`/history?range=${low}` as never)}
        ratingRange={ratingRange}
        brier={brier}
        brierBaseline={brierBaseline}
        brierEdge={brierEdge}
        perfect={perfect}
        skippedCount={skippedCount}
        answeredCount={resolved.length}
        sameDayCount={sameDayCount}
        deletedCount={deletedCount}
        postponedCount={postponedCount}
        refiledCount={refiledCount}
        categoryRanges={categoryRanges}
        furthestOff={furthestOff}
        weekChange={weekChange}
        categoryCounts={categoryCounts}
        unlockEstimate={estimate}
        overallCounts={overallCounts}
        focused={tabChosen}
        openEarly={openEarly}
        onEarlyOpened={earlyOpened}
      />
      {/* One way to the card and the week (owner's notes #9 and #10, his
          call 2026-11-25): "See your week" and "Share my card" opened the
          same sheet, whose second tab is the week. Above the Plus card, in
          every state. */}
      <View style={styles.share}>
        <Button
          label="Share"
          testID="stats-share"
          onPress={() => router.push('/share' as never)}
        />
      </View>
      {/* Free users get one Plus teaser, not a grey upsell per panel, and
          only once the rating is unlocked (owner's note #2: too much for a
          new user while it calibrates). */}
      {!isPlus && unlocked && (
        <PlusTeaser
          monthsOnFile={monthsOnFile}
          sample={sample}
          onUpgrade={() => router.push('/paywall?from=stats' as never)}
        />
      )}
      <CoachPanel
        upsell={false}
        onUpgrade={() => router.push('/paywall?from=stats_coach' as never)}
        onSignIn={() => router.push('/account' as never)}
      />
      {/* Its sections fold, closed on every visit (D94), as the record's. */}
      <TrendsPanel
        upsell={false}
        onUpgrade={() => router.push('/paywall?from=stats_trends' as never)}
        focused={tabChosen}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The foot block's spacing, now under the record (it was the page's last
  // block, under the Plus panels).
  share: { padding: 16, paddingTop: 0, paddingBottom: space.xxl },
});
