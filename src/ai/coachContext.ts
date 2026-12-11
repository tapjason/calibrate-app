// Coach context builder (COACH_AGENT.md §4). Assembles the minimal, aggregated
// snapshot the Coach is allowed to see.
//
// Two rules govern this file:
//
//   • The app computes, the model interprets. Every number here comes from the
//     L3 engine or a direct count. The model never gets raw data to derive
//     figures from, because then it would derive them, and they would be wrong.
//
//   • No freetext. Prediction titles and reflections are excluded by default
//     (§4 freetext rule) — reducing what leaves the device is the cheapest
//     safeguard available, so this builder has no code path that can include
//     them.
//
// And since 1.1.2, every figure goes as the app shows it (asShown): the
// prompt says to copy each figure as given, so an unrounded mean reached the
// card as "84.76%" where every screen says 85%.
//
// Since 1.3.0 (A1, A2; the record audit's rulings): each category's
// `direction` and `read` come from its read range by range (D89,
// `coachCategoryLean`), and a drift or the weekday goes only past the luck
// gate (`citableCategoryDrift`, `citableWeakestDay`). `read` is a closed enum,
// never words (D73).

import { computeCalibrationPoints } from '@/engine/calibration';
import { citableCategoryDrift, citableWeakestDay, coachCategoryLean } from '@/engine/patterns';
import { isSameDayAnswer } from '@/engine/sameDay';
import {
  isBuiltInCategory,
  MIN_N_CATEGORY,
  type CoachContext,
  type Category,
  type Prediction,
  type UserStat,
} from '@/types';

import {
  DRIFT_HALF_ANSWERS_PREFIX,
  DRIFT_PREFIX,
  WEEKDAY_ANSWERS_KIND,
  WEEKDAY_KIND,
  WEEKDAY_SCORE_KIND,
} from './coachPatterns';

/** Predictions that count: yes/no outcomes, not given the day they were logged (D41). */
function isYesNo(p: Prediction): boolean {
  return (p.status === 'resolved_yes' || p.status === 'resolved_no') && !isSameDayAnswer(p);
}

/**
 * Build the Coach's view of the user.
 *
 * Categories below the min-N threshold are still included, with their real
 * `resolved` count. That is deliberate: the Coach needs to see that a category
 * is thin so it can say "keep logging" rather than guess, and the validator
 * enforces that it does. Hiding thin categories would leave the model unable
 * to distinguish "no data" from "not sent".
 */
export function buildCoachContext(
  userStat: UserStat,
  resolved: readonly Prediction[],
): CoachContext {
  const yesNo = resolved.filter(isYesNo);

  const byCategory = new Map<Category, Prediction[]>();
  for (const p of yesNo) {
    // Built-ins only (roadmap D39): a category the person added is named in
    // their own words, and freetext never goes to the model (COACH_AGENT.md).
    if (!isBuiltInCategory(p.category)) continue;
    const list = byCategory.get(p.category) ?? [];
    list.push(p);
    byCategory.set(p.category, list);
  }

  const categories: CoachContext['by_category'] = [];
  for (const [category, list] of byCategory) {
    const meanStated = list.reduce((s, p) => s + p.confidence, 0) / list.length;
    const actualRate =
      list.filter((p) => p.status === 'resolved_yes').length / list.length;
    const { rating } = computeCalibrationPoints(
      list.map((p) => ({
        confidence: p.confidence,
        yes: p.status === 'resolved_yes',
      })),
    );
    // A lean only where a range with 10 and the pooled answers agree, or no
    // range has 10 and the pooled answers lean; `read` beside `calibrated`
    // only, from MIN_N_CATEGORY answers (1.3.0, A1; src/engine/read.ts).
    const lean = coachCategoryLean(list);

    categories.push({
      category,
      resolved: list.length,
      calibration_score: rating,
      mean_stated_confidence: meanStated,
      actual_rate: actualRate,
      direction: lean.direction,
      ...(lean.read !== undefined && lean.direction === 'calibrated' && list.length >= MIN_N_CATEGORY
        ? { read: lean.read }
        : {}),
    });
  }

  // Stable order so the same data produces the same payload — which keeps
  // responses comparable and makes the eval fixtures meaningful.
  categories.sort((a, b) => a.category.localeCompare(b.category));

  // Each lean (`direction`) is read on the unrounded figures above, as the
  // chart reads it; only the figures the model may write are rounded.
  return asShown({
    overall: {
      calibration_rating: userStat.calibration_rating,
      total_resolved: userStat.total_resolved,
    },
    by_category: categories,
    patterns: buildPatterns(yesNo, byCategory, userStat),
  });
}

