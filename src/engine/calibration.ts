// The calibration engine. Pure functions only — no I/O, no storage, no
// component state. Takes plain Prediction objects in, returns plain numbers
// and objects out. That purity is what makes this the highest-value test
// target in the project: every behavior can be pinned with a unit test.
//
// Layer rule: this file may only import from @/types, ./direction and
// ./chance. Never reach into src/db/, src/store/, or anywhere else.

import {
  MIN_N_CATEGORY,
  MIN_N_OVERALL,
  type BadgeChange,
  type BadgeLevel,
  type BucketStat,
  type CalibrationResult,
  type ComputeCalibration,
  type EvaluateBadge,
  type NextBadge,
  type NextBadgeTarget,
  type PerfectReference,
  type Prediction,
  type RatingRange,
} from '@/types';

import { bootstrapRange, chanceRange, simulatedRange } from './chance';
import { classifyDirection } from './direction';

// 5 buckets of 20% each: [0,20) [20,40) [40,60) [60,80) [80,100]
// The last bucket is inclusive on both ends so confidence=100 has a home.
const BUCKET_COUNT = 5;
const BUCKET_WIDTH = 20;

function bucketIndex(confidence: number): number {
  if (confidence >= 100) return BUCKET_COUNT - 1;
  return Math.floor(confidence / BUCKET_WIDTH);
}

/**
 * Lower bound of the bucket a stated confidence falls in, under the fixed
 * convention: [0,20) [20,40) [40,60) [60,80) [80,100]. So 20 → 20, 100 → 80.
 */
export function bucketLowFor(confidence: number): number {
  return bucketIndex(confidence) * BUCKET_WIDTH;
}

/** Predictions that count toward calibration: yes/no outcomes only. */
function isCalibratable(p: Prediction): boolean {
  return p.status === 'resolved_yes' || p.status === 'resolved_no';
}

/**
 * How many of these answers the stated numbers expected to happen, as a
 * count: the sum of the Yes / No answers' confidences, divided by 100 once
 * (three at 70% expect 2.1). Pending and "Can't tell" add nothing. Pass
 * scored answers only, as for anything calibrated.
 *
 * The one arithmetic for every "You expected about N" (1.3.0 B1, audit ruling
 * round 2): the week card (`buildWrapped`), the end of a run
 * (`tallyAnswers`), Today's "So far" (`overallCounts`) and the digest's week
 * (`weekTally`) all call it, so the same answers give the same float, and
 * `expectedPhrase` the same words, wherever they are counted. The confidences
 * are whole numbers, so their sum is exact in any order, and one division
 * keeps a total like 225 exactly 2.25 ("2 or 3"), where adding 0.75 three
 * times or a mean times a count can land a hair either side of it. Never the
 * mean times the count.
 */
export function expectedCount(answers: readonly Prediction[]): number {
  let stated = 0;
  for (const p of answers) {
    if (isCalibratable(p)) stated += p.confidence;
  }
  return stated / 100;
}

/**
 * A single calibratable outcome: a stated confidence and whether it came true.
 * The lowest-level unit the bucketing works on — both real predictions and
 * Warmup quiz answers reduce to this, so they score through one code path.
 */
export interface CalibrationPoint {
  confidence: number; // 0–100 stated confidence
  yes: boolean;       // did the outcome happen / was the answer correct
}

/**
 * The shared bucketing core. Bucket outcomes by stated confidence, compute
 * per-bucket accuracy, and average the absolute errors, weighted by each
 * bucket's count, into a 0–100 score.
 *
 *   actual_rate  = yes / total_in_bucket
 *   bucket_error = | stated_confidence_mean/100 − actual_rate |
 *   rating       = 100 − ( Σ(n_bucket × bucket_error) / N ) × 100
 *
 * Weighted by count since 2026-10-10 (roadmap D24, CLAUDE.md): the standard
 * expected calibration error. The unweighted mean let one answer in a rarely
 * used range move the score as much as fifty in a busy one.
 *
 * Absolute (not squared) error per CLAUDE.md: it drops the score ~1 point per
 * average percentage point of miscalibration, which is discriminating and
 * directly interpretable, where squared error compresses everyone non-extreme
 * into 84–100.
 *
 * Empty input returns rating=0 (not 100) so callers can distinguish "no
 * data" from "perfectly calibrated" by checking buckets.length.
 */
