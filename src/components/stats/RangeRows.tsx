import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { localCount } from '@/components/ui/count';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { protoVariant } from '@/components/ui/protoVariant';
import { useAppearance } from '@/components/ui/useAppearance';
import { colors, DISPLAY_MAX_SCALE, radius, space, tabularNums, type } from '@/constants/theme';
import { MIN_N_BAND, type BucketStat } from '@/types';

import { describeCalibrationCurve } from './chartDescription';
import { ChartKey } from './ChartKey';
import { ROWS_GLANCE, rowsCaption } from './chartKeyCopy';
import { rangeLabel } from './chartTakeaway';
import { rangeSwatch } from './protoRangePalette';
import { LEAN_WORDS, rangeMarkColor, rangeReadWords } from './rangeLean';
import { LUCK_PAINT, RangeTrack, TICK_WIDTH, TRACK_HEIGHT, trackX } from './RangeTrack';

interface RangeRowsProps {
  /** Non-empty buckets. Empty renders the five dashed rows: what's coming. */
  buckets: readonly BucketStat[];
  /** Opens the predictions behind a range (roadmap step 51), by its lower edge. */
  onSelectRange?: (low: number) => void;
  /**
   * Whether a row says its read, under the track and aloud. False while the
   * rating calibrates, when the title withholds a lean ("Your chart so far"):
   * the row says no more than it, and the dot keeps its colour (D58).
   */
  leanWords?: boolean;
}

const RANGES = [0, 20, 40, 60, 80] as const;
const EDGES = [0, 20, 40, 60, 80, 100] as const;

/** "80–100%" at subhead semibold, 63 wide with tabular figures. */
const LABEL_WIDTH = 66;
/** A tabular figure at footnote (7.8), and " of " between two counts (17.4). */
const COUNT_FIGURE = 8;
const COUNT_OF = 19;
const GAP = space.sm;
/** Under this the marks crowd, so the count gives up its column. */
const MIN_TRACK = 120;
/** A figure of a scale label at 12 pt, "%" as wide, and room either side. */
const SCALE_FIGURE = 7.2;
const SCALE_ROOM = 4;
/** PROTOTYPE (`proto.palette`): the range's colour at the row's leading edge. */
const SWATCH_WIDTH = 4;

/** Where a row's pieces go, by the chart's width and the text's scale. */
export interface RowLayout {
  /** The count under the range instead of beside the track. */
  stacked: boolean;
  /** The first column: the range, and the count when it's stacked. */
  lead: number;
  track: number;
  /** What the row holds after the track, where the last scale label may reach. */
  after: number;
}

/**
 * The count beside the track while the track keeps MIN_TRACK, else under the
 * range (large text, or a four-figure count on a small phone), wrapping there
 * before it takes the track's room.
 */
export function rowLayout(width: number, scale: number, countWidth: number): RowLayout {
  const label = Math.ceil(LABEL_WIDTH * scale);
  // Not measured yet: the words show where they will be, the track waits.
  if (width <= 0) return { stacked: false, lead: label, track: 0, after: GAP + countWidth };
  const beside = width - label - countWidth - 2 * GAP;
  if (beside >= MIN_TRACK) {
    return { stacked: false, lead: label, track: beside, after: GAP + countWidth };
  }
  const lead = Math.max(label, Math.min(countWidth, width - GAP - MIN_TRACK));
  return { stacked: true, lead, track: Math.max(0, width - lead - GAP), after: 0 };
}

/** The scale's labels, fullest first: the grid lines stay whichever show. */
const LABELLED: readonly (readonly number[])[] = [EDGES, [0, 50, 100], [0, 100]];

interface ScaleLabel {
  percent: number;
  left: number;
  width: number;
}

/**
 * The scale's labels as boxes under a track this wide, each centred on its
 * percentage: all six, or 0, 50 and 100% where two of the six would touch
 * (and the two ends alone on the narrowest track at the largest text).
 */
export function scaleLabels(trackWidth: number, scale: number, after: number): ScaleLabel[] {
  const place = (percents: readonly number[]): ScaleLabel[] =>
    percents.map((percent) => {
      const width = Math.ceil(`${percent}%`.length * SCALE_FIGURE * scale) + SCALE_ROOM;
      const centred = trackX(percent, trackWidth) - width / 2;
      return { percent, width, left: Math.min(centred, trackWidth + after - width) };
    });
  const clear = (labels: ScaleLabel[]) =>
    labels.every((l, i) => i === 0 || l.left >= labels[i - 1].left + labels[i - 1].width);
  const sets = LABELLED.map(place);
  return sets.find(clear) ?? sets[sets.length - 1];
}

/**
 * Insights' chart (roadmap D96): one row a range, what was said and what
 * happened on one line, chosen over the scatter by 8 of 9 in the mock test of
 * 2026-12-22 (docs/design/research/chart-ab-2026-12.md). The Warm-up and
 * trivia keep the scatter (`CalibrationChart`).
 *
 * All five ranges always show, so what the record doesn't cover shows too: an
 * empty one is a dashed track and the word "none". A range with answers is
 * the way to its predictions, and prints its count, so nothing rests on
 * colour: position, the count and a leaning range's words say it as well.
 */
