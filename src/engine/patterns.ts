// Deterministic pattern derivations (L3). These are the ONLY source of the
// numbers the Coach (Plus, L5) is allowed to talk about — per COACH_AGENT.md the
// app computes every statistic and the model merely interprets it. Everything
// here is a pure function over scored answers; nothing calls a model, and
// the Coach never recomputes its own figures.
//
// Layer rule: engine — imports only from @/types and sibling engine files.

import {
  MIN_N_CATEGORY,
  MIN_N_OVERALL,
  type BucketStat,
  type Category,
  type CategoryCounts,
  type OverallCounts,
  type Prediction,
} from '@/types';

import { computeCalibrationPoints, expectedCount, perfectReferenceUncached } from './calibration';
import { categoriesIn } from './categories';
import { localParts } from './localTime';
import { driftBeyondLuck, driftClearsLuck, PATTERN_MIN_N, weekdayClearsLuck } from './patternLuck';
import { coachLean, recordRead, type CoachLean } from './read';

// classifyDirection lives in ./direction so the calibration core can label
// each bucket with it; re-exported here for existing callers.
export { classifyDirection } from './direction';
// The Coach's luck gate (1.3.0, A2), for the context builder and validators.
export {
  DRIFT_LUCK_K,
  driftBeyondLuck,
  driftClearsLuck,
  PATTERN_MIN_GAP,
  PATTERN_MIN_N,
  WEEKDAY_LUCK_K,
  weekdayClearsLuck,
} from './patternLuck';
export type { CoachLean, CoachRead } from './read';

/** Predictions that count: yes/no outcomes only (skips/pending excluded). */
function isYesNo(p: Prediction): boolean {
  return p.status === 'resolved_yes' || p.status === 'resolved_no';
}

export interface DayOfWeekStat {
  day: number; // 0 = Sunday … 6 = Saturday, the device's local weekday of resolved_at
  resolved: number; // yes/no count on that weekday
  hit_rate: number; // resolved_yes / resolved, 0–1
  score: number; // calibration score (0–100) for that weekday's predictions
}

/**
 * Per-weekday breakdown of scored answers, keyed by the LOCAL weekday of
 * `resolved_at`. Only weekdays with at least one yes/no resolution appear, and
 * the result is sorted Sunday→Saturday. Local, because this becomes a sentence
 * the Coach says to the user about "your Mondays" — in UTC, a US user's
 * Monday-evening resolutions would be filed under Tuesday.
 */
export function dayOfWeekAccuracy(
  resolved: readonly Prediction[],
): DayOfWeekStat[] {
  const byDay = new Map<number, Prediction[]>();
  for (const p of resolved) {
    if (!isYesNo(p) || !p.resolved_at) continue;
    const day = localParts(new Date(p.resolved_at)).weekday;
    const list = byDay.get(day) ?? [];
    list.push(p);
    byDay.set(day, list);
  }

  const out: DayOfWeekStat[] = [];
  for (const [day, preds] of byDay) {
    const yes = preds.filter((p) => p.status === 'resolved_yes').length;
    const { rating } = computeCalibrationPoints(
      preds.map((p) => ({
        confidence: p.confidence,
        yes: p.status === 'resolved_yes',
      })),
    );
    out.push({
      day,
      resolved: preds.length,
      hit_rate: yes / preds.length,
      score: rating,
    });
  }
  return out.sort((a, b) => a.day - b.day);
}

/**
 * The weakest-calibrated weekday among those with enough data to be worth
 * mentioning — the raw material for a "your <weekday> predictions run off"
 * insight. Returns null when no weekday clears `minResolved`.
 */
export function weakestDayOfWeek(
  resolved: readonly Prediction[],
  minResolved = 5,
): DayOfWeekStat | null {
  const eligible = dayOfWeekAccuracy(resolved).filter(
    (d) => d.resolved >= minResolved,
  );
  if (eligible.length === 0) return null;
  return eligible.reduce((worst, d) => (d.score < worst.score ? d : worst));
}

export interface CategoryDrift {
  earlier_score: number; // calibration score over the older half
  recent_score: number; // calibration score over the newer half
  delta: number; // recent − earlier (positive = improving)
}

/**
 * Whether a category's calibration is trending up or down: split its resolved
 * predictions in time (by resolved_at) into an older and a newer half and diff
 * the two scores. Needs at least 4 resolutions (2 per half) to be meaningful;
 * returns null below that. On an odd count the newer half takes the extra one.
 */
export function categoryDrift(
  resolvedForCategory: readonly Prediction[],
  minResolved = 4,
): CategoryDrift | null {
  const halves = driftHalves(resolvedForCategory);
  if (halves.older.length + halves.newer.length < minResolved) return null;
  return driftOf(halves);
}

