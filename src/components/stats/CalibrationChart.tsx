import { useEffect, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  G,
  Line,
  Polygon,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { FoldBody } from '@/components/ui/FoldBody';
import { FoldToggle } from '@/components/ui/FoldToggle';
import { haptics } from '@/components/ui/haptics';
import { holdRanges } from '@/components/ui/holdRanges';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, svgFontFamily, type } from '@/constants/theme';
import { MIN_N_BAND, type BucketStat } from '@/types';

import { describeCalibrationCurve } from './chartDescription';
import { ProtoChartGap } from './ProtoChartGap';
import { ProtoChartRows } from './ProtoChartRows';
import { protoLeanLabel } from './protoLeanLabel';
import { rangeMarkColor } from './rangeLean';

interface CalibrationChartProps {
  /** Non-empty buckets. Empty renders the ghost chart: frame, regions, diagonal. */
  buckets: BucketStat[];
  /**
   * Play the `reveal` motion (DESIGN_SYSTEM §6.1): the line draws in over
   * 400 ms, then the dots land 60 ms apart. Only for reveal moments — the
   * Warmup verdict — never on an ordinary visit to Stats.
   */
  animateIn?: boolean;
  /**
   * Whether the zones are named "Overconfident" and "Underconfident". Left
   * out, they are on the empty chart and once a range has 10 answers (D63).
   * The Warm-up sets it: its ten answers never fill a range, and its own
   * rule names a lean or doesn't.
   */
  zoneWords?: boolean;
  /**
   * Where "Each dot is one range…" sits: under the chart (the Warm-up's and
   * trivia's), or, set, as the first line inside "How to read this chart"
   * (Insights, D94: the tab showed too much text before a tap).
   */
  glanceInKey?: boolean;
  /**
   * PROTOTYPE ONLY (`proto.chart`, Insights only): 'a' the scatter with less
   * on it, 'b' a row a range, 'c' a column a range; anything else, this chart.
   */
  variant?: string | null;
  /** PROTOTYPE ONLY: designs b and c open a range's predictions themselves. */
  onSelectRange?: (low: number) => void;
}

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedG = Animated.createAnimatedComponent(G);

const DRAW_MS = 400;
const DOT_STAGGER_MS = 60;
const DOT_FADE_MS = 200;

// Plot geometry. The drawing area is stated 0–100% on x and actual 0–100% on
// y; padding leaves room for the axis ticks, and above and below them for the
// axis titles (owner's note #3: titles on the axes instead of words in the
// key). The plot is as wide and as tall as it was before the titles; the
// drawing grows by their two bands, and by the room a full-size dot at 0%
// needs over the x ticks.
const PAD_LEFT = 34;
const PAD_RIGHT = 12;
const TICK_FONT = type.caption.fontSize; // DESIGN_SYSTEM §3: 12pt is the chart minimum.
/** A dot's radius runs from the smallest range's to the largest's (by n). */
const DOT_R_MIN = 4;
const DOT_R_MAX = 10;
const DOT_STROKE = 1.5;
/** How far the largest dot reaches past its centre, its outline included. */
const DOT_REACH = DOT_R_MAX + DOT_STROKE / 2;
/** Over the plot: room for a full-size dot at 100% and the "100" tick's top half. */
const PLOT_PAD_TOP = 12;
/**
 * The x ticks' baseline under the plot: the tops of their figures (about
 * three quarters of the size up) 2 below a full-size dot at 0% happened,
 * which sits on the plot's bottom edge. At 17 such a dot covered "80%" (the
 * review of 1.2.0).
 */
const X_TICK_BASELINE = Math.ceil(DOT_REACH + 2 + TICK_FONT * 0.75);
/** Under the plot: room for that dot and the x ticks under it. */
const PLOT_PAD_BOTTOM = X_TICK_BASELINE + 11;
/**
 * The plot is this much shorter than the chart is wide, as it was when the
 * drawing was square (12 over it, 28 under it): a dot keeps its place on
 * every chart, and the room the dots need is added to the drawing.
 */