export function RangeRows({ buckets, onSelectRange, leanWords = true }: RangeRowsProps) {
  const [width, setWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  // The columns are as wide as their text, so it grows as far as the app's
  // other fixed layouts let it (DESIGN_SYSTEM §3); "Show the counts" has the
  // same numbers with no limit.
  const scale = Math.min(Math.max(fontScale, 1), DISPLAY_MAX_SCALE);
  const byLow = new Map(buckets.map((b) => [b.low, b]));
  const figures = Math.max(4, ...buckets.map((b) => countText(b).length - ' of '.length));
  // PROTOTYPE (`proto.palette`): a swatch and its gap before the label, in
  // the track's room; none, and no room taken, with no palette asked for.
  const scheme = useAppearance();
  const inset = rangeSwatch(0, scheme) ? SWATCH_WIDTH + GAP : 0;
  const layout = rowLayout(
    width - inset,
    scale,
    Math.ceil((figures * COUNT_FIGURE + COUNT_OF) * scale),
  );
  const trackLeft = inset + layout.lead + GAP;
  const measured = layout.track > 0;

  return (
    <View
      style={styles.wrap}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      testID="range-rows"
    >
      {/* The rows are buttons, so the chart's whole description can't sit on a
          box around them, which would swallow them: the legend carries it. */}
      <View
        style={styles.legend}
        accessible
        accessibilityRole="image"
        accessibilityLabel={describeCalibrationCurve(buckets)}
        testID="range-rows-legend"
      >
        <View style={styles.legendItem}>
          <View style={styles.legendTick} testID="range-rows-legend-said" />
          <Text style={styles.legendText}>what you said</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} testID="range-rows-legend-happened" />
          <Text style={styles.legendText}>what happened</Text>
        </View>
        {/* Only once one is drawn. */}
        {buckets.length > 0 && (
          <View style={styles.legendItem}>
            <Svg width={18} height={8} testID="range-rows-legend-luck">
              <Rect x={0.5} y={0.5} width={17} height={7} rx={3.5} {...LUCK_PAINT} />
            </Svg>
            <Text style={styles.legendText}>within luck</Text>
          </View>
        )}
      </View>
      {protoVariant('palette') === 'k' && <ColourKey buckets={buckets} />}

      <View>
        {/* The scale's lines, behind every row and through the gaps between
            them. Always all six, whichever are labelled. */}
        {measured && (
          <View style={[styles.grid, { left: trackLeft, width: layout.track }]} testID="range-rows-grid">
            {EDGES.map((percent) => (
              <View
                key={percent}
                style={[styles.gridLine, { left: trackX(percent, layout.track) - 0.5 }]}
              />
            ))}
          </View>
        )}
        {RANGES.map((low) => {
          const b = byLow.get(low);
          const label = rangeLabel({ low, high: low + 20 });
          const id = `range-row-${low}`;
          const count = (
            <Text
              style={[styles.count, !layout.stacked && styles.countBeside, !b && styles.countNone]}
              maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
              testID={`${id}-count`}
            >
              {b ? countText(b) : 'none'}
            </Text>
          );
          const swatch = rangeSwatch(low, scheme);
          const content = (
            <>
              {swatch && (
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: swatch.fill },
                    swatch.outline && { borderColor: swatch.outline, borderWidth: 1 },
                  ]}
                  testID={`${id}-swatch`}
                />
              )}
              <View style={[styles.row, swatch && { paddingLeft: inset }]}>
                <View style={{ width: layout.lead }}>
                  <Text
                    style={styles.label}
                    numberOfLines={1}
                    maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
                    testID={`${id}-label`}
                  >
                    {label}
                  </Text>
                  {layout.stacked && count}
                </View>
                {measured ? (
                  <View aria-hidden={Platform.OS === 'web'}>
                    <RangeTrack
                      bucket={b}
                      width={layout.track}
                      scale={scale}
                      leanWord={leanWords}
                      testID={id}
                    />
                  </View>
                ) : (
                  <View style={styles.trackPending} />
                )}
                {!layout.stacked && <View style={{ width: layout.after - GAP }}>{count}</View>}
              </View>
            </>
          );

          // An empty range has nothing behind it to open.
          if (b && onSelectRange) {
            return (
              <Pressable
                key={low}
                testID={id}
                onPress={() => onSelectRange(low)}
                accessibilityRole="button"
                accessibilityLabel={`${spokenRow(label, b, leanWords)} Show them.`}
                style={({ pressed }) => [styles.target, pressed && styles.pressed]}
              >
                {content}
              </Pressable>
            );
          }
          return (
            <View
              key={low}
              testID={id}
              style={styles.target}
              accessible
              accessibilityRole="text"
              accessibilityLabel={b ? spokenRow(label, b, leanWords) : `${label}: none`}
            >
              {content}
            </View>
          );
        })}
      </View>

      {/* Its height is held before the width is known, so nothing moves. */}
      <View
        style={{ height: Math.ceil(type.caption.lineHeight * scale), marginLeft: trackLeft }}
        aria-hidden
        testID="range-rows-scale"
      >
        {measured &&
          scaleLabels(layout.track, scale, layout.after).map(({ percent, left, width: box }) => (
            <Text
              key={percent}
              style={[styles.scaleLabel, { left, width: box }]}
              numberOfLines={1}
              maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
              testID={`range-rows-scale-${percent}`}
            >
              {`${percent}%`}
            </Text>
          ))}
      </View>

      <ChartKey glance={ROWS_GLANCE} caption={rowsCaption(buckets)} />
    </View>
  );
}