/** A 0–100 figure, a drift or a count as every screen shows it: Math.round, never "-0". */
export function shownWhole(value: number): number {
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
}

/**
 * A 0–1 share as a whole percent, kept as a 0–1 share: 0.4762 is 0.48, shown
 * as 48%. Rounded as the percent (0.575 × 100 is 57.49999999999999, shown as
 * 57), so the share is the one the card's receipt shows (coachReceipt).
 */
export function shownRate(rate: number): number {
  return shownWhole(rate * 100) / 100;
}

/**
 * The context with every figure as the app shows it (1.1.2): the rating,
 * each category's score and stated confidence, the weekday's score and each
 * drift as whole numbers (Math.round, as ratingHeadline, CategoryBadge and
 * the Coach card's receipt show them), each share of what happened to two
 * decimals, a whole percent. The prompt tells the model to copy every figure
 * exactly as given, so what it is given is what the screens say; both
 * validators then check its numbers against these. The Edge Function rounds
 * every payload the same way before the model sees it
 * (supabase/functions/coach/contract.ts, asShown; coachLockstep.test.ts
 * pins the two together), so a build before 1.1.2 gets whole numbers too
 * once it is deployed. Never adds a field: numbers in, the same numbers
 * rounded out.
 */
export function asShown(context: CoachContext): CoachContext {
  return {
    overall: {
      calibration_rating: shownWhole(context.overall.calibration_rating),
      total_resolved: context.overall.total_resolved,
    },
    by_category: context.by_category.map((c) => ({
      ...c,
      calibration_score: shownWhole(c.calibration_score),
      mean_stated_confidence: shownWhole(c.mean_stated_confidence),
      actual_rate: shownRate(c.actual_rate),
    })),
    // The weekday's score and the drifts; the counts and the day are whole already.
    patterns: context.patterns.map((p) => ({ kind: p.kind, value: shownWhole(p.value) })),
  };
}

/**
 * The deterministic patterns from L3. `kind` is a stable key the prompt
 * explains (./coachPatterns.ts); the validator checks every citation against
 * these numbers.
 *
 * Only patterns that could ever be cited are sent: no figure from fewer than
 * MIN_N_CATEGORY (20) answers (main session's decision, 2026-11-19), and
 * since 1.3.0 (A2) none that luck explains. The weekday needs MIN_N_OVERALL
 * scored answers, WEEKDAY_MIN_N (20) on that day and 20 on the others, and
 * its score far enough under the rating (`citableWeakestDay`); its three
 * entries go together. A category's drift needs DRIFT_HALF_MIN_N (20) in each
 * half it compares, more than 5 points and the luck gate, and the same again
 * once the halves' confidence mix is allowed for (`citableCategoryDrift`); it
 * goes with its halves' count. A pattern that fails is not sent: the model
 * can't cite what it can't see, and the server and both validators hold any
 * build's context to the same closed-form gate. Each floor's count travels
 * with its figure so the validators can check it.
 */
function buildPatterns(
  yesNo: readonly Prediction[],
  byCategory: ReadonlyMap<Category, Prediction[]>,
  userStat: UserStat,
): CoachContext['patterns'] {
  const patterns: CoachContext['patterns'] = [];

  const weakest = citableWeakestDay(yesNo, userStat.calibration_rating, userStat.total_resolved);
  if (weakest) {
    patterns.push({ kind: WEEKDAY_KIND, value: weakest.day });
    patterns.push({ kind: WEEKDAY_SCORE_KIND, value: weakest.score });
    patterns.push({ kind: WEEKDAY_ANSWERS_KIND, value: weakest.resolved });
  }

  for (const [category, list] of byCategory) {
    // The list the category's entry is built from, so the gate's stated
    // confidence and share happened are the entry's own.
    const drift = citableCategoryDrift(list);
    if (drift) {
      patterns.push({ kind: `${DRIFT_PREFIX}${category}`, value: drift.delta });
      patterns.push({ kind: `${DRIFT_HALF_ANSWERS_PREFIX}${category}`, value: drift.half });
    }
  }

  return patterns;
}
