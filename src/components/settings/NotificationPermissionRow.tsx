import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { PERMISSION_ASK_LINE, PERMISSION_DENIED_LINE } from '@/components/settings/youCopy';
import { colors, space, type } from '@/constants/theme';
import { useSettingsStore } from '@/store/settingsStore';

/**
 * What the Notifications switch can't say on its own (roadmap step 38; under
 * it since 1.1.3, the owner's note #54): iOS hasn't been asked yet, or has
 * been told no. Someone who skipped Today's prompt can allow reminders here,
 * and someone who refused gets a way to the iOS setting. Its parent shows it
 * only while the app's setting is on.
 *
 * Reads the phone's permission from settingsStore, the one copy every screen
 * reads (the details' reminder clause, the paywall's trial line): read at
 * launch, on every return to the app, so a change made in iOS Settings shows
 * at once, and after every ask. Unknown, as on the web build, or allowed:
 * nothing.
 */
export function NotificationPermissionRow({ onAsk }: { onAsk: () => void }) {
  const permission = useSettingsStore((s) => s.notificationPermission);
  if (permission !== 'undetermined' && permission !== 'denied') return null;
  const denied = permission === 'denied';
  return (
    <View style={styles.wrap} testID="settings-notification-permission">
      <Text style={styles.line} testID="settings-notification-permission-text">
        {denied ? PERMISSION_DENIED_LINE : PERMISSION_ASK_LINE}
      </Text>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        style={styles.action}
        onPress={() => {
          if (denied) void Linking.openSettings();
          else onAsk();
        }}
        testID="settings-notification-permission-action"
      >
        <Text style={styles.actionText}>{denied ? 'Open Settings' : 'Allow reminders'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs, paddingHorizontal: space.lg, paddingVertical: space.md },
  line: { ...type.footnote, color: colors.textSecondary },
  action: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44 },
  actionText: { ...type.callout, color: colors.actionText, fontWeight: '600' },
});
