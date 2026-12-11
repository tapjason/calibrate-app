// How the root stack presents Share (app/_layout.tsx), here so a test can
// mount the same route (src/components/share/weekCardRoutes.test.tsx).

import type { Stack } from 'expo-router';
import type { ComponentProps } from 'react';

type ScreenProps = ComponentProps<typeof Stack.Screen>;

/**
 * Share on "This week": where Today's "Your week" row goes, and the path a
 * tap on the digest opens (`WEEK_RECAP_PATH` in src/notifications/digestData,
 * which a test holds equal to this).
 */
export const WEEK_CARD_PATH = '/share?tab=week';

/**
 * A full-height sheet (DESIGN_SYSTEM §7.7), and only ever one (1.3.0 B2): a
 * tap on the weekly digest pushes `/share?tab=week` wherever the app is, and
 * with Share already open that stacked a second Share sheet on the first.
 * `dangerouslySingular` makes the stack reuse the Share route it has: the
 * open sheet stays and takes the new tab (app/share/index.tsx re-reads it on
 * each push), and one found under another screen is brought to the top
 * rather than doubled. No other sheet in the app is pushed from outside it.
 */
export const SHARE_SHEET: Pick<ScreenProps, 'options' | 'dangerouslySingular'> = {
  options: {
    presentation: 'formSheet',
    sheetAllowedDetents: [1.0],
    sheetGrabberVisible: true,
    sheetCornerRadius: 24,
  },
  dangerouslySingular: true,
};
