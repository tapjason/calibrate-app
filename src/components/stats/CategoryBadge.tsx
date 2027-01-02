import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CategoryIcon } from '@/components/ui/Icon';
import { localCount } from '@/components/ui/count';
import { FoldBody } from '@/components/ui/FoldBody';
import { FOLD_CHEVRON_SIZE, FoldChevron } from '@/components/ui/FoldChevron';
import { holdTarget } from '@/components/ui/holdRanges';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { LensEmblem } from '@/components/ui/LensEmblem';
import { useAppearance } from '@/components/ui/useAppearance';
import { BADGE_META, CHIP_EMBLEM_INVERTED } from '@/constants/badges';
import { colors, paletteOnInk, space, type } from '@/constants/theme';
import type { CategoryCounts, CategoryStat, NextBadgeTarget } from '@/types';
import { categoryTitle, useCategoryStore } from '@/store/categoryStore';

import { plainCountsLine } from './beforeScoreCopy';

interface CategoryBadgeProps {
  stat: CategoryStat;
  /** The next badge up the ladder, or null when already at the top (Platinum, id oracle). */
  next: NextBadgeTarget | null;
  /**
   * The category score's give-or-take (roadmap D35): said beside the score,
   * and taken off it before a tier above Bronze counts.
   */
  giveOrTake?: number;
  /** The list's widest pill, so every row's pill is that wide (finding 18). */
  pillMinWidth?: number;
  /** Reports this pill's width to the list. */
  onPillWidth?: (width: number) => void;
  /** Plain counts, said before the score unlocks (roadmap D53). */
  counts?: CategoryCounts | null;
  /**
   * Whether Insights is the tab chosen. The tab stays mounted, so an open row
   * closes when another tab is chosen and is closed on every visit (D94, as
   * D85's fold). True when left out.
   */
  focused?: boolean;
  /**
   * Keep the chevron's room on a row that has none (the top badge), so every
   * pill in the list ends at one edge and wraps at one width (finding 18).
   */
  chevronSlot?: boolean;
}

/**
 * One category row: the category name, its current badge as a colored chip,
 * and a one-line progress hint toward the next badge. Pure presentation —
 * the badge level and next-target are computed upstream (L3 engine via L4
 * store); this component only formats them.
 *
 * Past the score's gate with a next badge, the hint is folded (D94: Insights
 * showed too much text): the whole row is one button, the fold chevron after
 * the chip, and a tap shows the hint under the score. VoiceOver hears it open
 * or closed, in the row's one sentence. Before the gate, and at the top badge,
 * the row is as it was, its line in view (`badgeRowFolds`).
 */
