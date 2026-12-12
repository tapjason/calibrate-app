import { useFocusEffect, useNavigationContainerRef, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';

import { openWeekCard } from './openWeekCard';

/**
 * The "Your week" row's press (1.3.0 B2): Share on "This week"
 * (`openWeekCard`), once. A second press before the navigation has happened,
 * a fast double tap, is ignored, so it can't push a second sheet; the row
 * takes a press again when its screen is back in front.
 */
export function useOpenWeekCard(): () => void {
  const router = useRouter();
  const nav = useNavigationContainerRef();
  const opening = useRef(false);
  useFocusEffect(
    useCallback(() => {
      opening.current = false;
    }, []),
  );
  return useCallback(() => {
    if (opening.current) return;
    opening.current = true;
    try {
      openWeekCard(nav, router);
    } catch (e) {
      // Nothing opened: the row stays live.
      opening.current = false;
      throw e;
    }
  }, [nav, router]);
}
