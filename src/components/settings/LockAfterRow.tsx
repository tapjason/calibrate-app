import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { lockAfterLabel, lockAfterLine } from '@/components/settings/lockCopy';
import { OptionChip } from '@/components/ui/OptionChip';
import { colors, space, type } from '@/constants/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { LOCK_GRACE_MINUTES, type LockGraceMinutes } from '@/types';

/**
 * From this text size up (Extra Extra Extra Large, about 1.35×) the chips go
 * one to a row: two to a row, "Immediately" would break mid-word at 320pt.
 */
const ONE_PER_ROW_AT = 1.3;

/**
 * "Lock after" (roadmap D75, the owner, 2026-11-23): how long the app may be
 * away before coming back locks it; sooner opens straight in, after a restart
 * too. A stacked row under the lock switch, its label and one line over four
 * chips two to a row (§7.21; one to a row when text is very large, so none
 * clips). The line follows the choice. Changing it asks nothing of the phone
 * (decided): it neither locks nor opens the app now, only the next trip away.
 */
export function LockAfterRow() {
  const grace = useSettingsStore((s) => s.appLockGraceMinutes);
  const setGrace = useSettingsStore((s) => s.setAppLockGraceMinutes);
  const [busy, setBusy] = useState(false);
  const onePerRow = useWindowDimensions().fontScale >= ONE_PER_ROW_AT;
  const choose = async (minutes: LockGraceMinutes) => {
    if (busy || minutes === grace) return;
    setBusy(true);
    try {
      await setGrace(minutes);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={styles.row} testID="settings-lock-after-row">
      <Text style={styles.label}>Lock after</Text>
      <Text style={styles.line} testID="settings-lock-after-line">
        {lockAfterLine(grace)}
      </Text>
      <View
        style={[styles.chips, onePerRow && styles.chipsStacked]}
        accessibilityRole="radiogroup"
        accessibilityLabel="Lock after"
        testID="settings-lock-after"
      >
        {LOCK_GRACE_MINUTES.map((minutes) => (
          <OptionChip
            key={minutes}
            title={lockAfterLabel(minutes)}
            active={minutes === grace}
            disabled={busy}
            half={!onePerRow}
            onPress={() => void choose(minutes)}
            testID={`lock-after-${minutes}`}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: space.lg, paddingVertical: space.md },
  label: { ...type.callout, color: colors.textPrimary, fontWeight: '500' },
  line: { ...type.footnote, color: colors.textSecondary, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  chipsStacked: { flexDirection: 'column', flexWrap: 'nowrap' },
});
