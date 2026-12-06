import { Header } from '@react-navigation/elements';
import type { ReactNode } from 'react';

import { BarTitle } from '@/components/ui/BarTitle';
import { FONT_FAMILY, type } from '@/constants/theme';

interface YouHeaderProps {
  /** The page's name ("You", "Notifications"). */
  title: string;
  /** The page under this one ("You"), on a pushed page; absent on the top page. */
  backTitle?: string;
  /** What sits at the bar's right: Categories' Edit or Done, New category's Add. */
  right?: ReactNode;
}

/**
 * The header of You and its pages (1.2.0). The same header the other three
 * tabs draw (React Navigation's own `Header`, which their tab bar renders), with
 * the same title style as theirs (`app/(tabs)/_layout.tsx`), so the height,
 * the face, the hairline and the background match. Never iOS 26's native
 * header, which turns to glass and can't be turned off per screen (the
 * platform check, 2026-12-04). On a pushed page the back control reads "‹ You"
 * (inventory row 78), "‹ Categories" on a category's page; iOS shortens it to
 * "‹ Back" where the bar is too narrow, and VoiceOver hears "You, back".
 */
export function YouHeader({ title, backTitle, right }: YouHeaderProps) {
  return (
    <Header
      title={title}
      back={backTitle !== undefined ? { title: backTitle, href: undefined } : undefined}
      headerTitleStyle={{ fontFamily: FONT_FAMILY, fontWeight: type.headline.fontWeight }}
      // Capped as the other tabs' titles are (owner's note #43).
      headerTitle={(props) => <BarTitle {...props} />}
      headerBackTitleStyle={{ fontFamily: FONT_FAMILY }}
      headerRight={right ? () => right : undefined}
    />
  );
}
