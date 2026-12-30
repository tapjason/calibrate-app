import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { useCsvExport } from '@/components/settings/useCsvExport';
import { percentOf } from '@/components/stats/percentOf';
import { trendRowRead } from '@/components/stats/trendsCopy';
import { monthsOnFileWords } from '@/components/stats/wholeMonthsSince';
import { Button } from '@/components/ui/Button';
import { FoldBody } from '@/components/ui/FoldBody';
import { FOLD_HIT_SLOP, FoldToggle } from '@/components/ui/FoldToggle';
import { holdRanges } from '@/components/ui/holdRanges';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, type } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { useStatsStore } from '@/store/statsStore';
import type {
  CategoryTrend,
  CorrectionRow,
  Horizon,
  HorizonStat,
  PeriodStat,
  TrendSummary,
} from '@/engine/trends';
import { MIN_N_BAND, MIN_N_OVERALL } from '@/types';
import { categoryLabel, categoryTitle, useCategoryStore } from '@/store/categoryStore';

/**
 * Advanced analytics (Plus) — the sticky, non-AI half of the subscription.
 *
 * GROWTH §5.3: AI converts but churns faster, so Plus needs something that
 * keeps paying off after the novelty. This is that: the long view of a
 * calibration record, which is worth more the longer someone has been logging.
 *
 * Free users see the section with its numbers withheld, not a hidden feature.
 * A locked door you can see is an upsell; one you can't is just an absence.
 * Except under the under-13 rule (roadmap D70), where Plus isn't offered: no
 * upsell then. A Plus mirror already on the phone keeps its Trends.
 *
 * Each section is a fold, closed on every visit (D94: the owner found
 * Insights far too much text); the calibrating line, the empty state and the
 * export stay in view.
 */
