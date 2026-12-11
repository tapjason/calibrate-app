// A luck gate for the Coach's drift and weekday patterns (1.3.0, A2; D90 as
// proposed, design-1.3.0-leans-coach-2026-12.md §4, audit rulings rounds 1–3).
//
// Before 1.3.0 a category's drift was sent at any size and the weakest
// weekday whatever its score, so a perfectly calibrated person's card was
// noise nearly every time the counts allowed one (simulated: a drift of 5+
// points 53% of the time at halves of 20; the weakest of seven days of 20 a
// median 15 points under the rating). These two tests are the lean rule's
// central 80% (LEAN_MASS) in closed form, on the figures as the Coach context
// shows them (`asShown`: whole points, whole percents).
//
// Written to be copied as they stand into both validators
// (src/ai/coachValidate.ts and supabase/functions/coach/contract.ts), so the
// phone and the server judge the same figures by the same expression:
// integers only after the rounding at the top (which is a no-op on figures
// already as shown), multiply and compare, strict `>`, no square root, so
// Hermes and Deno cannot part on rounding.
//
// Layer rule: L3, imports only from @/types. Pure.

import { MIN_N_CATEGORY } from '@/types';

/**
 * The drift's luck constant: 2 × (100 × 1.2816)² = 32,849.98, rounded.
 *  - 1.2816 is the standard normal's 90th percentile: a two-sided central 80%
 *    band, the lean rule's LEAN_MASS (direction.ts).
 *  - × 100 puts it in points, the drift's unit.
 *  - × 2 because a drift is the difference of two independent halves, whose
 *    variances add.
 * A category score's spread is never wider than a share's at the same count,
 * v / half with v = p(1 − p), so the drift clears luck when
 * drift² × half > 32,850 × v; in points, more than 181 × √(v / half): at 75%
 * said 17.5 at halves of 20, 15.7 at 25, 11.1 at 50, 7.8 at 100; at 50%
 * (the widest) 20.3, 18.1, 12.8, 9.1. The exact z gives 32,847; the audit
 * kept 32,850 (under 0.03 points apart).
 */
export const DRIFT_LUCK_K = 32_850;

/**
 * The weekday's luck constant: (2.17 × 50)² = 108.5² = 11,772.25, rounded.
 *  - 2.17 is the one-sided standard normal point for 1 − 0.9^(1/7) ≈ 1.49%:
 *    the weakest of seven days falling that low by luck 10% of the time.
 *  - 50 is 100 × √0.25, a share's widest spread in points (p = 50%).
 * So the day's score sits further under the rating than luck would put the
 * worst of seven when (rating − day score)² × day answers > 11,772; in points
 * under the rating, more than 108.5 / √answers: 24.3 at 20, 15.3 at 50, 10.9
 * at 100. The exact z gives 11,791; the audit kept 11,772.
 */
export const WEEKDAY_LUCK_K = 11_772;

/**
 * Neither pattern is cited at a gap of 5 points or less, whatever the count:
 * the lean rule's own floor (direction.ts), so hundreds of answers can't make
 * a change nobody would act on worth a card.
 */
export const PATTERN_MIN_GAP = 5;

/**
 * Answers each half of a drift needs, and the weekday, and the other days
 * together: MIN_N_CATEGORY (20), the floor for any figure the Coach cites
 * (2026-11-19; DRIFT_HALF_MIN_N and WEEKDAY_MIN_N in src/ai/coachPatterns.ts).
 */
export const PATTERN_MIN_N = MIN_N_CATEGORY;

/**
 * p(1 − p) at its wider of what was said and what happened, × 10,000, from
 * whole percents: max(S(100 − S), R(100 − R)), at most 2,500. The luck of a
 * share is widest at 50%, so taking the wider of the two never understates it.
 */
function widestSpread(saidPercent: number, rate: number): number {
  const s = Math.round(saidPercent);
  const r = Math.round(rate * 100);
  return Math.max(s * (100 - s), r * (100 - r));
}

/**
 * The squared luck test alone: drift² × half × 10,000 > 32,850 × V, with
 * V = max(S(100 − S), R(100 − R)) (which is v × 10,000). No floor on the
 * size and no count floor: the mix-adjusted drift (patterns.ts) is held to
 * this test only, as audit ruling round 3, item 4 says.
 *
 * @param drift       newer half's score minus older half's, whole points as shown
 * @param half        answers in the smaller (older) half
 * @param saidPercent the category's mean stated confidence, whole percent as shown
 * @param rate        the category's share that happened, 0–1 as shown (two decimals)
 */
export function driftBeyondLuck(drift: number, half: number, saidPercent: number, rate: number): boolean {
  const d = Math.round(drift);
  return d * d * half * 10_000 > DRIFT_LUCK_K * widestSpread(saidPercent, rate);
}

/**
 * Whether a category's drift may be cited (D90 as proposed, design §4): each
 * half holds PATTERN_MIN_N answers, the drift is more than PATTERN_MIN_GAP
 * points either way, and it passes `driftBeyondLuck`. The test the server and
 * both validators apply, to every build's context. The phone asks more
 * before it sends one (`citableCategoryDrift`, the mix-adjusted check), so
 * whatever it sends passes this too.
 */
export function driftClearsLuck(drift: number, half: number, saidPercent: number, rate: number): boolean {
  const d = Math.round(drift);
  return (
    half >= PATTERN_MIN_N &&
    Math.abs(d) > PATTERN_MIN_GAP &&
    driftBeyondLuck(d, half, saidPercent, rate)
  );
}

/**
 * Whether the weakest weekday may be cited (D90 as proposed, design §4): the
 * day holds PATTERN_MIN_N answers, the other days together hold PATTERN_MIN_N
 * (total − day answers), the day's score is more than PATTERN_MIN_GAP points
 * under the rating (checked first), and (rating − day score)² × day answers
 * > 11,772.
 *
 * @param dayScore   the weakest day's score, whole points as shown
 * @param dayAnswers scored answers given on that weekday
 * @param rating     the overall rating, whole points as shown
 * @param total      scored answers in all (`overall.total_resolved`)
 */
export function weekdayClearsLuck(
  dayScore: number,
  dayAnswers: number,
  rating: number,
  total: number,
): boolean {
  const gap = Math.round(rating) - Math.round(dayScore);
  return (
    dayAnswers >= PATTERN_MIN_N &&
    total - dayAnswers >= PATTERN_MIN_N &&
    gap > PATTERN_MIN_GAP &&
    gap * gap * dayAnswers > WEEKDAY_LUCK_K
  );
}
