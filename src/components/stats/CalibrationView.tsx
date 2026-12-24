import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BucketDots, countsForm } from '@/components/stats/BucketDots';
import { brierLine } from '@/components/stats/brierLine';
import { badgeRowFolds, CategoryBadge } from '@/components/stats/CategoryBadge';
import { justOffBar } from '@/components/stats/chartDescription';
import { chartTakeaway, rangeLabel } from '@/components/stats/chartTakeaway';
import { expectedPhrase } from '@/components/stats/expectedPhrase';
import { lowRangeNote, TAP_RANGE_HINT } from '@/components/stats/coverageCopy';
import { RangeRows } from '@/components/stats/RangeRows';
import { LEAN_TEXT, LEAN_WORDS, rangeLean, rangeMarkColor, type RangeLean } from '@/components/stats/rangeLean';
import { furthestOffDetail, furthestOffLine } from '@/components/stats/patternCopy';
import { firstLookLine } from '@/components/stats/beforeScoreCopy';
import {
  chartNamesLean,
  perfectShortLine,
  ratingHeadline,
  ratingPointsLine,
  spreadThinLine,
  weekChangeShortLine,
} from '@/components/stats/ratingHeadline';
import { ScoreBar } from '@/components/stats/ScoreBar';
import { UnlockProgress } from '@/components/stats/UnlockProgress';
import { useStreakNow } from '@/components/stats/useStreakNow';
import { CountUp } from '@/components/ui/CountUp';
import { localCount } from '@/components/ui/count';
import { FoldBody } from '@/components/ui/FoldBody';
import { FoldChevron } from '@/components/ui/FoldChevron';
import { FoldToggle } from '@/components/ui/FoldToggle';
import { Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { holdRanges } from '@/components/ui/holdRanges';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, tabularNums, type } from '@/constants/theme';
import type { BrierEdge, CategoryMiss, WeekChange } from '@/store/statsStore';
import { categoryTitle, useCategoryStore } from '@/store/categoryStore';
import { useSettingsStore } from '@/store/settingsStore';
import {
  BRIER_MIN_N,
  MIN_N_OVERALL,
  type BucketStat,
  type CalibrationResult,
  type Category,
  type CategoryCounts,
  type CategoryStat,
  type NextBadgeTarget,
  type RatingRange,
  type UserStat,
  type PerfectReference,
} from '@/types';

interface CalibrationViewProps {
  userStat: UserStat | null;
  calibration: CalibrationResult;
  categoryStats: CategoryStat[];
  nextBadges: Partial<Record<Category, NextBadgeTarget | null>>;
  /** Open predictions, shown as "on their way" while the rating is provisional. */
  pendingCount?: number;
  /**
   * Opens "How scoring works" (roadmap step 29), where the person's own lines
   * sit on top: from "What does this mean?" under the progress while the
   * rating calibrates (D76), and from the line under the unlocked rating,
   * "On average you're about 14 points off.", with its chevron (D95).
   */
  onExplain?: () => void;
  /**
   * Opens How scoring works at Badges, as Today's identity line does: "How
   * badges work", under the badges' header, in place of the intro the sheet
   * opens with (D94).
   */
  onExplainBadges?: () => void;
  /** While calibrating, when the next one comes due (roadmap step 35). */
  nextDue?: string | null;
  /** Opens a confidence range's predictions in History (roadmap step 51). */
  onSelectRange?: (low: number) => void;
  /**
   * "Give or take 3" on the rating (roadmap D4): the bar's band, and spoken
   * with the rating. Its sentence is in How scoring works since D76.
   */
  ratingRange?: RatingRange | null;
  /** The Brier score, one quiet line once the rating is unlocked (roadmap D24). */
  brier?: number | null;
  /** What saying the base rate every time would score, the Brier line's yardstick (D35). */
  brierBaseline?: { rate: number; score: number } | null;
  /** Whether the Brier gap is more than luck (step 173). */
  brierEdge?: BrierEdge | null;
  /**
   * What perfect calibration would score on the same answers (D62). On the
   * page only as `perfectShortLine` since D76; in full in How scoring works.
   */
  perfect?: PerfectReference | null;
  /**
   * Answers marked "Can't tell", which the rating leaves out (roadmap D34):
   * said beside it, so a record with the misses parked as skips shows it.
   */
  skippedCount?: number;
  /**
   * Every answer given, Can't tell and same-day ones included, so the Can't
   * tell line shows from the first answer (step 173).
   */
  answeredCount?: number;
  /** Due dates moved later on the eve or after, on this phone (step 173). */
  postponedCount?: number;
  /**
   * Scored answers now filed in another category than they belong to: moved
   * after they were answered (step 184), or before, after the day they were
   * made, and answered elsewhere (review round 6).
   */
  refiledCount?: number;
  /**
   * Answers given the day they were logged, which aren't scored (roadmap
   * D41): said beside the rating, before it unlocks too, so a count that
   * didn't move after an answer is explained.
   */
  sameDayCount?: number;
  /**
   * Predictions deleted after their answer or due day (roadmap D45), which
   * this phone counts: said beside the rating so a quiet delete shows.
   */
  deletedCount?: number;
  /** Each category score's give-or-take (roadmap D35). */
  categoryRanges?: Partial<Record<Category, RatingRange>>;
  /** The category furthest from what was said (roadmap D37), or null. */
  furthestOff?: CategoryMiss | null;
  /**
   * The rating's change since last week (roadmap D37), or null: the news on
   * the page, the full sentence in How scoring works (D76).
   */
  weekChange?: WeekChange | null;
  /** Each category's plain counts, said before its score unlocks (roadmap D53). */
  categoryCounts?: Partial<Record<Category, CategoryCounts>>;
  /** When the rating could unlock at the recent pace (roadmap D53), or null. */
  unlockEstimate?: string | null;
  /** Plain counts over every category, for the first look at 10 (D62). */
  overallCounts?: CategoryCounts | null;
  /**
   * Whether Insights is the tab chosen in the tab bar (the route reads it from
   * the tab navigator). The tab stays mounted, so "See what’s here so far"
   * closes when another tab is chosen, and is closed on every visit (D85). A
   * sheet over Insights isn't a visit elsewhere: it stays true under one, and
   * the fold stays as it was. True when left out.
   */
  focused?: boolean;
  /**
   * Open "See what’s here so far" now (1.3.0 B1): Today's own line was
   * tapped, the same deliberate tap made one screen earlier (D85 holds: the
   * fold still closes when another tab is chosen). Acted on once Insights is
   * the tab chosen, then `onEarlyOpened` says it's done, so the caller drops
   * the request and the next visit opens closed.
   */
  openEarly?: boolean;
  onEarlyOpened?: () => void;
}

