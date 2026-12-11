import { StyleSheet, Text, View } from 'react-native';

import { privacyValue } from '@/components/settings/lockCopy';
import { ICON_ROW_INSET, SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { useLockInfo, type ReadLock } from '@/components/settings/useLockInfo';
import { YouAccountGroups } from '@/components/settings/YouAccountGroups';
import { APPEARANCE_LABELS, notificationsValue, versionLine } from '@/components/settings/youCopy';
import { YouSummary } from '@/components/settings/YouSummary';
import { APP_VERSION, PLUS_NAME } from '@/constants/app';
import { colors, space, type } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { useSettingsStore } from '@/store/settingsStore';

/** Where a row on You goes. The route turns each into its address. */
export type YouTarget =
  | 'share'
  | 'paywall'
  | 'plus'
  | 'account'
  | 'delete'
  | 'categories'
  | 'notifications'
  | 'appearance'
  | 'privacy'
  | 'help'
  | 'advanced';

interface YouViewProps {
  /** Open a row's page or sheet. */
  onOpen: (target: YouTarget) => void;
  /**
   * What the phone has for the app lock (the route composes it from
   * src/lock/appLock.ts), for the Privacy row's value. Without it, or on a
   * phone that can't lock, the row has no value: since 1.3.0 the page also
   * holds What leaves this phone (C4), so the row is always there.
   */
  readLock?: ReadLock;
}

/**
 * You (roadmap D3; 1.2.0's redesign, docs/design/YOU_REDESIGN.md), modelled
 * on WhatsApp's settings: a profile on top, then one row per kind of setting,
 * each opening its own page, then the account (inventory rows 1–25, 68–75).
 *
 *   - The summary card: the rating or the calibrating bar, the streak and
 *     badges, who is signed in, and Share.
 *   - Fairly Sure Plus: no value for a free user, opening the paywall, which
 *     carries Restore; "Active" for any source the store reports, opening
 *     the Plus page (Manage subscription, Restore purchases). Gone under the
 *     under-13 rule (D70), where nothing can be bought.
 *   - Categories, Notifications, Appearance, Privacy, Help, Advanced, each
 *     with its symbol and its current setting, true in every state.
 *   - The account groups, and the version.
 *
 * Pure presentation: every value is a store's, through the words in
 * youCopy.ts and lockCopy.ts.
 */
export function YouView({ onOpen, readLock }: YouViewProps) {
  const isPlus = useEntitlementStore((s) => s.isPlus);
  const localOnly = useAgeStore((s) => s.localOnly);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const permission = useSettingsStore((s) => s.notificationPermission);
  const appearance = useSettingsStore((s) => s.appearance);
  const appLock = useSettingsStore((s) => s.appLock);
  // Null until read: the row waits for its value rather than gain one after.
  const { info: lock } = useLockInfo(readLock);
  const lockRead = readLock === undefined || lock !== null;
  const canLock = lock !== null && lock.support !== 'unsupported';
  const version = versionLine(APP_VERSION);

  return (
    <View style={styles.wrap}>
      <YouSummary onShare={() => onOpen('share')} />

      {/* Plus is also where a subscriber goes to restore a purchase after a
          reinstall: the paywall carries Restore for a free user, the Plus
          page for a subscriber (Guideline 3.1.1). */}
      {!localOnly && (
        <SettingsGroup separatorInset={ICON_ROW_INSET}>
          <SettingsRow
            label={PLUS_NAME}
            value={isPlus ? 'Active' : undefined}
            icon={{ sf: 'plus.square', ion: 'add-circle-outline' }}
            onPress={() => onOpen(isPlus ? 'plus' : 'paywall')}
            testID="settings-plus"
          />
        </SettingsGroup>
      )}

      <SettingsGroup separatorInset={ICON_ROW_INSET}>
        <SettingsRow
          label="Categories"
          icon={{ sf: 'square.grid.2x2', ion: 'grid-outline' }}
          onPress={() => onOpen('categories')}
          testID="settings-categories"
        />
        <SettingsRow
          label="Notifications"
          value={notificationsValue(notificationsEnabled, permission)}
          icon={{ sf: 'bell', ion: 'notifications-outline' }}
          onPress={() => onOpen('notifications')}
          testID="you-notifications"
        />
        <SettingsRow
          label="Appearance"
          value={APPEARANCE_LABELS[appearance]}
          icon={{ sf: 'circle.lefthalf.filled', ion: 'contrast-outline' }}
          onPress={() => onOpen('appearance')}
          testID="you-appearance"
        />
        {lockRead && (
          <SettingsRow
            label="Privacy"
            value={canLock ? privacyValue(appLock, lock.support, lock.method) : undefined}
            icon={{ sf: 'lock', ion: 'lock-closed-outline' }}
            onPress={() => onOpen('privacy')}
            testID="you-privacy"
          />
        )}
        <SettingsRow
          label="Help"
          icon={{ sf: 'questionmark.circle', ion: 'help-circle-outline' }}
          onPress={() => onOpen('help')}
          testID="you-help"
        />
        <SettingsRow
          label="Advanced"
          icon={{ sf: 'slider.horizontal.3', ion: 'options-outline' }}
          onPress={() => onOpen('advanced')}
          testID="you-advanced"
        />
      </SettingsGroup>

      <YouAccountGroups
        onOpenAccount={() => onOpen('account')}
        onOpenDelete={() => onOpen('delete')}
      />

      {/* What a bug report quotes. */}
      {version && (
        <Text style={styles.version} testID="you-version">
          {version}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  version: { ...type.footnote, color: colors.textTertiary, textAlign: 'center' },
});
