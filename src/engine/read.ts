// One read of a record's lean (L3): D89, "range by range decides".
//
// Moved here from src/components/stats/chartTakeaway.ts in 1.3.0 (A1, design
// §3.1) so the engine's Furthest off and the Coach's context can read a lean
// the way the chart, the recaps, Trends and trivia do: the layer rule forbids
// L3 and L5 importing a component. The words stay in the components; this
// file only decides which read applies.
//
// Layer rule: L3, imports only from @/types and sibling engine files. Pure.

import { MIN_N_BAND, MIN_N_CATEGORY, type BucketStat, type CoachContext, type Direction } from '@/types';

import { classifyDirection, luckSide } from './direction';

/**
 * Whether what happened is fewer than 5 whole points from what was said, both
 * rounded to whole percents first (exactly 5 apart reads "No clear lean"):
 * the line between "well calibrated" and "no clear lean" for a read inside
 * luck. Stricter than the lean rule's own floor (direction.ts), which calls
 * a gap of up to and including 5 points calibrated. The
 * recaps' rule since 2026-11-04 ("well calibrated — 66% confident, right 81%"
 * read as a contradiction), and the chart's since D57, one helper for both.
 */
export function closeToSaid(statedPercent: number, happenedPercent: number): boolean {
  return Math.abs(Math.round(statedPercent) - Math.round(happenedPercent)) < 5;
}

/**
 * Both sides at once (roadmap D37): too sure in one range and too cautious
 * in another. Naming only the worst hid that a power user "compresses":
 * 85% calls came true 44% of the time while her 60–80% ones came true more
 * often than she said (blind playtest 2026-11-01, run 3). Each side by the
 * one lean rule (D35), the largest gap on each side. Null unless there are
 * both. Shared with Wrapped, so a recap names both sides too (2026-11-03).
 */
export function bothSides(
  solid: readonly BucketStat[],
): { sure: BucketStat; cautious: BucketStat } | null {
  const over = solid.filter((b) => b.direction === 'overconfident');
  const under = solid.filter((b) => b.direction === 'underconfident');
  if (over.length === 0 || under.length === 0) return null;
  return {
    sure: over.reduce((a, b) => (b.bucket_error > a.bucket_error ? b : a)),
    cautious: under.reduce((a, b) => (b.bucket_error > a.bucket_error ? b : a)),
  };
}

/**
 * The one range a read names when there aren't both sides: the largest gap
 * among the ranges that lean, and only when none leans the largest gap of
 * all, which is then inside its luck range. Taking the largest gap first,
 * whatever its direction, let a 10-answer range inside luck outrank a
 * 60-answer range that leaned, so the title said "well calibrated" over an
 * orange dot (record audit 2026-11-10, the one lean rule, D35). Shared with
 * Wrapped, so no read skips a lean another screen shows; Trends' table sorts
 * the same way in the engine. Needs at least one range: callers return first
 * when there are none.
 */
export function headlineRange<T extends Pick<BucketStat, 'bucket_error' | 'direction'>>(
  solid: readonly T[],
): T {
  const leaning = solid.filter((b) => b.direction !== 'calibrated');
  const pool = leaning.length > 0 ? leaning : solid;
  return pool.reduce((a, b) => (b.bucket_error > a.bucket_error ? b : a));
}

/**
 * What a chart's read says, before it is worded: both sides, the one range
 * the lean rule names, or inside luck everywhere (`close` when every range is
 * fewer than 5 whole points from what was said, `closeToSaid`; exactly 5
 * isn't close). Over ranges with MIN_N_BAND answers or more; null when none
 * has that many. Insights' chart title, Today's read, the recap's
 * whole-record line and the share card word this read.
 *
 * Since 1.3.0 (audit ruling N-6, round 2) `close` also needs the pooled
 * answers of every range, thin ones included, fewer than 5 whole points
 * apart: two ranges on the line beside a range of nine far off read "well
 * calibrated overall" over averages 13 points apart (design fixture F6). It is
 * the same test as `recordRead`'s `close` row, so the two can't disagree.
 */
