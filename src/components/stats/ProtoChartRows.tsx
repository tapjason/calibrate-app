import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';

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

interface ProtoChartRowsProps {
  buckets: readonly BucketStat[];
  /** The measured width of the chart's box. */
  width: number;
  /** Opens a range's predictions, by its lower edge. */
  onSelectRange?: (low: number) => void;
}

const EDGES = [0, 20, 40, 60, 80] as const;

/** "80–100%" at subhead semibold with tabular figures is about 67 wide. */
const LABEL_WIDTH = 70;
/** A tabular figure at footnote, and " of " beside the two counts. */
const COUNT_FIGURE = 8.7;
const COUNT_OF = 18;
const GAP = space.sm;

const TRACK_HEIGHT = 20;
const MID = TRACK_HEIGHT / 2;
/** Room at each end of the track for a mark at 0% or 100%. */
const INSET = 7;
const CAPSULE = 10;
const DOT_R = 6;
/** The legend's ring, 10 across with its 1.5 border inside. */
const RING_STROKE = 1.5;
const RING_R = 5 - RING_STROKE / 2;
const WORD_HEIGHT = type.caption.lineHeight;
/** Half of "too cautious" at caption semibold (70 wide), so it stays inside. */
const WORD_HALF = 36;

/**
 * PROTOTYPE ONLY, design B of the chart A/B test of 2026-12-22: "Said and
 * happened, row by row". One row a range, a hollow ring at what was said and
 * a filled dot at what happened, over the same grey luck bar the chart draws.
 */