/**
 * The two halves `categoryDrift` compares: the yes/no answers with a
 * `resolved_at`, oldest first, the older half floor(n / 2) of them and the
 * newer half the rest.
 */
function driftHalves(resolvedForCategory: readonly Prediction[]): {
  older: Prediction[];
  newer: Prediction[];
} {
  const yesNo = resolvedForCategory
    .filter((p) => isYesNo(p) && p.resolved_at)
    .sort((a, b) => (a.resolved_at! < b.resolved_at! ? -1 : 1));
  const mid = Math.floor(yesNo.length / 2);
  return { older: yesNo.slice(0, mid), newer: yesNo.slice(mid) };
}

function driftOf({ older, newer }: { older: Prediction[]; newer: Prediction[] }): CategoryDrift {
  const toPoints = (ps: Prediction[]) =>
    ps.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' }));
  const earlier = computeCalibrationPoints(toPoints(older)).rating;
  const recent = computeCalibrationPoints(toPoints(newer)).rating;
  return {
    earlier_score: earlier,
    recent_score: recent,
    delta: recent - earlier,
  };
}

/** A figure as the Coach context shows it (`asShown`): Math.round, never "-0". */
function shown(value: number): number {
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
}

/** A category's drift the Coach may be given, with the half count that travels with it. */
export interface CitableDrift extends CategoryDrift {
  /** Answers in the smaller (older) half: `drift_half_answers_<category>`. */
  half: number;
}

/**
 * A category's drift for the Coach, or null when it may not be sent (1.3.0,
 * A2: audit ruling round 3, item 4, in this order):
 *  1. each half holds PATTERN_MIN_N (20) answers, as `categoryDrift` splits
 *     them by `resolved_at`;
 *  2. the drift as shown (whole points) is more than 5 and passes the
 *     closed-form gate (`driftClearsLuck`, on the category's mean said and
 *     share happened as shown);
 *  3. `perfectReference` gives a typical score for both halves (a call that
 *     neither reads nor replaces its single cached entry,
 *     `perfectReferenceUncached`); null withholds the drift;
 *  4. drift − (typical(newer) − typical(older)) has the drift's sign and
 *     passes the same squared test (`driftBeyondLuck`).
 * Step 4 is the mix adjustment (ruling S-4): a perfectly calibrated person
 * who narrows to sure things scores higher on luck alone, since a range with
 * many answers misses its rate by less, so the raw drift cleared "improved"
 * about 12% of the time and the reverse "slipped"; the typical score of each
 * half's own confidences takes that part out. Phone only: the server and both
 * validators keep the closed-form gate, so whatever this sends passes them.
 *
 * Pass the category's scored answers, the same list its context entry is
 * built from: the gate's mean said and share happened are taken over all of
 * them, as the entry's are.
 */
export function citableCategoryDrift(resolvedForCategory: readonly Prediction[]): CitableDrift | null {
  const halves = driftHalves(resolvedForCategory);
  const half = halves.older.length;
  if (half < PATTERN_MIN_N) return null;

  const yesNo = resolvedForCategory.filter(isYesNo);
  const saidPercent = shown(yesNo.reduce((s, p) => s + p.confidence, 0) / yesNo.length);
  const rate = shown((yesNo.filter((p) => p.status === 'resolved_yes').length / yesNo.length) * 100) / 100;

  const drift = driftOf(halves);
  const shownDrift = shown(drift.delta);
  if (!driftClearsLuck(shownDrift, half, saidPercent, rate)) return null;

  const typicalOlder = perfectReferenceUncached(halves.older)?.typical;
  const typicalNewer = perfectReferenceUncached(halves.newer)?.typical;
  if (typicalOlder === undefined || typicalNewer === undefined) return null;
  const adjusted = shownDrift - (typicalNewer - typicalOlder);
  if (Math.sign(adjusted) !== Math.sign(shownDrift)) return null;
  if (!driftBeyondLuck(adjusted, half, saidPercent, rate)) return null;

  return { ...drift, half };
}

/**
 * The weakest weekday for the Coach, or null when it may not be sent (1.3.0,
 * A2, design §4): the record holds MIN_N_OVERALL answers, the day holds
 * PATTERN_MIN_N (20), the other days together hold 20, and the day's score
 * (as shown) is more than 5 points under the rating (as shown) by more than
 * the worst of seven days would be by luck (`weekdayClearsLuck`). Only the
 * weakest day is tested: another day that clears is not "the weakest".
 *
 * @param resolved      the scored answers the weekday is read from
 * @param rating        the overall rating (`overall.calibration_rating`)
 * @param totalResolved scored answers in all (`overall.total_resolved`)
 */