export type ChartRead =
  | { kind: 'both'; sure: BucketStat; cautious: BucketStat }
  | { kind: 'lean'; range: BucketStat; direction: 'overconfident' | 'underconfident' }
  | {
      kind: 'calibrated';
      /**
       * Every range with MIN_N_BAND answers, and the pooled answers of all the
       * ranges, fewer than 5 whole points from what was said (`closeToSaid`):
       * the only read that may say "well calibrated".
       */
      close: boolean;
      /**
       * Every range with MIN_N_BAND answers is close but the pooled answers
       * are 5 or more whole points apart, so `close` is false for them and not
       * for a range: the wording gives the pooled figures (`pooled`), not a
       * range that matched (ruling N-6). False whenever a range is 5+ off.
       */
      pooledApart: boolean;
      /** The answers of every range taken together (`pooledAnswers`). */
      pooled: PooledAnswers;
      /**
       * The range the read is about: the furthest off in whole percents when
       * a range is 5+ off, else the largest gap (also when `pooledApart`).
       */
      shown: BucketStat;
      /** Only one range has enough answers. */
      one: boolean;
    };

/** Ranges with enough answers for their lean to be named (MIN_N_BAND, D58). */
function solidRanges(buckets: readonly BucketStat[]): BucketStat[] {
  return buckets.filter((b) => b.total_resolved >= MIN_N_BAND);
}

export function chartRead(buckets: readonly BucketStat[]): ChartRead | null {
  const solid = solidRanges(buckets);
  if (solid.length === 0) return null;

  const sides = bothSides(solid);
  if (sides) return { kind: 'both', ...sides };

  // The biggest lean among the well-evidenced buckets is the story; without
  // one, the biggest gap, inside its luck range.
  const worst = headlineRange(solid);
  if (worst.direction !== 'calibrated') {
    return { kind: 'lean', range: worst, direction: worst.direction };
  }

  // Inside luck. "Well calibrated" only under 5 whole points; a gap of 5 or
  // more that luck still allows is "no clear lean", which claims less
  // (roadmap D57: "well calibrated" over 12 of 21 at about 66% read as a
  // contradiction, blind playtest 2026-11-10, runs 6 and 7). The expected
  // count says how far.
  // Every range, not only the widest raw gap: rounded to whole percents, a
  // range with a smaller raw gap can still be 5 apart (record audit
  // 2026-11-10). The subtitle then names the range furthest off in whole
  // percents, the one that made it "no clear lean".
  const gap = (b: BucketStat) =>
    Math.abs(Math.round(b.stated_confidence_mean) - Math.round(b.actual_rate * 100));
  const rangesClose = solid.every((b) => closeToSaid(b.stated_confidence_mean, b.actual_rate * 100));
  const shown = rangesClose ? worst : solid.reduce((a, b) => (gap(b) > gap(a) ? b : a));
  // And the pooled answers, over every range (ruling N-6).
  const pooled = pooledAnswers(buckets);
  return {
    kind: 'calibrated',
    close: rangesClose && pooled.close,
    pooledApart: rangesClose && !pooled.close,
    pooled,
    shown,
    one: solid.length === 1,
  };
}

/**
 * A record's answers taken together, derived from its ranges (design §2):
 * a caller can never pass pooled figures that belong to other answers.
 */
