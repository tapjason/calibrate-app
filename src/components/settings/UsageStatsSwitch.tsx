import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, space, type } from '@/constants/theme';
import { selectUsageStatsOn, useSettingsStore } from '@/store/settingsStore';

interface UsageStatsSwitchProps {
  /** What the line says while usage stats are on. */
  noteOn: string;
  /** What it says while they are off; the same line when left out. */
  noteOff?: string;
  /** The line's size: the Warm-up's `footnote`, or the sign-in screen's `subhead`. */
  size?: 'footnote' | 'subhead';
  /**
   * When the longer line holds the height, with two lines: `'always'` (the
   * Warm-up), or `'onceShown'` (the sign-in screen), only once it has been
   * shown while this is up. There the off line is four lines shorter, and
   * arriving with usage stats off left a gap that size above "Privacy policy"
   * (simulator run 2, 2026-11-22). Once the longer line has shown, turning
   * them off keeps its space, so nothing moves up under the finger.
   */
  holdHeight?: 'always' | 'onceShown';
  /** The prefix of `-row` (the switch element), `-note` (the line shown) and `-switch`. */
  testID: string;
}

/**
 * A line about usage counts beside the Usage stats switch: the same setting
 * as You's switch (`selectUsageStatsOn`), for the Warm-up's first screen
 * (`UsageStatsNotice`, D69 (b)) and the sign-in screen (decision 9,
 * 2026-11-19), so the two can't drift. It follows the settings store, so a
 * record that couldn't be read shows it off, as the store holds it then.
 *
 * One switch element, as You's rows are (roadmap step 41): VoiceOver hears
 * "Usage stats, switch", its state and the line shown, and the inner switch
 * is hidden from it. The switch sits on the line's first line, at the
 * trailing edge: centred on a block of several lines it lines up with none of
 * them (first device run, 2026-11-07).
 *
 * With a different line for each state, the longer one holds the line's
 * height (drawn invisible while the other is said, and hidden from
 * VoiceOver), so flipping the switch moves nothing under it: always, or with
 * `holdHeight="onceShown"` from when the longer line first shows (1.1.2).
 */
export function UsageStatsSwitch({
  noteOn,
  noteOff = noteOn,
  size = 'footnote',
  holdHeight = 'always',
  testID,
}: UsageStatsSwitchProps) {
  // Whether they are on, as the one read of the setting says: off by default
  // on a phone whose region is Canada, until the person turns them on.
  const on = useSettingsStore(selectUsageStatsOn);
  const setOn = useSettingsStore((s) => s.setAnalyticsEnabled);
  const note = on ? noteOn : noteOff;
  const change = (next: boolean) => void setOn(next);

  const lineStyle = size === 'subhead' ? styles.subhead : styles.footnote;
  // The longer of the two lines, which holds the height; null when they are one.
  const longer = noteOn === noteOff ? null : noteOn.length >= noteOff.length ? noteOn : noteOff;
  const longerShown = longer === note;
  // Whether the longer line has shown while this is up (derived in render,
  // as React's docs set state from a change in props).
  const [longerSeen, setLongerSeen] = useState(longerShown);
  if (longerShown && !longerSeen) setLongerSeen(true);
  // The line that holds the height, if any: null draws the line shown alone.
  const reserve = holdHeight === 'always' || longerSeen ? longer : null;
  const reserveShown = reserve === note;

  return (
    <Pressable
      style={styles.row}
      onPress={() => change(!on)}
      accessibilityRole="switch"
      accessibilityLabel="Usage stats"
      accessibilityHint={note}
      accessibilityState={{ checked: on }}
      // The cross-platform prop as well: react-native-web maps this one.
      aria-checked={on}
      testID={`${testID}-row`}
    >
      <View style={[styles.cell, { marginTop: (SWITCH_HEIGHT - lineStyle.lineHeight) / 2 }]}>
        {reserve === null ? (
          <Text style={lineStyle} testID={`${testID}-note`}>
            {note}
          </Text>
        ) : (
          <>
            <Text
              style={[lineStyle, !reserveShown && styles.invisible]}
              testID={reserveShown ? `${testID}-note` : `${testID}-spacer`}
              aria-hidden={!reserveShown}
              accessibilityElementsHidden={!reserveShown}
              importantForAccessibility={reserveShown ? 'auto' : 'no-hide-descendants'}
            >
              {reserve}
            </Text>
            {!reserveShown && (
              <Text style={[lineStyle, styles.over]} testID={`${testID}-note`}>
                {note}
              </Text>
            )}
          </>
        )}
      </View>
      <ToggleSwitch
        value={on}
        onValueChange={change}
        testID={`${testID}-switch`}
        style={styles.switch}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    </Pressable>
  );
}

/** The iOS 26 switch's height, which the line's first line is centred on. */
const SWITCH_HEIGHT = 28;

const styles = StyleSheet.create({
  // The line and the switch side by side, both from the top: the switch on
  // the first line, not centred on the block.
  row: {
    alignItems: 'flex-start',
    columnGap: space.md,
    flexDirection: 'row',
  },
  // Its first line centred on the switch (marginTop, from the line's height).
  cell: { flex: 1 },
  footnote: { ...type.footnote, color: colors.textSecondary },
  subhead: { ...type.subhead, color: colors.textSecondary },
  // The longer line while the shorter is said: it keeps its space, unseen.
  invisible: { opacity: 0 },
  // The shorter line, over the top of the longer one's space.
  over: { left: 0, position: 'absolute', right: 0, top: 0 },
  switch: { flexShrink: 0 },
});
