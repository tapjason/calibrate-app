/**
 * PROTOTYPE (`proto.palette` = `p1`, `p2`, `p3`; the range palette test): a
 * colour for each confidence range, 0–20% first. Not tokens, and no meaning in
 * DESIGN_SYSTEM §2: hex sits here alone, and goes with the variants.
 */
import { protoVariant } from '@/components/ui/protoVariant';
import type { AppearanceName } from '@/components/ui/useAppearance';
import { colors } from '@/constants/theme';

type Ramp = readonly [string, string, string, string, string];

const RAMPS: Record<string, Record<AppearanceName, Ramp>> = {
  // Ink.
  p1: {
    light: ['#D3D6DC', '#A4A8B1', '#757983', '#474A52', '#15171B'],
    dark: ['#34373E', '#5F636C', '#8D919B', '#BEC1C8', '#F2F3F5'],
  },
  // Plum.
  p2: {
    light: ['#F2C5FE', '#BF9EC0', '#8D769A', '#7F1AA8', '#490E4E'],
    dark: ['#611167', '#9326AC', '#A67AAD', '#C5A4C6', '#F3D1F4'],
  },
  // Viridis.
  p3: {
    light: ['#FDE725', '#5DC863', '#21908C', '#3B528B', '#440154'],
    dark: ['#440154', '#3B528B', '#21908C', '#5DC863', '#FDE725'],
  },
};

export interface RangeSwatch {
  fill: string;
  /** A 1 pt edge on the two steps nearest the page, else null. */
  outline: string | null;
}

/** A range's swatch, by its lower edge, or null when no palette was asked for. */
export function rangeSwatch(low: number, scheme: AppearanceName): RangeSwatch | null {
  const ramp = RAMPS[protoVariant('palette') ?? ''];
  if (!ramp) return null;
  // Every ramp runs from the page's end, light or dark, so the two palest in
  // light and the two darkest in dark are its first two.
  return { fill: ramp[scheme][low / 20], outline: low < 40 ? colors.textTertiary : null };
}