export interface PooledAnswers {
  /** Scored answers in all the ranges. */
  answers: number;
  /** How many of them happened. */
  happened: number;
  /** Mean stated confidence, 0–100 (0 with no answers). */
  statedPercent: number;
  /** How often they happened, 0–100 (0 with no answers). */
  happenedPercent: number;
  /** The lean rule over all of them at once (classifyDirection, D35). */
  direction: Direction;
  /** What was said and what happened fewer than 5 whole points apart (`closeToSaid`). */
  close: boolean;
  /**
   * The share that happened is outside luck's band: the central LEAN_MASS of
   * `chanceRange(answers, statedPercent / 100)`, edges inside (`luckSide`),
   * whatever the 5-point floor says. So `direction !== 'calibrated'` implies
   * it, and `beyondLuck && direction === 'calibrated'` is the one case the
   * lean rule's floor alone keeps calibrated: at large counts, exactly 5
   * points off (or less, unrounded), which luck rarely moves that far. False
   * with no answers. Read by the recaps so "luck often moves it that far" is
   * never said of a gap luck doesn't explain (1.3.0, a loose end from A1).
   */
  beyondLuck: boolean;
}

/**
 * The pooled answers behind a set of ranges. Each range's confidences are
 * summed back from its mean (snapped to the whole number they are when every
 * confidence is whole, as every stored one is), so the mean is the same
 * division of the same integer sum a caller summing the answers directly
 * makes, bit for bit: two derivations can't part at the 5-point line or at
 * the lean rule's floor (design §7, risk 2).
 */
export function pooledAnswers(buckets: readonly BucketStat[]): PooledAnswers {
  let answers = 0;
  let happened = 0;
  let statedSum = 0;
  for (const b of buckets) {
    answers += b.total_resolved;
    happened += b.resolved_yes;
    const sum = b.stated_confidence_mean * b.total_resolved;
    const whole = Math.round(sum);
    statedSum += Math.abs(sum - whole) < 1e-6 ? whole : sum;
  }
  if (answers === 0) {
    return {
      answers: 0,
      happened: 0,
      statedPercent: 0,
      happenedPercent: 0,
      direction: 'calibrated',
      close: true,
      beyondLuck: false,
    };
  }
  const statedPercent = statedSum / answers;
  const rate = happened / answers;
  const happenedPercent = rate * 100;
  return {
    answers,
    happened,
    statedPercent,
    happenedPercent,
    direction: classifyDirection(statedPercent, rate, answers),
    close: closeToSaid(statedPercent, happenedPercent),
    beyondLuck: luckSide(statedPercent, rate, answers) !== null,
  };
}

/**
 * A record's read under D89, one row of the decision table (design §2, as
 * revised by the audit rulings). S is the ranges with MIN_N_BAND answers or
 * more; the pooled answers are derived from the same ranges (`pooled`, on
 * every row, so a surface that prints the averages prints these).
 *
 *   row 1  `both`            S has a range too sure and one too cautious
 *                            (largest gap each side, `bothSides`); pooled ignored
 *   row 2  `lean`            ranges in S lean one way only (largest gap among
 *                            them, `headlineRange`); pooled ignored
 *   row 3a `close`           no range in S leans, every range in S and the
 *                            pooled answers fewer than 5 whole points off: the
 *                            only row that may say "well calibrated"
 *   row 3b `no_lean`         no range in S leans, anything else, a pooled lean
 *                            included: "no clear lean"
 *   row 4a `pooled_lean`     S is empty and the pooled answers lean: said as
 *                            an average ("on average")
 *   row 4b `pooled_no_lean`  S is empty and they don't, close or not: "no
 *                            clear lean", never "well calibrated"
 *
 * A range with 10 that leans decides, both sides when both; the pooled
 * answers name a lean only when no range has 10. Each surface keeps its own
 * count gate (20 for a category, a recap, the rating) before reading this.
 */
