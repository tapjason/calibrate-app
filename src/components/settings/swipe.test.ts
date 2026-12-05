// A row's swipe as numbers (Categories, inventory row 27w).

import {
  clampOffset,
  FLICK_SPEED,
  FULL_SWIPE_SHARE,
  isFullSwipe,
  isSideways,
  swipeOutcome,
} from './swipe';

describe('isSideways', () => {
  it('takes a touch as a swipe only past the slop and mostly sideways', () => {
    expect(isSideways(5, 0)).toBe(false);
    expect(isSideways(-20, 2)).toBe(true);
    expect(isSideways(20, 2)).toBe(true);
    // A scroll that drifts sideways stays a scroll.
    expect(isSideways(-20, 18)).toBe(false);
  });
});

describe('clampOffset', () => {
  it('never moves the row right of its place, nor past its own width', () => {
    expect(clampOffset(40, 360)).toBe(0);
    expect(clampOffset(-100, 360)).toBe(-100);
    expect(clampOffset(-500, 360)).toBe(-360);
    expect(clampOffset(-100, 0)).toBe(0);
  });
});

describe('isFullSwipe', () => {
  it('needs both the share of the row and more than the actions', () => {
    expect(FULL_SWIPE_SHARE).toBe(0.6);
    expect(isFullSwipe(-216, 152, 360)).toBe(true);
    expect(isFullSwipe(-215, 152, 360)).toBe(false);
    // A narrow row: past 60% but not past the actions themselves.
    expect(isFullSwipe(-200, 244, 320)).toBe(false);
    // Not laid out yet.
    expect(isFullSwipe(-500, 76, 0)).toBe(false);
  });
});

describe('swipeOutcome', () => {
  const base = { actionsWidth: 152, rowWidth: 360 };
  it('runs the outer action on a full swipe', () => {
    expect(swipeOutcome({ ...base, offset: -300, velocity: 0 })).toBe('full');
  });
  it('opens past half the actions, and closes short of it', () => {
    expect(swipeOutcome({ ...base, offset: -80, velocity: 0 })).toBe('open');
    expect(swipeOutcome({ ...base, offset: -70, velocity: 0 })).toBe('close');
  });
  it('follows a flick whatever the distance', () => {
    expect(swipeOutcome({ ...base, offset: -10, velocity: -(FLICK_SPEED + 0.1) })).toBe('open');
    expect(swipeOutcome({ ...base, offset: -140, velocity: FLICK_SPEED + 0.1 })).toBe('close');
  });
});