export function CategoryBadge({
  stat,
  next,
  giveOrTake = 0,
  pillMinWidth = 0,
  onPillWidth,
  counts = null,
  focused = true,
  chevronSlot = false,
}: CategoryBadgeProps) {
  const meta = BADGE_META[stat.badge_level];
  const hint = progressHint(stat, next, giveOrTake);
  // Only a next-badge line under a score folds: a count to go before the
  // score, and "120 scored, top badge reached", stay.
  const folds = badgeRowFolds(stat, next);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!focused) setOpen(false);
  }, [focused]);
  const hintShown = !folds || open;
  // On Platinum's ink chip the emblem takes the other appearance's tones (D80).
  const appearance = useAppearance();
  const chipPalette = CHIP_EMBLEM_INVERTED.has(stat.badge_level) ? paletteOnInk(appearance) : undefined;

  // One sentence for a screen reader (roadmap step 43) instead of the name,
  // the hint with its arrow read aloud, and the badge word as three stops.
  useCategoryStore((s) => s.defs); // re-render on a rename (roadmap D39)
  const name = categoryTitle(stat.category);
  const category = name;
  // The category's own score once it's past MIN_N_CATEGORY (roadmap D28):
  // "how am I doing in money" had no number. Never while provisional, which
  // is the engine's flag, not a count kept here.
  const score = stat.score_is_provisional ? null : Math.round(stat.calibration_score);
  const receipt =
    score === null ? null : scoreReceipt(score, stat.predictions_resolved, giveOrTake);
  // Before the score, what was said and what happened, never a verdict
  // (roadmap D53; blind playtest 2026-11-09b, finding 2).
  const plain = score === null && counts ? plainCountsLine(counts) : null;
  const spokenScore =
    score === null
      ? ''
      : `, score ${score}${giveOrTake > 0 ? ` give or take ${giveOrTake}` : ''} from ${stat.predictions_resolved} scored`;
  const spoken = `${category}: ${meta.label}${spokenScore}.${plain ? ` ${plain}` : ''} ${spokenHint(hint)}.`;

  const content = (
    <>
      <View style={styles.left} testID={`category-${stat.category}-words`}>
        <View style={styles.categoryRow}>
          <CategoryIcon category={stat.category} size={16} color={colors.textSecondary} />
          <Text style={styles.category} numberOfLines={1}>
            {name}
          </Text>
        </View>
        {receipt && (
          <Text style={styles.score} testID={`category-${stat.category}-score`}>
            {receipt}
          </Text>
        )}
        {plain && (
          <Text style={styles.score} testID={`category-${stat.category}-counts`}>
            {plain}
          </Text>
        )}
        <FoldBody expanded={hintShown}>
          <Text style={styles.hint} testID={`category-${stat.category}-hint`}>
            {holdTarget(hint)}
          </Text>
        </FoldBody>
      </View>
      {/* The chip and the chevron as one piece: they wrap under the words
          together, and the chevron never sits apart from its chip. */}
      <View style={styles.trailing} testID={`category-${stat.category}-trailing`}>
        <View
          style={[styles.chip, { backgroundColor: meta.background, minWidth: pillMinWidth }]}
          onLayout={onPillWidth ? (e) => onPillWidth(e.nativeEvent.layout.width) : undefined}
          testID={`badge-${stat.category}`}
        >
          {/* On Platinum's ink chip, in tones that read on it (D80). */}
          <LensEmblem tier={stat.badge_level} size={22} palette={chipPalette} />
          <Text style={[styles.chipLabel, { color: meta.color }]}>{meta.label}</Text>
        </View>
        {folds ? (
          <FoldChevron expanded={open} testID={`category-${stat.category}-chevron`} />
        ) : chevronSlot ? (
          <View style={styles.chevronSlot} testID={`category-${stat.category}-chevron-slot`} />
        ) : null}
      </View>
    </>
  );

  // One button: the name, the badge, the first line and the next-badge line,
  // open or closed, so nothing waits behind a chevron VoiceOver can't see.
  return folds ? (
    <Pressable
      onPress={() => setOpen((v) => !v)}
      style={styles.row}
      testID={`category-${stat.category}`}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
    >
      {content}
    </Pressable>
  ) : (
    <View
      style={styles.row}
      testID={`category-${stat.category}`}
      accessible
      accessibilityRole="text"
      accessibilityLabel={spoken}
    >
      {content}
    </View>
  );
}

/**
 * Whether a row folds its next-badge line (D94): only once its first line is
 * its score ("Score 84, give or take 5, from 52 scored"), which is when the
 * engine's `score_is_provisional` is false, and only with a badge still to
 * reach. Before the score (fewer than MIN_N_CATEGORY scored), the line is the
 * row's progress toward it, and progress shows in a score's place (R2): a
 * Getting started row folded showed no count to go, and a category with only
 * open predictions no figure at all (record audit of D94). The list reads the
 * same rule for the chevron's room (`chevronSlot`).
 */
export function badgeRowFolds(stat: CategoryStat, next: NextBadgeTarget | null): boolean {
  return next !== null && !stat.score_is_provisional;
}

/**
 * "Score 84, give or take 5, from 52 scored": a category's receipt once its
 * score is unlocked, with how far luck could move it (roadmap D35). One answer
 * moved a 17-answer score five points, unannounced (blind playtest
 * 2026-11-01).
 */
