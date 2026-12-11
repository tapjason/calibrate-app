import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { colors, radius, space, type } from '@/constants/theme';

/**
 * What has landed, in the block's own line above the bar (1.3.0 B1): "So far:
 * 6 scored, 4 happened. …" from 5 scored answers, the first look from 10.
 */
export interface UnlockOwnLine {
  text: string;
  /**
   * Opens what's there so far (Insights' fold, D85). With it the line is a row
   * with a chevron, and the block is three stops for VoiceOver (a header, the
   * button, the progress bar): an `accessible` parent would swallow the
   * button. Without (no stats stored yet, so no fold to open), the line is
   * part of the block's one stop.
   */
  onPress?: (() => void) | null;
  /** The button's hint. */
  hint?: string;
}

interface UnlockProgressProps {
  /** Yes/no resolutions so far. */
  resolved: number;
  /** Open predictions — each will count once it resolves. */
  pending: number;
  /** Resolutions needed to unlock (MIN_N_OVERALL or MIN_N_CATEGORY). */
  total: number;
  /** When the next resolution can come (roadmap step 32), or null. */
  nextDue?: string | null;
  /**
   * Before anything has resolved, when the first answer comes (roadmap D30),
   * a sentence ("Your first answer lands tomorrow evening."), shown above the
   * bar so the nearest thing comes first. Null otherwise.
   */
  lead?: string | null;
  /** When it could unlock at the recent pace (roadmap D53), or null. */
  estimate?: string | null;
  /** The first look's plain counts from 10 scored answers (D62), or null. */
  firstLook?: string | null;
  /**
   * In place of the unlock line, under the bar: You's summary card reads
   * "12 of 20 scored answers" (1.2.0, inventory row 72). With it, `lead` and
   * `nextDue` aren't shown.
   */
  caption?: string | null;
  /**
   * Today's own line above the bar once answers have landed (1.3.0 B1), or
   * null. Insights and You pass none, and keep the one stop.
   */
  own?: UnlockOwnLine | null;
  testID?: string;
}

/**
 * The provisional state of a score: a segmented bar instead of a number
 * (DESIGN_SYSTEM §0 rule 2, §7.1). A big "12" in the hero slot reads as a
 * score of 12; a bar filling toward a line can't be mistaken for one.
 *
 * Three kinds of segment, told apart by fill *and* outline so colour isn't
 * the only channel: solid = resolved, dashed outline = on its way (an open
 * prediction that will count when it resolves), hollow = still to log.
 * Counting open predictions is honest endowed progress — they really will
 * count — which is the Nunes & Drèze effect the research cites.
 *
 * A stand-in for the ring the design system describes: same three states,
 * drawn with Views so it renders identically on web for screenshots.
 *
 * One line of words with it (D76, the voice pass, 2026-11-23; it was three:
 * "Your first answer: tomorrow evening" / "0 of 20 scored, 1 on its way" /
 * "20 more scored answers and your score unlocks."). Before the first answer,
 * above the bar: "Your first answer lands tomorrow evening. 20 scored answers
 * unlock your rating." After it, below: "15 more scored answers unlock your
 * rating.", with when the next one comes due (D90: "rating", not "score"). The bar draws what's scored and
 * on its way; the count on its way is spoken, not printed.
 *
 * On Today, once answers have landed, the slot above the bar holds what has
 * (1.3.0 B1, `own`): "So far: …" from 5, the first look from 10, a row that
 * opens what's there so far.
 */
