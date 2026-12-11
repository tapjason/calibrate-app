import { openBrowserAsync } from 'expo-web-browser';

import { PRIVACY_POLICY_URL } from '@/constants/app';

/**
 * Opens the privacy policy in the in-app browser, as Help's row and the
 * sign-in screen's link do. A page that won't open is logged, not thrown.
 */
export function openPrivacyPolicy(): void {
  openBrowserAsync(PRIVACY_POLICY_URL).catch((e: unknown) => {
    // eslint-disable-next-line no-console
    console.warn('[settings] could not open the privacy policy:', e);
  });
}
