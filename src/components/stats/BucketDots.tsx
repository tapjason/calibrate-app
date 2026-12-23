import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { protoVariant } from '@/components/ui/protoVariant';
import { colors, space, type } from '@/constants/theme';

import type { RangeLean } from './rangeLean';

interface BucketDotsProps {
  /** Resolved in the range. */
  total: number;
  /** Of those, how many happened. */
  happened: number;
  /** How many the stated confidences expected (engine: BucketStat.expected_yes). */
  expected: number;
  /**
   * PROTOTYPE (`proto.counts`): the range's lean (`rangeLean`, so none inside
   * luck or under 10 answers), which colours the gap between what happened
   * and what was expected.
   */
  lean?: RangeLean | null;
  /**
   * PROTOTYPE (`proto.counts` = `n`): the list's one drawing (`countsForm`),
   * null until the list has been measured.
   */
  form?: CountsForm | null;
  /** PROTOTYPE (`proto.counts` = `n`): the list's measured width, which is the row's. */
  rowWidth?: number;
  testID?: string;
}

/** PROTOTYPE (`proto.counts`): how a range's counts are drawn on its one row. */
export type CountsForm = 'dots' | 'bar';

/** More than this and each dot stands for several predictions. */
const MAX_DOTS = 60;

/**
 * One range as an icon array (roadmap D4, DESIGN_SYSTEM §7.2 item 8): a dot per
 * prediction, filled when it happened, hollow when it didn't, and a short
 * upright bar where your own numbers said the filled ones should end. Counts
 * people can see at a glance, which is how most people read a frequency best.
 *
 * Decorative for a screen reader: the sentence beside it says the same.
 */
export function BucketDots(props: BucketDotsProps) {
  const variant = protoVariant('counts');
  if (variant === 'y' || variant === 'z') return <OneRowDots {...props} bar={variant === 'z'} />;
  if (variant === 'n') {
    const { form = null, rowWidth = 0 } = props;
    return <OneRow {...props} form={form ?? 'dots'} width={form === null ? 0 : rowWidth} />;
  }
  return <WrappingDots {...props} />;
}

function WrappingDots({ total, happened, expected, testID }: BucketDotsProps) {
  const per = Math.max(1, Math.ceil(total / MAX_DOTS));
  const dots = Math.ceil(total / per);
  const filled = Math.round(happened / per);
  const marker = Math.min(dots, Math.max(0, Math.round(expected / per)));

  const items: React.ReactNode[] = [];
  for (let i = 0; i <= dots; i++) {
    if (i === marker) {
      items.push(<View key="marker" style={styles.marker} testID={testID && `${testID}-marker`} />);
    }
    if (i < dots) {
      items.push(
        <View
          key={i}
          style={[styles.dot, i < filled ? styles.on : styles.off]}
          testID={testID && `${testID}-dot-${i}`}
        />,
      );
    }
  }

  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.grid} testID={testID}>
        {items}
      </View>
      {per > 1 && <Text style={styles.scale}>Each dot is {per} predictions.</Text>}
    </View>
  );
}

const DOT = 8;
const DOT_GAP = 3;
const MARKER_W = 2;
const MARKER_H = 14;
const MARKER_EDGE = 1;
const BAR_H = 10;

/** How many dots fit on one row beside the marker, each item 3 pt after the last. */
export function rowCapacity(width: number): number {
  return Math.max(1, Math.floor((width - MARKER_W) / (DOT + DOT_GAP)));
}

/**
 * PROTOTYPE (`proto.counts` = `n`): one drawing for the whole list. Dots, one
 * per prediction, while every range fits its row; bars for all of them once
 * one doesn't, so two ranges are never drawn two ways. Null while the list's
 * width isn't known.
 */
export function countsForm(totals: number[], width: number): CountsForm | null {
  if (width <= 0) return null;
  return Math.max(0, ...totals) <= rowCapacity(width) ? 'dots' : 'bar';
}

/**
 * PROTOTYPE (`proto.counts` = `y`, `z`): the range decides for itself, from its
 * own width. Past what fits, `y` lets a dot stand for several and `z` (`bar`)
 * draws a bar instead.
 */
function OneRowDots({ bar, ...range }: BucketDotsProps & { bar: boolean }) {
  const [width, setWidth] = useState(0);
  const form = bar && range.total > rowCapacity(width) ? 'bar' : 'dots';
  return <OneRow {...range} form={form} width={width} onWidth={setWidth} />;
}

/**
 * PROTOTYPE (`proto.counts`): the range on one row at any count. Either way
 * the gap between what happened and what was expected takes the lean's
 * colour, and nothing else does: happened is ink (rule 0.4).
 */
