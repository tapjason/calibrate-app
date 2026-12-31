import { computeCalibration } from '@/engine/calibration';
import { scoredOnly } from '@/engine/sameDay';
import { confidenceRangeLow } from '@/store/statsStore';
import type { Prediction } from '@/types';

import {
  emptyHistoryMessage,
  filterHistory,
  firstHistoryCopy,
  historySummary,
  openForHistory,
  parseRangeParam,
  rangeText,
  rangeClearsOnTabState,
} from './historyFilter';

let seq = 0;
function prediction(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Prediction ${seq}`,
    category: 'work',
    confidence: 80,
    created_at: '2026-09-01T12:00:00.000Z',
    due_date: '2026-09-08T12:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: '2026-09-08T18:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

// Stands in for the engine's convention, handed in through statsStore.
const rangeLow = (c: number) => (c >= 100 ? 80 : Math.floor(c / 20) * 20);

describe('parseRangeParam (roadmap step 51)', () => {
  it('accepts the five range edges', () => {
    expect([0, 20, 40, 60, 80].map((n) => parseRangeParam(String(n)))).toEqual([
      0, 20, 40, 60, 80,
    ]);
  });

  it('shows everything for a missing, stale or hand-typed value', () => {
    expect(parseRangeParam(undefined)).toBeNull();
    expect(parseRangeParam('')).toBeNull();
    expect(parseRangeParam('70')).toBeNull();
    expect(parseRangeParam('100')).toBeNull();
    expect(parseRangeParam('abc')).toBeNull();
    expect(parseRangeParam(['80'])).toBeNull();
  });
});

describe('filterHistory', () => {
  const work80 = prediction({ category: 'work', confidence: 80 });
  const work100 = prediction({ category: 'work', confidence: 100 });
  const health85 = prediction({ category: 'health', confidence: 85 });
  const work60 = prediction({ category: 'work', confidence: 60 });
  const all = [work80, work100, health85, work60];

  it('keeps everything with no filter', () => {
    expect(filterHistory(all, { category: 'all', range: null }, rangeLow)).toEqual(all);
  });

  it('filters by range, by the same edges as the chart', () => {
    expect(filterHistory(all, { category: 'all', range: 80 }, rangeLow)).toEqual([
      work80,
      work100,
      health85,
    ]);
    expect(filterHistory(all, { category: 'all', range: 60 }, rangeLow)).toEqual([work60]);
  });

  it('combines a range with a category', () => {
    expect(filterHistory(all, { category: 'work', range: 80 }, rangeLow)).toEqual([
      work80,
      work100,
    ]);
  });
});

describe('emptyHistoryMessage', () => {
  it('says what is missing, in words', () => {
    expect(emptyHistoryMessage({ category: 'all', range: null })).toBe(
      'Answered predictions collect here, with how each one turned out.',
    );
    expect(emptyHistoryMessage({ category: 'finance', range: null })).toBe(
      'Nothing answered in finance yet.',
    );
    expect(emptyHistoryMessage({ category: 'all', range: 0 })).toBe(
      'Nothing answered at 0–20% yet.',
    );
    expect(emptyHistoryMessage({ category: 'social', range: 80 })).toBe(
      'Nothing answered in social at 80–100% yet.',
    );
  });

  it('writes a range the way the chart does', () => {
    expect(rangeText(40)).toBe('40–60%');
  });
});

// Roadmap step 69: before anything resolves, History says when it will and
// offers a way forward.
describe('firstHistoryCopy', () => {
  const now = new Date('2026-09-10T15:00:00.000Z');
  const open = (due: string, id: string) =>
    prediction({ id, status: 'pending', resolved_at: null, due_date: `${due}T12:00:00.000Z` });

  it('offers a first prediction when nothing is open', () => {
    expect(firstHistoryCopy([], now)).toEqual({
      message: 'Answered predictions collect here, with how each one turned out.',
      action: { kind: 'log', label: 'Log a prediction' },
    });
  });

  it('dates the first answer, and offers another prediction meanwhile', () => {
    const copy = firstHistoryCopy([open('2026-09-15', 'a')], now);
    expect(copy.message).toMatch(
      /^Answered predictions collect here, with how each one turned out\. The first one comes due /,
    );
    expect(copy.action).toEqual({ kind: 'log', label: 'Log a prediction' });
  });

  it('opens the one that is ready, or all of them from as many as Home runs', () => {
    expect(firstHistoryCopy([open('2026-09-09', 'a'), open('2026-09-20', 'b')], now)).toEqual({
      message:
        'Answered predictions collect here, with how each one turned out. One is ready to answer now.',
      action: { kind: 'resolve', label: 'Answer it now', id: 'a' },
    });
    // Two ready: Home shows two cards and no run, so History opens the soonest.
    expect(
      firstHistoryCopy([open('2026-09-09', 'a'), open('2026-09-08', 'b')], now).action,
    ).toEqual({ kind: 'resolve', label: 'Answer the first one', id: 'b' });
    expect(
      firstHistoryCopy(
        [open('2026-09-09', 'a'), open('2026-09-08', 'b'), open('2026-09-07', 'c')],
        now,
      ).action,
    ).toEqual({ kind: 'run', label: 'Answer all 3' });
  });
});

// Roadmap D26: open predictions are listed in History too.
describe('openForHistory', () => {
  const open = (id: string, category: Prediction['category'], due: string): Prediction => ({
    id,
    user_id: 'u1',
    title: id,
    category,
    confidence: 60,
    created_at: '2026-10-01T12:00:00.000Z',
    due_date: due,
    status: 'pending',
    resolved_at: null,
    reflection: null,
    integrity_bonus: false,
  });
  const pending = [
    open('late', 'work', '2026-10-20T12:00:00.000Z'),
    open('soon', 'work', '2026-10-11T12:00:00.000Z'),
    open('gym', 'health', '2026-10-12T12:00:00.000Z'),
  ];

  it('lists them soonest due first', () => {
    expect(openForHistory(pending, { category: 'all', range: null }).map((p) => p.id)).toEqual([
      'soon',
      'gym',
      'late',
    ]);
  });

  it('follows the category filter', () => {
    expect(openForHistory(pending, { category: 'work', range: null }).map((p) => p.id)).toEqual([
      'soon',
      'late',
    ]);
  });

  it('lists none under a confidence range, which is about outcomes', () => {
    expect(openForHistory(pending, { category: 'all', range: 60 })).toEqual([]);
  });
});

describe('historySummary', () => {
  // Blind playtest 2026-11-01: "156 answered, 100 happened, 1 not scored"
  // sat over a heading reading "Answered 157".
  it('counts every answered row, as the heading does, and names the skips', () => {
    const rows = [
      prediction({ status: 'resolved_yes' }),
      prediction({ status: 'resolved_yes' }),
      prediction({ status: 'resolved_no' }),
      prediction({ status: 'skipped' }),
    ];
    expect(historySummary(rows)).toBe('4 answered, 2 happened, 1 not scored');
  });

  /** Answered the day it was logged. */
  const sameDay = {
    created_at: new Date(2026, 8, 8, 9).toISOString(),
    resolved_at: new Date(2026, 8, 8, 21).toISOString(),
  };
  const many = (n: number, over: Partial<Prediction>) => Array.from({ length: n }, () => prediction(over));

  // Roadmap D41: an answer the day it was logged isn't scored either, so it
  // hasn't "happened" here, as it hasn't anywhere else.
  it('counts same-day answers as not scored', () => {
    const rows = [prediction({ status: 'resolved_yes' }), prediction({ status: 'resolved_yes', ...sameDay })];
    expect(historySummary(rows)).toBe('2 answered, 1 happened, 1 not scored');
    // A No is left out of the scored ones as a Yes is.
    rows.push(prediction({ status: 'resolved_no', ...sameDay }), prediction({ status: 'resolved_no' }));
    expect(historySummary(rows)).toBe('4 answered, 1 happened, 2 not scored');
  });

  // A row reading "40 of 61" opened "64 answered, 42 happened, 3 not scored".
  it('agrees with the chart row that opens it, same-day and Can’t tell answers included', () => {
    const rows = [
      ...many(40, { confidence: 90, status: 'resolved_yes' }),
      ...many(21, { confidence: 80, status: 'resolved_no' }),
      ...many(2, { confidence: 95, status: 'resolved_yes', ...sameDay }),
      ...many(1, { confidence: 85, status: 'skipped' }),
      ...many(5, { confidence: 60, status: 'resolved_yes' }),
      ...many(4, { confidence: 70, status: 'resolved_no' }),
      ...many(1, { confidence: 65, status: 'resolved_no', ...sameDay }),
      ...many(3, { confidence: 20, status: 'resolved_no' }),
    ];
    // The buckets the rows are drawn from (statsStore: the scored answers).
    const { buckets } = computeCalibration(scoredOnly(rows));
    const summaries = buckets.map((b) => {
      const opened = filterHistory(rows, { category: 'all', range: b.low }, confidenceRangeLow);
      const summary = historySummary(opened);
      const [answered, happened, notScored = 0] = summary.match(/\d+/g)!.map(Number);
      expect([b.low, happened, answered - notScored]).toEqual([b.low, b.resolved_yes, b.total_resolved]);
      return summary;
    });
    expect(summaries).toEqual([
      '3 answered, 0 happened',
      '10 answered, 5 happened, 1 not scored',
      '64 answered, 40 happened, 3 not scored',
    ]);
  });

  // Owner, 2026-12-30: "1 answered, 0 happened, 1 not scored" sat over a row
  // marked "Happened, not scored".
  it('leaves out "happened" when nothing in the list is scored', () => {
    const yes = prediction({ status: 'resolved_yes', ...sameDay });
    const no = prediction({ status: 'resolved_no', ...sameDay });
    const skip = prediction({ status: 'skipped' });
    // All same-day, Yes and No alike.
    expect(historySummary([yes])).toBe('1 answered, 1 not scored');
    expect(historySummary([no])).toBe('1 answered, 1 not scored');
    expect(historySummary([yes, yes, no])).toBe('3 answered, 3 not scored');
    // All "Can't tell".
    expect(historySummary([skip])).toBe('1 answered, 1 not scored');
    expect(historySummary([skip, skip])).toBe('2 answered, 2 not scored');
    // Both kinds, and still nothing scored.
    expect(historySummary([yes, no, skip])).toBe('3 answered, 3 not scored');
  });

  it('keeps "happened" at 0 once anything is scored', () => {
    const miss = prediction({ status: 'resolved_no' });
    const yesSameDay = prediction({ status: 'resolved_yes', ...sameDay });
    const skip = prediction({ status: 'skipped' });
    expect(historySummary([miss, miss, miss])).toBe('3 answered, 0 happened');
    expect(historySummary([miss, yesSameDay])).toBe('2 answered, 0 happened, 1 not scored');
    expect(historySummary([miss, yesSameDay, skip])).toBe('3 answered, 0 happened, 2 not scored');
    expect(historySummary([prediction({ status: 'resolved_yes' }), miss, yesSameDay, skip])).toBe(
      '4 answered, 1 happened, 2 not scored',
    );
  });

  it('leaves out "not scored" when nothing was skipped', () => {
    expect(historySummary([prediction({ status: 'resolved_no' })])).toBe('1 answered, 0 happened');
  });

  // Blind playtest 2026-11-12, finding 17: "1001 answered" beside "1,001 scored".
  it('groups a count past a thousand, as the rest of the app does', () => {
    const rows = Array.from({ length: 1001 }, () => prediction({ status: 'resolved_no' }));
    const summary = historySummary(rows);
    expect(summary).toMatch(/^1\D?001 answered, 0 happened$/);
    expect(summary).not.toContain('1001');
  });
});

// Blind playtest 2026-11-09b, finding 17: the range dropped under the Log sheet.
describe('rangeClearsOnTabState', () => {
  const tabs = (focused: number) => ({
    index: focused,
    routes: [{ key: 'today-1' }, { key: 'insights-1' }, { key: 'history-1' }, { key: 'you-1' }],
  });

  it('clears when another tab takes focus', () => {
    expect(rangeClearsOnTabState(tabs(0), 'history-1', true)).toBe(true);
  });

  it('keeps the range while History is still the focused tab (a sheet over it)', () => {
    expect(rangeClearsOnTabState(tabs(2), 'history-1', true)).toBe(false);
  });

  it('does nothing with no range set, so clearing never loops', () => {
    expect(rangeClearsOnTabState(tabs(0), 'history-1', false)).toBe(false);
  });

  it('reads an odd payload as no change', () => {
    expect(rangeClearsOnTabState(undefined, 'history-1', true)).toBe(false);
    expect(rangeClearsOnTabState({ index: 'x', routes: [] }, 'history-1', true)).toBe(false);
    expect(rangeClearsOnTabState({ index: 5, routes: [] }, 'history-1', true)).toBe(false);
  });
});
