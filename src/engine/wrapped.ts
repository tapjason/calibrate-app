// Calibration Wrapped (L3). Rolls a window of scored answers into the
// recap the Share/Wrapped screen tells a story from.
//
// Pure like the rest of the engine: plain objects in, plain objects out, no
// I/O and no clock of its own — the caller passes `now`. The yearly window is
// the device's local calendar year, like the streak and weekday engines: "your
// 2026" should start at the user's midnight on Jan 1, not London's.
//
// Layer rule: imports only from @/types and sibling engine files.

import {
  MIN_N_OVERALL,
  type AnswerTally,
  type BucketStat,
  type Category,
  type DigestWeek,
  type Direction,
  type Prediction,
  type TallyWeek,
} from '@/types';

import { computeCalibrationPoints, expectedCount } from './calibration';
import { localMidnight, localParts } from './localTime';
import { classifyDirection } from './patterns';
import { scoredOnly } from './sameDay';

export type WrappedSpan = 'week' | 'year';

export interface WrappedCategory {
  category: Category;
  resolved: number;
  score: number;
  direction: Direction;
}

/**
 * One factual line from the window's busiest confidence bucket: "you said
 * 80–100% three times; two happened". Counts, not an inference, so it is safe
 * to show below the minimum — it is what a provisional week can honestly say.
 */
export interface WrappedReceipt {
  low: number; // bucket lower bound, inclusive
  high: number; // bucket upper bound (exclusive, except the closed top bucket)
  said: number; // yes/no resolutions in the bucket
  happened: number; // of those, resolved_yes
}

export interface WrappedSummary {
  span: WrappedSpan;
  /**
   * Window bounds, ISO. The rolling week and the year are inclusive of both
   * ends, [start, end]; an announced digest week, passed to `buildWrapped`,
   * is half-open, [start, end) (1.3.0 B2).
   */
  start: string;
  end: string;

  resolved: number;
  hit_rate: number; // resolved_yes / resolved, 0–1
  mean_confidence: number; // 0–100
  /** How many came in: resolved_yes in the window. */
  happened: number;
  /**
   * How many the user's own numbers said would come in: the sum of stated
   * confidences, as a count (three calls at 70% expect 2.1). Set beside
   * `happened`, it compares confidence with reality using counts alone, so a
   * small window can show it without a verdict (DESIGN_SYSTEM §7.14).
   */
  expected: number;
  score: number; // calibration score over the window
  direction: Direction;

  /**
   * True while `resolved` is under MIN_N_OVERALL. The score is still computed
   * — a trend needs it — but the UI must not headline it (CLAUDE.md). Most
   * weekly recaps will be provisional, which is correct: a week is rarely
   * twenty resolutions, and the weekly story is the activity, not a number.
   */
  score_is_provisional: boolean;

  /** Categories active in the window, strongest calibration first. */
  categories: WrappedCategory[];
  /** The surest call (60% or more) that happened, and the surest that didn't (D60 (d)). */
  boldest_hit: Prediction | null;
  biggest_miss: Prediction | null;
  /** The busiest bucket's counts, or null for an empty window. */
  receipt: WrappedReceipt | null;
  /**
   * The window's non-empty buckets, so a verdict can name *where* the user is
   * off. Averages alone can cancel out: underconfident at 40–80% and
   * overconfident at 80–100% averages to "well calibrated", which Stats would
   * contradict.
   */
  buckets: BucketStat[];
}

/** Predictions that count: yes/no outcomes only (skips and pending excluded). */
function isYesNo(p: Prediction): boolean {
  return p.status === 'resolved_yes' || p.status === 'resolved_no';
}

const toPoints = (ps: readonly Prediction[]) =>
  ps.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' }));

/**
 * The seven-day window ending at `now`. Seven days back, not "since Sunday":
 * a recap that shrinks to a few hours when the user opens it on a Sunday night
 * would be a worse story every week.
 *
 * The end is inclusive, and that matters — a prediction resolved in the same
 * millisecond the recap is built is exactly the one the user just acted on,
 * and it would be baffling to leave it out.
 */
export function weekWindow(now: Date): { start: string; end: string } {
  const end = now.toISOString();
  const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  return { start, end };
}

/** The local calendar year containing `now`, from Jan 1 to the last instant of Dec 31. */
export function yearWindow(now: Date): { start: string; end: string } {
  const { year } = localParts(now);
  return {
    start: localMidnight(year, 0, 1).toISOString(),
    end: new Date(localMidnight(year + 1, 0, 1).getTime() - 1).toISOString(),
  };
}

