import Svg, { Circle, Line, Rect, Text as SvgText } from 'react-native-svg';

import { colors, svgFontFamily, type } from '@/constants/theme';
import type { BucketStat } from '@/types';

import { LEAN_TEXT, LEAN_WORDS, rangeLean, rangeMarkColor, type RangeLean } from './rangeLean';

/** The band the marks share at the default text size: the label's own line. */
export const TRACK_HEIGHT = 20;
/** Room at each end of the track for a dot at 0% or 100%. */
const INSET = 7;
const DOT_R = 6;
const CAPSULE = 10;
/** What was said: upright, so it is no dot, and drawn over the dot. */
export const TICK_WIDTH = 2;
const TICK_HEIGHT = 18;
/** The page showing either side of it, so it reads on the dot and the capsule. */
const TICK_EDGE = 1;
/** Half of each word at 12 pt semibold (46 and 70 wide), and a point over. */
const WORD_HALF: Record<RangeLean, number> = { overconfident: 24, underconfident: 36 };

/** The grey luck bar's look, the row's and the legend's (D4, D47). */
export const LUCK_PAINT = {
  fill: colors.textSecondary,
  fillOpacity: 0.16,
  stroke: colors.textTertiary,
  strokeWidth: 1,
} as const;

/** How tall a range's track is, a leaning range's word and all. */
export function trackHeight(bucket: BucketStat | undefined, scale: number, leanWord: boolean): number {
  const word = leanWord && bucket && rangeLean(bucket) ? type.caption.lineHeight : 0;
  return Math.ceil(TRACK_HEIGHT * scale) + Math.ceil(word * scale);
}

/** Where a percentage sits along a track this wide. */
export function trackX(percent: number, width: number): number {
  return INSET + (percent / 100) * (width - 2 * INSET);
}

interface RangeTrackProps {
  /** The range's answers, or undefined for a range with none: a dashed track. */
  bucket?: BucketStat;
  width: number;
  /** The text scale the row draws at, for the word under it. */
  scale: number;
  /** False leaves the word under a leaning range out (`RangeRows`). */
  leanWord: boolean;
  testID: string;
}

/**
 * One range of Insights' chart, 0 to 100% from left to right (roadmap D96):
 * the grey bar where luck alone would put the dot (D4), the dot at how often
 * it happened, the upright mark at what was said, and a bar between them.
 * Colour is `rangeMarkColor`'s, so grey under 10 answers (D58); a leaning
 * range also says which way in words, under its own gap. The engine does the
 * math (`BucketStat`); this only draws it.
 */
export function RangeTrack({ bucket: b, width, scale, leanWord, testID }: RangeTrackProps) {
  const band = Math.ceil(TRACK_HEIGHT * scale);
  const mid = band / 2;
  const x = (percent: number) => trackX(percent, width);

  if (!b) {
    return (
      <Svg width={width} height={band}>
        <Line
          testID={`${testID}-empty`}
          x1={x(0)}
          y1={mid}
          x2={x(100)}
          y2={mid}
          stroke={colors.textTertiary}
          strokeWidth={1}
          strokeDasharray="4 4"
        />
      </Svg>
    );
  }

  const lean = leanWord ? rangeLean(b) : null;
  const mark = rangeMarkColor(b);
  const said = x(b.stated_confidence_mean);
  const happened = x(b.actual_rate * 100);
  const luckFrom = x(b.chance_low * 100);
  const luckTo = x(b.chance_high * 100);
  const luckWidth = Math.max(CAPSULE, luckTo - luckFrom);

  return (
    <Svg width={width} height={trackHeight(b, scale, leanWord)}>
      <Rect
        testID={`${testID}-luck`}
        x={(luckFrom + luckTo) / 2 - luckWidth / 2}
        y={mid - CAPSULE / 2}
        width={luckWidth}
        height={CAPSULE}
        rx={CAPSULE / 2}
        {...LUCK_PAINT}
      />
      <Line x1={x(0)} y1={mid} x2={x(100)} y2={mid} stroke={colors.hairline} strokeWidth={1} />
      <Line
        testID={`${testID}-gap`}
        x1={said}
        y1={mid}
        x2={happened}
        y2={mid}
        stroke={mark}
        strokeWidth={3}
      />
      <Circle testID={`${testID}-happened`} cx={happened} cy={mid} r={DOT_R} fill={mark} />
      {/* Over the dot: a ring here vanished where the two matched (the chart
          test of 2026-12-22, 5 of 9). */}
      <Rect
        testID={`${testID}-said-edge`}
        x={said - TICK_WIDTH / 2 - TICK_EDGE}
        y={mid - TICK_HEIGHT / 2}
        width={TICK_WIDTH + 2 * TICK_EDGE}
        height={TICK_HEIGHT}
        fill={colors.canvas}
      />
      <Rect
        testID={`${testID}-said`}
        x={said - TICK_WIDTH / 2}
        y={mid - TICK_HEIGHT / 2}
        width={TICK_WIDTH}
        height={TICK_HEIGHT}
        fill={colors.textPrimary}
      />
      {lean && (
        <LeanWord
          lean={lean}
          at={(said + happened) / 2}
          top={band}
          width={width}
          scale={scale}
          testID={testID}
        />
      )}
    </Svg>
  );
}

interface LeanWordProps {
  lean: RangeLean;
  /** The middle of the gap it names. */
  at: number;
  /** Under the band the marks sit in. */
  top: number;
  width: number;
  scale: number;
  testID: string;
}

/**
 * "too sure" or "too cautious" under the gap it names, kept inside the track,
 * on a canvas halo: a grid line runs behind it (as the scatter's zone words).
 */
function LeanWord({ lean, at, top, width, scale, testID }: LeanWordProps) {
  const half = WORD_HALF[lean] * scale;
  const word = {
    x: Math.min(width - half, Math.max(half, at)),
    y: top + type.caption.fontSize * scale,
    fontSize: type.caption.fontSize * scale,
    fontFamily: svgFontFamily,
    fontWeight: '600',
    textAnchor: 'middle',
  } as const;
  return (
    <>
      <SvgText
        {...word}
        testID={`${testID}-lean-halo`}
        fill={colors.canvas}
        stroke={colors.canvas}
        strokeWidth={3}
        strokeLinejoin="round"
      >
        {LEAN_WORDS[lean]}
      </SvgText>
      <SvgText {...word} testID={`${testID}-lean`} fill={LEAN_TEXT[lean]}>
        {LEAN_WORDS[lean]}
      </SvgText>
    </>
  );
}