function OneRow({
  total,
  happened,
  expected,
  lean = null,
  form,
  width,
  onWidth,
  testID,
}: Omit<BucketDotsProps, 'rowWidth'> & {
  form: CountsForm;
  /** 0 until it is measured, and nothing is drawn. */
  width: number;
  onWidth?: (width: number) => void;
}) {
  const per = Math.max(1, Math.ceil(total / rowCapacity(width)));

  let row: React.ReactNode = null;
  if (width > 0 && form === 'bar') {
    row = (
      <CountBar
        width={width}
        happenedShare={happened / total}
        expectedShare={expected / total}
        lean={lean}
        testID={testID}
      />
    );
  } else if (width > 0) {
    const dots = Math.ceil(total / per);
    const filled = Math.round(happened / per);
    const marker = Math.min(dots, Math.max(0, Math.round(expected / per)));
    const items: React.ReactNode[] = [];
    for (let i = 0; i <= dots; i++) {
      if (i === marker) {
        items.push(<View key="marker" style={styles.marker} testID={testID && `${testID}-marker`} />);
      }
      if (i < dots) {
        const on = i < filled;
        const short = lean === 'overconfident' && !on && i < marker;
        const past = lean === 'underconfident' && on && i >= marker;
        items.push(
          <View
            key={i}
            style={[styles.dot, on ? styles.on : styles.off, short && styles.short, past && styles.past]}
            testID={testID && `${testID}-dot-${i}`}
          />,
        );
      }
    }
    row = (
      <View style={[styles.grid, styles.oneRow]} testID={testID}>
        {items}
      </View>
    );
  }

  return (
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Its height is held before the width is known, so nothing under it moves. */}
      <View
        style={styles.rowSlot}
        onLayout={onWidth ? (e) => onWidth(e.nativeEvent.layout.width) : undefined}
        testID={testID && `${testID}-slot`}
      >
        {row}
      </View>
      {width > 0 && form === 'dots' && per > 1 && (
        <Text style={styles.scale}>Each dot is {per} predictions.</Text>
      )}
    </View>
  );
}

/** PROTOTYPE (`proto.counts` = `z`, `n`): the same three facts as the dots, as one bar. */
function CountBar({
  width,
  happenedShare,
  expectedShare,
  lean,
  testID,
}: {
  width: number;
  happenedShare: number;
  expectedShare: number;
  lean: RangeLean | null;
  testID?: string;
}) {
  const happenedAt = width * happenedShare;
  const expectedAt = width * expectedShare;
  // Ink to where the happened ones end, or, for an under lean, to the marker,
  // the stretch past it taking the lean's colour. The coloured stretch starts
  // a point under the ink, so no seam shows between them.
  const under = lean === 'underconfident';
  const inkTo = under ? Math.min(happenedAt, expectedAt) : happenedAt;
  const gapTo = lean === null ? inkTo : Math.max(happenedAt, expectedAt);
  const gapFrom = Math.max(0, inkTo - 1);
  const markerAt = Math.min(width - MARKER_W, Math.max(0, expectedAt - MARKER_W / 2));
  return (
    <View style={styles.bar} testID={testID}>
      <View style={styles.barOutline} />
      <View style={styles.barFill}>
        {gapTo > inkTo && (
          <View
            style={[
              styles.barPart,
              under ? styles.past : styles.shortFill,
              { left: gapFrom, width: gapTo - gapFrom },
            ]}
            testID={testID && `${testID}-gap`}
          />
        )}
        <View
          style={[styles.barPart, styles.on, { left: 0, width: inkTo }]}
          testID={testID && `${testID}-happened`}
        />
      </View>
      {/* On the ink the marker alone was 2.2:1, so it stands in a cut through
          the bar: a point of the page either side of it. */}
      <View
        style={[styles.barCut, { left: markerAt - MARKER_EDGE }]}
        testID={testID && `${testID}-cut`}
      >
        <View style={styles.marker} testID={testID && `${testID}-marker`} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: DOT_GAP },
  dot: { borderRadius: DOT / 2, height: DOT, width: DOT },
  // Ink, not a calibration hue: happened is a fact, not a verdict (rule 0.4).
  on: { backgroundColor: colors.textPrimary },
  off: { borderColor: colors.controlBorder, borderWidth: 1.5 },
  // Shape, not colour, sets it apart: an upright bar among round dots. Not
  // brand indigo, which marks actions and never data (rule 0.6).
  marker: { backgroundColor: colors.textSecondary, borderRadius: 1, height: MARKER_H, width: MARKER_W },
  // PROTOTYPE from here to `barCut`.
  oneRow: { flexWrap: 'nowrap' },
  rowSlot: { minHeight: MARKER_H },
  // The gap in the lean's colour: missing ones, expected and hollow, or extra
  // ones, past the marker and filled.
  short: { borderColor: colors.overMark, borderWidth: 2 },
  shortFill: { backgroundColor: colors.overMark },
  past: { backgroundColor: colors.underMark },
  bar: { height: MARKER_H },
  barOutline: {
    borderColor: colors.controlBorder,
    borderRadius: BAR_H / 2,
    borderWidth: 1.5,
    height: BAR_H,
    left: 0,
    position: 'absolute',
    right: 0,
    top: (MARKER_H - BAR_H) / 2,
  },
  barFill: {
    borderRadius: BAR_H / 2,
    height: BAR_H,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: (MARKER_H - BAR_H) / 2,
  },
  barPart: { bottom: 0, position: 'absolute', top: 0 },
  barCut: {
    backgroundColor: colors.canvas,
    paddingHorizontal: MARKER_EDGE,
    position: 'absolute',
    top: 0,
  },
  scale: { ...type.caption, color: colors.textTertiary, marginTop: space.xs },
});
