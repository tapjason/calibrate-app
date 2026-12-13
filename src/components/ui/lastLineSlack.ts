/**
 * A thousandth of a point of padding under a block of text, so iOS draws its
 * last line (docs/app-profile.md §18; seen on a simulator in 1.3.0: the
 * Badges intro of How scoring works drew three of its four lines).
 *
 * Why, from React Native 0.83's own source:
 * - A Text is drawn into a TextKit container exactly as tall as its laid-out
 *   frame less its padding (RCTParagraphComponentView.mm `drawRect:` passes
 *   `getContentFrame()`; RCTTextLayoutManager.mm builds the container with
 *   `size:frame.size`). A line that doesn't fit the container isn't laid out,
 *   so it isn't drawn; the accessibility label still holds the whole text.
 * - Measurement uses an unbounded height and rounds up to the pixel grid
 *   (RCTTextLayoutManager.mm, `ceil(size.height * scale) / scale`). The type
 *   tokens' line heights are whole points, so at the default text size a
 *   paragraph measures exactly N lines: 88 pt for four lines of `body`.
 * - Yoga then snaps each node to the grid by rounding its top and bottom
 *   edges and casting each to float32 before subtracting (PixelGrid.cpp,
 *   `roundLayoutResultsToPixelGrid`). At 3x, k/3 isn't a float, so the
 *   difference can lose one float step of the node's distance from the top
 *   of the screen's layout: 88 − 2⁻¹³ between 1,024 and 2,048 pt down. That
 *   was the frame that dropped its fourth line. At 2x every edge is exact.
 *
 * With this padding the node's height is off the grid, and Yoga rounds a
 * measured node's bottom edge up when its height is fractional, so the frame
 * gains one device pixel (rarely two) and the container, the frame less this
 * padding, is never short. React Native 0.88 adds the same 0.001 inside the
 * measurement (`internal_roundTextMeasurementToPixelGrid`); this is that,
 * from outside, until the app runs on it.
 *
 * Spread it into a text style that has no vertical padding of its own: a
 * `paddingBottom` wins over `padding` and `paddingVertical` on the bottom
 * edge. Where a style pads its text, add `LAST_LINE_SLACK` to its bottom.
 */
export const LAST_LINE_SLACK = 0.001;

export const lastLineSlack = { paddingBottom: LAST_LINE_SLACK } as const;