export function TrendsPanel({
  onUpgrade,
  upsell = true,
  focused = true,
}: {
  onUpgrade?: () => void;
  /** False when the screen shows one shared Plus teaser instead. */
  upsell?: boolean;
  /**
   * Whether Insights is the tab chosen. The tab stays mounted, so an open
   * section closes when another tab is chosen (D94, as D85's fold). True
   * when left out.
   */
  focused?: boolean;
} = {}) {
  useCategoryStore((s) => s.defs); // re-render on a rename (roadmap D39)
  const isPlus = useEntitlementStore((s) => s.isPlus);
  const localOnly = useAgeStore((s) => s.localOnly);
  const trends = useStatsStore((s) => s.trends);
  // A category's give-or-take is the one Insights shows beside its score.
  const categoryRanges = useStatsStore((s) => s.categoryRanges);
  // While the rating calibrates, no score here either (R2, record audit of
  // 1.2.0): with every answer in one month, that month's score was the
  // provisional rating. Insights' own rule: no stat yet reads as calibrating.
  const unlocked = useStatsStore((s) => !!s.userStat && !s.userStat.rating_is_provisional);
  // Free since D31: the same export as You's row, offered here too.
  const { exporting, message, run: onExport } = useCsvExport();

  const hasHistory = trends.periods.length > 0;
  // Time since the first answer; under a month, no number (wholeMonthsSince).
  const months = monthsOnFileWords(trends.first_resolved_at, new Date());

  if (!isPlus && (!upsell || localOnly)) return null;

  if (!isPlus) {
    return (
      <View style={styles.wrap} testID="trends-upsell">
        <Text accessibilityRole="header" style={styles.heading}>Trends</Text>
        {/* Not drawn on Insights today (it passes upsell={false} and shows
            the one Plus card), but this is the panel's default, so it says
            what a trial can see, as the paywall does (A3, 2026-12-10). */}
        <Text style={styles.muted}>
          {months
            ? `Plus shows your answers month by month — ${months} on file — each scored once it holds ${MIN_N_OVERALL}, and drills into each category.`
            : `Plus shows your answers month by month, each scored once it holds ${MIN_N_OVERALL}, and drills into each category.`}
        </Text>
        {onUpgrade && (
          <Button
            label="See Plus"
            variant="secondary"
            testID="trends-upsell-cta"
            onPress={onUpgrade}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.wrap} testID="trends-panel">
      <Text accessibilityRole="header" style={styles.heading}>Trends</Text>

      {!hasHistory ? (
        <Text style={styles.muted} testID="trends-empty">
          Answer a few predictions and your month-by-month record shows up here.
        </Text>
      ) : (
        <>
          {/* No recent-versus-earlier line in 1.2.0: at 20 answers a half,
              luck alone told 55% of perfectly calibrated people of a 5-point
              change. It returns with a give-or-take on the difference, as
              Insights' since-last-week has (D37). */}
          {!unlocked && (
            // Counts only until then, as Insights' calibrating fold shows its
            // rows as they are (D85). A month needs the engine's MIN_N_PERIOD,
            // the rating's own floor, after that (record audit of 1.2.0).
            <Text style={styles.muted} testID="trends-calibrating">
              Scores by month show up here once your rating unlocks and a month holds{' '}
              {MIN_N_OVERALL}.
            </Text>
          )}
          {/* The folds, twice the slop apart, so closed ones' 44 pt targets
              meet without overlapping (`folds`). Layout only, with no testID,
              so on the iPhone it is flattened away and its bounds can't cut
              off the slop above the first fold or below the last. */}
          <View style={styles.folds}>
            <Section title="Month by month" focused={focused} testID="trends-fold-months">
              {trends.periods.slice(-6).map((period) => (
                <PeriodRow key={period.period} period={period} unlocked={unlocked} />
              ))}
            </Section>
            <Section title="By category" focused={focused} testID="trends-fold-categories">
              {trends.categories.map((category) => (
                <CategoryRow
                  key={category.category}
                  trend={category}
                  unlocked={unlocked}
                  giveOrTake={categoryRanges[category.category]?.giveOrTake}
                />
              ))}
            </Section>
            {trends.horizons.length > 0 && (
              <Section title="By how far ahead" focused={focused} testID="trends-fold-horizons">
                {trends.horizons.map((h) => (
                  <HorizonRow key={h.horizon} stat={h} unlocked={unlocked} />
                ))}
              </Section>
            )}
            <Corrections trends={trends} unlocked={unlocked} focused={focused} />
            <CoverageLine trends={trends} focused={focused} />
          </View>
        </>
      )}

      <Button
        label={exporting ? 'Preparing…' : 'Export CSV'}
        variant="secondary"
        disabled={exporting}
        testID="trends-export"
        onPress={() => void onExport()}
      />
      {message && (
        <Text style={styles.muted} testID="trends-export-message">
          {message}
        </Text>
      )}
    </View>
  );
}

/** "12 scored answers". */
function scoredAnswers(resolved: number): string {
  return `${resolved} scored ${resolved === 1 ? 'answer' : 'answers'}`;
}

/**
 * A score as Insights' badge rows give it: "84, give or take 5" (D35), the
 * give-or-take left off at 0, as `scoreReceipt` does.
 */
function scoreWords(score: number, giveOrTake: number | null | undefined): string {
  const rounded = Math.round(score);
  return giveOrTake ? `${rounded}, give or take ${giveOrTake}` : `${rounded}`;
}

/**
 * Any row's figure before its score can show: its count and "too few for a
 * score" while it has fewer than its floor; its count alone while the rating
 * calibrates (only a row with no user stat yet can have enough then, and "too
 * few" would be false of it); else null, and the row shows its score.
 */
function countFigure(
  row: { resolved: number; provisional: boolean },
  unlocked: boolean,
): string | null {
  if (row.provisional) return `${scoredAnswers(row.resolved)}, too few for a score`;
  if (!unlocked) return scoredAnswers(row.resolved);
  return null;
}

/** A category's or a horizon's figure: its count, or its score and read. */
function rowFigure(
  row: CategoryTrend | HorizonStat,
  unlocked: boolean,
  giveOrTake: number | null | undefined,
): string {
  // The read in its own file (trendsCopy), shared with the recaps' rule.
  return countFigure(row, unlocked) ?? `${scoreWords(row.score, giveOrTake)}, ${trendRowRead(row.buckets)}`;
}

/**
 * A label and its figure: on one line when both fit, else the figure under
 * the label, as a settings row sets its value at large text (§7.21). The
 * label keeps its own width up to the row's: beside "12 scored answers, too
 * few for a score" a horizon's label overflowed and a category's name was
 * squeezed to about 19 pt at 320 pt. Yoga decides the line from the measured
 * words, so it holds at every width and text size.
 */
function FigureRow({
  label,
  figure,
  labelStyle,
  labelLines,
  testID,
}: {
  label: string;
  figure: string;
  labelStyle: StyleProp<TextStyle>;
  /** 1 for a person's own category name: past the row's width, it ends in "…". */
  labelLines?: number;
  testID: string;
}) {
  // One VoiceOver element: a number and its label (DESIGN_SYSTEM §8).
  return (
    <View
      style={[styles.row, styles.rowWraps]}
      accessible
      accessibilityLabel={`${label}, ${figure}`}
      testID={testID}
    >
      <Text style={[labelStyle, styles.rowLabelKeeps]} numberOfLines={labelLines} testID={`${testID}-label`}>
        {label}
      </Text>
      <Text style={[styles.rowValue, styles.rowValueWraps]} testID={`${testID}-value`}>
        {holdRanges(figure)}
      </Text>
    </View>
  );
}

function PeriodRow({ period, unlocked }: { period: PeriodStat; unlocked: boolean }) {
  // A thin month reads as a thin category does (record audit of 1.2.0).
  return (
    <FigureRow
      testID={`trend-period-${period.period}`}
      labelStyle={styles.rowLabel}
      label={formatMonth(period.period)}
      figure={
        countFigure(period, unlocked) ??
        `${scoreWords(period.score, period.give_or_take)}, from ${period.resolved} scored`
      }
    />
  );
}

function CategoryRow({
  trend,
  unlocked,
  giveOrTake,
}: {
  trend: CategoryTrend;
  unlocked: boolean;
  /** The category's own, as Insights shows it (`categoryRanges`, D35). */
  giveOrTake: number | undefined;
}) {
  // A provisional category shows progress toward its threshold, never a
  // score — the same rule the headline rating follows.
  return (
    <FigureRow
      testID={`trend-category-${trend.category}`}
      labelStyle={styles.rowLabel}
      labelLines={1}
      label={categoryTitle(trend.category)}
      figure={rowFigure(trend, unlocked, giveOrTake)}
    />
  );
}

const HORIZON_LABELS: Record<Horizon, string> = {
  next_day: 'Next day or sooner',
  week: 'Within a week',
  month: 'Within a month',
  longer: 'Further out',
};

/**
 * Calibration by how far ahead the call was made (roadmap step 21). Same row
 * rule as a category: a thin horizon shows its count, never a score.
 */
function HorizonRow({ stat, unlocked }: { stat: HorizonStat; unlocked: boolean }) {
  return (
    <FigureRow
      testID={`trend-horizon-${stat.horizon}`}
      labelStyle={styles.rowLabelPlain}
      label={HORIZON_LABELS[stat.horizon]}
      figure={rowFigure(stat, unlocked, stat.give_or_take)}
    />
  );
}

/** A row's share that happened, as "Show the counts" prints a range's (`percentOf`). */
const happenedPercent = (row: CorrectionRow) => `${Math.round(percentOf(row.happened, row.resolved))}%`;

/**
 * The personal correction table (roadmap step 20): what each confidence band
 * has actually meant, per category. The engine only returns bands with at
 * least MIN_N_BAND resolved, so nothing here can read 0% or 100% off two
 * predictions; while none qualify, it says which band is closest instead.
 */
function Corrections({
  trends,
  unlocked,
  focused,
}: {
  trends: TrendSummary;
  unlocked: boolean;
  focused: boolean;
}) {
  const rows = trends.corrections;
  const progress = trends.correction_progress;
  if (rows.length === 0 && !progress) return null;

  // The engine's lead (`correction_lead`, 1.3.0): the range Insights' Furthest
  // off is about, in its category, so the two can't name different ones and
  // a category under 20 never leads (audit ruling N-8, round 2), never a row
  // inside luck (the one lean rule, D35). A verdict, so none while the rating
  // calibrates, as the chart's title waits (chartTakeaway); the rows' plain
  // counts stay (record audit of 1.2.0).
  const worst = unlocked ? trends.correction_lead : null;
  return (
    <Section title="What your confidence means" focused={focused} testID="trends-fold-corrections">
      {rows.length === 0 && progress ? (
        <Text style={styles.muted} testID="trends-corrections-progress">
          A range needs {MIN_N_BAND} calls in one category before it gets a row.
          Closest: {categoryTitle(progress.category)} at {band(progress.low, progress.high)}, with{' '}
          {progress.resolved}.
        </Text>
      ) : (
        <>
          {worst && (
            <Text style={styles.delta} testID="trends-corrections-lead">
              In {categoryLabel(worst.category)}, your {band(worst.low, worst.high)} has come true{' '}
              {happenedPercent(worst)} of the time.
            </Text>
          )}
          <Text style={styles.muted}>
            How often each range came true, where you’ve used it at least {MIN_N_BAND}{' '}
            times in one category.
          </Text>
          {rows.map((row) => (
            <CorrectionLine key={`${row.category}-${row.low}`} row={row} />
          ))}
        </>
      )}
    </Section>
  );
}

/** "60–80%", its dash held to both numbers (DESIGN_SYSTEM §7.9). */
function band(low: number, high: number): string {
  return holdRanges(`${low}–${high}%`);
}

function CorrectionLine({ row }: { row: CorrectionRow }) {
  return (
    <View style={styles.row} testID={`trend-correction-${row.category}-${row.low}`}>
      {/* The person's own name (up to 24 characters) wraps rather than pushing
          the figure off the row (playtest 2026-11-08, finding 1). */}
      <Text style={[styles.rowLabelPlain, styles.rowLabelName]}>
        {categoryTitle(row.category)} at {band(row.low, row.high)}
      </Text>
      <Text style={[styles.rowValue, styles.rowFigure]}>
        {happenedPercent(row)}, {row.happened} of {row.resolved}
      </Text>
    </View>
  );
}

function CoverageLine({ trends, focused }: { trends: TrendSummary; focused: boolean }) {
  const { buckets_used, empty_buckets, middle_share } = trends.coverage;
  // Its name is the fold's, in the words it had (D94).
  return (
    <Section title="Range you use" focused={focused} testID="trends-fold-coverage">
      <View style={styles.coverage} testID="trends-coverage">
        <Text style={styles.muted}>
          {buckets_used} of 5 ranges of how sure.
          {/* With all five used, the count says it: a range counts as used
              after one answer, so no line vouches for the score (record audit
              of 1.2.0, rounds 1 and 4). */}
          {empty_buckets.length > 0 &&
            ` ${holdRanges(
              `Nothing yet in ${empty_buckets.map((b) => `${b}–${b + 20}%`).join(', ')} — a score only covers the range you actually use.`,
            )}`}
        </Text>
        <Text style={styles.muted}>
          {Math.round(middle_share * 100)}% of your calls sit in the middle of the range
          ({holdRanges('35–65%')}).
        </Text>
      </View>
    </Section>
  );
}

/**
 * A Trends section as a fold (D94): its name is the toggle, the app's one
 * fold, and what it held shows under it in place. Closed to start, and again
 * whenever another tab is chosen.
 */
function Section({
  title,
  focused,
  testID,
  children,
}: {
  title: string;
  focused: boolean;
  testID: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!focused) setOpen(false);
  }, [focused]);
  return (
    <View style={styles.section}>
      <FoldToggle label={title} expanded={open} onPress={() => setOpen((v) => !v)} testID={testID} />
      <FoldBody expanded={open} style={styles.sectionBody}>
        {children}
      </FoldBody>
    </View>
  );
}

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** 'YYYY-MM' → 'Mar 2026'. Falls back to the raw key if it isn't parseable. */
function formatMonth(period: string): string {
  const [year, month] = period.split('-');
  const index = Number(month) - 1;
  const name = MONTHS[index];
  return name ? `${name} ${year}` : period;
}

