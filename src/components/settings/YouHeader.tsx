import { Header, HeaderBackButton } from '@react-navigation/elements';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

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
 *
 * The library's own back button, given a 44pt-tall target: on iOS it is its
 * 21pt arrow and 8pt margins, 37pt tall (the review of 1.2.0). The bar's
 * left side centres it, so the arrow and words stay where they were. Only on
 * a pushed page: given a `headerLeft`, the header draws it on the top page
 * too, an arrow that did nothing and that VoiceOver called "Go back" (the
 * review of 1.2.0, round 1).
 */
export function YouHeader({ title, backTitle, right }: YouHeaderProps) {
  const pushed = backTitle !== undefined;
  return (
    <Header
      title={title}
      back={pushed ? { title: backTitle, href: undefined } : undefined}
      headerLeft={
        pushed
          ? (props) => <HeaderBackButton {...props} style={styles.back} testID="you-back" />
          : undefined
      }
      headerTitleStyle={{ fontFamily: FONT_FAMILY, fontWeight: type.headline.fontWeight }}
      // Capped as the other tabs' titles are (owner's note #43).
      headerTitle={(props) => <BarTitle {...props} />}
      headerBackTitleStyle={{ fontFamily: FONT_FAMILY }}
      headerRight={right ? () => right : undefined}
    />
  );
}

const styles = StyleSheet.create({
  back: { minHeight: 44 },
});