export function UnlockProgress({
  resolved,
  pending,
  total,
  nextDue,
  lead: leadIn = null,
  estimate = null,
  firstLook = null,
  caption = null,
  own = null,
  testID,
}: UnlockProgressProps) {
  // The chevron sits on the own line's first line, not the middle of a
  // wrapped block (docs/app-profile.md §18): one line's height at this size.
  const { fontScale } = useWindowDimensions();
  const done = Math.min(resolved, total);
  const onTheWay = Math.min(pending, total - done);
  const toGo = total - done;
  const lead = caption ? null : leadIn;
  const id = (part: string) => (testID ? `${testID}-${part}` : undefined);

  // "Scored" before the first answer too (record audit 2026-11-23): a
  // same-day answer isn't one, so "20 answers" over-promised.
  const answers = `${toGo === 1 ? 'answer unlocks' : 'answers unlock'} your rating`;
  const unlocks = lead ? `${toGo} scored ${answers}` : `${toGo} more scored ${answers}`;
  // The dashed segments, named aloud only (code review 2026-11-23): the bar
  // draws them, and since D76 no printed words do.
  const onTheWaySpoken = onTheWay > 0 ? `, ${onTheWay} on the way` : '';
  const compose = (core: string) =>
    lead ? `${lead} ${core}.` : `${core}.${nextDue ? ` ${nextDue}` : ''}`;
  const line = caption ?? compose(unlocks);
  const spokenLine = caption ? `${caption}${onTheWaySpoken}.` : compose(`${unlocks}${onTheWaySpoken}`);
  const after = `${firstLook ? ` ${firstLook}` : ''}${estimate ? ` ${estimate}` : ''}`;
  const ownRow = own?.onPress ? { ...own, onPress: own.onPress } : null;
  const ownText = own && !own.onPress ? own.text : null;

  // One word, kept whole: at the largest text sizes it was wider than the
  // line and broke inside itself, "Calibratin / g" (the simulator passes of
  // 2026-11-22 and 11-25; owner's note #43). On one line it shrinks to fit
  // only when it would overflow, which at the default size it never comes
  // near. The lead under it wraps by word.
  const title = (
    <Text
      style={styles.title}
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityRole={ownRow ? 'header' : undefined}
      testID={id('title')}
    >
      Calibrating
    </Text>
  );
  // The bar and the lines that go with it: the progress bar's own stop when
  // the own line is a row.
  const progress = (
    <>
      {lead && (
        <Text style={styles.lead} testID={id('lead')}>
          {line}
        </Text>
      )}
      {ownText && (
        <Text style={styles.ownText} testID={id('own-text')}>
          {ownText}
        </Text>
      )}
      <View style={styles.bar}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              i < done ? styles.done : i < done + onTheWay ? styles.onTheWay : styles.toGo,
            ]}
          />
        ))}
      </View>
      {!lead && (
        <Text style={styles.summary} testID={id('line')}>
          {line}
        </Text>
      )}
      {firstLook && (
        <Text style={styles.firstLook} testID={id('first-look')}>
          {firstLook}
        </Text>
      )}
      {estimate && (
        <Text style={styles.caption} testID={id('estimate')}>
          {estimate}
        </Text>
      )}
    </>
  );

  if (ownRow) {
    // Three stops, in the order they're drawn (1.3.0 B1): the header, the
    // own line as a button, then the progress bar with its line, which no
    // longer says "Calibrating" (the header just did).
    return (
      <View style={styles.wrap} testID={testID}>
        {title}
        <Pressable
          onPress={ownRow.onPress}
          accessibilityRole="button"
          accessibilityLabel={ownRow.text}
          accessibilityHint={ownRow.hint}
          hitSlop={{ top: space.xs, bottom: space.xs }}
          style={({ pressed }) => [styles.ownRow, pressed && styles.pressed]}
          testID={id('own')}
        >
          <Text style={styles.ownText} testID={id('own-text')}>
            {ownRow.text}
          </Text>
          <View
            style={[styles.chevron, { height: type.subhead.lineHeight * fontScale }]}
          >
            <Icon
              sf="chevron.right"
              fallback="chevron-forward"
              size={14}
              color={colors.textSecondary}
            />
          </View>
        </Pressable>
        <View
          style={styles.wrap}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`${spokenLine}${after}`}
          accessibilityValue={{ min: 0, max: total, now: done }}
          testID={id('progress')}
        >
          {progress}
        </View>
      </View>
    );
  }

  return (
    <View
      style={styles.wrap}
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Calibrating. ${ownText ? `${ownText} ` : ''}${spokenLine}${after}`}
      accessibilityValue={{ min: 0, max: total, now: done }}
    >
      {title}
      {progress}
    </View>
  );
}

const SEGMENT_HEIGHT = 10;

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', gap: space.sm },
  title: { ...type.title3, color: colors.textPrimary },
  lead: { ...type.headline, color: colors.textPrimary },
  bar: { flexDirection: 'row', gap: 3 },
  segment: {
    borderRadius: radius.xs / 2,
    borderWidth: 1,
    flex: 1,
    height: SEGMENT_HEIGHT,
  },
  done: { backgroundColor: colors.action, borderColor: colors.action },
  onTheWay: {
    backgroundColor: colors.emphasis,
    borderColor: colors.action,
    borderStyle: 'dashed',
  },
  toGo: { backgroundColor: colors.surface, borderColor: colors.controlBorder },
  summary: { ...type.subhead, color: colors.textSecondary },
  caption: { ...type.footnote, color: colors.textTertiary },
  firstLook: { ...type.subhead, color: colors.textSecondary },
  // The own line (1.3.0 B1): in ink, a step above the caption under the bar,
  // and `subhead` rather than the Day-0 lead's `headline`, since the first
  // look runs to four lines at 320 pt in `headline` (design pass, B1).
  ownRow: {
    alignItems: 'flex-start',
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: space.sm,
    // 44 pt with the hit slop above and below, even on one line.
    minHeight: 44 - 2 * space.xs,
    paddingVertical: space.xxs,
  },
  pressed: { opacity: 0.6 },
  // Wraps by word, never truncated, beside the chevron's column.
  ownText: { ...type.subhead, color: colors.textPrimary, flexShrink: 1 },
  chevron: { justifyContent: 'center', marginLeft: 'auto' },
});