const PLOT_HEIGHT_SHORTFALL = 40;
/** The axis titles, a point over the ticks. */
const AXIS_TITLE_FONT = TICK_FONT + 1;
/** The band above the plot for "What happened", its baseline in that band. */
const Y_TITLE_BAND = 22;
const Y_TITLE_BASELINE = AXIS_TITLE_FONT + 1;
/** The band below the x ticks for "What you said", its baseline under the plot. */
const X_TITLE_BAND = 16;
const X_TITLE_BASELINE = X_TICK_BASELINE + 20;
const PAD_TOP = PLOT_PAD_TOP + Y_TITLE_BAND;
const PAD_BOTTOM = PLOT_PAD_BOTTOM + X_TITLE_BAND;
/** The y ticks end 5 left of the plot; their numbers, set right-aligned. */
const Y_TICK_GAP = 5;
/**
 * Where "What happened" starts: the left edge of the widest y tick, "100",
 * estimated at 0.55 of the tick size a figure, so the title stands over the
 * column of numbers it names.
 */
const Y_TITLE_X = Math.max(0, PAD_LEFT - Y_TICK_GAP - 3 * TICK_FONT * 0.55);
// Ticks at the bucket edges, so each dot sits between two gridlines.
const TICKS = [0, 20, 40, 60, 80, 100];
// The chance capsule (roadmap D4): a soft bar, no end caps (DESIGN_SYSTEM §7.2).
const CHANCE_WIDTH = 10;

/**
 * The stated-confidence tick label: "80%" where there's room, "80" where the
 * ticks are close. At 320pt "80%" and the end-anchored "100%" ran together as
 * "80%100%" (2026-10-09 dry run); the y axis already reads as plain numbers.
 */
const X_TICK_PERCENT_MIN_GAP = 52;
export function xTickLabel(t: number, tickGap: number): string {
  return tickGap >= X_TICK_PERCENT_MIN_GAP ? `${t}%` : String(t);
}

/**
 * Below this gap between ticks, only every other tick is labelled (0, 40,
 * 80): in a narrow chart "80" and "100" ran together as "80100" (playtest
 * 2026-11-08, finding 4). The gridlines all stay.
 */
const TICK_LABEL_MIN_GAP = 34;
/** Up the side the labels stack, so they need only a line's height. */
const Y_TICK_LABEL_MIN_GAP = TICK_FONT + 5;
export function tickLabelled(index: number, tickGap: number, minGap = TICK_LABEL_MIN_GAP): boolean {
  return tickGap >= minGap || index % 2 === 0;
}

/**
 * The calibration curve: stated confidence (x) vs. actual hit rate (y).
 *
 * Three channels for every meaning, never colour alone (DESIGN_SYSTEM §7.2):
 * the region *below* the diagonal is tinted warm and labelled Overconfident,
 * the region above is tinted cool and labelled Underconfident, and each dot is
 * coloured by the side the engine says it's on (`BucketStat.direction`) —
 * position + tint + words. The two words show on the empty chart and once
 * some range has MIN_N_BAND answers (D63); until then the tints are the
 * frame, not a lean mark. A dot under MIN_N_BAND answers is grey: no lean
 * mark below 10, as no lean word (roadmap D58). A dot's size says how many
 * answers it holds, and its grey bar how far luck alone could move it; the
 * "n=…" labels went (owner's note #4: the dots didn't make sense at a
 * glance), and "Show the counts" and the spoken description give each n.
 *
 * Axis titles, "What happened" over the y axis and "What you said" under the
 * x axis, in place of the key's "Across… Up…" sentence (owner's note #3).
 *
 * Behind each dot, a soft grey capsule (roadmap D4): where a perfectly
 * calibrated forecaster's dot lands 8 times in 10 at that confidence and that
 * n (the central 80%, the one lean rule of roadmap D35: a dot is coloured as a
 * lean only outside it). A dot inside it is as close to the diagonal as
 * chance allows; a dot of 5
 * gets a long capsule, which is the point. The engine computes the range
 * (`BucketStat.chance_low/high`); this only draws it.
 *
 * With no buckets it still draws the frame, the regions and the diagonal: a
 * ghost chart that shows what's coming instead of an italic placeholder.
 *
 * react-native-svg, so it draws identically on web and native.
 */
