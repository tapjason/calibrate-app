// Long-range trend derivations (L3). The math behind the Plus analytics tier.
//
// Pure functions over scored answers — no I/O, no state, no store. Same
// rule as the rest of the engine: plain objects in, plain objects out, and the
// screens read the result through a store rather than importing this.
//
// Everything here obeys the project's cardinal statistical rule (CLAUDE.md):
// never present a number built on noise. Each period and each category carries
// its own `resolved` count and a `provisional` flag, so the UI can show the
// shape of a trend without asserting a score that three resolutions produced.

import { computeCalibrationPoints, computeRatingRange, type CalibrationPoint } from './calibration';
import { localDayNumber, localParts } from './localTime';
import { classifyDirection, furthestOffCategory, missRange } from './patterns';
import {
  MIN_N_BAND,
  MIN_N_CATEGORY,
  MIN_N_OVERALL,
  type BucketStat,
  type Category,
  type Direction,
  type Prediction,
} from '@/types';

/**
 * Below this, a month's score is withheld and the month shows its count. The
 * rating's own floor, as every other score has (R2): at 8 a month got a score
 * that luck alone moves by double digits (record audit of 1.2.0). Most
 * months stay counts for most people; that is the honest reading of a month.
 */
export const MIN_N_PERIOD = MIN_N_OVERALL;

/**
 * Scored answers each half needs before the halves are compared, the Coach's
 * drift floor (DRIFT_HALF_MIN_N) applied to the whole record. At 4 in all a
 * perfectly calibrated person was told of a 5-point change about two times in
 * three (record audit of 1.2.0).
 */
export const MIN_N_HALF = MIN_N_OVERALL;

/** One month of scored answers. */
export interface PeriodStat {
  /** 'YYYY-MM', the device's local month — a resolution at 20:00 on Jan 31 is January's. */
  period: string;
  resolved: number;
  /** Calibration score for the period, 0–100. Meaningless if provisional. */
  score: number;
  mean_confidence: number;
  hit_rate: number;
  direction: Direction;
  /** True while `resolved` < MIN_N_PERIOD — do not headline the score. */
  provisional: boolean;
  /**
   * How far the score could move on the same habits with different luck,
   * whole points (`computeRatingRange`, the rating's own bootstrap, D35);
   * null while provisional, when no score is shown.
   */
  give_or_take: number | null;
}

/** A category's standing, plus how it is moving. */
export interface CategoryTrend {
  category: Category;
  resolved: number;
  score: number;
  mean_confidence: number;
  hit_rate: number;
  /** The pooled answers' lean: the read when no range leans on its own. */
  direction: Direction;
  /**
   * The category's non-empty ranges, ascending, each with its own lean (D35).
   * A read comes from these first, as the recaps' does: pooled, opposite
   * leans cancel, and 15 at 85% (7 happened) with 20 at 65% (18 happened)
   * read "well calibrated" (record audit of 1.2.0). Its give-or-take is the
   * stats store's (`categoryRanges`), the number Insights shows.
   */
  buckets: BucketStat[];
  provisional: boolean;
}

/** How much of the 0–100 confidence range the user actually uses. */
export interface CoverageStat {
  /** Buckets with at least one resolution, out of five. */
  buckets_used: number;
  /** buckets_used / 5, 0–1. */
  coverage: number;
  /** Bucket lower bounds with no resolutions at all, ascending. */
  empty_buckets: number[];
  /**
   * Share of resolutions in the 35–65 band, 0–1: how much of the middle of
   * the range gets used (nothing rewards it since D23; it's a coverage read).
   */
  middle_share: number;
}

/**
 * How far ahead a call was made: local calendar days from logging to the due
 * date. "next_day" is 0–1 days, "week" 2–7, "month" 8–31, "longer" beyond.
 */
export type Horizon = 'next_day' | 'week' | 'month' | 'longer';

/** Calibration for calls made one horizon ahead (roadmap step 21). */
export interface HorizonStat {
  horizon: Horizon;
  resolved: number;
  score: number;
  mean_confidence: number;
  hit_rate: number;
  /** The pooled answers' lean: the read when no range leans on its own. */
  direction: Direction;
  /** The horizon's non-empty ranges, ascending, for its read (as a category's). */
  buckets: BucketStat[];
  /** True while `resolved` < MIN_N_CATEGORY — counts, not a score. */
  provisional: boolean;
  /** As a month's (`computeRatingRange`); null while provisional. */
  give_or_take: number | null;
}

/**
 * One row of the personal correction table: what a confidence band has meant,
 * in one category. "In finance, your 80–100% came true 47% of the time."
 */
