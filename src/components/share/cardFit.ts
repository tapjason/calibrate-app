import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

/**
 * Fitting the identity card's content into its Post or Story canvas.
 *
 * Content taller than the room it has shrinks as one piece (roadmap step 53).
 * Until 1.1.3 that was a `transform: scale` on the content, which iOS fills
 * by resampling each text's and emblem's already-drawn bitmap: on the owner's
 * iPhone 17 the Post card's text and emblem went soft, on screen and in the
 * PNG, while Story, which fits unshrunk, stayed crisp. Now the content is laid
 * out at its shrunk size instead: every size on it times the same factor, so
 * each line is drawn at the size it is shown, and nothing else moves.
 */

/** How far to shrink content that is taller than the room it has, or 1. */
export function fitScale(room: number, content: number): number {
  if (room <= 0 || content <= room) return 1;
  return room / content;
}

/**
 * Points held back once content must shrink. Laid out at its shrunk size,
 * every text and box rounds to the pixel grid on its own, so the whole can
 * come out a point or so over room × fit, and the room clips what spills
 * (the chips' lower edge, the emblem's top).
 */
export const FIT_ROUNDING_ROOM = 2;

/**
 * The shrink for content measured at its full size: none while it fits, else
 * the room over its height, keeping FIT_ROUNDING_ROOM for rounding.
 */
export function contentFit(room: number, natural: number): number {
  if (fitScale(room, natural) === 1) return 1;
  return fitScale(Math.max(room - FIT_ROUNDING_ROOM, 1), natural);
}

/**
 * Width added to the shrunk content beyond full width × fit. Its width rounds
 * to the pixel grid, so a line that just fit at full size could otherwise wrap
 * once shrunk, and run a line past the room.
 */
export const FIT_WRAP_SLACK = 1;

type AnyStyle = ViewStyle & TextStyle & ImageStyle;

/** The style keys that are sizes, and so shrink with the content. */
const SIZE_KEYS = [
  'borderRadius',
  'borderWidth',
  'fontSize',
  'gap',
  'height',
  'letterSpacing',
  'lineHeight',
  'marginBottom',
  'marginTop',
  'paddingHorizontal',
  'paddingVertical',
  'width',
] as const satisfies readonly (keyof AnyStyle)[];

/**
 * Every numeric size in each style times `fit` (1 returns the styles as they
 * are). Colours, weights, flex and the like are left alone.
 */
export function scaleSizes<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(
  styles: T,
  fit: number,
): T {
  if (fit === 1) return styles;
  const out: Record<string, ViewStyle | TextStyle | ImageStyle> = {};
  for (const [name, style] of Object.entries(styles)) {
    const scaled: Record<string, unknown> = { ...style };
    for (const key of SIZE_KEYS) {
      const value = scaled[key];
      if (typeof value === 'number') scaled[key] = value * fit;
    }
    out[name] = scaled as ViewStyle | TextStyle | ImageStyle;
  }
  return out as T;
}