/**
 * Resolved predictions whose resolved_at falls in [start, end], both inclusive.
 *
 * Compared as instants, not as strings. Locally-written timestamps are all
 * canonical `...Z`, but `upsertPredictionFromRemote` stores what PostgREST
 * sends verbatim, and `2026-08-29T12:00:00+00:00` does not sort against
 * `2026-08-29T12:00:00.000Z` — '+' precedes '.' in ASCII, so a row synced from
 * another device could fall on the wrong side of a boundary. The sibling
 * engines (patterns, streak) already parse; this now matches them.
 */
export function inWindow(
  resolved: readonly Prediction[],
  start: string,
  end: string,
): Prediction[] {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);

  return resolved.filter((p) => {
    if (!isYesNo(p) || p.resolved_at === null) return false;
    const at = Date.parse(p.resolved_at);
    // An unparseable timestamp belongs to no window rather than to every one.
    if (Number.isNaN(at)) return false;
    return at >= startMs && at <= endMs;
  });
}

/**
 * Yes / No answers whose `resolved_at` falls in `[start, end)`: the start
 * included, the end not, so an answer at exactly a digest moment belongs to
 * the week that moment begins, never to two (1.3.0 B2, audit ruling round 2).
 * Compared as instants, like `inWindow`, which stays closed at both ends for
 * the rolling week and the year. A correction keeps `resolved_at` (D34), so
 * it never moves an answer to another week.
 */
export function inHalfOpenWindow(
  resolved: readonly Prediction[],
  start: string,
  end: string,
): Prediction[] {
  const startMs = Date.parse(start);
  const endMs = Date.parse(end);

  return resolved.filter((p) => {
    if (!isYesNo(p) || p.resolved_at === null) return false;
    const at = Date.parse(p.resolved_at);
    if (Number.isNaN(at)) return false;
    return at >= startMs && at < endMs;
  });
}

/**
 * A fixed week's counts (1.3.0 B2): the scored Yes / No answers given in
 * `[weekStart, weekEnd)`, how many happened, and what the stated numbers
 * expected (`expectedCount`, a sum). Same-day answers are left out here, by
 * the recap's own rule (`scoredOnly`), so any answered list can be passed;
 * "Can't tell" and open ones count for nothing. The digest's sentence, the
 * "Your week" row and the week card all count through this or through
 * `buildWrapped` over the same window, which agree to the unit.
 */
export const weekTally: TallyWeek = (answers, week) => {
  const preds = inHalfOpenWindow(scoredOnly(answers), week.weekStart, week.weekEnd);
  return {
    scored: preds.length,
    happened: preds.filter((p) => p.status === 'resolved_yes').length,
    expected: expectedCount(preds),
  };
};

function rollUpCategories(preds: readonly Prediction[]): WrappedCategory[] {
  const byCategory = new Map<Category, Prediction[]>();
  for (const p of preds) {
    const list = byCategory.get(p.category) ?? [];
    list.push(p);
    byCategory.set(p.category, list);
  }

  const out: WrappedCategory[] = [];
  for (const [category, list] of byCategory) {
    const { rating } = computeCalibrationPoints(toPoints(list));
    const meanConfidence =
      list.reduce((s, p) => s + p.confidence, 0) / list.length;
    const hitRate =
      list.filter((p) => p.status === 'resolved_yes').length / list.length;
    out.push({
      category,
      resolved: list.length,
      score: rating,
      direction: classifyDirection(meanConfidence, hitRate, list.length),
    });
  }

  // Strongest first; ties go to the better-evidenced category.
  return out.sort((a, b) => b.score - a.score || b.resolved - a.resolved);
}

/**
 * The lowest confidence the recap's "surest" calls may have (roadmap D60
 * (d)). Below it a call wasn't sure of anything: a 40% walk that didn't
 * happen was named "Surest thing that didn't" and undid what "isn't a
 * mistake" had done for an ill tester (blind playtest 2026-11-13b, run 4;
 * six runs over rounds 18–19).
 */
export const SUREST_MIN_CONFIDENCE = 60;

/**
 * Highest-confidence prediction with the given outcome, at
 * SUREST_MIN_CONFIDENCE or more. Ties break toward the more recent one, so a
 * repeated sure call reads as the current story.
 */