export type RecordRead =
  | { kind: 'both'; sure: BucketStat; cautious: BucketStat; pooled: PooledAnswers }
  | {
      kind: 'lean';
      range: BucketStat;
      direction: 'overconfident' | 'underconfident';
      pooled: PooledAnswers;
    }
  | {
      kind: 'close';
      /** The range with the largest gap, all of them inside luck and close. */
      shown: BucketStat;
      /** Only one range has MIN_N_BAND answers (the chart then names it). */
      one: boolean;
      pooled: PooledAnswers;
    }
  | {
      kind: 'no_lean';
      /**
       * The range furthest off in whole percents when a range is 5 or more
       * points off; when every range is close (`rangesClose`), the one with
       * the largest gap, as `chartRead` picks it.
       */
      shown: BucketStat;
      one: boolean;
      /**
       * Every range in S is fewer than 5 whole points off, so what kept this
       * from `close` is the pooled answers (ruling N-6: the chart's subtitle
       * then gives the pooled figures, not a range that matched).
       */
      rangesClose: boolean;
      pooled: PooledAnswers;
    }
  | { kind: 'pooled_lean'; direction: 'overconfident' | 'underconfident'; pooled: PooledAnswers }
  | { kind: 'pooled_no_lean'; pooled: PooledAnswers };

export function recordRead(buckets: readonly BucketStat[]): RecordRead {
  const pooled = pooledAnswers(buckets);
  const read = chartRead(buckets);
  if (!read) {
    return pooled.direction === 'calibrated'
      ? { kind: 'pooled_no_lean', pooled }
      : { kind: 'pooled_lean', direction: pooled.direction, pooled };
  }
  if (read.kind === 'both') return { kind: 'both', sure: read.sure, cautious: read.cautious, pooled };
  if (read.kind === 'lean') return { kind: 'lean', range: read.range, direction: read.direction, pooled };
  // `chartRead`'s `close` already needs the pooled answers close (N-6).
  if (read.close) return { kind: 'close', shown: read.shown, one: read.one, pooled };
  return { kind: 'no_lean', shown: read.shown, one: read.one, rangesClose: read.pooledApart, pooled };
}

/** What the Coach context may add beside `direction: 'calibrated'` (1.3.0, A1). */
export type CoachRead = NonNullable<CoachContext['by_category'][number]['read']>;

/** A category's `direction` and optional `read` for the Coach context. */
export interface CoachLean {
  direction: Direction;
  /** Present only beside `calibrated`, and only from MIN_N_CATEGORY answers. */
  read?: CoachRead;
}

/**
 * A category's lean as the Coach context carries it (design §3.3, revised by
 * the audit rulings, rounds 1 and 2). The Coach has no ranges (D81 b), so it
 * may name a lean only where the ranges and its own pooled figures agree:
 *
 *   row 1, both ways                          calibrated + mixed, whatever the
 *                                             pooled answers say (fixture C3b)
 *   row 2, and the pooled answers' own lean   that lean, no read
 *     (classifyDirection over them, the
 *     direction the context sent before
 *     1.3.0) is the same lean
 *   row 2, the pooled answers don't agree     calibrated + mixed (ruling B-1)
 *   row 3a                                    calibrated + close
 *   row 3b                                    calibrated + no_lean
 *   row 4a                                    the pooled lean, no read
 *   row 4b                                    calibrated + no_lean
 *
 * Under MIN_N_CATEGORY scored answers in the category the read is left off
 * (ruling N-3) and only `direction` goes. So every lean sent is one the
 * pooled answers show by today's rule: the Coach's lean cards after A1 are a
 * subset of what it could say before.
 */
export function coachLean(read: RecordRead): CoachLean {
  const lean = ((): CoachLean => {
    switch (read.kind) {
      case 'both':
        return { direction: 'calibrated', read: 'mixed' };
      case 'lean':
        return read.pooled.direction === read.direction
          ? { direction: read.direction }
          : { direction: 'calibrated', read: 'mixed' };
      case 'close':
        return { direction: 'calibrated', read: 'close' };
      case 'no_lean':
        return { direction: 'calibrated', read: 'no_lean' };
      case 'pooled_lean':
        return { direction: read.direction };
      case 'pooled_no_lean':
        return { direction: 'calibrated', read: 'no_lean' };
    }
  })();
  if (read.pooled.answers < MIN_N_CATEGORY) return { direction: lean.direction };
  return lean;
}
