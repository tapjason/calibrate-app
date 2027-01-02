import { MIN_N_OVERALL, type Category, type Prediction } from '@/types';

import { __setTimeZoneForTests } from './localTime';
import { scoredOnly } from './sameDay';
import {
  buildWrapped,
  inHalfOpenWindow,
  inWindow,
  SUREST_MIN_CONFIDENCE,
  tallyAnswers,
  weekTally,
  weekWindow,
  yearWindow,
} from './wrapped';

const NOW = new Date('2026-08-29T12:00:00.000Z');

let seq = 0;

function prediction(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Prediction ${seq}`,
    category: 'work',
    confidence: 80,
    created_at: '2026-08-20T00:00:00.000Z',
    due_date: '2026-08-27T00:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: '2026-08-27T00:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

/** n scored answers inside the week window, `yes` of them correct. */
function run(n: number, yes: number, over: Partial<Prediction> = {}): Prediction[] {
  return Array.from({ length: n }, (_, i) =>
    prediction({
      status: i < yes ? 'resolved_yes' : 'resolved_no',
      resolved_at: '2026-08-27T00:00:00.000Z',
      ...over,
    }),
  );
}

beforeEach(() => {
  seq = 0;
});

describe('windows', () => {
  it('weekWindow spans the seven days ending now', () => {
    const { start, end } = weekWindow(NOW);
    expect(start).toBe('2026-08-22T12:00:00.000Z');
    expect(end).toBe('2026-08-29T12:00:00.000Z');
  });

  it('yearWindow spans the calendar year (UTC under Jest)', () => {
    const { start, end } = yearWindow(NOW);
    expect(start).toBe('2026-01-01T00:00:00.000Z');
    expect(end).toBe('2026-12-31T23:59:59.999Z');
  });

  it('includes both bounds', () => {
    const preds = [
      prediction({ resolved_at: '2026-08-22T12:00:00.000Z' }), // == start
      prediction({ resolved_at: '2026-08-29T12:00:00.000Z' }), // == end
      prediction({ resolved_at: '2026-08-25T00:00:00.000Z' }), // inside
      prediction({ resolved_at: '2026-08-22T11:59:59.999Z' }), // 1ms early
    ];
    const { start, end } = weekWindow(NOW);
    const got = inWindow(preds, start, end);
    expect(got.map((p) => p.resolved_at)).toEqual([
      '2026-08-22T12:00:00.000Z',
      '2026-08-29T12:00:00.000Z',
      '2026-08-25T00:00:00.000Z',
    ]);
  });

  // A resolution logged in the same millisecond the recap is built is exactly
  // the one the user just acted on — leaving it out would be baffling.
  it('counts a resolution landing at the very instant of the recap', () => {
    const w = buildWrapped(
      [prediction({ resolved_at: NOW.toISOString() })],
      'week',
      NOW,
    );
    expect(w.resolved).toBe(1);
  });

  // Synced rows keep PostgREST's serialization; '+' sorts before '.' in ASCII,
  // so string comparison put same-instant boundary rows on the wrong side.
  it('compares instants, not strings, so synced offset timestamps land right', () => {
    const { start, end } = weekWindow(NOW);
    const got = inWindow(
      [
        prediction({ resolved_at: '2026-08-29T12:00:00+00:00' }), // == end
        prediction({ resolved_at: '2026-08-22T12:00:00+00:00' }), // == start
        prediction({ resolved_at: '2026-08-22T11:00:00+00:00' }), // an hour early
      ],
      start,
      end,
    );
    expect(got).toHaveLength(2);
  });

  it('excludes a row whose timestamp cannot be parsed at all', () => {
    const { start, end } = weekWindow(NOW);
    expect(inWindow([prediction({ resolved_at: 'not a date' })], start, end)).toEqual(
      [],
    );
  });

  it('excludes pending and skipped predictions', () => {
    const preds = [
      prediction({ status: 'pending', resolved_at: null }),
      prediction({ status: 'skipped', resolved_at: '2026-08-25T00:00:00.000Z' }),
      prediction({ resolved_at: '2026-08-25T00:00:00.000Z' }),
    ];
    const { start, end } = weekWindow(NOW);
    expect(inWindow(preds, start, end)).toHaveLength(1);
  });
});

describe('buildWrapped', () => {
  it('returns a zeroed recap for an empty window rather than throwing', () => {
    const w = buildWrapped([], 'week', NOW);
    expect(w.resolved).toBe(0);
    expect(w.categories).toEqual([]);
    expect(w.boldest_hit).toBeNull();
    expect(w.score_is_provisional).toBe(true);
  });

  it('ignores resolutions outside the window', () => {
    const w = buildWrapped(
      [
        prediction({ resolved_at: '2026-08-27T00:00:00.000Z' }),
        prediction({ resolved_at: '2026-06-01T00:00:00.000Z' }), // months back
      ],
      'week',
      NOW,
    );
    expect(w.resolved).toBe(1);
  });

  it('summarizes confidence against outcomes', () => {
    // 10 at 80% confidence, 5 right → confident and half wrong.
    const w = buildWrapped(run(10, 5), 'week', NOW);
    expect(w.resolved).toBe(10);
    expect(w.happened).toBe(5);
    expect(w.direction).toBe('overconfident');
  });

  // Roadmap step 48: the card compares counts, not a hit rate.
  it('counts what happened against what the stated numbers expected', () => {
    const w = buildWrapped(
      [...run(3, 2, { confidence: 70 }), ...run(2, 2, { confidence: 90 })],
      'week',
      NOW,
    );
    expect(w.happened).toBe(4);
    expect(w.expected).toBeCloseTo(3.9); // 0.7 × 3 + 0.9 × 2

    const empty = buildWrapped([], 'week', NOW);
    expect(empty.happened).toBe(0);
    expect(empty.expected).toBe(0);
  });

  it('leaves skips out of both counts', () => {
    const w = buildWrapped(
      [...run(2, 1, { confidence: 60 }), prediction({ status: 'skipped', confidence: 90 })],
      'week',
      NOW,
    );
    expect(w.happened).toBe(1);
    expect(w.expected).toBeCloseTo(1.2);
  });

  // CLAUDE.md: never headline a number built on noise.
  it('flags the score provisional below the overall minimum', () => {
    expect(buildWrapped(run(5, 3), 'week', NOW).score_is_provisional).toBe(true);

    const enough = buildWrapped(run(MIN_N_OVERALL, 16), 'week', NOW);
    expect(enough.resolved).toBe(MIN_N_OVERALL);
    expect(enough.score_is_provisional).toBe(false);
  });

  describe('receipt', () => {
    it('is null for an empty window', () => {
      expect(buildWrapped([], 'week', NOW).receipt).toBeNull();
    });

    it('counts the busiest bucket', () => {
      const w = buildWrapped(
        [...run(3, 2, { confidence: 90 }), ...run(1, 1, { confidence: 50 })],
        'week',
        NOW,
      );
      expect(w.receipt).toEqual({ low: 80, high: 100, said: 3, happened: 2 });
    });

    it('breaks a tie toward the higher bucket', () => {
      const w = buildWrapped(
        [...run(2, 1, { confidence: 30 }), ...run(2, 2, { confidence: 70 })],
        'week',
        NOW,
      );
      expect(w.receipt).toEqual({ low: 60, high: 80, said: 2, happened: 2 });
    });

    it('follows the fixed bucket edges: 20 lands in [20,40)', () => {
      const w = buildWrapped(run(1, 0, { confidence: 20 }), 'week', NOW);
      expect(w.receipt).toEqual({ low: 20, high: 40, said: 1, happened: 0 });
    });
  });

  it('ranks categories by calibration, best first', () => {
    const w = buildWrapped(
      [
        // health: 4 at 80%, 3 right (75%) — close to calibrated
        ...run(4, 3, { category: 'health' as Category }),
        // finance: 4 at 80%, 0 right — badly overconfident
        ...run(4, 0, { category: 'finance' as Category }),
      ],
      'week',
      NOW,
    );
    expect(w.categories.map((c) => c.category)).toEqual(['health', 'finance']);
  });

  it('picks the boldest call that landed and the one that did not', () => {
    const w = buildWrapped(
      [
        prediction({ confidence: 70, status: 'resolved_yes' }),
        prediction({ confidence: 95, status: 'resolved_yes' }),
        prediction({ confidence: 60, status: 'resolved_no' }),
        prediction({ confidence: 90, status: 'resolved_no' }),
      ],
      'week',
      NOW,
    );
    expect(w.boldest_hit?.confidence).toBe(95);
    expect(w.biggest_miss?.confidence).toBe(90);
  });

  // Roadmap D60 (d): a 40% walk that didn't happen was the recap's "surest
  // thing that didn't" (blind playtest 2026-11-13b, run 4).
  it('names no call under 60% as the surest either way', () => {
    const w = buildWrapped(
      [
        prediction({ confidence: 40, status: 'resolved_no' }),
        prediction({ confidence: 55, status: 'resolved_no' }),
        prediction({ confidence: 50, status: 'resolved_yes' }),
      ],
      'week',
      NOW,
    );
    expect(SUREST_MIN_CONFIDENCE).toBe(60);
    expect(w.boldest_hit).toBeNull();
    expect(w.biggest_miss).toBeNull();
    const at60 = buildWrapped(
      [prediction({ confidence: 60, status: 'resolved_no' })],
      'week',
      NOW,
    );
    expect(at60.biggest_miss?.confidence).toBe(60);
  });

  it('breaks a confidence tie toward the more recent call', () => {
    const w = buildWrapped(
      [
        prediction({
          confidence: 90,
          status: 'resolved_yes',
          resolved_at: '2026-08-24T00:00:00.000Z',
          title: 'older',
        }),
        prediction({
          confidence: 90,
          status: 'resolved_yes',
          resolved_at: '2026-08-28T00:00:00.000Z',
          title: 'newer',
        }),
      ],
      'week',
      NOW,
    );
    expect(w.boldest_hit?.title).toBe('newer');
  });

  it('builds a year recap over the calendar year', () => {
    const w = buildWrapped(
      [
        prediction({ resolved_at: '2026-02-10T00:00:00.000Z' }),
        prediction({ resolved_at: '2026-11-30T00:00:00.000Z' }),
        prediction({ resolved_at: '2025-12-31T00:00:00.000Z' }), // last year
      ],
      'year',
      NOW,
    );
    expect(w.span).toBe('year');
    expect(w.resolved).toBe(2);
  });
});

describe('yearWindow — local year', () => {
  afterEach(() => __setTimeZoneForTests(null));

  // "Your 2026" starts at the user's midnight on Jan 1, not London's.
  it('starts and ends at local midnight', () => {
    __setTimeZoneForTests('America/Los_Angeles');
    const { start, end } = yearWindow(new Date('2026-08-29T12:00:00.000Z'));
    expect(start).toBe('2026-01-01T08:00:00.000Z');
    expect(end).toBe('2027-01-01T07:59:59.999Z');
  });

  // New Year's Eve evening in California is already next year in UTC.
  it("picks the local year on New Year's Eve", () => {
    __setTimeZoneForTests('America/Los_Angeles');
    const { start } = yearWindow(new Date('2027-01-01T05:00:00.000Z'));
    expect(start).toBe('2026-01-01T08:00:00.000Z');
  });
});

// Roadmap step 65: the end of a run counts its answers the way a recap does.
describe('tallyAnswers', () => {
  const at = (status: Prediction['status'], confidence: number): Prediction => ({
    id: `${status}-${confidence}`,
    user_id: 'u1',
    title: 't',
    category: 'work',
    confidence,
    created_at: '2026-05-01T00:00:00.000Z',
    due_date: '2026-05-02T00:00:00.000Z',
    status,
    resolved_at: status === 'pending' ? null : '2026-05-02T00:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
  });

  it('counts what happened against the stated numbers, and skips apart', () => {
    const tally = tallyAnswers([
      at('resolved_yes', 70),
      at('resolved_no', 70),
      at('resolved_yes', 70),
      at('skipped', 90),
      at('pending', 50),
    ]);
    expect(tally.resolved).toBe(3);
    expect(tally.happened).toBe(2);
    expect(tally.expected).toBeCloseTo(2.1);
    expect(tally.skipped).toBe(1);
  });

  // Owner, 2026-12-30 (R5, R11): "happened" and "expected" are over the
  // scored answers; a same-day one is counted apart, Yes and No alike.
  it('counts same-day answers apart, in neither happened nor expected', () => {
    const sameDay = (status: Prediction['status'], confidence: number): Prediction => ({
      ...at(status, confidence),
      created_at: '2026-05-02T09:00:00.000Z',
      resolved_at: '2026-05-02T21:00:00.000Z',
    });
    expect(
      tallyAnswers([at('resolved_yes', 70), at('resolved_no', 70), sameDay('resolved_yes', 70)]),
    ).toEqual({ resolved: 2, happened: 1, expected: 1.4, skipped: 0, notScored: 1 });
    expect(
      tallyAnswers([at('resolved_yes', 70), sameDay('resolved_no', 90), at('skipped', 50)]),
    ).toEqual({ resolved: 1, happened: 1, expected: 0.7, skipped: 1, notScored: 1 });
    expect(tallyAnswers([sameDay('resolved_yes', 95), sameDay('resolved_no', 20)])).toEqual({
      resolved: 0,
      happened: 0,
      expected: 0,
      skipped: 0,
      notScored: 2,
    });
    // A Can't tell given the same day stays a Can't tell.
    expect(tallyAnswers([sameDay('skipped', 60)])).toEqual({
      resolved: 0,
      happened: 0,
      expected: 0,
      skipped: 1,
    });
  });

  it('is all zeros for nothing', () => {
    expect(tallyAnswers([])).toEqual({ resolved: 0, happened: 0, expected: 0, skipped: 0 });
  });

  // 1.3.0 B1: one arithmetic for every "You expected". Adding 0.7, 0.35 and
  // 0.7 one by one gave 1.7499999999999998 ("1 or 2") where the week card's
  // sum gave 1.75 ("about 2") for the same three answers.
  it('expects what the week card expects for the same answers, to the last bit', () => {
    const three = [at('resolved_yes', 70), at('resolved_no', 35), at('resolved_yes', 70)];
    expect(tallyAnswers(three).expected).toBe(1.75);
    const week = buildWrapped(
      three.map((p) => ({ ...p, resolved_at: '2026-08-27T00:00:00.000Z' })),
      'week',
      NOW,
    );
    expect(week.expected).toBe(1.75);
  });
});

// 1.3.0 B2: the announced digest week, half-open, and its counts.
describe('the announced week', () => {
  const WEEK = { weekStart: '2026-08-23T18:00:00.000Z', weekEnd: '2026-08-30T18:00:00.000Z' };

  it('inHalfOpenWindow keeps the start and leaves the end to the next week', () => {
    const got = inHalfOpenWindow(
      [
        prediction({ resolved_at: '2026-08-23T18:00:00.000Z' }), // == start: in
        prediction({ resolved_at: '2026-08-30T18:00:00.000Z' }), // == end: out
        prediction({ resolved_at: '2026-08-30T17:59:59.999Z' }), // just before the end: in
        prediction({ resolved_at: '2026-08-23T17:59:59.999Z' }), // just before the start: out
        prediction({ resolved_at: '2026-08-30T18:00:00+00:00' }), // the end, as the server writes it: out
        prediction({ status: 'skipped', resolved_at: '2026-08-25T00:00:00.000Z' }),
      ],
      WEEK.weekStart,
      WEEK.weekEnd,
    );
    expect(got.map((p) => p.resolved_at)).toEqual([
      '2026-08-23T18:00:00.000Z',
      '2026-08-30T17:59:59.999Z',
    ]);
  });

  it('weekTally counts scored answers only, by when they were first given', () => {
    const tally = weekTally(
      [
        prediction({ confidence: 60, resolved_at: '2026-08-24T10:00:00.000Z' }),
        prediction({ confidence: 85, status: 'resolved_no', resolved_at: '2026-08-26T10:00:00.000Z' }),
        // Answered the day it was logged (D41): not scored.
        prediction({
          created_at: '2026-08-27T08:00:00.000Z',
          resolved_at: '2026-08-27T21:00:00.000Z',
        }),
        prediction({ status: 'skipped', resolved_at: '2026-08-26T10:00:00.000Z' }),
        prediction({ status: 'pending', resolved_at: null }),
        prediction({ resolved_at: WEEK.weekEnd }), // the next week's
      ],
      WEEK,
    );
    expect(tally).toEqual({ scored: 2, happened: 1, expected: 1.45 });
    expect(weekTally([], WEEK)).toEqual({ scored: 0, happened: 0, expected: 0 });
  });

  // Round 3, item 6: the fixed-window recap's counts are the tally's.
  it('buildWrapped over the week counts exactly what weekTally counts', () => {
    let state = 7;
    const rand = () => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return state / 2147483648;
    };
    const span = Date.parse(WEEK.weekEnd) - Date.parse(WEEK.weekStart);
    for (let run = 0; run < 100; run += 1) {
      const answers = Array.from({ length: 1 + Math.floor(rand() * 25) }, () => {
        const roll = rand();
        // Around the week and on its edges.
        const atMs =
          roll < 0.1
            ? Date.parse(WEEK.weekStart)
            : roll < 0.2
              ? Date.parse(WEEK.weekEnd)
              : Date.parse(WEEK.weekStart) + (rand() * 1.4 - 0.2) * span;
        const status = rand() < 0.1 ? 'skipped' : rand() < 0.55 ? 'resolved_yes' : 'resolved_no';
        return prediction({
          confidence: Math.round(rand() * 100),
          status,
          resolved_at: new Date(atMs).toISOString(),
          created_at: rand() < 0.15 ? new Date(atMs - 1000).toISOString() : '2026-08-01T00:00:00.000Z',
        });
      });
      const tally = weekTally(answers, WEEK);
      // As the store passes them: scored only.
      const recap = buildWrapped(scoredOnly(answers), 'week', NOW, WEEK);
      expect({ start: recap.start, end: recap.end }).toEqual({ start: WEEK.weekStart, end: WEEK.weekEnd });
      expect({ scored: recap.resolved, happened: recap.happened, expected: recap.expected }).toEqual(tally);
    }
  });

  it('leaves the rolling week as it was when no week is given', () => {
    const answers = [prediction({ resolved_at: NOW.toISOString() })];
    expect(buildWrapped(answers, 'week', NOW, null)).toEqual(buildWrapped(answers, 'week', NOW));
    // And a year recap ignores a week.
    expect(buildWrapped(answers, 'year', NOW, WEEK)).toEqual(buildWrapped(answers, 'year', NOW));
  });
});