/**
 * Calibration visualization. The hero is the chart, a row a range (what was
 * said against what happened, D96); below it each non-empty bucket gets a row
 * with the exact stated/actual numbers and the sample size it is built from.
 *
 * While the rating calibrates, only the summary shows; the chart and the
 * badges wait behind one line, and from the first scored answer behind a
 * fold, "See what’s here so far" (owner's note #2).
 *
 * Once it unlocks, the chart sits straight under the rating (D95, owner's
 * note #76): the rating's own line is the way to How scoring works, and the
 * count and "More about your record" close the record, after the badges.
 */
export function CalibrationView({
  userStat,
  calibration,
  categoryStats,
  nextBadges,
  pendingCount = 0,
  onExplain,
  onExplainBadges,
  nextDue = null,
  onSelectRange,
  ratingRange = null,
  brier = null,
  brierBaseline = null,
  brierEdge = null,
  perfect = null,
  skippedCount = 0,
  answeredCount = 0,
  postponedCount = 0,
  refiledCount = 0,
  sameDayCount = 0,
  deletedCount = 0,
  categoryRanges = {},
  furthestOff = null,
  weekChange = null,
  categoryCounts = {},
  unlockEstimate = null,
  overallCounts = null,
  focused = true,
  openEarly = false,
  onEarlyOpened,
}: CalibrationViewProps) {
  // Re-render on a rename (roadmap D39): "Furthest off" kept the old name
  // until something else redrew Insights (blind playtest 2026-11-12d, run 2).
  useCategoryStore((s) => s.defs);
  // The streak beside the count only while it's shown (step 173), and as it
  // stands now, as Today reads it: the stored one waits for a write, so it
  // outlived a streak that had ended (record audit, 2026-11-18).
  const streakShown = useSettingsStore((s) => s.streakShown);
  const streak = useStreakNow().streak;
  const headline = ratingHeadline(userStat);
  const [showTable, setShowTable] = useState(false);
  const [showFine, setShowFine] = useState(false);
  // One drawing for every range in the counts list, the same on every phone
  // (D98); the list's width only sizes it.
  const [countsWidth, setCountsWidth] = useState(0);
  const countsDrawing = countsForm(calibration.buckets.map((b) => b.total_resolved));
  // What would have matched, behind a tap on the furthest-off line (D76).
  const [showFurthest, setShowFurthest] = useState(false);
  // While the rating calibrates, the chart and the badges wait behind one
  // line and a fold (owner's note #2: Insights was too much for a new user).
  // Not stored, and closed on every visit (D85): the tab stays mounted, so it
  // closes when another tab is chosen, before the next visit can show it open.
  const [showEarly, setShowEarly] = useState(false);
  useEffect(() => {
    if (!focused) setShowEarly(false);
  }, [focused]);
  const calibrating = !headline || headline.provisional;
  // The fold only once there's a dot to show, and only once stats are read.
  const canPeek = !!userStat && calibration.buckets.length > 0;
  // Opened from Today's own line (1.3.0 B1): once Insights is the tab chosen,
  // and the request is dropped either way, so it can't open a later visit.
  const earlyDone = useRef(onEarlyOpened);
  earlyDone.current = onEarlyOpened;
  useEffect(() => {
    if (!openEarly || !focused) return;
    if (canPeek) setShowEarly(true);
    earlyDone.current?.();
  }, [openEarly, focused, canPeek]);
  // The lines under the rating that only some people want (D62), in their
  // old order: the Brier line (secondary and quiet, D24; from BRIER_MIN_N,
  // D62), then what the record leaves out or counted.
  const finePrint: { id: string; text: string }[] = [];
  if (
    userStat &&
    headline &&
    !headline.provisional &&
    brier !== null &&
    brierBaseline !== null &&
    userStat.total_resolved >= BRIER_MIN_N
  ) {
    finePrint.push({
      id: 'stats-brier',
      text: brierLine(
        brier,
        brierBaseline,
        brierEdge ? { edge: brierEdge, scored: userStat.total_resolved } : null,
      ),
    });
  }
  // At zero too (roadmap D57), from the first answer (step 173).
  if (answeredCount > 0) finePrint.push({ id: 'stats-skipped', text: skippedLine(skippedCount) });
  if (sameDayCount > 0) finePrint.push({ id: 'stats-same-day', text: sameDayLine(sameDayCount) });
  if (deletedCount > 0) finePrint.push({ id: 'stats-deleted', text: deletedLine(deletedCount) });
  if (postponedCount > 0) {
    finePrint.push({ id: 'stats-postponed', text: postponedLine(postponedCount) });
  }
  if (refiledCount > 0) finePrint.push({ id: 'stats-refiled', text: refiledLine(refiledCount) });
  // Every badge pill in the list as wide as the widest, so the rows wrap
  // their pill under the words all together or not at all (playtest
  // 2026-11-08b, finding 18: at 320 some kept it on the right, others
  // dropped it under, by the length of the tier's name).
  // Learned afresh at each text size: the box reported includes the width
  // already set, so a smaller size would otherwise keep the larger one
  // (review, 2026-11-08).
  const { fontScale } = useWindowDimensions();
  const [pill, setPill] = useState({ scale: fontScale, width: 0 });
  const pillWidth = pill.scale === fontScale ? pill.width : 0;
  const notePill = useCallback(
    (w: number) =>
      setPill((prev) =>
        prev.scale !== fontScale
          ? { scale: fontScale, width: Math.ceil(w) }
          : w > prev.width + 0.5
            ? { scale: fontScale, width: Math.ceil(w) }
            : prev,
      ),
    [fontScale],
  );
  const takeaway = chartTakeaway(calibration.buckets, headline?.provisional ?? true);
  const uncovered = lowRangeNote(calibration.buckets);
  // The furthest-off category's badge and score, as its row prints them.
  const furthestStat = furthestOff
    ? categoryStats.find((c) => c.category === furthestOff.category)
    : undefined;
  const furthestBadge =
    furthestStat && furthestStat.badge_level !== 'guesser' && !furthestStat.score_is_provisional
    ? {
        level: furthestStat.badge_level,
        score: Math.round(furthestStat.calibration_score),
        giveOrTake: categoryRanges?.[furthestStat.category]?.giveOrTake ?? 0,
      }
    : null;
  // The give-or-take: the bar's band, and spoken with the rating (D76).
  const giveOrTake = ratingRange && ratingRange.giveOrTake > 0 ? ratingRange.giveOrTake : 0;
  // Of the perfect-calibration line, only "can't be told apart" stays on the
  // page, shortened (D76); its other endings are in How scoring works.
  const perfectShort =
    userStat && headline && !headline.provisional && perfect
      ? perfectShortLine(
          headline.rating,
          perfect,
          userStat.total_resolved,
          chartNamesLean(takeaway.lean),
        )
      : null;
  // The one way to the explanation while the rating calibrates, under the
  // progress (D76; it was "How is this scored?" under the fine print). Once
  // it unlocks, the rating's own line is the way there (D95).
  const explain = onExplain ? (
    <Pressable
      onPress={onExplain}
      accessibilityRole="button"
      accessibilityHint="Opens How scoring works"
      hitSlop={LINK_SLOP}
      style={[styles.explain, finePrint.length > 0 && styles.explainOverFold]}
      testID="stats-explain"
    >
      <Text style={styles.linkText}>What does this mean?</Text>
      {/* A row that opens a sheet shows it (owner, 2026-11-23): it read as
          the fold heading below it. */}
      <Icon sf="chevron.right" fallback="chevron-forward" size={14} color={colors.textSecondary} />
    </Pressable>
  ) : null;
  // The fine print, folded under one line (D62; blind playtest 2026-11-13c,
  // finding 11: the lines under the rating read as a wall). One tap shows
  // them all, and each is the line it was. In the summary while the rating
  // calibrates; at the record's end once it unlocks (D95).
  const fineFold =
    finePrint.length > 0 ? (
      <>
        {/* One name and its undo (blind playtest 2026-11-13e: "fine print"
            read as something hidden). */}
        <FoldToggle
          label="More about your record"
          openLabel="Show less"
          expanded={showFine}
          onPress={() => setShowFine((v) => !v)}
          style={styles.foldGap}
          testID="stats-fine-toggle"
        />
        <FoldBody expanded={showFine}>
          {finePrint.map((line) => (
            <Text key={line.id} style={styles.subtle} testID={line.id}>
              {line.text}
            </Text>
          ))}
        </FoldBody>
      </>
    ) : null;
  // A row past its score's gate folds its next-badge line; one that doesn't
  // (before the gate, or at the top badge) keeps the chevron's room only when
  // another row has a chevron. One rule for both (`badgeRowFolds`).
  const anyRowFolds = categoryStats.some((c) => badgeRowFolds(c, nextBadges[c.category] ?? null));
  const spread = userStat
    ? spreadThinLine(
        userStat.total_resolved,
        categoryStats.map((c) => c.predictions_resolved),
        FIRST_BADGE_AT,
      )
    : null;

  return (
    <View style={styles.wrap}>
      {userStat && headline ? (
        <View style={styles.summary}>
          {headline.provisional ? (
            // Never a countdown in the hero slot: "12" reads as a score of 12.
            <UnlockProgress
              testID="rating-provisional"
              resolved={userStat.total_resolved}
              pending={pendingCount}
              total={MIN_N_OVERALL}
              nextDue={nextDue}
              estimate={unlockEstimate}
              firstLook={firstLookLine(overallCounts)}
            />
          ) : (
            <>
              {/* Number and label as one stop (roadmap step 43), with the
                  give-or-take the bar draws (D76: its sentence left the page,
                  and the bar is hidden from VoiceOver). */}
              <View
                style={styles.ratingGroup}
                accessible
                accessibilityRole="text"
                accessibilityLabel={`Your rating, ${headline.rating} out of 100${
                  giveOrTake > 0 ? `, give or take ${giveOrTake}` : ''
                }.`}
                testID="stats-rating-group"
              >
                <CountUp value={headline.rating} style={styles.rating} testID="rating-value" />
                <Text style={styles.ratingLabel}>your rating</Text>
              </View>
              {/* No 70 / 85 / 90 marks, as on Today (record audit 2026-11-23):
                  unlabelled, they read as tiers for the overall rating. */}
              <ScoreBar score={headline.rating} range={ratingRange} testID="stats-score-bar" />
              {/* One short line, and the way to the rest (D76, the owner:
                  "Much of the score calculation based explanations do not
                  need to be on the main page next to the score"). The full
                  points line, the perfect-calibration line, the give-or-take
                  and since last week in full sit on top of How scoring works.
                  Since D95 (owner's note #76: as little word clutter as
                  possible between the number and the chart) the line itself
                  opens it, with a chevron, in place of "What does this
                  mean?" under it. Groups 12 apart and 4 within (D68). */}
              {onExplain ? (
                // Sized by its words and chevron (`alignSelf: 'flex-start'`,
                // no flex basis); the words shrink and wrap first, so large
                // text keeps the chevron on the row. Its slop's 8 above and
                // below reach only the bar's gap and the quiet lines under
                // it, none of them a button.
                <Pressable
                  onPress={onExplain}
                  accessibilityRole="button"
                  accessibilityHint="Opens How scoring works"
                  hitSlop={LINK_SLOP}
                  style={[styles.explain, styles.leadLink]}
                  testID="stats-explain"
                >
                  <Text style={styles.leadWords} testID="stats-rating-meaning">
                    {ratingPointsLine(headline.rating)}
                  </Text>
                  <Icon sf="chevron.right" fallback="chevron-forward" size={14} color={colors.textSecondary} />
                </Pressable>
              ) : (
                <Text style={styles.lead} testID="stats-rating-meaning">
                  {ratingPointsLine(headline.rating)}
                </Text>
              )}
              {/* Only where the full line says "can't be told apart". */}
              {perfectShort && (
                <Text style={styles.subtle} testID="stats-perfect">
                  {perfectShort}
                </Text>
              )}
              {/* The news (roadmap D37): nothing free showed change over time.
                  Within the give-or-take it is "About the same" (record audit
                  2026-11-23). */}
              {weekChange && (
                <Text style={[styles.subtle, styles.groupStart]} testID="stats-week-change">
                  {weekChangeShortLine(weekChange, giveOrTake)}
                </Text>
              )}
            </>
          )}
          {/* While calibrating, the link sits under the progress (D76), and
              the fine print under it; the progress bar already counts
              resolutions, so no count line. */}
          {headline.provisional && (
            <>
              {explain}
              {fineFold}
            </>
          )}
        </View>
      ) : null}

      {/* While the rating calibrates (owner's note #2), the chart and the
          badges wait: one line says when they come, and from the first
          scored answer a fold opens what's there so far. With no stats read
          yet (a new install before its first write), the line alone. */}
      {calibrating && (
        <>
          <Text style={styles.later} testID="insights-later">
            Your chart and badges show up here once your rating unlocks.
          </Text>
          {canPeek && (
            // Its own undo, not "Show less": open under an open "More about
            // your record", two "Show less" sat one above the other (the
            // review of 1.2.0).
            <FoldToggle
              label="See what’s here so far"
              openLabel="Hide what’s here so far"
              expanded={showEarly}
              onPress={() => setShowEarly((v) => !v)}
              style={[styles.foldGap, showEarly && styles.earlyOpen]}
              testID="insights-early-toggle"
            />
          )}
        </>
      )}

      {/* A fold's body while the rating calibrates, so it opens as every other
          fold does (D97); unlocked, the page's own column, as it was. */}
      <FoldBody folds={calibrating} expanded={canPeek && showEarly}>
        <>
          {/* Title = takeaway, subtitle = natural frequencies (DESIGN_SYSTEM
              §7.2). The chart straight under its title, and the subtitle
              under the chart (D95, owner's note #76), in both states. */}
          <Text accessibilityRole="header" style={styles.chartTitle} testID="chart-takeaway">
            {holdRanges(takeaway.title)}
          </Text>

          {/* A row a range (D96), drawn even when empty: five dashed rows
              show what's coming. Its key folds under it (D94). No row says a
              lean while the title holds it back. */}
          <RangeRows
            buckets={calibration.buckets}
            onSelectRange={onSelectRange}
            leanWords={!calibrating}
          />
          {/* Never both: an empty chart has no subtitle. */}
          {calibration.buckets.length === 0 && (
            <Text style={styles.empty}>Answer a prediction and your first dot lands here.</Text>
          )}
          {takeaway.subtitle && (
            <Text style={styles.chartSubtitle} testID="chart-subtitle">
              {holdRanges(takeaway.subtitle)}
            </Text>
          )}

          {/* The range chips' two lines, now the rows show each range and
              its count (D96). */}
          {onSelectRange && calibration.buckets.length > 0 && (
            <Text style={styles.chartNote} testID="coverage-tap-hint">
              {TAP_RANGE_HINT}
            </Text>
          )}
          {uncovered && (
            <Text style={styles.chartNote} testID="coverage-note">
              {uncovered}
            </Text>
          )}

          {calibration.buckets.length > 0 && (
            <>
              <FoldToggle
                label="Show the counts"
                openLabel="Hide the counts"
                expanded={showTable}
                onPress={() => setShowTable((v) => !v)}
                style={styles.foldGap}
                testID="chart-table-toggle"
              />
              {/* The list's width, once for every range, and out here so it is
                  known before the fold is first opened: no height of its own. */}
              <View
                onLayout={(e) => setCountsWidth(e.nativeEvent.layout.width)}
                testID="counts-measure"
              />
              <FoldBody expanded={showTable}>
                {calibration.buckets.map((b) => {
                  // The title's rule, as the rows': before the unlock the mark
                  // keeps its colour and nothing names or colours a lean.
                  const lean = calibrating ? null : rangeLean(b);
                  return (
                    <View key={b.low} style={styles.bucket} testID={`bucket-${b.low}`}>
                      {/* One stop for VoiceOver: its three pieces were three. */}
                      <View
                        style={styles.bucketRow}
                        accessible
                        accessibilityRole="text"
                        accessibilityLabel={spokenHeader(b, lean)}
                        testID={`bucket-${b.low}-header`}
                      >
                        <View style={styles.bucketName}>
                          <View style={styles.bucketRange}>
                            <View
                              aria-hidden
                              style={[styles.bucketMark, { backgroundColor: rangeMarkColor(b) }]}
                              testID={`bucket-${b.low}-mark`}
                            />
                            <Text style={styles.bucketLabel} testID={`bucket-${b.low}-label`}>
                              {rangeLabel(b)}
                            </Text>
                          </View>
                          {lean && (
                            <Text
                              style={[styles.bucketLean, { color: LEAN_TEXT[lean] }]}
                              testID={`bucket-${b.low}-lean`}
                            >
                              {LEAN_WORDS[lean]}
                            </Text>
                          )}
                        </View>
                        <Text style={styles.bucketCount} testID={`bucket-${b.low}-n`}>
                          n={localCount(b.total_resolved)}
                        </Text>
                      </View>
                      {/* A line of its own: beside the lean's words it ran to
                          four lines at 320 pt. The grey capsule's range closes
                          it, in numbers (roadmap D4). */}
                      <Text style={styles.bucketDetail} testID={`bucket-${b.low}-detail`}>
                        {holdRanges(bucketDetail(b, lean))}
                      </Text>
                      <BucketDots
                        total={b.total_resolved}
                        happened={b.resolved_yes}
                        expected={b.expected_yes}
                        lean={lean}
                        form={countsDrawing}
                        width={countsWidth}
                        testID={`bucket-${b.low}-dots`}
                      />
                      <Text style={styles.bucketExpected} testID={`bucket-${b.low}-expected`}>
                        {/* One phrasing for an expected count, the chart title's (D57). */}
                        {localCount(b.resolved_yes)} of {localCount(b.total_resolved)} happened; your numbers expected{' '}
                        {expectedPhrase(b.expected_yes)}.
                      </Text>
                    </View>
                  );
                })}
              </FoldBody>
            </>
          )}

          <View style={styles.sectionGap}>
            <SectionHeader title="Category badges" />
          </View>
          {/* What the medals are (D80: the tier names were confusing at
              first) is the first line of How scoring works → Badges, one tap
              away, as from Today's identity line (D94: the intro here was
              more text than the tab needed). A link row, as "What does this
              mean?" is. */}
          {/* Its own room below (`badgesExplain`): the row under it is a
              button too (Furthest off, or a badge row that folds), and on iOS
              the later sibling takes a touch where two targets overlap. */}
          {onExplainBadges && (
            <Pressable
              onPress={onExplainBadges}
              accessibilityRole="button"
              accessibilityHint="Opens How scoring works"
              hitSlop={LINK_SLOP}
              style={[styles.explain, styles.badgesExplain]}
              testID="badges-explain"
            >
              <Text style={styles.linkText}>How badges work</Text>
              <Icon sf="chevron.right" fallback="chevron-forward" size={14} color={colors.textSecondary} />
            </Pressable>
          )}
          {/* The area furthest off, said plainly (roadmap D37): a power user found
              her finance pattern only through History's filters. What would have
              matched, and how it fits the badge, unfold under it in place (D76),
              as "More about your record" does. */}
          {furthestOff && (
            <>
              <Pressable
                onPress={() => setShowFurthest((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showFurthest }}
                aria-expanded={showFurthest}
                // The visible first line in both states (web accessibility
                // snapshot, 2026-11-23); the expanded state says it is open, and
                // the detail under it is read on its own, not twice (code review
                // 2026-11-23).
                accessibilityLabel={furthestOffLine(furthestOff, categoryTitle(furthestOff.category))}
                style={styles.patternRow}
                testID="stats-furthest-off-toggle"
              >
                <Text style={styles.pattern} testID="stats-furthest-off">
                  {/* Its range held whole at 320 pt (DESIGN_SYSTEM §7.9). */}
                  {holdRanges(furthestOffLine(furthestOff, categoryTitle(furthestOff.category)))}
                </Text>
                {/* The app's fold chevron, as on every other fold. */}
                <FoldChevron expanded={showFurthest} testID="stats-furthest-off-chevron" />
              </Pressable>
              <FoldBody expanded={showFurthest}>
                <Text style={styles.patternDetail} testID="stats-furthest-off-detail">
                  {holdRanges(furthestOffDetail(furthestOff, furthestBadge))}
                </Text>
              </FoldBody>
            </>
          )}
          {/* When a first badge can come (roadmap D36) is the intro's second
              sentence, "Bronze comes with 20 scored answers", in How badges
              work: "Each category earns its first badge at 20 scored answers."
              here said it twice (the review of 1.2.0). */}
          {/* Spread thin: why no badge yet (step 173). */}
          {spread !== null && (
            <Text style={styles.empty} testID="badges-spread">
              {spread}
            </Text>
          )}
          {categoryStats.length === 0 ? null : (
            categoryStats.map((c) => (
              <CategoryBadge
                key={c.category}
                stat={c}
                next={nextBadges[c.category] ?? null}
                giveOrTake={categoryRanges[c.category]?.giveOrTake ?? 0}
                pillMinWidth={pillWidth}
                onPillWidth={notePill}
                counts={categoryCounts[c.category] ?? null}
                focused={focused}
                chevronSlot={anyRowFolds}
              />
            ))
          )}
        </>
      </FoldBody>

      {/* The count and "More about your record" close the record once the
          rating unlocks (D95, owner's note #76: the chart under the number,
          with as few words between them as can be), in their own group after
          the badges. The fold after the count, so it doesn't read as the
          count's heading. Its slop reaches neither the last badge row (the
          count and 20 above it) nor Share (the page's 16 below). */}
      {userStat && headline && !headline.provisional && (
        <>
          <Text style={[styles.subtle, styles.recordEnd]}>
            {localCount(userStat.total_resolved)} scored
            {streak > 0 && streakShown ? `, ${localCount(streak)}-day streak` : ''}
          </Text>
          {fineFold}
        </>
      )}
    </View>
  );
}

/**
 * How far a link row's touch reaches past its box (`hitSlop`), above and
 * below: with `explain`'s least height, a 44 pt target at every text size.
 */
const LINK_SLOP = space.sm;

// Every text style but the hero numeral's carries `lastLineSlack`: down this
// long page, iOS could leave a paragraph's last line undrawn (How scoring
// works, 1.3.0). The numeral is one line at the page's top.
const styles = StyleSheet.create({
  wrap: { padding: 16 },
  // The furthest-off line is the whole row, with its chevron (D76); 44pt at
  // least, though it is two lines or more at every size.
  patternRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.sm,
    marginBottom: space.sm,
    minHeight: 44,
  },
  pattern: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary, flex: 1 },
  patternDetail: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary, marginBottom: space.sm },
  // Left-aligned with the chart and the rows below it (roadmap D33).
  summary: { alignItems: 'stretch', marginBottom: space.xxxl },
  // The hero numeral is always ink; colour belongs to direction, not to
  // good/bad (DESIGN_SYSTEM §2.4). Readout size: the chart is this screen's hero.
  rating: { ...type.readout, ...tabularNums, color: colors.textPrimary },
  ratingLabel: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary, flexShrink: 1 },
  ratingGroup: { alignItems: 'baseline', flexDirection: 'row', gap: space.md },
  subtle: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.xs },
  // What the number means leads the lines under the rating (D68): a step up
  // and in ink. Scales freely with Dynamic Type, as `subtle` and the chart's
  // subtitle (also `subhead`) do.
  lead: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary, marginTop: space.md },
  // The lead as the way to How scoring works (D95): `explain`'s row, at the
  // lead's own 12 below the bar: 8 of margin and the row's own 4 of padding.
  leadLink: { marginTop: space.sm },
  // The lead's words in that row: shrink before the chevron does, so large
  // text wraps them and keeps the chevron on the row (no `flex`: a basis of
  // 0 squashed text on the iPhone, app-profile §18).
  leadWords: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary, flexShrink: 1 },
  // The first line of a group under the rating (D68): within a group 4, between 12.
  groupStart: { marginTop: space.md },
  sectionGap: { marginTop: space.xl },
  // The count, first of the record's last group (D95): set off from the last
  // badge row above it as a section is.
  recordEnd: { marginTop: space.xl },
  // A fold's place under the line before it (FoldToggle holds its look).
  foldGap: { marginTop: space.md },
  // Apart from the chart's key above it, which it otherwise read as a line of.
  empty: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary, marginTop: space.md },
  // The calibrating line (owner's note #2): `empty`'s words, set under the
  // summary, whose own margin already parts them.
  later: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary },
  // Open, the fold keeps the summary's gap before the chart's title.
  earlyOpen: { marginBottom: space.xxxl },
  chartTitle: { ...type.title3, ...lastLineSlack, color: colors.textPrimary, marginBottom: space.xs },
  // Under the chart since D95, spaced as `empty` is: 12 below the chart's
  // key toggle.
  chartSubtitle: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary, marginTop: space.md },
  // The lines under the subtitle, quieter than it: 8 apart, and 12 before the
  // counts' fold (`foldGap`).
  chartNote: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.sm },
  // 28 pt at the default text size (a 20 pt line and 4 above and below), and
  // never less below it: 44 with the slop. Sized by its words and chevron
  // (`alignSelf: 'flex-start'`, no flex basis).
  explain: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: space.xs,
    marginTop: space.sm,
    minHeight: 44 - 2 * LINK_SLOP,
    paddingVertical: space.xs,
  },
  // "What does this mean?" over "More about your record": with the fold's own
  // 12, the 16 their two slops need. They overlapped by 4, and on iOS the
  // later one takes the touch there (playtest of D94).
  explainOverFold: { marginBottom: space.xs },
  // "How badges work": the slop's own 8 below it, so its 44 pt target ends
  // where the button under it starts instead of reaching into it (above, the
  // header's 8 and its own 8 leave the slop 8 clear of the header).
  badgesExplain: { marginBottom: space.sm },
  // A link that opens a sheet: ink, regular weight beside its chevron, so it
  // isn't the fold heading's bold. Both shrink before their chevron does, so
  // large text wraps the words and keeps the chevron on the row.
  linkText: { ...type.subhead, ...lastLineSlack, color: colors.actionText, flexShrink: 1 },
  bucket: {
    borderBottomColor: colors.hairline,
    borderBottomWidth: 1,
    gap: space.xs,
    paddingVertical: space.sm,
  },
  // On one baseline, as `ratingGroup` is: the count stays on the range's line
  // when large text drops the lean's words under it.
  bucketRow: { alignItems: 'baseline', flexDirection: 'row', gap: space.sm },
  // Takes the row's free room, so the count sits at its right edge; large text
  // drops the lean's words under the range, whole.
  bucketName: {
    alignItems: 'baseline',
    columnGap: space.sm,
    flexDirection: 'row',
    flexGrow: 1,
    flexShrink: 1,
    flexWrap: 'wrap',
  },
  bucketRange: { alignItems: 'center', flexDirection: 'row', gap: space.xs },
  bucketExpected: { ...type.caption, ...lastLineSlack, fontWeight: '400', color: colors.textSecondary },
  bucketLabel: {
    ...type.footnote,
    ...lastLineSlack,
    // The row's baseline is the range's words, not the mark centred on them.
    alignSelf: 'baseline',
    color: colors.textPrimary,
    fontWeight: '500',
  },
  bucketMark: { borderRadius: 4, height: 8, width: 8 },
  bucketLean: { ...type.caption, ...lastLineSlack, fontWeight: '600' },
  bucketDetail: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
  bucketCount: {
    ...type.caption,
    ...tabularNums,
    ...lastLineSlack,
    color: colors.textTertiary,
  },
});

