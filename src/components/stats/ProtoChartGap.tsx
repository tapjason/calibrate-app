import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { localCount } from '@/components/ui/count';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import {
  CARD_MAX_SCALE,
  colors,
  radius,
  space,
  svgFontFamily,
  tabularNums,
  type,
} from '@/constants/theme';
import type { BucketStat } from '@/types';

import { describeCalibrationCurve } from './chartDescription';
import { protoLeanLabel } from './protoLeanLabel';
import { rangeMarkColor } from './rangeLean';

interface ProtoChartGapProps {
  buckets: readonly BucketStat[];
  /** The measured width of the chart's box. */
  width: number;
  /** Whether "Overconfident" and "Underconfident" show, by the chart's own rule (D63). */
  namesZones: boolean;
  /** Opens a range's predictions, by its lower edge. */
  onSelectRange?: (low: number) => void;
}

const EDGES = [0, 20, 40, 60, 80] as const;
const BOUNDS = [20, 30, 40, 50, 60, 80, 100] as const;

const PLOT_HEIGHT = 200;
const MID = PLOT_HEIGHT / 2;
/** Over and under the scale, for a zone word or a full-height bar's figure. */
const BAND = 18;
const REACH = MID - BAND;
/** The two scale figures' column, as wide as the chart's own. */
const GUTTER = 34;
const TICK_GAP = 5;
const CAPSULE = 14;
const BAR = 22;
const BAR_CORNER = 4;
const FONT = type.caption.fontSize;
/** "As often as you said" at caption: 109 wide. */
const LINE_LABEL_WIDTH = 112;

/** A bar from the zero line, rounded at its far end only. */
function barPath(left: number, from: number, to: number): string {
  const corner = Math.min(BAR_CORNER, Math.abs(to - from));
  const shoulder = to < from ? to + corner : to - corner;
  const right = left + BAR;
  return (
    `M${left},${from} L${left},${shoulder} Q${left},${to} ${left + corner},${to} ` +
    `L${right - corner},${to} Q${right},${to} ${right},${shoulder} L${right},${from} Z`
  );
}

/** "+8", "−21", "0": whole points, with a true minus. */
function signed(points: number): string {
  if (points > 0) return `+${points}`;
  return points < 0 ? `−${-points}` : '0';
}

function spokenGap(points: number): string {
  if (points === 0) return 'happened as often as you said';
  const size = Math.abs(points);
  return (
    `happened ${size} ${size === 1 ? 'point' : 'points'} ` +
    `${points > 0 ? 'more' : 'less'} often than you said`
  );
}

/**
 * PROTOTYPE ONLY, design C of the chart A/B test of 2026-12-22: "The gap". A
 * column a range, how many points from what was said it landed, over the same
 * grey luck bar the chart draws.
 */
