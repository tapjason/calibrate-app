// A row's swipe to its actions (Categories, inventory row 27w), as numbers:
// how far the row may go, when a swipe is a full one, and where a let-go
// row settles. Gesture geometry only; nothing here touches a category.

/** A swipe past this share of the row's width is a full swipe: the outer action runs. */
export const FULL_SWIPE_SHARE = 0.6;

/** Points per millisecond: a flick this fast opens or closes whatever the distance. */
export const FLICK_SPEED = 0.5;

/** Sideways travel before a touch is a swipe, not a tap or a scroll. */
export const SWIPE_SLOP = 8;

/** Whether a moving touch is a sideways swipe: past the slop and mostly sideways. */
export function isSideways(dx: number, dy: number): boolean {
  return Math.abs(dx) > SWIPE_SLOP && Math.abs(dx) > Math.abs(dy) * 1.5;
}

/**
 * Where the row's front sits for a finger at `x` (negative is left): never
 * right of its place, never past the row's own width to the left.
 */
export function clampOffset(x: number, rowWidth: number): number {
  // `|| 0`: never -0, which would read as a row moved by nothing.
  return Math.min(0, Math.max(x, -Math.max(rowWidth, 0))) || 0;
}

/**
 * Whether the row is far enough left for a full swipe: past `FULL_SWIPE_SHARE`
 * of its width, and past all its actions, so a narrow row never runs one
 * just by showing them.
 */
export function isFullSwipe(offset: number, actionsWidth: number, rowWidth: number): boolean {
  const shown = -offset;
  return rowWidth > 0 && shown >= rowWidth * FULL_SWIPE_SHARE && shown > actionsWidth;
}

/**
 * Where a let-go row goes: the outer action on a full swipe; open or closed
 * by a flick's direction; otherwise by whether more than half its actions show.
 */
export function swipeOutcome({
  offset,
  velocity,
  actionsWidth,
  rowWidth,
}: {
  offset: number;
  velocity: number;
  actionsWidth: number;
  rowWidth: number;
}): 'full' | 'open' | 'close' {
  if (isFullSwipe(offset, actionsWidth, rowWidth)) return 'full';
  if (velocity < -FLICK_SPEED) return 'open';
  if (velocity > FLICK_SPEED) return 'close';
  return -offset > actionsWidth / 2 ? 'open' : 'close';
}
