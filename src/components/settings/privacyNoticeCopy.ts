// The privacy-change notice (1.3.0, A4): what the one sheet says, by notice
// version. `PRIVACY_NOTICE_VERSION` (src/constants/app.ts) is the version
// this build carries; a build that raises it adds its entry here, and the
// sheet shows that entry once to a phone that acknowledged an older one.
// Two lines and a link: no consent wall, no second button, nothing counted.
// The same words for everyone, guests and local-only phones included, with no
// age in them.

import { PRIVACY_NOTICE_VERSION } from '@/constants/app';

export interface PrivacyNoticeCopy {
  title: string;
  /** The opening line, ending in a colon when points follow. */
  lead: string;
  /** A short list under the lead, one bullet each. */
  points: string[];
  /** Paragraphs after the list, each its own. */
  after: string[];
}

/**
 * Each notice by its version. 1: 1.3.0's weekly digest, which now says how the
 * week went (APP_PRIVACY.md §4, "The weekly digest's recap sentence"); the
 * main session's words for the owner (the rulings' Appendix).
 */
export const PRIVACY_NOTICES: Readonly<Record<number, PrivacyNoticeCopy>> = {
  1: {
    title: 'What changed',
    lead: 'In a week with a scored answer, the weekly digest now says how it went:',
    points: ['How many predictions were scored', 'How many happened', 'How many you expected'],
    after: [
      'That takes the place of how many are open.',
      'With the app lock on, it says only that your week is ready and how many are open.',
    ],
  },
};

/** The sheet's link, to the policy as everywhere else. */
export const PRIVACY_NOTICE_LINK = 'Privacy policy';

/** The sheet's one button. */
export const PRIVACY_NOTICE_OK = 'OK';

/** The notice a version carries, or null when it has none (the sheet then never opens). */
export function privacyNoticeFor(version: number = PRIVACY_NOTICE_VERSION): PrivacyNoticeCopy | null {
  return PRIVACY_NOTICES[version] ?? null;
}