function boldest(
  preds: readonly Prediction[],
  status: 'resolved_yes' | 'resolved_no',
): Prediction | null {
  const matching = preds.filter(
    (p) => p.status === status && p.confidence >= SUREST_MIN_CONFIDENCE,
  );
  if (matching.length === 0) return null;
  return matching.reduce((best, p) => {
    if (p.confidence !== best.confidence) {
      return p.confidence > best.confidence ? p : best;
    }
    return (p.resolved_at ?? '') > (best.resolved_at ?? '') ? p : best;
  });
}

/**
 * The bucket with the most resolutions. Ties go to the higher bucket: a
 * confident call is the more interesting receipt, and the choice has to be
 * stable so the same week always tells the same story.
 */
function busiestBucket(buckets: readonly BucketStat[]): WrappedReceipt | null {
  if (buckets.length === 0) return null;
  const top = buckets.reduce((best, b) =>
    b.total_resolved > best.total_resolved ||
    (b.total_resolved === best.total_resolved && b.low > best.low)
      ? b
      : best,
  );
  return {
    low: top.low,
    high: top.high,
    said: top.total_resolved,
    happened: top.resolved_yes,
  };
}

/**
 * The zeroed body of an empty recap. A factory, not a constant: as a constant
 * every caller shared one `categories` array instance, since spreading the
 * object copies the reference rather than the array.
 */
const emptyBody = () => ({
  resolved: 0,
  hit_rate: 0,
  mean_confidence: 0,
  happened: 0,
  expected: 0,
  score: 0,
  direction: 'calibrated' as Direction,
  score_is_provisional: true,
  categories: [] as WrappedCategory[],
  boldest_hit: null,
  biggest_miss: null,
  receipt: null,
  buckets: [] as BucketStat[],
});

/**
 * Counts for a handful of answers, the same way a recap counts its window:
 * what happened against what the stated numbers expected (`expectedCount`,
 * the recap's own arithmetic since 1.3.0, so a run's end and the week card
 * word the same answers alike). Pending ones are ignored; skips are counted
 * apart and add nothing else (roadmap step 65).
 */
export function tallyAnswers(predictions: readonly Prediction[]): AnswerTally {
  const tally: AnswerTally = { resolved: 0, happened: 0, expected: 0, skipped: 0 };
  for (const p of predictions) {
    if (p.status === 'skipped') tally.skipped += 1;
    if (p.status !== 'resolved_yes' && p.status !== 'resolved_no') continue;
    tally.resolved += 1;
    if (p.status === 'resolved_yes') tally.happened += 1;
  }
  tally.expected = expectedCount(predictions);
  return tally;
}

/**
 * Build the recap for one window. An empty window returns a zeroed summary
 * rather than throwing — "you resolved nothing this week" is a legitimate
 * story, and the screen renders it as one.
 *
 * `week`, for the week span only: the announced digest week (1.3.0 B2), the
 * fixed half-open `[weekStart, weekEnd)` the "Your week" row and the digest
 * counted, instead of the rolling seven days to `now`. Its counts are
 * `weekTally`'s for the same answers. Left out (or for the year), the window
 * is as it always was.
 */
export function buildWrapped(
  resolved: readonly Prediction[],
  span: WrappedSpan,
  now: Date,
  week?: DigestWeek | null,
): WrappedSummary {
  const fixed = span === 'week' && week ? week : null;
  const { start, end } = fixed
    ? { start: fixed.weekStart, end: fixed.weekEnd }
    : span === 'week'
      ? weekWindow(now)
      : yearWindow(now);
  const preds = fixed ? inHalfOpenWindow(resolved, start, end) : inWindow(resolved, start, end);

  if (preds.length === 0) return { span, start, end, ...emptyBody() };

  const { rating, buckets } = computeCalibrationPoints(toPoints(preds));
  const confidenceSum = preds.reduce((s, p) => s + p.confidence, 0);
  const meanConfidence = confidenceSum / preds.length;
  const happened = preds.filter((p) => p.status === 'resolved_yes').length;
  const hitRate = happened / preds.length;

  return {
    span,
    start,
    end,
    resolved: preds.length,
    hit_rate: hitRate,
    mean_confidence: meanConfidence,
    happened,
    expected: expectedCount(preds),
    score: rating,
    direction: classifyDirection(meanConfidence, hitRate, preds.length),
    score_is_provisional: preds.length < MIN_N_OVERALL,
    categories: rollUpCategories(preds),
    boldest_hit: boldest(preds, 'resolved_yes'),
    biggest_miss: boldest(preds, 'resolved_no'),
    receipt: busiestBucket(buckets),
    buckets,
  };
}
