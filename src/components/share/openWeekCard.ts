// Opening Share on "This week" from outside it (1.3.0 B2): Today's "Your
// week" row (`useOpenWeekCard`) and, once its navigator calls this, a tap on
// the weekly digest.

import type { Router } from 'expo-router';

import { WEEK_CARD_PATH } from './shareSheet';

/** The Share sheet's route in the root stack (app/share/index.tsx). */
export const SHARE_ROUTE = 'share/index';

/**
 * What the opener reads: the root navigation container, as expo-router's
 * `useNavigationContainerRef()` returns it.
 */
export interface FocusedRouteReader {
  getCurrentRoute(): { name: string } | undefined;
}

/**
 * Share on "This week", never by moving a sheet. With Share in front, that
 * sheet takes the tab (app/share/index.tsx re-reads its params on each
 * change); anywhere else, a Share sheet is pushed, above the paywall too,
 * where one is already open under it. Nothing is reordered: expo-router's
 * `dangerouslySingular`, which brought a Share found under another screen to
 * the top, warns that the move can freeze React Native Screens (code review,
 * 1.3.0).
 */
export function openWeekCard(
  nav: FocusedRouteReader,
  router: Pick<Router, 'push' | 'setParams'>,
): void {
  if (nav.getCurrentRoute()?.name === SHARE_ROUTE) router.setParams({ tab: 'week' });
  else router.push(WEEK_CARD_PATH as never);
}