export function computeCalibrationPoints(
  points: readonly CalibrationPoint[],
): CalibrationResult {
  // Accumulate only into buckets that have data — preserves "non-empty
  // buckets only" without allocating five empty bucket structs.
  type Acc = { total: number; yes: number; confidenceSum: number };
  const sums = new Map<number, Acc>();

  for (const pt of points) {
    const i = bucketIndex(pt.confidence);
    const a = sums.get(i) ?? { total: 0, yes: 0, confidenceSum: 0 };
    a.total += 1;
    a.confidenceSum += pt.confidence;
    if (pt.yes) a.yes += 1;
    sums.set(i, a);
  }

  const buckets: BucketStat[] = [];
  let weightedError = 0;
  let counted = 0;

  // Sort by bucket index so output is ascending in `low`.
  const ordered = [...sums.entries()].sort(([a], [b]) => a - b);
  for (const [i, a] of ordered) {
    const statedMean = a.confidenceSum / a.total;
    const actualRate = a.yes / a.total;
    const error = Math.abs(statedMean / 100 - actualRate);
    weightedError += error * a.total;
    counted += a.total;
    const chance = chanceRange(a.total, statedMean / 100);
    buckets.push({
      low: i * BUCKET_WIDTH,
      high: (i + 1) * BUCKET_WIDTH, // semantic: top bucket is [80,100], others [low, high)
      total_resolved: a.total,
      resolved_yes: a.yes,
      stated_confidence_mean: statedMean,
      actual_rate: actualRate,
      bucket_error: error,
      direction: classifyDirection(statedMean, actualRate, a.total),
      chance_low: chance.low,
      chance_high: chance.high,
      expected_yes: (a.total * statedMean) / 100,
    });
  }

  const rawRating = counted === 0 ? 0 : 100 - (weightedError / counted) * 100;
  // Clamp to [0,100]. With absolute error each bucket_error ∈ [0,1] so the
  // weighted mean is ≤ 1 and rating ≥ 0 already — the clamp is a cheap guard
  // against float drift, matching the "Score is clamped to [0, 100]" line in
  // CLAUDE.md.
  const rating = Math.max(0, Math.min(100, rawRating));

  return { rating, buckets };
}

/**
 * The rating alone, without the per-bucket detail: the same count-weighted
 * MAE as computeCalibrationPoints, for the bootstrap, which scores hundreds of
 * resamples and needs nothing else.
 */
function ratingOf(points: readonly CalibrationPoint[]): number {
  const sums = new Map<number, { total: number; yes: number; confidenceSum: number }>();
  for (const pt of points) {
    const i = bucketIndex(pt.confidence);
    const a = sums.get(i) ?? { total: 0, yes: 0, confidenceSum: 0 };
    a.total += 1;
    a.confidenceSum += pt.confidence;
    if (pt.yes) a.yes += 1;
    sums.set(i, a);
  }
  if (sums.size === 0) return 0;
  let weightedError = 0;
  let counted = 0;
  for (const a of sums.values()) {
    weightedError += Math.abs(a.confidenceSum / a.total / 100 - a.yes / a.total) * a.total;
    counted += a.total;
  }
  return Math.max(0, Math.min(100, 100 - (weightedError / counted) * 100));
}

/**
 * How far the rating could move on the same habits with different luck
 * (roadmap D4). Bootstrap the resolved yes/no predictions, take the spread of
 * the middle 80% of the resampled scores, and set half of it either side of
 * the rating: "92, give or take 3".
 *
 * Centred on the rating rather than on the bootstrap percentiles, because the
 * score is an absolute error and resampling noise only ever adds error: the
 * resampled scores sit below the observed one, and a near-perfect record's
 * percentile range (say 93–97) would exclude its own 100. The spread is the
 * honest part; the centre is the number the user already sees.
 *
 * Whole points, clamped to 0–100, deterministic. Null with nothing resolved.
 */
