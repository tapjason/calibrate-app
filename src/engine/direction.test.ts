// The lean rule's two halves (D35): luck's band (`luckSide`) and the 5-point
// floor `classifyDirection` adds. A lean always has a side; a side can come
// without a lean.

import { chanceRange } from './chance';
import { classifyDirection, LEAN_MASS, luckSide } from './direction';

describe('luckSide', () => {
  it('is null with no answers', () => {
    expect(luckSide(70, 0.2, 0)).toBeNull();
  });

  it('counts the band’s edges as inside', () => {
    const { low, high } = chanceRange(14, 0.7, LEAN_MASS);
    expect(luckSide(70, low, 14)).toBeNull();
    expect(luckSide(70, high, 14)).toBeNull();
  });

  it('names the side beyond the band, with or without the 5-point floor', () => {
    // 400 at 70%, 65% happened: under the band, exactly 5 points off.
    expect(luckSide(70, 0.65, 400)).toBe('below');
    expect(classifyDirection(70, 0.65, 400)).toBe('calibrated');
    // And the other way.
    expect(luckSide(70, 0.75, 400)).toBe('above');
    expect(classifyDirection(70, 0.75, 400)).toBe('calibrated');
    // Inside the band at 20 answers.
    expect(luckSide(70, 0.65, 20)).toBeNull();
  });

  it('agrees with classifyDirection wherever that names a lean', () => {
    let seed = 35;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 500; trial++) {
      const n = 1 + Math.floor(rnd() * 300);
      const stated = Math.floor(rnd() * 101);
      const rate = Math.floor(rnd() * (n + 1)) / n;
      const direction = classifyDirection(stated, rate, n);
      const side = luckSide(stated, rate, n);
      if (direction === 'overconfident') expect(side).toBe('below');
      if (direction === 'underconfident') expect(side).toBe('above');
      // Calibrated with a side only by the floor: within 5 points.
      if (direction === 'calibrated' && side !== null) {
        expect(Math.abs(stated / 100 - rate)).toBeLessThanOrEqual(0.05 + 1e-9);
      }
    }
  });
});
