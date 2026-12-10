import { StyleSheet, View } from 'react-native';

import { SettingsChoiceRow } from '@/components/settings/SettingsChoiceRow';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { APPEARANCE_LABELS, SHARE_CARDS_LINE } from '@/components/settings/youCopy';
import { space } from '@/constants/theme';
import { useSettingsStore } from '@/store/settingsStore';
import { APPEARANCE_CHOICES } from '@/types';

/**
 * You, then Appearance (roadmap D84, the owner, 2026-12-04; reversing D7's
 * "no in-app toggle"): System, Light or Dark, System first and the default.
 * The store applies the choice itself and keeps it on this phone; share
 * cards keep their own palettes, as the footer says. Nothing else lives
 * here. On the web build the colours follow the browser's own setting, so a
 * choice made there doesn't show.
 */
export function AppearancePage() {
  const appearance = useSettingsStore((s) => s.appearance);
  const setAppearance = useSettingsStore((s) => s.setAppearance);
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
});