export function computeRatingRange(resolved: readonly Prediction[]): RatingRange | null {
  const points = resolved
    .filter(isCalibratable)
    .map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' }));
  const spread = bootstrapRange(points, ratingOf);
  if (!spread) return null;
  const rating = Math.round(ratingOf(points));
  const giveOrTake = Math.round((spread.high - spread.low) / 2);
  return {
    giveOrTake,
    low: Math.max(0, rating - giveOrTake),
    high: Math.min(100, rating + giveOrTake),
  };
}

/**
 * What a perfectly calibrated person would score on these answers (D62,
 * blind playtest 2026-11-13d, finding 1): the same confidences, each coming
 * true exactly as often as it says, simulated many times and scored by the
 * same formula. The score is an absolute error over few answers per range, so
 * luck alone keeps even perfect calibration under 100: about 85–88 at 20
 * answers, 92 at 50, 95 at 100 on a typical mix. Without this the app read
 * that whole gap as the person's ("about 15 points away"). The middle of the
 * simulated scores and their middle 80%, whole points; null with nothing
 * scored. Not used by the badge bars, which stay as decided.
 */
export function perfectReference(resolved: readonly Prediction[]): PerfectReference | null {
  const confidences = resolved.filter(isCalibratable).map((p) => p.confidence);
  // It reads the confidences only, never the outcomes, so a recompute that
  // changed no confidence (most writes) reuses the last answer (code review
  // of step 178: 400 simulations ran inside every write's transaction).
  const key = confidences.join(',');
  if (perfectCache && perfectCache.key === key) return perfectCache.value;
  const value = simulatePerfect(confidences);
  perfectCache = { key, value };
  return value;
}

let perfectCache: { key: string; value: PerfectReference | null } | null = null;

/**
 * `perfectReference` without its cache: the same simulation, same seed, same
 * answer for the same answers in the same order, and the single cached entry
 * (the whole record's, which Insights reads) is neither read nor replaced.
 * For a part of a record, as the Coach's drift gate scores each half of a
 * category (1.3.0, A2, audit ruling round 3, item 4): through the cached call
 * every Coach request would evict the whole record's entry and the next
 * write would run its 400 simulations again.
 */
export function perfectReferenceUncached(resolved: readonly Prediction[]): PerfectReference | null {
  return simulatePerfect(resolved.filter(isCalibratable).map((p) => p.confidence));
}

/** The simulation behind both: seeded (`simulatedRange`), so deterministic. */
function simulatePerfect(confidences: readonly number[]): PerfectReference | null {
  // One points array, its outcomes rewritten per simulation.
  const points = confidences.map((confidence) => ({ confidence, yes: false }));
  const range = simulatedRange(
    confidences.map((c) => c / 100),
    (outcomes) => {
      for (let i = 0; i < points.length; i++) points[i]!.yes = outcomes[i]!;
      return ratingOf(points);
    },
  );
  return range
    ? {
        typical: Math.round(range.median),
        low: Math.round(range.low),
        high: Math.round(range.high),
      }
    : null;
}

/** Each category's badge over these answers, worked out as the stats store does. */
function badgesByCategory(resolved: readonly Prediction[]): Map<Prediction['category'], BadgeLevel> {
  const groups = new Map<Prediction['category'], Prediction[]>();
  for (const p of resolved) {
    if (!isCalibratable(p)) continue;
    const list = groups.get(p.category) ?? [];
    list.push(p);
    groups.set(p.category, list);
  }
  const out = new Map<Prediction['category'], BadgeLevel>();
  for (const [category, list] of groups) {
    const calc = computeCalibration(list);
    const range = computeRatingRange(list);
    out.set(category, evaluateBadge(list.length, calc.rating, range?.giveOrTake ?? 0));
  }
  return out;
}

const BADGE_RANK: Record<BadgeLevel, number> = {
  guesser: 0,
  tracker: 1,
  forecaster: 2,
  sharp: 3,
  oracle: 4,
};