export function ProtoChartGap({ buckets, width, namesZones, onSelectRange }: ProtoChartGapProps) {
  const byLow = new Map(buckets.map((b) => [b.low, b]));
  const columnWidth = Math.max(0, width - GUTTER) / EDGES.length;

  const columns = EDGES.map((low, i) => {
    const b = byLow.get(low);
    if (!b) return null;
    const said = b.stated_confidence_mean;
    const gap = b.actual_rate * 100 - said;
    return {
      b,
      low,
      center: GUTTER + (i + 0.5) * columnWidth,
      gap,
      // `|| 0` turns a rounded −0 into 0.
      points: Math.round(gap) || 0,
      luckLow: b.chance_low * 100 - said,
      luckHigh: b.chance_high * 100 - said,
      lean: protoLeanLabel(b),
    };
  });
  const drawn = columns.filter((c) => c !== null);

  const furthest = Math.max(
    0,
    ...drawn.flatMap((c) => [Math.abs(c.gap), Math.abs(c.luckLow), Math.abs(c.luckHigh)]),
  );
  const bound = BOUNDS.find((step) => furthest <= step + 1e-9) ?? 100;
  const yOf = (points: number) => MID - (points / bound) * REACH;

  // The zero line's words sit over it at the left, or under it when only
  // that side is free of the first columns' bars.
  const beside = drawn.filter((c) => c.center - BAR / 2 < GUTTER + LINE_LABEL_WIDTH);
  const lineLabelUnder =
    beside.some((c) => c.points >= 0) && !beside.some((c) => c.points < 0);

  /** Words on the chart's canvas halo, as its zone words are. */
  const haloed = (
    key: string,
    words: string,
    x: number,
    y: number,
    fill: string,
    anchor: 'start' | 'middle',
    weight: '500' | '600',
  ) => (
    <G key={key}>
      <SvgText
        x={x}
        y={y}
        fontSize={FONT}
        fontFamily={svgFontFamily}
        fontWeight={weight}
        fill={colors.canvas}
        stroke={colors.canvas}
        strokeWidth={3}
        strokeLinejoin="round"
        textAnchor={anchor}
      >
        {words}
      </SvgText>
      <SvgText
        testID={key}
        x={x}
        y={y}
        fontSize={FONT}
        fontFamily={svgFontFamily}
        fontWeight={weight}
        fill={fill}
        textAnchor={anchor}
      >
        {words}
      </SvgText>
    </G>
  );

  return (
    <View testID="proto-chart-gap">
      {/* The drawing, one image; the columns' buttons lie over it, beside it
          in the tree, so both can be reached. */}
      <View
        style={styles.plot}
        accessible
        accessibilityRole="image"
        accessibilityLabel={describeCalibrationCurve(buckets)}
        testID="proto-gap-plot"
      >
        <View aria-hidden={Platform.OS === 'web'}>
          <Svg width={width} height={PLOT_HEIGHT}>
            {[bound, -bound].map((tick) => (
              <SvgText
                key={tick}
                testID={tick > 0 ? 'proto-gap-tick-top' : 'proto-gap-tick-bottom'}
                x={GUTTER - TICK_GAP}
                y={yOf(tick) + 4}
                fontSize={FONT}
                fontFamily={svgFontFamily}
                fill={colors.textTertiary}
                textAnchor="end"
              >
                {signed(tick)}
              </SvgText>
            ))}

            {/* What happened matched what was said. */}
            <Line
              x1={GUTTER}
              y1={MID}
              x2={width}
              y2={MID}
              stroke={colors.textSecondary}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />

            {drawn.map((c) => {
              const height = Math.max(CAPSULE, yOf(c.luckLow) - yOf(c.luckHigh));
              return (
                <Rect
                  key={`chance-${c.low}`}
                  testID={`proto-gap-chance-${c.low}`}
                  x={c.center - CAPSULE / 2}
                  y={(yOf(c.luckLow) + yOf(c.luckHigh)) / 2 - height / 2}
                  width={CAPSULE}
                  height={height}
                  rx={CAPSULE / 2}
                  fill={colors.textSecondary}
                  fillOpacity={0.16}
                  stroke={colors.textTertiary}
                  strokeWidth={1}
                />
              );
            })}

            {namesZones &&
              haloed('proto-gap-under', 'Underconfident', GUTTER, FONT, colors.underText, 'start', '600')}
            {namesZones &&
              haloed('proto-gap-over', 'Overconfident', GUTTER, PLOT_HEIGHT - 4, colors.overText, 'start', '600')}
            {haloed(
              'proto-gap-line-label',
              'As often as you said',
              GUTTER,
              lineLabelUnder ? MID + 15 : MID - 6,
              colors.textSecondary,
              'start',
              '500',
            )}

            {drawn.map((c) => (
              <Path
                key={`bar-${c.low}`}
                testID={`proto-gap-bar-${c.low}`}
                d={barPath(c.center - BAR / 2, MID, yOf(c.gap))}
                fill={rangeMarkColor(c.b)}
              />
            ))}
            {drawn.map((c) =>
              haloed(
                `proto-gap-points-${c.low}`,
                signed(c.points),
                c.center,
                c.points < 0 ? yOf(c.gap) + 14 : yOf(c.gap) - 5,
                c.lean?.color ?? colors.textSecondary,
                'middle',
                '600',
              ),
            )}
          </Svg>
        </View>
      </View>

      <View style={styles.columns}>
        {EDGES.map((low, i) => {
          const c = columns[i];
          const label = `${low}–${low + 20}%`;
          const words = (pressed: boolean) => (
            <View style={[styles.words, pressed && styles.pressed]}>
              {/* Breaks after its dash when the column is narrow, as the
                  coverage row's does. */}
              <Text
                style={styles.range}
                numberOfLines={3}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                maxFontSizeMultiplier={CARD_MAX_SCALE}
              >
                {label}
              </Text>
              <Text
                style={c ? styles.count : styles.countEmpty}
                numberOfLines={1}
                maxFontSizeMultiplier={CARD_MAX_SCALE}
              >
                {c ? localCount(c.b.total_resolved) : 'none'}
              </Text>
            </View>
          );
          const spoken = c
            ? `${label}: ${localCount(c.b.total_resolved)} scored, ${spokenGap(c.points)}` +
              `${c.lean ? `, ${c.lean.word}` : ''}.`
            : `${label}: none yet`;
          if (c && onSelectRange) {
            return (
              <Pressable
                key={low}
                testID={`proto-gap-${low}`}
                onPress={() => onSelectRange(low)}
                accessibilityRole="button"
                accessibilityLabel={`${spoken} Show them.`}
                style={styles.column}
              >
                {({ pressed }) => words(pressed)}
              </Pressable>
            );
          }
          return (
            <View
              key={low}
              testID={`proto-gap-${low}`}
              style={styles.column}
              accessible
              accessibilityLabel={spoken}
            >
              {words(false)}
            </View>
          );
        })}
      </View>

      {onSelectRange && buckets.length > 0 && (
        <Text style={styles.hint} testID="proto-gap-tap-hint">
          Tap a range to see the predictions behind it.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: PLOT_HEIGHT, left: 0, position: 'absolute', right: 0, top: 0 },
  columns: { flexDirection: 'row', marginLeft: GUTTER },
  // The whole column is the target, its bar included.
  column: { flex: 1, paddingTop: PLOT_HEIGHT },
  // A label broken over two lines makes every column taller: the counts keep
  // to the bottom edge, level across the row.
  words: {
    alignItems: 'center',
    borderRadius: radius.sm,
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingVertical: space.xs,
  },
  pressed: { backgroundColor: colors.surfaceSunken },
  range: { ...type.caption, ...lastLineSlack, color: colors.textSecondary, textAlign: 'center' },
  count: {
    ...type.subhead,
    ...lastLineSlack,
    ...tabularNums,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  countEmpty: {
    ...type.footnote,
    ...lastLineSlack,
    color: colors.textTertiary,
    lineHeight: type.subhead.lineHeight,
  },
  hint: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.xs },
});
