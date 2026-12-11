import { APP_STORE_ID } from '@/constants/app';

/**
 * The App Store's write-a-review page for this app, for Help's "Rate Fairly
 * Sure" row (1.3.0 C3), or null while the app has no App Store id. The plain
 * product path with Apple's `action=write-review`: no campaign token or `ct`
 * (`src/share/link.ts` adds those to share links only), since nothing about a
 * rating is counted.
 */
export function writeReviewUrl(id: string | null = APP_STORE_ID): string | null {
  if (!id) return null;
  return `https://apps.apple.com/app/id${encodeURIComponent(id)}?action=write-review`;
}