/**
 * The badges gained or lost since `sinceIso` (D62, blind playtest
 * 2026-11-13d, finding 13: the recaps led with the next badge in a category
 * barely used and left out one earned that week). Each category's badge over
 * the answers given before then against its badge now, by the same rule the
 * stats store uses (evaluateBadge, at the low end). Gains first, highest new
 * tier first; then losses, highest tier lost first.
 */
export function badgeChangesSince(
  resolved: readonly Prediction[],
  sinceIso: string,
  /**
   * Each category's badge now, as the stats store holds it, so the recap
   * matches Insights and nothing is bootstrapped twice. Worked out here when
   * left out.
   */
  current?: ReadonlyMap<Prediction['category'], BadgeLevel>,
): BadgeChange[] {
  const since = new Date(sinceIso).getTime();
  if (Number.isNaN(since)) return [];
  // Only a category with an answer since then can have moved (code review of
  // step 178: every category was bootstrapped twice on each Share open).
  const touched = new Set(
    resolved.filter((p) => isCalibratable(p) && answeredAt(p) >= since).map((p) => p.category),
  );
  if (touched.size === 0) return [];
  const inTouched = resolved.filter((p) => touched.has(p.category));
  const was = badgesByCategory(answeredBefore(inTouched, since));
  const now = current ?? badgesByCategory(inTouched);
  return orderedChanges(touched, was, now);
}

/**
 * The badges gained or lost inside a fixed week, `[startIso, endIso)` (1.3.0
 * B2, audit ruling round 2: "badge news stays inside the window"): each
 * category's badge over the answers given before `startIso` against its badge
 * over those given before `endIso`, never the badge now, so the announced
 * week's card can't lead with a badge earned after it ended, or leave out one
 * earned inside it and lost since. Answers are placed by `resolved_at`, which
 * a correction keeps (D34): an answer given inside the week and switched
 * after it counts inside, with the answer it has now. Only a category with a
 * scored answer inside the week can have moved. Same rule and order as
 * `badgeChangesSince`. Pass scored answers only. Empty for an unreadable or
 * empty week.
 */
export function badgeChangesBetween(
  resolved: readonly Prediction[],
  startIso: string,
  endIso: string,
): BadgeChange[] {
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return [];
  const touched = new Set(
    resolved
      .filter((p) => {
        if (!isCalibratable(p)) return false;
        const at = answeredAt(p);
        return at >= start && at < end;
      })
      .map((p) => p.category),
  );
  if (touched.size === 0) return [];
  const inTouched = resolved.filter((p) => touched.has(p.category));
  const was = badgesByCategory(answeredBefore(inTouched, start));
  const then = badgesByCategory(answeredBefore(inTouched, end));
  return orderedChanges(touched, was, then);
}

/** When an answer was first given (a correction keeps it), or NaN. */
function answeredAt(p: Prediction): number {
  return p.resolved_at ? new Date(p.resolved_at).getTime() : NaN;
}

/** The answers given before an instant (ms), unreadable times left out. */
function answeredBefore(resolved: readonly Prediction[], before: number): Prediction[] {
  return resolved.filter((p) => {
    const at = answeredAt(p);
    return !Number.isNaN(at) && at < before;
  });
}

/**
 * Each touched category's change from `was` to `now`: gains first, highest
 * new tier first; then losses, highest tier lost first.
 */
function orderedChanges(
  touched: ReadonlySet<Prediction['category']>,
  was: ReadonlyMap<Prediction['category'], BadgeLevel>,
  now: ReadonlyMap<Prediction['category'], BadgeLevel>,
): BadgeChange[] {
  const changes: BadgeChange[] = [];
  for (const category of touched) {
    const to = now.get(category) ?? 'guesser';
    const from = was.get(category) ?? 'guesser';
    if (from !== to) changes.push({ category, from, to });
  }
  const gained = changes
    .filter((c) => BADGE_RANK[c.to] > BADGE_RANK[c.from])
    .sort((a, b) => BADGE_RANK[b.to] - BADGE_RANK[a.to]);
  const lost = changes
    .filter((c) => BADGE_RANK[c.to] < BADGE_RANK[c.from])
    .sort((a, b) => BADGE_RANK[b.from] - BADGE_RANK[a.from]);
  return [...gained, ...lost];
}