const styles = StyleSheet.create({
  wrap: { gap: 12, padding: 16, paddingTop: 0 },
  // Each text carries `lastLineSlack`: the bottom of Insights, where iOS could
  // leave a line undrawn (How scoring works, 1.3.0).
  heading: { ...type.headline, ...lastLineSlack, color: colors.textPrimary },
  muted: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
  delta: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary },
  // Closed, a fold is 28 pt and its slop reaches 8 past it each way, so 16
  // between two (2 × FOLD_HIT_SLOP, space.lg) makes each target 44 and lets
  // the two meet without overlapping: one fold every 44 pt, the tightest that
  // allows. Above the first and below the last, the panel's own 12, where
  // nothing beside them takes a touch (the heading or the calibrating line;
  // the export button, which has no slop).
  folds: { rowGap: 2 * FOLD_HIT_SLOP },
  section: { gap: 4 },
  // The section's own gap, kept between the rows inside the fold's body.
  sectionBody: { gap: 4 },
  row: {
    flexDirection: 'row',
    gap: space.md,
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  // A correction row's label wraps beside its figure (playtest 2026-11-08, finding 1).
  rowLabelName: { flexShrink: 1 },
  // FigureRow: the figure goes under the label when both don't fit, so the
  // label is never squeezed; the gap between the lines is the settings rows'.
  rowWraps: { flexWrap: 'wrap', rowGap: space.xxs },
  rowLabelKeeps: { flexShrink: 0, maxWidth: '100%' },
  rowValueWraps: { flexShrink: 1, maxWidth: '100%' },
  rowLabel: {
    ...type.subhead,
    ...lastLineSlack,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  // For labels that carry a number: textTransform would capitalize "at" too.
  rowLabelPlain: { ...type.subhead, ...lastLineSlack, color: colors.textPrimary, fontWeight: '500' },
  rowValue: { ...type.subhead, ...lastLineSlack, color: colors.textSecondary },
  // A short figure ("75%, 45 of 60") keeps to one line; the name beside it wraps.
  rowFigure: { flexShrink: 0 },
  coverage: { gap: 4 },
});