export function CalibrationChart({
  buckets,
  animateIn = false,
  zoneWords,
  glanceInKey = false,
  variant = null,
  onSelectRange,
}: CalibrationChartProps) {
  const tidy = variant === 'a';
  const reduceMotion = useReducedMotion();
  const animate = animateIn && !reduceMotion;
  const [width, setWidth] = useState(0);
  // The key is folded behind a toggle (owner, 2026-11-23: 85 words under the chart).
  const [showKey, setShowKey] = useState(false);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  // The plot as tall as it was when the drawing was square, and the bands
  // over and under it added to the drawing's height.
  const innerW = Math.max(0, width - PAD_LEFT - PAD_RIGHT);
  const innerH = Math.max(0, width - PLOT_HEIGHT_SHORTFALL);
  const height = innerH + PAD_TOP + PAD_BOTTOM;

  const xOf = (conf: number) => PAD_LEFT + (conf / 100) * innerW;
  const yOf = (rate: number) => PAD_TOP + (1 - rate) * innerH;
  /** A bucket's chance capsule: its left edge, top and height. */
  const chanceBox = (b: { stated_confidence_mean: number; chance_low: number; chance_high: number }) => {
    const y0 = yOf(b.chance_high);
    const y1 = yOf(b.chance_low);
    const h = Math.max(CHANCE_WIDTH, y1 - y0);
    return { x: xOf(b.stated_confidence_mean) - CHANCE_WIDTH / 2, y: (y0 + y1) / 2 - h / 2, h };
  };

  const points = [...buckets].sort(
    (a, b) => a.stated_confidence_mean - b.stated_confidence_mean,
  );
  // The reveal ends on a Rigid tap as the last dot lands (DESIGN_SYSTEM §6.1).
  // Reduce Motion drops the motion but keeps the haptic, so it fires at once.
  const dotCount = points.length;
  const drawn = width > 0;
  useEffect(() => {
    if (!animateIn || !drawn || dotCount === 0) return;
    const landed = reduceMotion ? 0 : DRAW_MS + (dotCount - 1) * DOT_STAGGER_MS + DOT_FADE_MS;
    const timer = setTimeout(haptics.reveal, landed);
    return () => clearTimeout(timer);
  }, [animateIn, drawn, dotCount, reduceMotion]);

  const maxN = points.reduce((m, b) => Math.max(m, b.total_resolved), 1);
  const radiusOf = (n: number) => DOT_R_MIN + (n / maxN) * (DOT_R_MAX - DOT_R_MIN);

  const coords = points.map((b) => [xOf(b.stated_confidence_mean), yOf(b.actual_rate)]);
  const polyline = coords.map(([x, y]) => `${x},${y}`).join(' ');
  const lineLength = coords.reduce(
    (sum, [x, y], i) =>
      i === 0 ? 0 : sum + Math.hypot(x - coords[i - 1][0], y - coords[i - 1][1]),
    0,
  );

  const left = xOf(0);
  const right = xOf(100);
  const top = yOf(1);
  const bottom = yOf(0);
  // The zone words wait for a range the lean rule can name (D58's 10), as
  // the dots' colours and the caption's key do: "Overconfident" over one late
  // bus read as a verdict, believed 3 of 7 against 6 for the plain counts
  // (blind playtest 2026-11-14, finding 11). The tints and the line stay.
  const namesZones =
    zoneWords ?? (points.length === 0 || points.some((p) => p.total_resolved >= MIN_N_BAND));
  const tickGapX = (right - left) / (TICKS.length - 1);
  const tickGapY = (bottom - top) / (TICKS.length - 1);
  // What a dot is (owner's note #4), only once one is drawn. Outside the
  // chart's image element either way, so VoiceOver reads it too.
  const glance =
    buckets.length > 0 ? (
      <Text style={styles.glance} testID="chart-glance">
        {holdRanges(
          'Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said.',
        )}
      </Text>
    ) : null;

  return (
    <View style={styles.wrap}>
    {variant === 'b' || variant === 'c' ? (
    // Not one image: its ranges are buttons, so the description sits inside.
    <View onLayout={onLayout} testID="calibration-chart">
      {width > 0 && variant === 'b' && (
        <ProtoChartRows buckets={buckets} width={width} onSelectRange={onSelectRange} />
      )}
      {width > 0 && variant === 'c' && (
        <ProtoChartGap
          buckets={buckets}
          width={width}
          namesZones={namesZones}
          onSelectRange={onSelectRange}
        />
      )}
    </View>
    ) : (
    <View
      onLayout={onLayout}
      testID="calibration-chart"
      accessible
      accessibilityRole="image"
      accessibilityLabel={describeCalibrationCurve(buckets)}
    >
      {width > 0 ? (
        // The wrapper's label describes the whole curve. iOS already treats
        // an accessible View's children as one element; web doesn't, and read
        // every tick and (with its halo) every zone word twice (roadmap step 42).
        <View aria-hidden={Platform.OS === 'web'}>
          <Svg width={width} height={height}>
            {/* The axis titles (owner's note #3), level and plain: the y
                axis's over its top left, starting where its tick numbers
                do, and the x axis's centred under its ticks. */}
            <SvgText
              testID="axis-title-y"
              x={Y_TITLE_X}
              y={Y_TITLE_BASELINE}
              fontSize={AXIS_TITLE_FONT}
              fontFamily={svgFontFamily}
              fill={colors.textSecondary}
              textAnchor="start"
            >
              What happened
            </SvgText>
            <SvgText
              testID="axis-title-x"
              x={(left + right) / 2}
              y={bottom + X_TITLE_BASELINE}
              fontSize={AXIS_TITLE_FONT}
              fontFamily={svgFontFamily}
              fill={colors.textSecondary}
              textAnchor="middle"
            >
              What you said
            </SvgText>

            {/* Regions: below the diagonal = overconfident (warm), above =
                underconfident (cool). Faint — they're context, not data. */}
            {!tidy && (
              <>
                <Polygon
                  testID="region-over"
                  points={`${left},${bottom} ${right},${bottom} ${right},${top}`}
                  fill={colors.overMark}
                  fillOpacity={0.07}
                />
                <Polygon
                  testID="region-under"
                  points={`${left},${bottom} ${left},${top} ${right},${top}`}
                  fill={colors.underMark}
                  fillOpacity={0.07}
                />
              </>
            )}

            {TICKS.map((t, i) => (
              <G key={t}>
                <Line
                  x1={xOf(t)}
                  y1={top}
                  x2={xOf(t)}
                  y2={bottom}
                  stroke={colors.hairline}
                  strokeWidth={1}
                />
                <Line
                  x1={left}
                  y1={yOf(t / 100)}
                  x2={right}
                  y2={yOf(t / 100)}
                  stroke={colors.hairline}
                  strokeWidth={1}
                />
                {tickLabelled(i, tickGapY, Y_TICK_LABEL_MIN_GAP) && (
                  <SvgText
                    x={left - Y_TICK_GAP}
                    y={yOf(t / 100) + 4}
                    fontSize={TICK_FONT}
                    fontFamily={svgFontFamily}
                    fill={colors.textTertiary}
                    textAnchor="end"
                  >
                    {t}
                  </SvgText>
                )}
                {tickLabelled(i, tickGapX) && (
                <SvgText
                  testID={`x-tick-${t}`}
                  x={xOf(t)}
                  y={bottom + X_TICK_BASELINE}
                  fontSize={TICK_FONT}
                  fontFamily={svgFontFamily}
                  fill={colors.textTertiary}
                  // The last label hangs left of its tick so "100%" isn't
                  // clipped by the right edge.
                  textAnchor={t === 100 ? 'end' : 'middle'}
                >
                  {xTickLabel(t, tickGapX)}
                </SvgText>
                )}
              </G>
            ))}


            {/* Perfect calibration. */}
            <Line
              x1={left}
              y1={bottom}
              x2={right}
              y2={top}
              stroke={colors.textSecondary}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />

            {/* Chance capsules, under the line and the dots: context, not data. */}
            {points.map((b) => {
              const { x, y, h } = chanceBox(b);
              return (
                <Rect
                  key={`chance-${b.low}`}
                  testID={`chance-${b.low}`}
                  x={x}
                  y={y}
                  width={CHANCE_WIDTH}
                  height={h}
                  rx={CHANCE_WIDTH / 2}
                  fill={colors.textSecondary}
                  fillOpacity={0.16}
                  // The outline carries the contrast (roadmap D47, WCAG 1.4.11):
                  // the faint fill alone was about 1.2:1, and the caption asks
                  // you to judge every dot by these. textTertiary clears 4.6:1
                  // on the canvas and on both region tints, light and dark.
                  stroke={colors.textTertiary}
                  strokeWidth={1}
                />
              );
            })}

            {/* The region labels over the luck bars, not under them: a bar
                at 60–80% ran through "Overconfident" (blind playtest
                2026-11-13c, finding 23). The dots still go on top. */}
            {/* Each word on a canvas halo: over its
                region's tint, the grid lines and a luck bar, overText read
                4.27:1 in light, under the 4.5:1 text needs; on the canvas it
                is 4.62:1 (step 195). Both words, so they look alike. */}
            {namesZones && (
              <>
                <SvgText
                  x={right - 8}
                  y={bottom - 10}
                  fontSize={TICK_FONT}
                  fontFamily={svgFontFamily}
                  fontWeight="600"
                  fill={colors.canvas}
                  stroke={colors.canvas}
                  strokeWidth={3}
                  strokeLinejoin="round"
                  textAnchor="end"
                  testID="region-label-over-halo"
                >
                  Overconfident
                </SvgText>
                <SvgText
                  x={right - 8}
                  y={bottom - 10}
                  fontSize={TICK_FONT}
                  fontFamily={svgFontFamily}
                  fontWeight="600"
                  fill={colors.overText}
                  textAnchor="end"
                  testID="region-label-over"
                >
                  Overconfident
                </SvgText>
              </>
            )}
            {namesZones && (
              <>
                <SvgText
                  x={left + 8}
                  y={top + 18}
                  fontSize={TICK_FONT}
                  fontFamily={svgFontFamily}
                  fontWeight="600"
                  fill={colors.canvas}
                  stroke={colors.canvas}
                  strokeWidth={3}
                  strokeLinejoin="round"
                  textAnchor="start"
                  testID="region-label-under-halo"
                >
                  Underconfident
                </SvgText>
                <SvgText
                  x={left + 8}
                  y={top + 18}
                  fontSize={TICK_FONT}
                  fontFamily={svgFontFamily}
                  fontWeight="600"
                  fill={colors.underText}
                  textAnchor="start"
                  testID="region-label-under"
                >
                  Underconfident
                </SvgText>
              </>
            )}

            {/* Connecting line: neutral and thin — five buckets are not a
                function, the dots are the data. */}
            {points.length > 1 && !tidy ? (
              animate ? (
                <DrawnLine points={polyline} length={lineLength} />
              ) : (
                <Polyline
                  testID="calibration-curve-line"
                  points={polyline}
                  fill="none"
                  stroke={colors.textTertiary}
                  strokeWidth={1.5}
                />
              )
            ) : null}

            {/* PROTOTYPE, design a: a leaning range named beside its dot, on
                the zone words' halo and under the dots. */}
            {tidy &&
              points.map((b) => {
                const lean = protoLeanLabel(b);
                if (!lean) return null;
                const onLeft = b.stated_confidence_mean >= 60;
                const cx = xOf(b.stated_confidence_mean);
                const cy = yOf(b.actual_rate);
                const away = radiusOf(b.total_resolved) + DOT_STROKE / 2 + 5;
                // Beside its dot, unless another range's dot is there: at 87%
                // said and 71%, both near 65% happened, the green dot covered
                // "too sure". Then on the dot's own outer side, under it when
                // too sure and over it when too cautious, clear of its bar.
                const wordWidth = lean.word.length * 5.9;
                const from = onLeft ? cx - away - wordWidth : cx + away;
                const taken = points.some((other) => {
                  if (other === b) return false;
                  const reach = radiusOf(other.total_resolved) + DOT_STROKE;
                  const ox = xOf(other.stated_confidence_mean);
                  return (
                    ox + reach > from &&
                    ox - reach < from + wordWidth &&
                    Math.abs(yOf(other.actual_rate) - cy) < reach + TICK_FONT / 2
                  );
                });
                const below = b.direction === 'overconfident';
                const label = {
                  x: taken ? cx : cx + (onLeft ? -away : away),
                  // Its lower-case letters centred on the dot, or its edge
                  // 5 from it.
                  y: taken
                    ? cy + (below ? away + TICK_FONT * 0.75 : -away)
                    : cy + TICK_FONT * 0.33,
                  fontSize: TICK_FONT,
                  fontFamily: svgFontFamily,
                  fontWeight: '600',
                  textAnchor: taken ? 'middle' : onLeft ? 'end' : 'start',
                } as const;
                return (
                  <G key={`lean-${b.low}`}>
                    <SvgText
                      {...label}
                      fill={colors.canvas}
                      stroke={colors.canvas}
                      strokeWidth={3}
                      strokeLinejoin="round"
                    >
                      {lean.word}
                    </SvgText>
                    <SvgText {...label} fill={lean.color} testID={`dot-lean-${b.low}`}>
                      {lean.word}
                    </SvgText>
                  </G>
                );
              })}

            {points.map((b, i) => {
              const cx = xOf(b.stated_confidence_mean);
              const cy = yOf(b.actual_rate);
              const r = radiusOf(b.total_resolved);
              return (
                <DotGroup key={b.low} animate={animate} delay={DRAW_MS + i * DOT_STAGGER_MS}>
                  <Circle
                    testID={`point-${b.low}`}
                    cx={cx}
                    cy={cy}
                    r={r}
                    // No lean colour under 10 answers (roadmap D58): a range
                    // that thin is grey, whichever side of its bar it fell.
                    fill={rangeMarkColor(b)}
                    stroke={colors.surface}
                    strokeWidth={DOT_STROKE}
                  />
                </DotGroup>
              );
            })}
          </Svg>
        </View>
      ) : null}
    </View>
    )}

      {/* What a dot is, in view without opening the key (owner's note #4:
          the dots didn't make sense at a glance), on the Warm-up and trivia.
          Insights keeps it in the key (D94). */}
      {!glanceInKey && glance}

      {/* The key sits outside the chart's one accessible element, so its
          button stays reachable. */}
      {/* "Hide the key", not "Hide": the open toggle's only name (code
          review 2026-11-23). */}
      <FoldToggle
        label="How to read this chart"
        openLabel="Hide the key"
        expanded={showKey}
        onPress={() => setShowKey((v) => !v)}
        style={styles.keyToggle}
        testID="chart-key-toggle"
      />
      <FoldBody expanded={showKey}>
      {/* Insights' glance line opens the key, its first line (D94). */}
      {glanceInKey && glance}
      {/* The key names only what's drawn: the ghost chart has no bars yet
          (roadmap step 68). */}
      {/* The axes say what across and up are (owner's note #3), so the key
          opens on the line. */}
      <Text style={styles.caption} testID="chart-caption">
        Dashed line: perfectly calibrated.
        {/* What a dot's size means, once one is drawn (owner's note #4: the
            n labels went). */}
        {buckets.length > 0 && ' Bigger dots hold more answers.'}
        {buckets.length > 0 &&
          ' Grey bars: where a perfectly calibrated dot lands 8 times in 10 with that many predictions. A dot inside its bar can’t be told apart from perfect calibration.'}
        {/* Only when one is drawn (roadmap D58): nothing else says why a dot
            is grey. Log's track record and the card's label use the same words. */}
        {/* What the colours mean (D62): the caption named grey only (blind
            playtest 2026-11-13d, run 6). Position and the region words carry
            it too, never colour alone. */}
        {buckets.some((b) => b.total_resolved >= MIN_N_BAND) &&
          ' Orange, below the line: too sure. Blue, above it: too cautious. Green: no clear lean, within luck or no more than 5 points off.'}
        {buckets.some((b) => b.total_resolved < MIN_N_BAND) &&
          ' A grey dot has fewer than 10 answers, too few to read yet.'}
      </Text>
      </FoldBody>
    </View>
  );
}