/**
 * Score a set of scored answers. Thin adapter over
 * computeCalibrationPoints: keep only yes/no outcomes and reduce each to a
 * {confidence, yes} point.
 */
export const computeCalibration: ComputeCalibration = (resolved) =>
  computeCalibrationPoints(
    resolved
      .filter(isCalibratable)
      .map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' })),
  );

/**
 * The Brier score of the resolved yes/no predictions (roadmap D24, CLAUDE.md):
 * the mean of (confidence/100 − outcome)², outcome 1 for yes and 0 for no.
 * 0 is perfect, always saying 50% scores 0.25, lower is better. Unlike the
 * rating it rewards being decisive as well as calibrated, so logging only
 * coin-flips can't flatter it. Secondary and quiet: derived, never stored.
 * Null with nothing resolved.
 */
export function computeBrier(resolved: readonly Prediction[]): number | null {
  let sum = 0;
  let n = 0;
  for (const p of resolved) {
    if (!isCalibratable(p)) continue;
    const outcome = p.status === 'resolved_yes' ? 1 : 0;
    const gap = p.confidence / 100 - outcome;
    sum += gap * gap;
    n += 1;
  }
  return n === 0 ? null : sum / n;
}

/**
 * What always saying one number would have scored, that number being how
 * often this person's calls came true (roadmap D35): the Brier score of a
 * forecaster who knows only the base rate, p(1 − p). The honest yardstick
 * for the Brier score: always saying 50% scores 0.25, which flatters anyone
 * whose calls mostly happen (an analyst at a 64% base rate beat it while
 * showing no skill over saying 64% every time; blind playtest 2026-11-01).
 * Null with nothing resolved.
 */
export function computeBrierBaseline(
  resolved: readonly Prediction[],
): { rate: number; score: number } | null {
  let yes = 0;
  let n = 0;
  for (const p of resolved) {
    if (!isCalibratable(p)) continue;
    if (p.status === 'resolved_yes') yes += 1;
    n += 1;
  }
  if (n === 0) return null;
  const rate = yes / n;
  return { rate, score: rate * (1 - rate) };
}

/** How the Brier score stands against the base-rate yardstick (step 173). */
export type BrierEdge = 'alike' | 'about_same' | 'better' | 'worse';

/** Under this gap the two print alike to two decimals: never called different. */
export const BRIER_EDGE_MIN = 0.01;

/**
 * Whether the Brier score beats saying the base rate every time by more than
 * luck (step 173): on the day the rating unlocked, 0.22 against 0.23 read as
 * "a parrot saying 65% would beat me" (blind playtest 2026-11-12f, finding 5).
 * A paired bootstrap of D = Brier − p̂(1 − p̂), p̂ recomputed in each resample,
 * with the give-or-take's seed, resamples and middle 80% (`bootstrapRange`),
 * so all three luck measures share one method; "about the same" when that
 * middle 80% holds 0; "alike" when |D| is under BRIER_EDGE_MIN, so the two
 * print the same and aren't called different whatever the count (the lean
 * rule's two-part test; kept apart so the line doesn't call a gap on 500
 * answers luck, record audit 2026-11-12). Null with nothing scored.
 */
export function brierEdge(resolved: readonly Prediction[]): BrierEdge | null {
  const points = resolved
    .filter(isCalibratable)
    .map((p) => ({ c: p.confidence / 100, o: p.status === 'resolved_yes' ? 1 : 0 }));
  if (points.length === 0) return null;
  const gap = (sample: readonly { c: number; o: number }[]) => {
    let sq = 0;
    let yes = 0;
    for (const { c, o } of sample) {
      sq += (c - o) * (c - o);
      yes += o;
    }
    const rate = yes / sample.length;
    return sq / sample.length - rate * (1 - rate);
  };
  const d = gap(points);
  if (Math.abs(d) < BRIER_EDGE_MIN) return 'alike';
  const range = bootstrapRange(points, gap);
  if (!range || (range.low <= 0 && range.high >= 0)) return 'about_same';
  return d < 0 ? 'better' : 'worse';
}

