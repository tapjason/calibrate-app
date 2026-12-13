import { LAST_LINE_SLACK, lastLineSlack } from './lastLineSlack';

// 1.3.0, on a simulator (iPhone 17, 3x): How scoring works → Badges laid its
// intro out four lines tall and drew three. The frame was 87.9998779296875,
// 88 − 2⁻¹³, and iOS drew no line that didn't fit it. Jest draws nothing, so
// what's held here is the arithmetic: React Native 0.83.10's Yoga rounding,
// ported line for line, gives that frame, and the slack keeps every
// container at least as tall as its lines. Whether iOS then draws the last
// line is seen only on a device (docs/app-profile.md §18).

/** Yoga's `inexactEquals` (numeric/Comparison.h). */
const near = (a: number, b: number) => Math.abs(a - b) < 0.0001;

/** Yoga's `roundValueToPixelGrid` (algorithm/PixelGrid.cpp), its result a float. */
function roundToGrid(value: number, scale: number, forceCeil: boolean, forceFloor: boolean): number {
  let scaled = value * scale;
  let fraction = scaled % 1;
  if (fraction < 0) fraction += 1;
  if (near(fraction, 0)) scaled -= fraction;
  else if (near(fraction, 1)) scaled = scaled - fraction + 1;
  else if (forceCeil) scaled = scaled - fraction + 1;
  else if (forceFloor) scaled -= fraction;
  else scaled = scaled - fraction + (fraction > 0.5 || near(fraction, 0.5) ? 1 : 0);
  return Math.fround(scaled / scale);
}

/**
 * The height iOS draws a measured text into: Yoga's rounded frame for a text
 * node (`roundLayoutResultsToPixelGrid`, a measure function's node rounds its
 * top down and its bottom up only when its height is off the grid), less its
 * bottom padding (`LayoutMetrics::getContentFrame`).
 */
function drawnHeight(top: number, measured: number, paddingBottom: number, scale: number): number {
  const height = Math.fround(measured + Math.fround(paddingBottom));
  const offGrid = !near(Math.round(height * scale), height * scale);
  const frame = Math.fround(
    roundToGrid(top + height, scale, offGrid, !offGrid) - roundToGrid(top, scale, false, true),
  );
  return frame - Math.fround(paddingBottom);
}

/** Tops on the 3x grid from 0 to 4,096 pt, as floats. */
const tops = Array.from({ length: 4096 * 3 }, (_, i) => Math.fround(i / 3));

describe('lastLineSlack', () => {
  it('is a bottom padding, and nothing else', () => {
    expect(lastLineSlack).toEqual({ paddingBottom: LAST_LINE_SLACK });
  });

  it('puts a whole-pixel height off the grid for Yoga, at 2x and 3x, and stays far under a hairline', () => {
    for (const scale of [2, 3]) {
      const height = Math.fround(88 + LAST_LINE_SLACK);
      expect(near(Math.round(height * scale), height * scale)).toBe(false);
    }
    expect(LAST_LINE_SLACK).toBeLessThan(0.01);
  });

  it('reproduces the frame seen: four lines of body text 88 − 2⁻¹³ tall, 1,024 to 2,048 pt down', () => {
    const short = tops.filter((top) => top >= 1024 && top < 2048 && drawnHeight(top, 88, 0, 3) < 88);
    expect(short.length).toBeGreaterThan(0);
    expect(drawnHeight(short[0], 88, 0, 3)).toBe(87.9998779296875);
    expect(87.9998779296875).toBe(88 - 2 ** -13);
  });

  it('with the slack, no text of any token’s line height is drawn into a container shorter than its lines', () => {
    const lineHeights = [14, 16, 18, 20, 21, 22, 25, 28, 34, 41, 56, 68];
    const short: string[] = [];
    let mostAdded = 0;
    for (const scale of [2, 3]) {
      for (const lineHeight of lineHeights) {
        for (const lines of [1, 2, 3, 4, 7, 15]) {
          const measured = Math.ceil(lines * lineHeight * scale) / scale;
          for (let i = 0; i < tops.length; i += 7) {
            const drawn = drawnHeight(tops[i], measured, LAST_LINE_SLACK, scale);
            if (drawn < measured) short.push(`${lines} × ${lineHeight} at ${tops[i]}, ${scale}x`);
            mostAdded = Math.max(mostAdded, (drawn - measured) * scale);
          }
        }
      }
    }
    expect(short).toEqual([]);
    // One device pixel taller, two at most: a hairline.
    expect(mostAdded).toBeLessThanOrEqual(2);
  });
});
