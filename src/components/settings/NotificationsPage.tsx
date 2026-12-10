import { Linking, StyleSheet, View } from 'react-native';

import { DayChips } from '@/components/settings/DayChips';
import { NotificationPermissionRow } from '@/components/settings/NotificationPermissionRow';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsToggleRow } from '@/components/settings/SettingsToggleRow';
import { TimeSetting } from '@/components/settings/TimeSetting';
import {
  DIGEST_LINE,
  notificationsSwitchOn,
  REMINDER_WORDS_LABEL,
  reminderShowsLine,
  reminderWordsLine,
  STREAK_LINE,
} from '@/components/settings/youCopy';
import { space } from '@/constants/theme';
import { useSettingsStore } from '@/store/settingsStore';

interface NotificationsPageProps {
  /**
   * Show iOS's alert (src/notifications/permission.ts `askForReminders`,
   * passed in by the route), which reads the answer back into settingsStore.
   */
  onAskPermission: () => Promise<unknown>;
}

/**
 * You, then Notifications (1.2.0, inventory rows 37–51).
 *
 * One switch for notifications (the owner's note #54, decided 2026-12-04):
 * it shows on only while the app's setting is on and iOS allows them, or
 * where the permission can't be read (the web build). Turned on while iOS
 * hasn't been asked, it asks, through the same ask as "Allow reminders"; once
 * iOS has said no, it stores the setting on and opens iOS Settings at once,
 * and the line with "Open Settings" stays under it, the switch off, until iOS
 * allows: the permission is read again each time the app comes back to the
 * front (permissionState.ts), so the switch turns on by itself. Turned off,
 * the app's setting goes off.
 *
 * Under it, only while the switch shows on (roadmap D31, D38): due-day
 * reminders and their time, the weekly digest with its day and time. With iOS
 * saying no, or not yet asked, they wait with the switch, so VoiceOver never
 * hears "Notifications, off" and then "Due-day reminders, on" (the review of
 * 1.2.0). At the foot, its own group, the streak and daily goal, always
 * (decided 2026-12-04).
 *
 * Under "Reminder time", while due-day reminders are on, "Show the prediction
 * in reminders" (roadmap D87, the owner's note #64), off by default. The
 * scheduler shows the words only with it on and the app lock off, so with the
 * lock on its line says so and the switch keeps the choice for later; the
 * Due-day reminders line says what a reminder shows, by the same rule.
 */
export function NotificationsPage({ onAskPermission }: NotificationsPageProps) {
  const enabled = useSettingsStore((s) => s.notificationsEnabled);
  const permission = useSettingsStore((s) => s.notificationPermission);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);
  const remindersEnabled = useSettingsStore((s) => s.remindersEnabled);
  const setRemindersEnabled = useSettingsStore((s) => s.setRemindersEnabled);
  const digestEnabled = useSettingsStore((s) => s.digestEnabled);
  const setDigestEnabled = useSettingsStore((s) => s.setDigestEnabled);
  const dueReminderTime = useSettingsStore((s) => s.dueReminderTime);
  const setDueReminderTime = useSettingsStore((s) => s.setDueReminderTime);
  // The words in due-day reminders (D87), which the app lock keeps out.
  const reminderShowsWords = useSettingsStore((s) => s.reminderShowsWords);
  const setReminderShowsWords = useSettingsStore((s) => s.setReminderShowsWords);
  const appLock = useSettingsStore((s) => s.appLock);
  const digestDay = useSettingsStore((s) => s.digestDay);
  const setDigestDay = useSettingsStore((s) => s.setDigestDay);
  const digestTime = useSettingsStore((s) => s.digestTime);
  const setDigestTime = useSettingsStore((s) => s.setDigestTime);
  // A way out of the streak's pressure (step 173, aggregate B5).
  const streakShown = useSettingsStore((s) => s.streakShown);
  const setStreakShown = useSettingsStore((s) => s.setStreakShown);

  const flip = (on: boolean) => {
    void setNotificationsEnabled(on);
    if (!on) return;
    // Read now, not at render: iOS may have answered since.
    const now = useSettingsStore.getState().notificationPermission;
    if (now === 'undetermined') void onAskPermission();
    // iOS won't show its alert twice: its own setting is the way.
    else if (now === 'denied') void Linking.openSettings();
  };
  // What the switch can't say on its own, right under it (1.1.3).
  const permissionLine = enabled && (permission === 'undetermined' || permission === 'denied');
  // The rows under the switch follow what it shows, not the stored setting.
  const switchOn = notificationsSwitchOn(enabled, permission);

  return (
    <View style={styles.wrap}>
      <SettingsGroup>
        <SettingsToggleRow
          label="Notifications"
          value={switchOn}
          onValueChange={flip}
          testID="toggle-notifications"
        />
        {permissionLine && <NotificationPermissionRow onAsk={() => void onAskPermission()} />}
      </SettingsGroup>

      {switchOn && (
        <SettingsGroup>
          <SettingsToggleRow
            label="Due-day reminders"
            description={reminderShowsLine(reminderShowsWords, appLock)}
            value={remindersEnabled}
            onValueChange={(v) => void setRemindersEnabled(v)}
            testID="toggle-reminders"
          />
          {/* The time only while it's on: off, a time read as still coming
              (blind playtest 2026-11-13, run 7). */}
          {remindersEnabled && (
            <View style={styles.stacked} testID="settings-reminder-time">
              <TimeSetting
                label="Reminder time"
                value={dueReminderTime}
                onChange={(t) => void setDueReminderTime(t)}
                testID="reminder-time"
              />
            </View>
          )}
          {/* With the time: both are about the reminders themselves (D87). */}
          {remindersEnabled && (
            <SettingsToggleRow
              label={REMINDER_WORDS_LABEL}
              description={reminderWordsLine(appLock)}
              value={reminderShowsWords}
              onValueChange={(v) => void setReminderShowsWords(v)}
              testID="toggle-reminder-shows-words"
            />
          )}
        </SettingsGroup>
      )}

      {switchOn && (
        <SettingsGroup>
          <SettingsToggleRow
            label="Weekly digest"
            description={DIGEST_LINE}
            value={digestEnabled}
            onValueChange={(v) => void setDigestEnabled(v)}
            testID="toggle-digest"
          />
          {digestEnabled && (
            <View style={styles.stacked} testID="settings-digest-when">
              <DayChips value={digestDay} onChange={(d) => void setDigestDay(d)} testID="digest-day" />
            </View>
          )}
          {digestEnabled && (
            <View style={styles.stacked} testID="settings-digest-time">
              <TimeSetting
                label="Digest time"
                value={digestTime}
                onChange={(t) => void setDigestTime(t)}
                testID="digest-time"
              />
            </View>
          )}
        </SettingsGroup>
      )}

      <SettingsGroup>
        <SettingsToggleRow
          label="Streak and daily goal"
          description={STREAK_LINE}
          value={streakShown}
          onValueChange={(v) => void setStreakShown(v)}
          testID="toggle-streak"
        />
      </SettingsGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  // A row whose control sits under or beside its label: the times and days.
  stacked: { paddingHorizontal: space.lg, paddingVertical: space.md },
});