export function scoreReceipt(score: number, resolved: number, giveOrTake = 0): string {
  return giveOrTake > 0
    ? `Score ${score}, give or take ${giveOrTake}, from ${localCount(resolved)} scored`
    : `Score ${score}, ${localCount(resolved)} scored`;
}

/**
 * The hint as it should sound: "3 more scored answers to reach Bronze". The hint
 * is written that way now (roadmap D33 dropped the "→"), so this is the
 * written hint itself; kept so screen-reader labels have one source.
 */
export function spokenHint(hint: string): string {
  return hint;
}

/**
 * Build the progress line. When there's a next badge, name every requirement
 * still unmet: more resolutions, a higher score, or both. Naming only the
 * count when the score is short too ("20 more scored answers to reach Gold" for a work
 * score of 80) promised a badge that resolving alone can't earn (roadmap
 * step 47). At the top of the ladder, celebrate instead.
 */
function progressHint(
  stat: CategoryStat,
  next: NextBadgeTarget | null,
  giveOrTake = 0,
): string {
  if (!next) {
    return `${localCount(stat.predictions_resolved)} scored, top badge reached`;
  }

  const nextLabel = BADGE_META[next.badge].label;
  // Short counting the give-or-take (roadmap D35), and said that way every
  // time: "even at its low end" only when the score itself cleared the bar
  // read as two different rules (blind playtest 2026-11-04, runs 2 and 5).
  const low = stat.calibration_score - giveOrTake;
  const scoreShort = next.needScore !== null && low <= next.needScore;
  const scoreClause = `score above ${next.needScore} at its low end`;

  if (next.needResolved !== null && stat.predictions_resolved < next.needResolved) {
    const remaining = next.needResolved - stat.predictions_resolved;
    const andScore = scoreShort ? ` and a ${scoreClause}` : '';
    const answers = remaining === 1 ? 'answer' : 'answers';
    return `${remaining} more scored ${answers}${andScore} to reach ${nextLabel}`;
  }

  if (scoreShort) {
    return `S${scoreClause.slice(1)} to reach ${nextLabel}`;
  }

  // Thresholds already met (e.g. score qualifies but the higher badge also
  // needs a resolution count handled above) — surface the badge as in reach.
  return `Almost ${nextLabel}`;
}

const styles = StyleSheet.create({
  // The badge pill keeps its own slot. When the words and the pill don't fit
  // on one line (large text, a narrow screen), the pill wraps under the words
  // instead of squeezing them to a letter a line ("Scor / e 87") or sitting
  // on a long name (playtest 2026-11-08, findings 1 and 2).
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 6,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  left: { flexBasis: 160, flexGrow: 1, flexShrink: 1, minWidth: 0 },
  categoryRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  // Each text carries `lastLineSlack`: these rows sit far down Insights, where
  // iOS could leave a line undrawn (How scoring works, 1.3.0).
  category: {
    ...type.subhead,
    ...lastLineSlack,
    flexShrink: 1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  // The number in secondary ink, never display size: the overall rating is
  // the one hero (DESIGN_SYSTEM §7.4).
  score: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: 2 },
  hint: { ...type.caption, ...lastLineSlack, fontWeight: '400', color: colors.textTertiary, marginTop: 2 },
  // Sized by the chip and the chevron, never shrunk: the words beside it
  // give way (`left` shrinks), or the row wraps it under them.
  trailing: {
    alignItems: 'center',
    flexDirection: 'row',
    flexGrow: 0,
    flexShrink: 0,
    gap: space.xs,
  },
  chevronSlot: { height: FOLD_CHEVRON_SIZE, width: FOLD_CHEVRON_SIZE },
  chip: {
    flexDirection: 'row',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 5,
  },
  chipLabel: { ...type.footnote, ...lastLineSlack, fontWeight: '700' },
});
