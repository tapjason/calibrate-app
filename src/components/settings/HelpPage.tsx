import { openBrowserAsync } from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { PRIVACY_POLICY_URL, SUPPORT_URL, TERMS_OF_USE_URL } from '@/constants/app';
import { space } from '@/constants/theme';

/** Opens a page in the in-app browser; a page that won't open is logged, not thrown. */
function open(url: string): void {
  openBrowserAsync(url).catch((e: unknown) => {
    // eslint-disable-next-line no-console
    console.warn('[settings] could not open link:', e);
  });
}

/**
 * You, then Help (1.2.0, inventory rows 63–66, in the spec's order): How
 * scoring works; Help and support, a way to reach the developer from inside
 * the app (Guideline 1.5); the privacy policy, easily reached in the app and
 * not only in the listing (Guideline 5.1.1(i), roadmap step 36), once
 * PRIVACY_POLICY_URL is set, the switch that lights up the paywall's link;
 * and the terms, Apple's standard EULA, which the paywall links too.
 */
export function HelpPage({ onOpenScoring }: { onOpenScoring: () => void }) {
  return (
    <View style={styles.wrap}>
      <SettingsGroup>
        <SettingsRow label="How scoring works" onPress={onOpenScoring} testID="settings-scoring" />
        <SettingsRow label="Help and support" onPress={() => open(SUPPORT_URL)} testID="settings-support-link" />
        {PRIVACY_POLICY_URL && (
          <SettingsRow
            label="Privacy policy"
            onPress={() => open(PRIVACY_POLICY_URL as string)}
            testID="settings-privacy-link"
          />
        )}
        <SettingsRow label="Terms of use" onPress={() => open(TERMS_OF_USE_URL)} testID="settings-terms-link" />
      </SettingsGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
});
