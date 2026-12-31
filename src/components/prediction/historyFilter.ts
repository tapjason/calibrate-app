// History's filters, kept out of the screen so they can be tested as plain
// functions. Pure presentation: which range a confidence falls in is the
// engine's convention, handed in as `rangeLow` (via statsStore) so this file
// never learns where the edges are.

import { localCount } from '@/components/ui/count';
import type { Category, Prediction } from '@/types';
import { categoryLabel } from '@/store/categoryStore';
import { answeredSameDay } from '@/store/statsStore';

import { isReadyToResolve, nextDueLine, RUN_THRESHOLD } from './dueGroups';

/** The lower edges of the five confidence ranges, as they arrive in a link. */
const RANGE_LOWS: readonly number[] = [0, 20, 40, 60, 80];

/**
 * The `?range=` a Stats coverage cell opens History with (roadmap step 51),
 * or null for a missing or unknown one, so a stale or hand-typed link shows
 * everything rather than an empty list.
 */
export function parseRangeParam(value: unknown): number | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  const low = Number(value);
  return RANGE_LOWS.includes(low) ? low : null;
}

/** "80–100%", as the chart and Resolve write a range. */
export function rangeText(low: number): string {
  return `${low}–${low + 20}%`;
}

export interface HistoryFilter {
  category: Category | 'all';
  /** Lower edge of a confidence range, or null for every range. */
  range: number | null;
}

export function filterHistory(
  resolved: readonly Prediction[],
  { category, range }: HistoryFilter,
  rangeLow: (confidence: number) => number,
): Prediction[] {
  return resolved.filter(
    (p) =>
      (category === 'all' || p.category === category) &&
      (range === null || rangeLow(p.confidence) === range),
  );
}

/**
 * The open predictions History lists above the answered ones (roadmap D26):
 * the category filter applies, soonest due first. A confidence range is
 * about outcomes, so with one chosen there are none: open ones have no
 * outcome to sit in a range by.
 */
export function openForHistory(
  pending: readonly Prediction[],
  { category, range }: HistoryFilter,
): Prediction[] {
  if (range !== null) return [];
  return pending
    .filter((p) => category === 'all' || p.category === category)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
}

/**
 * The counts over History's answered list, for its filter: facts, never a
 * verdict. "Answered" is every row in the list, as the section heading counts
 * them, skips included: "156 answered" over "Answered 157" read as a
 * miscount (blind playtest 2026-11-01). "Happened" is of the scored ones, as
 * the chart counts it; the skips, and answers given the day they were logged
 * (roadmap D41), are the ones not scored. So the figures add up, and a range
 * opened from a chart row reading "40 of 61" has 40 happened, and 61 answered
 * once the ones not scored are taken away. With none scored there is nothing
 * for "happened" to be of, so it goes: one same-day Yes read "1 answered, 0
 * happened, 1 not scored" over a row marked "Happened, not scored" (owner,
 * 2026-12-30). Three scored misses still say "0 happened".
 */
export function historySummary(rows: readonly Prediction[]): string {
  const scored = rows.filter((p) => !answeredSameDay(p));
  const yes = scored.filter((p) => p.status === 'resolved_yes').length;
  const no = scored.filter((p) => p.status === 'resolved_no').length;
  const notScored = rows.length - yes - no;
  // Grouped, "1,001 answered", as "1,001 scored" is elsewhere (blind
  // playtest 2026-11-12, finding 17).
  return [
    `${localCount(rows.length)} answered`,
    yes + no > 0 ? `${localCount(yes)} happened` : null,
    notScored > 0 ? `${localCount(notScored)} not scored` : null,
  ]
    .filter(Boolean)
    .join(', ');
}

/** One sentence for an empty filtered list: what's missing, in plain words. */
export function emptyHistoryMessage({ category, range }: HistoryFilter): string {
  if (category === 'all' && range === null) {
    return 'Answered predictions collect here, with how each one turned out.';
  }
  const where = [
    category === 'all' ? null : `in ${categoryLabel(category)}`,
    range === null ? null : `at ${rangeText(range)}`,
  ]
    .filter(Boolean)
    .join(' ');
  return `Nothing answered ${where} yet.`;
}

/** Where an empty History's button goes (roadmap step 69). */
export type FirstHistoryAction =
  | { kind: 'log'; label: string }
  | { kind: 'resolve'; label: string; id: string }
  | { kind: 'run'; label: string };

/**
 * An empty History before anything has resolved: the sentence, when the
 * first answer can come, and a way forward (DESIGN_SYSTEM §7.8), which it
 * lacked. Answer what's ready if anything is, otherwise log: more predictions
 * open means the first answers come sooner.
 */
export function firstHistoryCopy(
  pending: readonly Prediction[],
  now: Date,
): { message: string; action: FirstHistoryAction } {
  const base = emptyHistoryMessage({ category: 'all', range: null });
  const when = nextDueLine(pending, now, { first: true });
  const message = when ? `${base} ${when}` : base;
  const ready = pending
    .filter((p) => isReadyToResolve(p, now))
    .sort((a, b) => (Date.parse(a.due_date) || 0) - (Date.parse(b.due_date) || 0));
  // A run from the same count as Home's, so one state never offers two
  // flows; below it, the soonest opens on its own, as a tap on Home would.
  if (ready.length >= RUN_THRESHOLD) {
    return { message, action: { kind: 'run', label: `Answer all ${localCount(ready.length)}` } };
  }
  if (ready.length > 0) {
    const label = ready.length === 1 ? 'Answer it now' : 'Answer the first one';
    return { message, action: { kind: 'resolve', label, id: ready[0].id } };
  }
  return { message, action: { kind: 'log', label: 'Log a prediction' } };
}

/**
 * Whether a change in the tab navigator's state should drop History's range:
 * only when a range is set and another tab is now the focused one. A sheet
 * over History (Log, a prediction) leaves History focused in the tabs, and
 * dropped the range under it (blind playtest 2026-11-09b, finding 17).
 * `state` is the navigator's event payload, read defensively: anything not
 * shaped like a navigator state clears nothing.
 */
export function rangeClearsOnTabState(
  state: unknown,
  historyKey: string,
  rangeSet: boolean,
): boolean {
  if (!rangeSet || typeof state !== 'object' || state === null) return false;
  const { index, routes } = state as { index?: unknown; routes?: unknown };
  if (typeof index !== 'number' || !Array.isArray(routes)) return false;
  const focused = routes[index] as { key?: unknown } | undefined;
  return typeof focused?.key === 'string' && focused.key !== historyKey;
}