/** "80–100%, too sure, 61 answers": a range's header in the counts list, spoken as one. */
function spokenHeader(b: BucketStat, lean: RangeLean | null): string {
  const answers = `${localCount(b.total_resolved)} ${b.total_resolved === 1 ? 'answer' : 'answers'}`;
  return [rangeLabel(b), lean && LEAN_WORDS[lean], answers].filter(Boolean).join(', ');
}

/**
 * "said 87%, happened 66%, chance 82–92%". Where the range leans and its whole
 * percents tie with the chance range's edge, the chart's spoken sentence
 * closes it ("13% is just below that range."): "too sure" stood over "happened
 * 13%, chance 13–23%".
 */
function bucketDetail(b: BucketStat, lean: RangeLean | null): string {
  const chance = `${Math.round(b.chance_low * 100)}–${Math.round(b.chance_high * 100)}%`;
  const figures = `said ${Math.round(b.stated_confidence_mean)}%, happened ${Math.round(b.actual_rate * 100)}%, chance ${chance}`;
  const tied = lean && justOffBar(b);
  return tied ? `${figures}. ${tied}` : figures;
}

/**
 * "2 answers were Can't tell, so they aren't scored." (roadmap D34), and
 * "No answers were Can't tell." at zero (D57).
 * The rating counts Yes and No only, so a habit of parking misses as skips
 * would flatter it unseen; said beside it, it can't.
 */
