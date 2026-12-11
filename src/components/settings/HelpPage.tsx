import { openBrowserAsync } from 'expo-web-browser';
import { Linking, StyleSheet, View } from 'react-native';

import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { writeReviewUrl } from '@/components/settings/writeReviewUrl';
import { APP_NAME, PRIVACY_POLICY_URL, SUPPORT_URL, TERMS_OF_USE_URL } from '@/constants/app';
import { space } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';

/** Opens a page in the in-app browser; a page that won't open is logged, not thrown. */
function open(url: string): void {
  openBrowserAsync(url).catch((e: unknown) => {
    // eslint-disable-next-line no-console
    console.warn('[settings] could not open link:', e);
  });
}

/**
 * Opens the App Store's review page. A page that won't open does nothing a
 * person sees (1.3.0 C3): no alert, nothing counted.
 */
function openReviewPage(url: string): void {
  Linking.openURL(url).catch(() => {});
}

/**
 * You, then Help (1.2.0, inventory rows 63–66, in the spec's order): How
 * scoring works; Help and support, a way to reach the developer from inside
 * the app (Guideline 1.5); Rate Fairly Sure (1.3.0 C3), beside support as the
 * other way to tell the developer something; the privacy policy, easily
 * reached in the app and not only in the listing (Guideline 5.1.1(i), roadmap
 * step 36), once PRIVACY_POLICY_URL is set, the switch that lights up the
 * paywall's link; and the terms, Apple's standard EULA, which the paywall
 * links too.
 *
 * The rating row opens the store's write-a-review page, never the system
 * prompt (`src/review/ratingPrompt.ts`: never from a button), with no
 * pre-screen and no reward. It shows only with an App Store id, and only when
 * the system prompt itself could be asked: `uploadsMayStart()`'s test, read
 * as a hook so the row follows Apple's age answer. An under-13 phone (D70)
 * is never asked for a rating, so the row isn't there.
 */
export function HelpPage({ onOpenScoring }: { onOpenScoring: () => void }) {
  const mayAskForRating = useAgeStore((s) => s.settled && !s.localOnly);
  const reviewUrl = writeReviewUrl();

  return (
    <View style={styles.wrap}>
      <SettingsGroup>
        <SettingsRow label="How scoring works" onPress={onOpenScoring} testID="settings-scoring" />
        <SettingsRow label="Help and support" onPress={() => open(SUPPORT_URL)} testID="settings-support-link" />
        {reviewUrl && mayAskForRating && (
          <SettingsRow
            label={`Rate ${APP_NAME}`}
            onPress={() => openReviewPage(reviewUrl)}
            testID="settings-rate-app"
          />
        )}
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
