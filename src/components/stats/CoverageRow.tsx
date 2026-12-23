import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { localCount } from '@/components/ui/count';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { protoVariant } from '@/components/ui/protoVariant';
import { colors, radius, space, type } from '@/constants/theme';
import type { BucketStat } from '@/types';

import { rangeMarkColor, rangeReadWords } from './rangeLean';

interface CoverageRowProps {
  buckets: readonly BucketStat[];
  /**
   * Opens the predictions behind a range (roadmap step 51), by its lower
   * edge. Without it the cells are plain counts, as on the Warmup.
   */
  onSelectRange?: (low: number) => void;
}

const EDGES = [0, 20, 40, 60, 80] as const;

/** PROTOTYPE (`proto.chips`): the mark beside a count, and the room after it. */
const MARK_SIZE = 8;
const MARK_GAP = 4;

/**
 * Which confidence ranges the score actually covers (DESIGN_SYSTEM §7.2 item
 * 4). Most people only log things they expect to happen, which leaves the low
 * buckets empty and the score measuring half the range — CLAUDE.md's range
 * coverage caveat, made visible.
 *
 * Empty ranges get a dashed outline and the word "none", so the gap reads
 * without colour.
 */
export function CoverageRow({ buckets, onSelectRange }: CoverageRowProps) {
  const byLow = new Map(buckets.map((b) => [b.low, b.total_resolved]));
  const lowUsed = (byLow.get(0) ?? 0) + (byLow.get(20) ?? 0) > 0;
  // Each cell is at least as wide as its biggest count at this text size;
  // when five don't fit across, the row wraps instead of one count running
  // into the next ("277300" at large text; playtest 2026-11-08b, finding 16).
  const { fontScale } = useWindowDimensions();
  const widest = Math.max(0, ...EDGES.map((low) => localCount(byLow.get(low) ?? 0).length));
  // PROTOTYPE (`proto.chips`): each count takes its chart dot's colour, as a
  // mark beside it and a word in the chip's label.
  const marked = protoVariant('chips') === 'm';
  const cellFloor = coverageCellFloor(widest, fontScale) + (marked ? MARK_SIZE + MARK_GAP : 0);

  return (
    <View style={styles.wrap} testID="coverage-row">
      <View style={styles.row}>
        {EDGES.map((low) => {
          const n = byLow.get(low) ?? 0;
          const label = `${low}–${low + 20}%`;
          const range = marked && n > 0 ? buckets.find((b) => b.low === low) : undefined;
          const read = range ? rangeReadWords(range) : null;
          const said = read ? `, ${read}` : '';
          const count = (
            <Text style={[styles.count, n === 0 && styles.countEmpty]} numberOfLines={1}>
              {n === 0 ? 'none' : localCount(n)}
            </Text>
          );
          const content = (
            <>
              {/* The narrowest range label in the app. One line while it fits;
                  past that it breaks after its dash ("80–" over "100%"), the
                  one place a range may (DESIGN_SYSTEM §7.9): held whole, it
                  was cut to "20–4…" at large text sizes, where the web can't
                  shrink it and iOS only so far (blind playtest 2026-11-01).
                  Three lines, so a cell too narrow even for "100%" breaks it
                  rather than cutting it to "80–10…" (playtest 2026-11-08).
                  Spoken plain, from the cell's label. */}
              <Text
                style={styles.range}
                numberOfLines={3}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                testID={`coverage-${low}-label`}
              >
                {label}
              </Text>
              {range ? (
                <View style={styles.markedCount}>
                  <View
                    style={[styles.mark, { backgroundColor: rangeMarkColor(range) }]}
                    testID={`coverage-${low}-mark`}
                  />
                  {count}
                </View>
              ) : (
                count
              )}
            </>
          );
          // An empty range has nothing behind it to open.
          if (onSelectRange && n > 0) {
            return (
              <Pressable
                key={low}
                testID={`coverage-${low}`}
                onPress={() => onSelectRange(low)}
                accessibilityRole="button"
                accessibilityLabel={`${label}: ${n} scored${said}. Show them.`}
                style={({ pressed }) => [
                  styles.cell,
                  { flexBasis: cellFloor },
                  styles.cellTappable,
                  pressed && styles.cellPressed,
                ]}
              >
                {content}
              </Pressable>
            );
          }
          return (
            <View
              key={low}
              testID={`coverage-${low}`}
              style={[styles.cell, { flexBasis: cellFloor }, n === 0 && styles.empty]}
              accessible
              accessibilityLabel={`${label}: ${n === 0 ? 'none yet' : `${n} scored${said}`}`}
            >
              {content}
            </View>
          );
        })}
      </View>
      {onSelectRange && buckets.length > 0 && (
        <Text style={styles.note} testID="coverage-tap-hint">
          Tap a range to see the predictions behind it.
        </Text>
      )}
      {buckets.length > 0 && !lowUsed && (
        <Text style={styles.note} testID="coverage-note">
          {/* Worded for D76 (the owner's voice pass, 2026-11-23). It counts
              scored answers: until D76 it said so, since a 30% call logged a
              minute earlier read as lost (blind playtest 2026-11-13, runs 3
              and 5). */}
          No scored answers under 40% yet, so your rating doesn’t cover things you thought were unlikely.
        </Text>
      )}
    </View>
  );
}

/**
 * A range cell's least width: its count at headline size (about 10.5pt a
 * digit, and "none" as four), plus the cell's own padding, scaled with the
 * text. Exported for tests.
 */
export function coverageCellFloor(digits: number, fontScale: number): number {
  return Math.ceil(Math.max(digits * 10.5, 30) * Math.max(fontScale, 1) + 8);
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginTop: space.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  cell: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexGrow: 1,
    flexShrink: 0,
    paddingHorizontal: 2,
    // A label broken over two lines makes its cell, and so the row, taller:
    // the counts keep to the bottom edge, in line across the row.
    justifyContent: 'space-between',
    paddingVertical: space.sm,
  },
  // A tappable range takes the control outline, the 3:1 border the app's
  // other controls use, so it reads as one; empty ranges keep their dashes.
  cellTappable: { borderColor: colors.controlBorder },
  cellPressed: { backgroundColor: colors.surfaceSunken },
  // The dashes alternate with the sunken fill, where controlBorder is 2.93:1
  // in light; textTertiary, the "none" word's grey, is 4.66:1 (step 195).
  empty: {
    backgroundColor: colors.surfaceSunken,
    borderColor: colors.textTertiary,
    borderStyle: 'dashed',
  },
  // 11pt, the floor (DESIGN_SYSTEM §0 rule 7): in Inter, "80–100%" at 12pt
  // didn't fit a 320pt screen's ~51pt cell, and web can't shrink it to fit.
  // `lastLineSlack` on each text: so iOS draws every line this far down
  // Insights (How scoring works lost one, 1.3.0).
  range: {
    ...type.caption,
    ...lastLineSlack,
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  count: { ...type.headline, ...lastLineSlack, color: colors.textPrimary },
  countEmpty: { ...type.footnote, ...lastLineSlack, color: colors.textTertiary },
  markedCount: { alignItems: 'center', flexDirection: 'row', gap: MARK_GAP },
  mark: { borderRadius: MARK_SIZE / 2, height: MARK_SIZE, width: MARK_SIZE },
  note: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
});