export function citableWeakestDay(
  resolved: readonly Prediction[],
  rating: number,
  totalResolved: number,
): DayOfWeekStat | null {
  if (totalResolved < MIN_N_OVERALL) return null;
  const day = weakestDayOfWeek(resolved, PATTERN_MIN_N);
  if (!day) return null;
  return weekdayClearsLuck(shown(day.score), day.resolved, shown(rating), totalResolved) ? day : null;
}

/**
 * A category's `direction` and `read` for the Coach context (1.3.0, A1;
 * `coachLean` in ./read has the rule). Pass the category's scored answers,
 * the list its context entry is built from.
 */
export function coachCategoryLean(resolvedForCategory: readonly Prediction[]): CoachLean {
  return coachLean(recordRead(computeCalibrationPoints(toPoints(resolvedForCategory.filter(isYesNo))).buckets));
}

function toPoints(ps: readonly Prediction[]) {
  return ps.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' }));
}

/**
 * The category furthest from what was said (roadmap D37), read range by
 * range (D89, 1.3.0): one shape per row of the read that names a lean.
 */
interface MissBase {
  category: Category;
  /** The category's scored answers, MIN_N_CATEGORY or more. */
  resolved: number;
}

export type CategoryMiss =
  /** Row 2: ranges with 10 lean one way; the one with the largest gap. */
  | (MissBase & {
      kind: 'range';
      range: BucketStat;
      direction: 'overconfident' | 'underconfident';
    })
  /** Row 1: a range too sure and one too cautious, the largest gap each side. */
  | (MissBase & { kind: 'both'; sure: BucketStat; cautious: BucketStat })
  /** Row 4a: no range has 10 and the pooled answers lean (said "on average"). */
  | (MissBase & {
      kind: 'pooled';
      happened: number;
      mean_stated: number; // 0–100
      actual_rate: number; // 0–1
      direction: 'overconfident' | 'underconfident';
    });

/** Float noise in a gap, as the lean rule allows for it (direction.ts). */
const GAP_EPSILON = 1e-9;

/**
 * The range a miss's gap is: the leaning range (row 2), the side with the
 * larger gap (row 1; a tie goes to more answers, then to the side too sure),
 * or null for a pooled lean (row 4a), which has none. Trends' correction
 * lead names this range.
 */
export function missRange(miss: CategoryMiss): BucketStat | null {
  if (miss.kind === 'range') return miss.range;
  if (miss.kind === 'pooled') return null;
  const { sure, cautious } = miss;
  if (cautious.bucket_error > sure.bucket_error + GAP_EPSILON) return cautious;
  if (Math.abs(cautious.bucket_error - sure.bucket_error) <= GAP_EPSILON && cautious.total_resolved > sure.total_resolved) {
    return cautious;
  }
  return sure;
}

/** The gap a miss's line shows (0–1) and the answers behind it. */
function missGap(miss: CategoryMiss): { gap: number; answers: number } {
  const range = missRange(miss);
  if (range) return { gap: range.bucket_error, answers: range.total_resolved };
  if (miss.kind !== 'pooled') return { gap: 0, answers: 0 }; // unreachable: only a pooled miss has no range
  return { gap: Math.abs(miss.mean_stated / 100 - miss.actual_rate), answers: miss.resolved };
}

/**
 * Furthest off's order, shared with Trends' correction lead: negative when
 * `a` comes first, 0 on a full tie (then the app's category order, which
 * the caller keeps). A category with a range that leans (rows 1 and 2)
 * comes before any pooled lean (row 4a; audit ruling N-8, so Furthest off
 * and the lead can't name different categories); within each, the larger
 * gap the line shows, then more answers behind that gap.
 */
export function compareMisses(a: CategoryMiss, b: CategoryMiss): number {
  const pooled = (m: CategoryMiss) => (m.kind === 'pooled' ? 1 : 0);
  if (pooled(a) !== pooled(b)) return pooled(a) - pooled(b);
  const ga = missGap(a);
  const gb = missGap(b);
  if (Math.abs(ga.gap - gb.gap) > GAP_EPSILON) return gb.gap - ga.gap;
  return gb.answers - ga.answers;
}

/** A category's miss by its read, or null when the read names no lean (rows 3a, 3b, 4b). */
function categoryMiss(category: Category, list: readonly Prediction[]): CategoryMiss | null {
  const read = recordRead(computeCalibrationPoints(toPoints(list)).buckets);
  const resolved = list.length;
  switch (read.kind) {
    case 'both':
      return { kind: 'both', category, resolved, sure: read.sure, cautious: read.cautious };
    case 'lean':
      return { kind: 'range', category, resolved, range: read.range, direction: read.direction };
    case 'pooled_lean':
      return {
        kind: 'pooled',
        category,
        resolved,
        happened: read.pooled.happened,
        mean_stated: read.pooled.statedPercent,
        actual_rate: read.pooled.happened / read.pooled.answers,
        direction: read.direction,
      };
    default:
      return null;
  }
}

