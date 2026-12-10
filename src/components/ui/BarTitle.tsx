import { HeaderTitle } from '@react-navigation/elements';
import type { ComponentProps } from 'react';

import { DISPLAY_MAX_SCALE } from '@/constants/theme';

type BarTitleProps = ComponentProps<typeof HeaderTitle>;

/**
 * A tab's title in its bar: React Navigation's own title, capped at 1.6×
 * text size (`DISPLAY_MAX_SCALE`, as the bar's buttons are, HeaderTextButton).
 * The bar is a fixed 44pt, about 39 under the Dynamic Island, and the title
 * one line: uncapped, at the largest accessibility size it grew to about
 * 60pt and lost its bottom half under the bar's hairline, and from AX2 its
 * descenders (the simulator passes of 2026-11-22 and 11-25; owner's note
 * #43). At 1.6× it is 27pt, about 33 tall, inside the bar at every size.
 */
export function BarTitle(props: BarTitleProps) {
  return <HeaderTitle {...props} maxFontSizeMultiplier={DISPLAY_MAX_SCALE} />;
}