const styles = StyleSheet.create({
  // About square (its height is its width plus PAD_TOP + PAD_BOTTOM −
  // PLOT_HEIGHT_SHORTFALL: 43 at 12 pt ticks, the axis titles' two bands and
  // the room a full-size dot at 0% needs over the x ticks), so cap it: on a
  // tablet or wide web window a full-width chart would push everything else
  // below the fold.
  wrap: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  // `lastLineSlack`: under the chart, far enough down Insights that iOS could
  // leave a caption's last line undrawn (How scoring works, 1.3.0).
  caption: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: 4 },
  glance: { ...type.footnote, ...lastLineSlack, color: colors.textSecondary, marginTop: space.xs },
  keyToggle: { marginTop: space.xs },
});

/** The connecting line, drawn in by animating its dash offset. */
function DrawnLine({ points, length }: { points: string; length: number }) {
  const offset = useSharedValue(length);
  useEffect(() => {
    offset.value = withTiming(0, { duration: DRAW_MS });
  }, [offset]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  return (
    <AnimatedPolyline
      testID="calibration-curve-line"
      points={points}
      fill="none"
      stroke={colors.textTertiary}
      strokeWidth={1.5}
      strokeDasharray={`${length} ${length}`}
      animatedProps={animatedProps}
    />
  );
}

/** A dot, fading in after the line when animating. */
function DotGroup({
  animate,
  delay,
  children,
}: {
  animate: boolean;
  delay: number;
  children: React.ReactNode;
}) {
  const opacity = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) opacity.value = withDelay(delay, withTiming(1, { duration: DOT_FADE_MS }));
  }, [animate, delay, opacity]);
  const animatedProps = useAnimatedProps(() => ({ opacity: opacity.value }));
  return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
}
