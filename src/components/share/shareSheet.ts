// How the root stack presents Share (app/_layout.tsx), here so a test can
// mount the same route (src/components/share/weekCardRoutes.test.tsx).

import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

type ScreenProps = ComponentProps<typeof Stack.Screen>;

/**
 * Share on "This week": where Today's "Your week" row goes, and the path a
 * tap on the digest opens (`WEEK_RECAP_PATH` in src/notifications/digestData,
 * which a test holds equal to this). Opened through `openWeekCard`, which
 * gives a Share sheet already in front the tab instead of pushing another.
 */
export const WEEK_CARD_PATH = '/share?tab=week';

/**
 * A full-height sheet (DESIGN_SYSTEM §7.7). Not `dangerouslySingular` (code
 * review, 1.3.0): it brought a Share found under another screen (the paywall
 * opened from a theme) to the top, a move expo-router warns can freeze React
 * Native Screens. A second Share sheet over the paywall is the lesser thing;
 * `openWeekCard` keeps one sheet when Share is the screen in front.
 */
export const SHARE_SHEET: Pick<ScreenProps, 'options'> = {
  options: {
    presentation: 'formSheet',
    sheetAllowedDetents: [1.0],
    sheetGrabberVisible: true,
    sheetCornerRadius: 24,
  },
};