export function skippedLine(skipped: number): string {
  // No "of N": skips plus scored answers left out same-day ones, a total
  // that matched no screen (record audit, 2026-11-09).
  // Present tense: a Can't tell can still be answered for a week
  // (SKIP_ANSWER_DAYS), so the count can still go down (record audit
  // 2026-11-12).
  if (skipped === 0) return 'No answers are Can’t tell.';
  return skipped === 1
    ? '1 answer is Can’t tell, so it isn’t scored.'
    : `${skipped} answers are Can’t tell, so they aren’t scored.`;
}

/**
 * "2 predictions were deleted after they were answered, after the day they
 * were logged, or once they were due." (roadmap D45). A miss could be deleted
 * within a day of its answer, or an open call once its outcome was in sight,
 * and nothing showed it. Each case the store counts (`deletionCounts`): a
 * scored answer (inside its 24-hour window); an open one on any day after the
 * day it was logged (owner decision 2026-11-19, review round 7; from the eve
 * of its due day until then, D61), a rewording since changing nothing; or an
 * open one already due, even on the day it was logged (a time-zone change, a
 * synced row). A Can't tell is counted as an open one is (owner's list item
 * 20, 2026-11-19), and the words hold for it unchanged: counted only after
 * the day it was logged or once due. Tombstones don't sync, so the count is
 * this phone's, and the line says so.
 */
