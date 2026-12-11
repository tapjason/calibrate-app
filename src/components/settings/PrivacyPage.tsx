import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { LEAVES_PHONE_TITLE } from '@/components/settings/leavesPhoneCopy';
import { APP_LOCK_FAILED, appLockLabel, appLockLine } from '@/components/settings/lockCopy';
import { LockAfterRow } from '@/components/settings/LockAfterRow';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { SettingsToggleRow } from '@/components/settings/SettingsToggleRow';
import { useLockInfo, type ReadLock } from '@/components/settings/useLockInfo';
import { space } from '@/constants/theme';
import { useLockStore } from '@/store/lockStore';
import { useSettingsStore } from '@/store/settingsStore';

/**
 * You, then Privacy (1.2.0, inventory rows 30–36): the app lock (roadmap
 * D64, step 180), for a phone someone else picks up, and under it, while the
 * lock is on and the phone can keep it, "Lock after" (D75). The iPhone checks
 * before the switch moves either way, so the person who turns it on can open
 * it, and nobody else turns it off. Named for what the phone has, and read
 * again on each return to the app, since a passcode is set in iOS Settings.
 *
 * Last, in its own group, "What leaves this phone" (1.3.0, C4): the setting
 * first, as the Privacy row's value names it, then the page that explains;
 * below the lock, so the lock's rows keep their place as Lock after comes and
 * goes. It is there on a phone or build that can't lock too, where it is the
 * page's only row. The page waits for the lock's answer, so nothing moves
 * when it comes.
 */
export function PrivacyPage({
  readLock,
  onOpenLeavesPhone,
}: {
  readLock: ReadLock;
  /** What leaves this phone (the route pushes its page). */
  onOpenLeavesPhone: () => void;
}) {
  const appLock = useSettingsStore((s) => s.appLock);
  const setEnabled = useLockStore((s) => s.setEnabled);
  const { info, setSupport } = useLockInfo(readLock);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (info === null) return null;
  const canLock = info.support !== 'unsupported';

  const change = async (on: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await setEnabled(on);
      setFailed(result === 'failed');
      // The row's hint alone isn't read out when it changes.
      if (result === 'failed') AccessibilityInfo.announceForAccessibility(APP_LOCK_FAILED);
      // The phone may have lost its passcode since this page was drawn.
      if (result === 'no_passcode') setSupport('no_passcode');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      {canLock && (
        <SettingsGroup>
          <SettingsToggleRow
            label={appLockLabel(info.method)}
            description={appLockLine(info.support, failed, info.page)}
            value={appLock}
            onValueChange={(v) => void change(v)}
            testID="toggle-app-lock"
          />
          {appLock && info.support === 'ready' && <LockAfterRow />}
        </SettingsGroup>
      )}
      <SettingsGroup>
        <SettingsRow label={LEAVES_PHONE_TITLE} onPress={onOpenLeavesPhone} testID="privacy-leaves-phone" />
      </SettingsGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
});