/**
 * Overall rating is provisional (must not be shown as a headline number) until
 * the user has at least MIN_N_OVERALL scored answers. Below that, a
 * bucket's actual_rate is too coarse to trust.
 */
export const isRatingProvisional = (totalResolved: number): boolean =>
  totalResolved < MIN_N_OVERALL;

/**
 * A category score is provisional until MIN_N_CATEGORY scored answers in
 * that category. While provisional, no badge above `tracker` may be awarded —
 * which the resolution gates in evaluateBadge already enforce, since every
 * badge above tracker requires ≥20 ≥ MIN_N_CATEGORY resolved.
 */
export const isScoreProvisional = (resolvedCount: number): boolean =>
  resolvedCount < MIN_N_CATEGORY;

/**
 * Choose the highest badge the user qualifies for per CLAUDE.md. Every badge
 * above tracker requires BOTH a score threshold AND a resolution minimum — a
 * badge earned on a handful of lucky calls misleads the user about themselves,
 * which is the opposite of the app's purpose:
 *
 *   Oracle      score − giveOrTake > 90 AND predictionsResolved ≥ 100
 *   Sharp       score − giveOrTake > 85 AND predictionsResolved ≥ 50
 *   Forecaster  score − giveOrTake > 70 AND predictionsResolved ≥ 20
 *   Tracker                                 predictionsResolved ≥ 20
 *   Guesser     default floor ("Getting started" on screen since D36)
 *
 * The give-or-take is the category's own (computeRatingRange over its
 * answers, roadmap D35): a score that clears the bar only on lucky draws
 * doesn't earn the badge. Sure things that happen narrow it, so this is no
 * wall against padding; it stops a score that luck alone could have put over
 * the line (blind playtest 2026-11-01, run 6).
 *
 * The resolution gates also enforce "no badge above tracker while provisional":
 * every gate above tracker is ≥ 20 = MIN_N_CATEGORY, so a provisional category
 * (< 20 resolved) can only ever be a guesser.
 */
export const evaluateBadge: EvaluateBadge = (
  predictionsResolved,
  calibrationScore,
  giveOrTake = 0,
) => {
  const low = calibrationScore - Math.max(0, giveOrTake);
  if (predictionsResolved >= 100 && low > 90) return 'oracle';
  if (predictionsResolved >= 50 && low > 85) return 'sharp';
  if (predictionsResolved >= 20 && low > 70) return 'forecaster';
  if (predictionsResolved >= 20) return 'tracker';
  return 'guesser' satisfies BadgeLevel;
};

// Badges from lowest to highest, with the absolute thresholds each one gates
// on. Mirrors evaluateBadge — keep the two in sync.
const BADGE_LADDER: BadgeLevel[] = [
  'guesser',
  'tracker',
  'forecaster',
  'sharp',
  'oracle',
];

const BADGE_REQUIREMENTS: Record<BadgeLevel, NextBadgeTarget> = {
  guesser: { badge: 'guesser', needResolved: null, needScore: null },
  tracker: { badge: 'tracker', needResolved: 20, needScore: null },
  forecaster: { badge: 'forecaster', needResolved: 20, needScore: 70 },
  sharp: { badge: 'sharp', needResolved: 50, needScore: 85 },
  oracle: { badge: 'oracle', needResolved: 100, needScore: 90 },
};

/**
 * The badge one rank above the user's current one, with its thresholds, so the
 * UI can show "what's next". Returns null when the user is already an oracle.
 * The "next" badge is purely positional on the ladder — a forecaster's next is
 * always sharp even if they skipped tracker's resolution count, matching
 * evaluateBadge's highest-qualifying rule.
 */
export const nextBadge: NextBadge = (predictionsResolved, calibrationScore, giveOrTake = 0) => {
  const current = evaluateBadge(predictionsResolved, calibrationScore, giveOrTake);
  const idx = BADGE_LADDER.indexOf(current);
  if (idx >= BADGE_LADDER.length - 1) return null;
  return BADGE_REQUIREMENTS[BADGE_LADDER[idx + 1]];
};
