// Opening Share on "This week" from Today's "Your week" row (1.3.0 B2,
// through `useOpenWeekCard`). A tap on the weekly digest makes the same call
// through the scheduler's own navigator (`defaultNavigator` in
// src/notifications/scheduler.ts), not through this.

import type { Router } from 'expo-router';

import { WEEK_CARD_PATH } from './shareSheet';

/**
 * Share on "This week", never by moving a sheet: a navigate, not a push. In
 * this project's expo-router a NAVIGATE to the Share sheet in front keeps that
 * sheet and hands it the new params (app/share/index.tsx re-reads its tab on
 * each change); anywhere else it adds one Share sheet on top, above the
 * paywall too, where one is already open under it. Nothing is reordered:
 * expo-router's `dangerouslySingular`, which brought a Share found under
 * another screen to the top, warns that the move can freeze React Native
 * Screens (code review, 1.3.0).
 */
export function openWeekCard(router: Pick<Router, 'navigate'>): void {
  router.navigate(WEEK_CARD_PATH as never);
}