export interface CorrectionRow {
  category: Category;
  low: number;
  high: number;
  /** Mean stated confidence in the band, 0–100. */
  stated_mean: number;
  /** How often it happened, 0–1. */
  actual_rate: number;
  resolved: number;
  happened: number;
  /** |stated_mean/100 − actual_rate|, the engine's bucket error. */
  error: number;
  direction: Direction;
}

/** The band nearest to earning a row, for an honest empty state. */
export interface CorrectionProgress {
  category: Category;
  low: number;
  high: number;
  resolved: number;
}

/** Everything the Plus analytics surface renders. */
export interface TrendSummary {
  /** Most recent last. Only months with at least one resolution appear. */
  periods: PeriodStat[];
  /**
   * When the first yes/no answer came, or null. How long the record runs is
   * time since this, not `periods.length`, which counts calendar months
   * touched: one answer today read as "1 month on file", and May 9 to
   * November 1 as 7 (blind playtest 2026-11-01).
   */
  first_resolved_at: string | null;
  /** Sorted worst score first — the drill-down starts where the problem is. */
  categories: CategoryTrend[];
  coverage: CoverageStat;
  /**
   * Change in score between the older and newer half of all history; null
   * until each half holds MIN_N_HALF scored answers.
   */
  delta_recent: number | null;
  /** By how far ahead the call was made, nearest first; empty horizons left out. */
  horizons: HorizonStat[];
  /** The correction table, bands that lean first, then by gap (roadmap step 20; step 167). */
  corrections: CorrectionRow[];
  /** When `corrections` is empty: the band closest to qualifying, or null. */
  correction_progress: CorrectionProgress | null;
  /**
   * The range the table's lead sentence names ("In finance, your 80–100% has
   * come true 47% of the time."), or null: Furthest off's category and the
   * range its gap is (`correctionLead`, 1.3.0). May sit outside the five
   * rows, which still list categories under 20.
   */
  correction_lead: CorrectionRow | null;
}

const BUCKET_WIDTH = 20;
const BUCKET_COUNT = 5;
const MIDDLE_LOW = 35;
const MIDDLE_HIGH = 65;

function isYesNo(p: Prediction): boolean {
  return p.status === 'resolved_yes' || p.status === 'resolved_no';
}

function toPoint(p: Prediction): CalibrationPoint {
  return { confidence: p.confidence, yes: p.status === 'resolved_yes' };
}

/** Resolved yes/no predictions with a usable timestamp, oldest first. */
function timeline(resolved: readonly Prediction[]): Prediction[] {
  return resolved
    .filter((p) => isYesNo(p) && p.resolved_at !== null)
    .sort((a, b) => (a.resolved_at! < b.resolved_at! ? -1 : 1));
}