/**
 * The category whose answers sit furthest from what was said, among those
 * past MIN_N_CATEGORY, or null when none qualifies (roadmap D37). A power
 * user's finance calls were 18 at about 85% with 8 happening, and no screen
 * said so; she found it with History's filters (blind playtest 2026-11-01,
 * run 3).
 *
 * Read range by range since 1.3.0 (D89; design §3.2): a category qualifies
 * when its read names a lean, both ways (row 1), at a range (row 2), or, with
 * no range at 10, on average (row 4a). Pooled alone, opposite leans cancelled
 * (15 at 85% with 7 happening and 20 at 65% with 18 pooled to "calibrated"),
 * and a same-way tilt no range shows was named. Order: `compareMisses`; a
 * full tie goes to the app's category order.
 */
export function furthestOffCategory(resolved: readonly Prediction[]): CategoryMiss | null {
  let best: CategoryMiss | null = null;
  for (const category of categoriesIn(resolved)) {
    const list = resolved.filter((p) => p.category === category && isYesNo(p));
    if (list.length < MIN_N_CATEGORY) continue;
    const miss = categoryMiss(category, list);
    if (miss && (!best || compareMisses(miss, best) < 0)) best = miss;
  }
  return best;
}

/** The rating now against a week ago (roadmap D37), with the answers between. */
export interface WeekChange {
  before: number;
  now: number;
  answered: number;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * "Since last week" (roadmap D37): the rating over every yes/no answer now
 * against the rating over those answered before seven days ago, and how many
 * came in between. Null unless the rating is unlocked at both ends
 * (MIN_N_OVERALL) and something was answered this week: a week with nothing
 * answered has no change to report. Nothing free showed change over time.
 */
export function weekChange(resolved: readonly Prediction[], now: Date): WeekChange | null {
  const all = resolved.filter((p) => isYesNo(p) && p.resolved_at !== null);
  const cutoff = now.getTime() - WEEK_MS;
  const earlier = all.filter((p) => new Date(p.resolved_at!).getTime() <= cutoff);
  const answered = all.length - earlier.length;
  if (answered === 0 || earlier.length < MIN_N_OVERALL || all.length < MIN_N_OVERALL) return null;
  const toPoints = (ps: Prediction[]) =>
    ps.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' }));
  return {
    before: Math.round(computeCalibrationPoints(toPoints(earlier)).rating),
    now: Math.round(computeCalibrationPoints(toPoints(all)).rating),
    answered,
  };
}

/**
 * Each category's plain counts over its Yes/No answers (roadmap D53): how
 * many, how many happened, the mean said. Counts, never a lean (D35): a
 * tester with 9 answered asked "am I too sure about Recovery?" and Insights
 * gave a category nothing before its score unlocks (blind playtest
 * 2026-11-09b, finding 2). Pass scored answers only.
 */
export function categoryCounts(resolved: readonly Prediction[]): Partial<Record<Category, CategoryCounts>> {
  const out: Partial<Record<Category, CategoryCounts>> = {};
  for (const p of resolved) {
    if (!isYesNo(p)) continue;
    const c = out[p.category] ?? { resolved: 0, happened: 0, mean_stated: 0 };
    c.mean_stated = (c.mean_stated * c.resolved + p.confidence) / (c.resolved + 1);
    c.resolved += 1;
    if (p.status === 'resolved_yes') c.happened += 1;
    out[p.category] = c;
  }
  return out;
}

/**
 * The same plain counts over every category (D62): what was said on average
 * and how many happened, for the first look at 10 scored answers while the
 * rating calibrates, and what the stated numbers expected (1.3.0 B1: "So far:
 * 6 scored, 4 happened. You expected about 5."), by `expectedCount`, the
 * week card's arithmetic, so the same answers word the same on both. Counts
 * only, never a lean. Null with nothing scored. Pass scored answers only.
 */
export function overallCounts(resolved: readonly Prediction[]): OverallCounts | null {
  let n = 0;
  let happened = 0;
  let stated = 0;
  for (const p of resolved) {
    if (!isYesNo(p)) continue;
    n += 1;
    stated += p.confidence;
    if (p.status === 'resolved_yes') happened += 1;
  }
  return n === 0
    ? null
    : { resolved: n, happened, mean_stated: stated / n, expected: expectedCount(resolved) };
}

