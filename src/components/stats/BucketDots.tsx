import { StyleSheet, View } from 'react-native';

import { colors, space } from '@/constants/theme';

import type { RangeLean } from './rangeLean';

/** How every range in the counts list is drawn (`countsForm`). */
export type CountsForm = 'dots' | 'bar';

interface BucketDotsProps {
  /** Resolved in the range. */
  total: number;
  /** Of those, how many happened. */
  happened: number;
  /** How many the stated confidences expected (engine: BucketStat.expected_yes). */
  expected: number;
  /**
   * The lean to colour the gap between what happened and what was expected
   * by, or null for none: inside luck, under 10 answers (`rangeLean`), and
   * while the rating calibrates.
   */
  lean: RangeLean | null;
  /** The list's one drawing. */
  form: CountsForm;
  /** The list's measured width, which is every range's; nothing is drawn before it is known. */
  width: number;
  testID?: string;
}

const DOT = 8;
const DOT_GAP = 3;
const MARKER_W = 2;
const MARKER_H = 14;
const MARKER_EDGE = 1;
const BAR_H = 10;

/** How many dots fit on one row beside the marker, each item 3 pt after the last. */
export function rowCapacity(width: number): number {
  return Math.max(0, Math.floor((width - MARKER_W) / (DOT + DOT_GAP)));
}

/**
 * The counts list on the narrowest phone the app is laid out for: a 320 pt
 * screen less the page's 16 at either side (`wrap` in CalibrationView).
 */
const NARROWEST_LIST = 320 - 2 * space.lg;

/**
 * The most dots a range is ever drawn with, on any phone: what one row holds
 * at that width, (288 − 2) / (8 + 3) = 26.
 */
export const MAX_DOTS = rowCapacity(NARROWEST_LIST);

/**
 * One drawing for the whole list (roadmap D98, 7 of 9 in the mock test of
 * 2026-12-23, docs/design/research/chart-ab-2026-12.md): dots, one per
 * prediction and never one for several, while every range fits a row; bars
 * for all of them once one doesn't. A list that changed drawing halfway read
 * as an error. From the record alone, not the phone's width: the same record
 * was dots at 402 pt and bars at 320.
 */
export function countsForm(totals: readonly number[]): CountsForm {
  return Math.max(0, ...totals) <= MAX_DOTS ? 'dots' : 'bar';
}

/**
 * One range's counts on one row (roadmap D4, D98, DESIGN_SYSTEM §7.2 item 8):
 * ink for each that happened, hollow for each that didn't, and a short
 * upright mark where the person's own numbers said the ink should end. Where
 * the range leans, the stretch between the two takes the lean's colour: too
 * sure, the ones expected that didn't happen; too cautious, the ones that
 * happened past what was expected. Nothing else is coloured: happened is a
 * fact, not a verdict (rule 0.4).
 *
 * Decorative for a screen reader: the sentence under it says the same.
 */
export function BucketDots({ form, testID, ...range }: BucketDotsProps) {
  const measured = range.width > 0;
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      // Its height is held before the width is known, so nothing under it moves.
      style={styles.slot}
      testID={testID && `${testID}-slot`}
    >
      {measured && form === 'dots' && <CountDots {...range} testID={testID} />}
      {measured && form === 'bar' && <CountBar {...range} testID={testID} />}
    </View>
  );
}

type DrawingProps = Omit<BucketDotsProps, 'form'>;

/**
 * How many dots stand before the expected mark: none while the sentence under
 * the row says "less than 1" (`expectedPhrase`, which rounds to the half), else
 * the nearest whole dot.
 */
function markerAfter(total: number, expected: number): number {
  return Math.round(expected * 2) < 2 ? 0 : Math.min(total, Math.round(expected));
}

function CountDots({ total, happened, expected, lean, testID }: DrawingProps) {
  const marker = markerAfter(total, expected);
  const items: React.ReactNode[] = [];
  for (let i = 0; i <= total; i++) {
    if (i === marker) {
      items.push(<View key="marker" style={styles.marker} testID={testID && `${testID}-marker`} />);
    }
    if (i < total) {
      const on = i < happened;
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
  return (
    <View style={styles.dots} testID={testID}>
      {items}
    </View>
  );
}

/** The same three facts as the dots, as one bar. */
function CountBar({ total, happened, expected, width, lean, testID }: DrawingProps) {
  const happenedAt = (width * happened) / total;
  const expectedAt = (width * expected) / total;
  // Ink to where the happened ones end, or, for an under lean, to the marker,
  // the stretch past it taking the lean's colour. The coloured stretch starts
  // a point under the ink, so no seam shows between them.
  const under = lean === 'underconfident';
  const inkTo = under ? Math.min(happenedAt, expectedAt) : happenedAt;
  const gapTo = lean === 'overconfident' ? Math.max(happenedAt, expectedAt) : happenedAt;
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
  slot: { minHeight: MARKER_H },
  dots: { alignItems: 'center', flexDirection: 'row', gap: DOT_GAP },
  dot: { borderRadius: DOT / 2, height: DOT, width: DOT },
  // Ink, not a calibration hue: happened is a fact, not a verdict (rule 0.4).
  on: { backgroundColor: colors.textPrimary },
  off: { borderColor: colors.controlBorder, borderWidth: 1.5 },
  // The gap in the lean's colour: missing ones, expected and hollow, or extra
  // ones, past the marker and filled.
  short: { borderColor: colors.overMark, borderWidth: 2 },
  shortFill: { backgroundColor: colors.overMark },
  past: { backgroundColor: colors.underMark },
  // Shape, not colour, sets it apart: an upright bar among round dots. Not
  // ink, which marks what happened.
  marker: { backgroundColor: colors.textSecondary, borderRadius: 1, height: MARKER_H, width: MARKER_W },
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
});