/** PROTOTYPE (`proto.palette` = `k`): each dot colour's words, in the text share's order (D59). */
const COLOUR_KEY = [
  { color: colors.calibratedMark, words: 'no clear lean' },
  { color: colors.overMark, words: LEAN_WORDS.overconfident },
  { color: colors.underMark, words: LEAN_WORDS.underconfident },
  { color: colors.textSecondary, words: `under ${MIN_N_BAND} answers` },
] as const;

/**
 * PROTOTYPE (`proto.palette` = `k`): what the dots' colours mean, in view
 * under the legend. The whole set once a range has 10 answers, else only what
 * is drawn. Hidden from VoiceOver: the fold's key says it in words.
 */
function ColourKey({ buckets }: { buckets: readonly BucketStat[] }) {
  const whole = buckets.some((b) => b.total_resolved >= MIN_N_BAND);
  const drawn = new Set(buckets.map(rangeMarkColor));
  const shown = COLOUR_KEY.filter((k) => whole || drawn.has(k.color));
  if (shown.length === 0) return null;
  return (
    <View
      style={styles.legend}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="range-rows-colour-key"
    >
      {shown.map(({ color, words }) => (
        <View key={words} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: color }]} />
          <Text style={styles.legendText}>{words}</Text>
        </View>
      ))}
    </View>
  );
}

/** "40 of 61". */
function countText(b: BucketStat): string {
  return `${localCount(b.resolved_yes)} of ${localCount(b.total_resolved)}`;
}

/**
 * "80–100%: you said about 87%, 40 of 61 happened, too sure." The read only
 * from 10 answers, as the row's colour (`rangeReadWords`, D58), and none
 * while `leanWords` is off: "no clear lean" on some rows alone would name the
 * others.
 */
function spokenRow(label: string, b: BucketStat, leanWords: boolean): string {
  const read = leanWords ? rangeReadWords(b) : null;
  return (
    `${label}: you said about ${Math.round(b.stated_confidence_mean)}%, ` +
    `${countText(b)} happened${read ? `, ${read}` : ''}.`
  );
}

const styles = StyleSheet.create({
  // Capped as the scatter is, for a tablet or a wide web window; from the
  // left, as the title above it.
  wrap: { maxWidth: 480, width: '100%' },
  legend: {
    columnGap: space.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: space.xs,
    rowGap: space.xs,
  },
  legendItem: { alignItems: 'center', flexDirection: 'row', gap: space.xs, maxWidth: '100%' },
  legendTick: { backgroundColor: colors.textPrimary, height: 14, width: TICK_WIDTH },
  // Grey, the colour a dot has before it can say anything: black matched no
  // dot in the rows (the chart test of 2026-12-22).
  legendDot: { backgroundColor: colors.textSecondary, borderRadius: radius.pill, height: 10, width: 10 },
  legendText: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, flexShrink: 1 },
  grid: { bottom: 0, position: 'absolute', top: 0 },
  gridLine: { backgroundColor: colors.hairline, bottom: 0, position: 'absolute', top: 0, width: 1 },
  target: { borderRadius: radius.sm, justifyContent: 'center', minHeight: 44, paddingVertical: space.xs },
  pressed: { backgroundColor: colors.surfaceSunken },
  // PROTOTYPE: square ends, the row's height less 8 at the top and bottom.
  swatch: { bottom: space.sm, left: 0, position: 'absolute', top: space.sm, width: SWATCH_WIDTH },
  // From the top: the range and the count stay level with the marks when a
  // word sits under them.
  row: { alignItems: 'flex-start', flexDirection: 'row', gap: GAP },
  trackPending: { flexGrow: 1, height: TRACK_HEIGHT },
  label: {
    ...type.subhead,
    ...lastLineSlack,
    ...tabularNums,
    color: colors.textPrimary,
    fontWeight: '600',
    lineHeight: TRACK_HEIGHT,
  },
  count: { ...type.footnote, ...lastLineSlack, ...tabularNums, color: colors.textSecondary },
  // Beside the track, centred on the marks' own line.
  countBeside: { lineHeight: TRACK_HEIGHT, textAlign: 'right' },
  countNone: { color: colors.textTertiary },
  scaleLabel: {
    ...type.caption,
    ...lastLineSlack,
    ...tabularNums,
    color: colors.textTertiary,
    position: 'absolute',
    textAlign: 'center',
    top: 0,
  },
});
