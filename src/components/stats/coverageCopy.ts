// Presentation helper: the two lines under Insights' chart about which
// confidence ranges the record covers (CLAUDE.md's range coverage caveat). They
// sat with the range chips until the rows took the chips' place (roadmap D96).

import type { BucketStat } from '@/types';

/** Why a row can be tapped (roadmap step 51). */
export const TAP_RANGE_HINT = 'Tap a range to see the predictions behind it.';

/**
 * Most people only log what they expect to happen, which leaves the rating
 * measuring half the range: said once there are answers and none under 40%,
 * else null. It counts scored answers and says so: a 30% call logged a minute
 * earlier read as lost (blind playtest 2026-11-13, runs 3 and 5). Worded for
 * D76 (the owner's voice pass, 2026-11-23).
 */
export function lowRangeNote(buckets: readonly Pick<BucketStat, 'low' | 'total_resolved'>[]): string | null {
  const answered = buckets.filter((b) => b.total_resolved > 0);
  if (answered.length === 0 || answered.some((b) => b.low < 40)) return null;
  return 'No scored answers under 40% yet, so your rating doesn’t cover things you thought were unlikely.';
}
