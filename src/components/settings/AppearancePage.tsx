import { StyleSheet, View } from 'react-native';

import { SettingsChoiceRow } from '@/components/settings/SettingsChoiceRow';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsToggleRow } from '@/components/settings/SettingsToggleRow';
import { APPEARANCE_LABELS, SHARE_CARDS_LINE, STREAK_LINE } from '@/components/settings/youCopy';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { space } from '@/constants/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { APPEARANCE_CHOICES } from '@/types';

/**
 * You, then Appearance (roadmap D84, the owner, 2026-12-04; reversing D7's
 * "no in-app toggle"): System, Light or Dark, System first and the default.
 * The store applies the choice itself and keeps it on this phone; share
 * cards keep their own palettes, as the footer says. Nothing else lives
 * here but the streak and daily goal switch, its own group under the choice
 * (moved from Notifications, the owner, 2026-12-12). On the web build the colours follow the browser's own setting, so a
 * choice made there doesn't show.
 */
export function AppearancePage() {
  const appearance = useSettingsStore((s) => s.appearance);
  const setAppearance = useSettingsStore((s) => s.setAppearance);
  // A way out of the streak's pressure (step 173, aggregate B5).
  const streakShown = useSettingsStore((s) => s.streakShown);
  const setStreakShown = useSettingsStore((s) => s.setStreakShown);
  return (
    <View style={styles.wrap}>
      <SettingsGroup footer={SHARE_CARDS_LINE} radioGroupLabel="Appearance" testID="appearance-choices">
        {APPEARANCE_CHOICES.map((choice) => (
          <SettingsChoiceRow
            key={choice}
            label={APPEARANCE_LABELS[choice]}
            chosen={choice === appearance}
            onPress={() => {
              if (choice !== appearance) void setAppearance(choice);
            }}
            testID={`appearance-${choice}`}
          />
        ))}
      </SettingsGroup>

      <View>
        <SectionHeader title="Today" inset testID="appearance-today-header" />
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
});
