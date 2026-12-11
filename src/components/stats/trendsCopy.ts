// The words beside a Trends row's score (Plus). Pure, so tests hold them to
// the read the recaps, Furthest off and the chart word too.

import { rangeLabel, recordRead } from '@/components/stats/chartTakeaway';
import type { BucketStat } from '@/types';

/**
 * The read beside a scored row (category and horizon), in the yearly recap's
 * order (`wrappedCopy`'s verdict, over `recordRead`: D89, the one lean rule),
 * so a row agrees with the recap and never contradicts Furthest off or the
 * Coach's context:
 *  - Both sides: "leans both ways". Pooled, opposite leans cancelled: 15
 *    calls at 85% (7 happened) with 20 at 65% (18 happened) read "69, well
 *    calibrated" (record audit of 1.2.0). The ranges are the correction
 *    table's rows below; both didn't fit beside a label at 320 pt.
 *  - One range leaning: its lean and range, "overconfident at 80–100%", as
 *    the recap and the chart word it, so a range's lean is never read as the
 *    whole row's (record audit of 1.2.0, round 3).
 *  - No range with 10: the pooled answers' lean, said as an average
 *    ("overconfident on average", the recap's "on average"; 1.3.0, A1).
 *  - "Well calibrated" only when a range has 10 answers and every such range
 *    and the pooled answers are fewer than 5 points off (D57, `closeToSaid`),
 *    naming the range when only one has 10 ("well calibrated at 60–80%", the
 *    chart's words): pooled closeness alone read "well calibrated" over 90%
 *    calls that came true 57% of the time and 50% calls that came true 86%
 *    (record audit of 1.2.0, round 4).
 *  - Anything else "no clear lean": with ranges at 10 and none leaning, even
 *    when the pooled answers lean (D89: a range decides).
 */
export function trendRowRead(buckets: readonly BucketStat[]): string {
  const read = recordRead(buckets);
  switch (read.kind) {
    case 'both':
      return 'leans both ways';
    case 'lean':
      return `${read.direction} at ${rangeLabel(read.range)}`;
    case 'pooled_lean':
      return `${read.direction} on average`;
    case 'close':
      return read.one ? `well calibrated at ${rangeLabel(read.shown)}` : 'well calibrated';
    case 'no_lean':
    case 'pooled_no_lean':
      return 'no clear lean';
  }
}
