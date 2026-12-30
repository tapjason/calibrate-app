// Presentation helper: a count as a percent, before it is rounded for
// reading. The counts are the engine's; nothing is scored here.

/**
 * "57 of 200" as 28.5, from the whole numbers. The share times 100 is a hair
 * under it (57 / 200 × 100 is 28.499999999999996) and printed as 28%, beside
 * other halves that rounded up. `total` is never 0: a range has an answer.
 */
export function percentOf(count: number, total: number): number {
  return (count * 100) / total;
}

/**
 * The same for an edge of the chance range (`BucketStat.chance_low/high`):
 * the engine gives it as a share, and it is always a whole number of answers.
 */
export function percentOfShare(share: number, total: number): number {
  return percentOf(Math.round(share * total), total);
}