/** 'YYYY-MM' of an ISO timestamp, in the device's local time. */
function monthKey(iso: string): string {
  const { year, month } = localParts(new Date(iso));
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function summarize(points: CalibrationPoint[]): {
  score: number;
  mean_confidence: number;
  hit_rate: number;
  direction: Direction;
  buckets: BucketStat[];
} {
  const { rating, buckets } = computeCalibrationPoints(points);
  const meanConfidence =
    points.reduce((sum, pt) => sum + pt.confidence, 0) / points.length;
  const hitRate = points.filter((pt) => pt.yes).length / points.length;
  return {
    score: rating,
    mean_confidence: meanConfidence,
    hit_rate: hitRate,
    direction: classifyDirection(meanConfidence, hitRate, points.length),
    buckets,
  };
}

/**
 * Calibration month by month, oldest first.
 *
 * Months with no resolutions are omitted rather than zero-filled: a gap in the
 * data is not a month of score 0, and plotting it as one would draw a cliff
 * where nothing happened.
 */
export function monthlyTrend(resolved: readonly Prediction[]): PeriodStat[] {
  const byMonth = new Map<string, Prediction[]>();
  for (const p of timeline(resolved)) {
    const key = monthKey(p.resolved_at!);
    const list = byMonth.get(key) ?? [];
    list.push(p);
    byMonth.set(key, list);
  }

  return [...byMonth.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([period, list]) => {
      // A month row shows a score or a count, never a read: no ranges kept.
      const { buckets: _ranges, ...stat } = summarize(list.map(toPoint));
      const provisional = list.length < MIN_N_PERIOD;
      return {
        period,
        resolved: list.length,
        ...stat,
        provisional,
        give_or_take: giveOrTakeOf(list, provisional),
      };
    });
}

/**
 * A scored slice's give-or-take: the rating's own bootstrap over the slice's
 * answers (`computeRatingRange`, seeded, so the same answers give the same
 * number). Null for a provisional slice, which shows no score; not worked
 * out for it either, since each is hundreds of resamples.
 */
function giveOrTakeOf(list: readonly Prediction[], provisional: boolean): number | null {
  if (provisional) return null;
  return computeRatingRange(list)?.giveOrTake ?? null;
}

/**
 * Per-category standing, worst score first.
 *
 * Provisional categories sort last regardless of score — "your worst domain"
 * should not be a category with four resolutions, which is the exact mistake
 * the min-N rule exists to prevent.
 */
export function categoryTrends(resolved: readonly Prediction[]): CategoryTrend[] {
  const byCategory = new Map<Category, CalibrationPoint[]>();
  for (const p of resolved.filter(isYesNo)) {
    const list = byCategory.get(p.category) ?? [];
    list.push(toPoint(p));
    byCategory.set(p.category, list);
  }

  const trends: CategoryTrend[] = [...byCategory.entries()].map(
    ([category, points]) => ({
      category,
      resolved: points.length,
      ...summarize(points),
      provisional: points.length < MIN_N_CATEGORY,
    }),
  );

  return trends.sort((a, b) => {
    if (a.provisional !== b.provisional) return a.provisional ? 1 : -1;
    return a.score - b.score;
  });
}

/**
 * How much of the confidence range the user actually uses.
 *
 * CLAUDE.md's range-coverage caveat: most people cluster in 60–90% and rarely
 * log things they expect not to happen, so half the curve is never measured. A
 * calibration score built on one bucket is a score about one bucket.
 */
export function confidenceCoverage(resolved: readonly Prediction[]): CoverageStat {
  const yesNo = resolved.filter(isYesNo);
  const used = new Set<number>();
  let middle = 0;

  for (const p of yesNo) {
    const index = Math.min(
      BUCKET_COUNT - 1,
      Math.floor(p.confidence / BUCKET_WIDTH),
    );
    used.add(index);
    if (p.confidence >= MIDDLE_LOW && p.confidence <= MIDDLE_HIGH) middle += 1;
  }

  const empty: number[] = [];
  for (let i = 0; i < BUCKET_COUNT; i++) {
    if (!used.has(i)) empty.push(i * BUCKET_WIDTH);
  }

  return {
    buckets_used: used.size,
    coverage: used.size / BUCKET_COUNT,
    empty_buckets: empty,
    middle_share: yesNo.length === 0 ? 0 : middle / yesNo.length,
  };
}

/**
 * Score over the newer half of history minus the older half. Positive means
 * improving. Null until each half holds `minHalf` scored answers — the same
 * shape as categoryDrift in patterns.ts, applied to everything rather than
 * one category, and the Coach's floor for it (DRIFT_HALF_MIN_N). On an odd
 * count the newer half takes the extra one, so the older half is the one
 * held to the floor.
 * Not shown in 1.2.0: without a give-or-take on the difference it is luck
 * at this count (D37's since-last-week has one); Trends waits for that.
 */
export function overallDelta(
  resolved: readonly Prediction[],
  minHalf = MIN_N_HALF,
): number | null {
  const ordered = timeline(resolved);
  const mid = Math.floor(ordered.length / 2);
  if (mid < minHalf) return null;

  const earlier = computeCalibrationPoints(ordered.slice(0, mid).map(toPoint));
  const recent = computeCalibrationPoints(ordered.slice(mid).map(toPoint));
  return recent.rating - earlier.rating;
}

const HORIZON_ORDER: readonly Horizon[] = ['next_day', 'week', 'month', 'longer'];

/** The horizon for a whole number of local days ahead. */
export function horizonFor(daysAhead: number): Horizon {
  if (daysAhead <= 1) return 'next_day';
  if (daysAhead <= 7) return 'week';
  if (daysAhead <= 31) return 'month';
  return 'longer';
}

/**
 * Calibration by how far ahead the call was made. People are often sharp on
 * tomorrow and loose on next month. Each horizon carries its own n and is
 * provisional below MIN_N_CATEGORY, like a category: a horizon is a slice of
 * the same size. A prediction whose dates don't parse, or whose due date is
 * before it was logged, is left out rather than guessed at.
 */
export function horizonTrends(resolved: readonly Prediction[]): HorizonStat[] {
  const byHorizon = new Map<Horizon, Prediction[]>();
  for (const p of resolved.filter(isYesNo)) {
    const created = new Date(p.created_at);
    const due = new Date(p.due_date);
    if (Number.isNaN(created.getTime()) || Number.isNaN(due.getTime())) continue;
    const days = localDayNumber(due) - localDayNumber(created);
    if (days < 0) continue;
    const key = horizonFor(days);
    const list = byHorizon.get(key) ?? [];
    list.push(p);
    byHorizon.set(key, list);
  }

  return HORIZON_ORDER.filter((h) => byHorizon.has(h)).map((horizon) => {
    const list = byHorizon.get(horizon)!;
    const provisional = list.length < MIN_N_CATEGORY;
    return {
      horizon,
      resolved: list.length,
      ...summarize(list.map(toPoint)),
      provisional,
      give_or_take: giveOrTakeOf(list, provisional),
    };
  });
}

/**
 * The personal correction table: per category and confidence band, how often
 * the user's stated confidence actually came true. The most actionable thing
 * the numbers say ("read your 80% in money as 50%"), and it needs no model.
 *
 * Only bands with at least `minN` resolved appear, so it can never print 0% or
 * 100% off two predictions. Bands that lean first (the one lean rule, D35),
 * then the largest gap, at most `limit` rows.
 */
export function correctionTable(
  resolved: readonly Prediction[],
  minN = MIN_N_BAND,
  limit = 5,
): { rows: CorrectionRow[]; progress: CorrectionProgress | null } {
  const byCategory = new Map<Category, CalibrationPoint[]>();
  for (const p of resolved.filter(isYesNo)) {
    const list = byCategory.get(p.category) ?? [];
    list.push(toPoint(p));
    byCategory.set(p.category, list);
  }

  const rows: CorrectionRow[] = [];
  let progress: CorrectionProgress | null = null;
  for (const [category, points] of byCategory) {
    for (const b of computeCalibrationPoints(points).buckets) {
      if (b.total_resolved >= minN) {
        rows.push({
          category,
          low: b.low,
          high: b.high,
          stated_mean: b.stated_confidence_mean,
          actual_rate: b.actual_rate,
          resolved: b.total_resolved,
          happened: b.resolved_yes,
          error: b.bucket_error,
          direction: b.direction,
        });
      } else if (!progress || b.total_resolved > progress.resolved) {
        progress = { category, low: b.low, high: b.high, resolved: b.total_resolved };
      }
    }
  }

  // Rows that lean first, then by gap (the one lean rule, D35): sorting on the
  // gap alone let five small rows inside luck push a 60-answer row that leaned
  // off the table and out of its lead (code review 2026-11-10, step 167).
  const leans = (r: CorrectionRow) => (r.direction === 'calibrated' ? 0 : 1);
  rows.sort((a, b) => leans(b) - leans(a) || b.error - a.error || b.resolved - a.resolved);
  return { rows: rows.slice(0, limit), progress: rows.length > 0 ? null : progress };
}

/**
 * The correction table's lead (1.3.0, audit rulings N-8, round 2): the range
 * that leans in the category Insights' Furthest off names, or null. Taken
 * from `furthestOffCategory` itself, so it has the same 20-answer category
 * gate and the same order (`compareMisses`) and can't name another category:
 * the top leaning row by gap alone could belong to a category of 12 answers
 * while Furthest off named one of 40. For a category that leans both ways,
 * the side with the larger gap (`missRange`). Null when Furthest off names
 * none, or names a pooled lean, which has no range with 10 to lead with.
 */
export function correctionLead(resolved: readonly Prediction[]): CorrectionRow | null {
  const miss = furthestOffCategory(resolved);
  const range = miss ? missRange(miss) : null;
  if (!miss || !range) return null;
  return {
    category: miss.category,
    low: range.low,
    high: range.high,
    stated_mean: range.stated_confidence_mean,
    actual_rate: range.actual_rate,
    resolved: range.total_resolved,
    happened: range.resolved_yes,
    error: range.bucket_error,
    direction: range.direction,
  };
}

/** Everything the Plus analytics surface needs, in one pass-friendly call. */
export function buildTrendSummary(resolved: readonly Prediction[]): TrendSummary {
  const corrections = correctionTable(resolved);
  return {
    periods: monthlyTrend(resolved),
    first_resolved_at: timeline(resolved)[0]?.resolved_at ?? null,
    categories: categoryTrends(resolved),
    coverage: confidenceCoverage(resolved),
    delta_recent: overallDelta(resolved),
    horizons: horizonTrends(resolved),
    corrections: corrections.rows,
    correction_progress: corrections.progress,
    correction_lead: correctionLead(resolved),
  };
}