export function deletedLine(count: number): string {
  return count === 1
    ? '1 prediction was deleted after it was answered, after the day it was logged, or once it was due. Only this phone keeps this count.'
    : `${count} predictions were deleted after they were answered, after the day they were logged, or once they were due. Only this phone keeps this count.`;
}

/**
 * "1 prediction had its due date moved later, its words changed, or its
 * category changed, within a day of its due day." (step 173, aggregate B1;
 * rewording added by D62, a category change by D69 (e)). A known miss could
 * be moved past its due day, rewritten on its eve or moved out of its
 * category, and answered later; counted as a late delete is (D45), once per
 * prediction, on this phone only.
 */
export function postponedLine(count: number): string {
  return count === 1
    ? '1 prediction had its due date moved later, its words changed, or its category changed, within a day of its due day. Only this phone keeps this count.'
    : `${count} predictions had their due dates moved later, their words changed, or their categories changed, within a day of their due day. Only this phone keeps this count.`;
}

/**
 * "1 scored answer was moved to another category, before or after it was
 * answered." (step 184, D65; before it was answered since review round 6). A
 * category's score follows where an answer is filed, so a miss moved out
 * leaves it; counted as a late delete and a late move are, on this phone
 * only. Counted after the answer, or before it (after the day it was made,
 * then answered in another category than the one it had at that first move).
 * One moved back isn't counted. Every case counted is a move to another
 * category, so the line names the move, not where the prediction started: a
 * category fixed on the day it was made isn't remembered, so "the one it
 * started in" could be the very category it ends up in.
 */
export function refiledLine(count: number): string {
  return count === 1
    ? '1 scored answer was moved to another category, before or after it was answered. Only this phone keeps this count.'
    : `${count} scored answers were moved to another category, before or after they were answered. Only this phone keeps this count.`;
}

/**
 * "3 answers came the day they were logged, so they aren't scored." (roadmap
 * D41). Logging a sure thing and answering it at once bought a badge in
 * minutes; said beside the rating, the rule is never a surprise.
 */
export function sameDayLine(count: number): string {
  return count === 1
    ? '1 answer came the day it was logged, so it isn’t scored.'
    : `${count} answers came the day they were logged, so they aren’t scored.`;
}

/** Bronze's count (CLAUDE.md badge table): where a category's first badge comes. */
const FIRST_BADGE_AT = 20;