export function ProtoChartRows({ buckets, width, onSelectRange }: ProtoChartRowsProps) {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(Math.max(fontScale, 1), CARD_MAX_SCALE);
  const byLow = new Map(buckets.map((b) => [b.low, b]));

  const countText = (b: BucketStat) =>
    `${localCount(b.resolved_yes)} of ${localCount(b.total_resolved)}`;
  const mostFigures = Math.max(4, ...buckets.map((b) => countText(b).length - ' of '.length));
  const labelWidth = Math.ceil(LABEL_WIDTH * scale);
  const countWidth = Math.ceil((mostFigures * COUNT_FIGURE + COUNT_OF) * scale);
  const trackWidth = Math.max(0, width - labelWidth - countWidth - 2 * GAP);
  const xOf = (percent: number) => INSET + (percent / 100) * (trackWidth - 2 * INSET);

  return (
    <View testID="proto-chart-rows">
      {/* The rows are buttons, so the whole chart's description can't sit on
          the box around them: the legend carries it. */}
      <View
        style={styles.legend}
        accessible
        accessibilityRole="image"
        accessibilityLabel={describeCalibrationCurve(buckets)}
        testID="proto-chart-legend"
      >
        <View style={styles.legendItem}>
          <View style={styles.legendRing} />
          <Text style={styles.legendText}>what you said</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} />
          <Text style={styles.legendText}>what happened</Text>
        </View>
      </View>

      {EDGES.map((low) => {
        const b = byLow.get(low);
        const label = `${low}–${low + 20}%`;
        const lean = b ? protoLeanLabel(b) : null;
        const said = b ? xOf(b.stated_confidence_mean) : 0;
        const happened = b ? xOf(b.actual_rate * 100) : 0;
        const luckLeft = b ? xOf(b.chance_low * 100) : 0;
        const luckRight = b ? xOf(b.chance_high * 100) : 0;
        const luckWidth = Math.max(CAPSULE, luckRight - luckLeft);
        const mark = b ? rangeMarkColor(b) : colors.textSecondary;

        const content = (
          <View style={styles.row}>
            <Text
              style={[styles.label, { width: labelWidth }]}
              numberOfLines={1}
              maxFontSizeMultiplier={CARD_MAX_SCALE}
            >
              {label}
            </Text>
            <View aria-hidden={Platform.OS === 'web'}>
              <Svg width={trackWidth} height={TRACK_HEIGHT + (lean ? WORD_HEIGHT : 0)}>
                {b ? (
                  <>
                    <Rect
                      testID={`proto-row-chance-${low}`}
                      x={(luckLeft + luckRight) / 2 - luckWidth / 2}
                      y={MID - CAPSULE / 2}
                      width={luckWidth}
                      height={CAPSULE}
                      rx={CAPSULE / 2}
                      fill={colors.textSecondary}
                      fillOpacity={0.16}
                      stroke={colors.textTertiary}
                      strokeWidth={1}
                    />
                    <Line
                      x1={xOf(0)}
                      y1={MID}
                      x2={xOf(100)}
                      y2={MID}
                      stroke={colors.hairline}
                      strokeWidth={1}
                    />
                    <Line
                      x1={said}
                      y1={MID}
                      x2={happened}
                      y2={MID}
                      stroke={mark}
                      strokeWidth={3}
                    />
                    <Circle
                      testID={`proto-row-said-${low}`}
                      cx={said}
                      cy={MID}
                      r={RING_R}
                      fill={colors.canvas}
                      stroke={colors.textSecondary}
                      strokeWidth={RING_STROKE}
                    />
                    <Circle
                      testID={`proto-row-happened-${low}`}
                      cx={happened}
                      cy={MID}
                      r={DOT_R}
                      fill={mark}
                    />
                    {lean && (
                      <SvgText
                        testID={`proto-row-lean-${low}`}
                        // Under the gap it names, kept inside the track.
                        x={Math.min(
                          trackWidth - WORD_HALF,
                          Math.max(WORD_HALF, (said + happened) / 2),
                        )}
                        y={TRACK_HEIGHT + type.caption.fontSize}
                        fontSize={type.caption.fontSize}
                        fontFamily={svgFontFamily}
                        fontWeight="600"
                        fill={lean.color}
                        textAnchor="middle"
                      >
                        {lean.word}
                      </SvgText>
                    )}
                  </>
                ) : (
                  <Line
                    x1={xOf(0)}
                    y1={MID}
                    x2={xOf(100)}
                    y2={MID}
                    stroke={colors.textTertiary}
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                )}
              </Svg>
            </View>
            <Text
              style={[styles.count, { width: countWidth }, !b && styles.countEmpty]}
              numberOfLines={1}
              maxFontSizeMultiplier={CARD_MAX_SCALE}
            >
              {b ? countText(b) : 'none'}
            </Text>
          </View>
        );

        const spoken = b
          ? `${label}: you said about ${Math.round(b.stated_confidence_mean)}%, ` +
            `${countText(b)} happened${lean ? `, ${lean.word}` : ''}.`
          : `${label}: none yet`;

        // An empty range has nothing behind it to open.
        if (b && onSelectRange) {
          return (
            <Pressable
              key={low}
              testID={`proto-row-${low}`}
              onPress={() => onSelectRange(low)}
              accessibilityRole="button"
              accessibilityLabel={`${spoken} Show them.`}
              style={({ pressed }) => [styles.target, pressed && styles.pressed]}
            >
              {content}
            </Pressable>
          );
        }
        return (
          <View
            key={low}
            testID={`proto-row-${low}`}
            style={styles.target}
            accessible
            accessibilityLabel={spoken}
          >
            {content}
          </View>
        );
      })}

      {/* The scale, under the track only. */}
      <View style={{ marginLeft: labelWidth + GAP }} aria-hidden={Platform.OS === 'web'}>
        <Svg width={trackWidth} height={type.caption.lineHeight}>
          {([
            [0, 'start', 0],
            [50, 'middle', xOf(50)],
            [100, 'end', trackWidth],
          ] as const).map(([percent, anchor, x]) => (
            <SvgText
              key={percent}
              x={x}
              y={type.caption.fontSize}
              fontSize={type.caption.fontSize}
              fontFamily={svgFontFamily}
              fill={colors.textTertiary}
              textAnchor={anchor}
            >
              {`${percent}%`}
            </SvgText>
          ))}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.lg,
    rowGap: space.xs,
    marginTop: space.xs,
    marginBottom: space.xs,
  },
  legendItem: { alignItems: 'center', flexDirection: 'row', gap: space.xs },
  legendRing: {
    borderColor: colors.textSecondary,
    borderRadius: radius.pill,
    borderWidth: RING_STROKE,
    height: 10,
    width: 10,
  },
  legendDot: {
    backgroundColor: colors.textPrimary,
    borderRadius: radius.pill,
    height: 10,
    width: 10,
  },
  legendText: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary },
  target: { borderRadius: radius.sm, justifyContent: 'center', minHeight: 44, paddingVertical: space.xs },
  pressed: { backgroundColor: colors.surfaceSunken },
  // From the top: the range and the count stay level with the track when a
  // word sits under it.
  row: { alignItems: 'flex-start', flexDirection: 'row', gap: GAP },
  label: { ...type.subhead, ...lastLineSlack, ...tabularNums, color: colors.textPrimary, fontWeight: '600' },
  count: {
    ...type.footnote,
    ...lastLineSlack,
    ...tabularNums,
    color: colors.textSecondary,
    lineHeight: TRACK_HEIGHT,
    textAlign: 'right',
  },
  countEmpty: { color: colors.textTertiary },
});
