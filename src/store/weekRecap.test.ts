// The digest's week as screens and the scheduler read it, and the one
// "expected" every surface words (1.3.0 B1 and B2; audit rulings round 2 and
// round 3, items 5 and 6).
//
// One test here reads a component's copy helper, `expectedPhrase`, to pin that
// the same answers give the same words on Today, the week card, a run's end
// and the digest. It is a test-only import: the store's code never reads it.

import { expectedPhrase } from '@/components/stats/expectedPhrase';
import { overallCounts } from '@/engine/patterns';
import { buildWrapped, tallyAnswers, weekTally } from '@/engine/wrapped';
import type { DigestWeek, Prediction } from '@/types';

import { __setPersistenceForTests, useSettingsStore, type StoredSettings } from './settingsStore';
import { wrappedBadgeChanges, wrappedSummary } from './statsStore';
import {
  announcedWeekRecap,
  digestWeeksAhead,
  nextDigestRecap,
  type DigestSettings,
} from './weekRecap';

const WEEK_DEC_6: DigestWeek = {
  weekStart: '2026-11-29T18:00:00.000Z',
  weekEnd: '2026-12-06T18:00:00.000Z',
};
const WEEK_DEC_13: DigestWeek = {
  weekStart: '2026-12-06T18:00:00.000Z',
  weekEnd: '2026-12-13T18:00:00.000Z',
};

/** Sunday 6 PM, the default, with the 6 December week announced. */
const SHOWING: DigestSettings = {
  digestDay: 0,
  digestTime: { hour: 18, minute: 0 },
  announcedDigestWeek: WEEK_DEC_6,
  nextDigestWeek: WEEK_DEC_13,
};
const MONDAY = new Date('2026-12-07T10:00:00.000Z');

let seq = 0;
function answer(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Prediction ${seq}`,
    category: 'health',
    confidence: 70,
    created_at: '2026-11-01T09:00:00.000Z',
    due_date: '2026-11-02T12:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: '2026-12-02T12:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

/** A small seeded generator, so a failure names a set that can be rerun. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

beforeEach(() => {
  seq = 0;
});

afterEach(() => {
  __setPersistenceForTests(null);
});

describe('announcedWeekRecap', () => {
  it('gives the announced week and its counts while the row shows', () => {
    const answers = [
      answer({ confidence: 60 }),
      answer({ confidence: 80, status: 'resolved_no' }),
      answer({ status: 'skipped' }),
    ];
    expect(announcedWeekRecap(answers, MONDAY, SHOWING)).toEqual({
      ...WEEK_DEC_6,
      scored: 2,
      happened: 1,
      expected: 1.4,
    });
    // Tuesday: the row's time is over, and every route shows the rolling week.
    expect(announcedWeekRecap(answers, new Date('2026-12-08T00:00:00.000Z'), SHOWING)).toBeNull();
  });

  it('reads the settings store when no settings are passed', async () => {
    __setPersistenceForTests({ load: async () => ({ ...SHOWING }), save: async () => {} });
    await useSettingsStore.getState().hydrate();
    expect(announcedWeekRecap([answer()], MONDAY)).toMatchObject({ ...WEEK_DEC_6, scored: 1 });
  });
});

describe('the scheduler’s reads', () => {
  it('nextDigestRecap is the week planDigestWeeks stores, with its counts so far', async () => {
    const saved: StoredSettings[] = [];
    __setPersistenceForTests({
      load: async () => ({ digestDay: 0, digestTime: { hour: 18, minute: 0 } }),
      save: async (s) => {
        saved.push(s);
      },
    });
    await useSettingsStore.getState().hydrate();
    const wednesday = new Date('2026-12-09T12:00:00.000Z');
    const weeks = await useSettingsStore.getState().planDigestWeeks(wednesday);
    expect(weeks).toEqual({ announced: null, next: WEEK_DEC_13 });
    expect(saved.at(-1)).toMatchObject({ announcedDigestWeek: null, nextDigestWeek: WEEK_DEC_13 });

    const answers = [
      answer({ resolved_at: '2026-12-07T09:00:00.000Z', confidence: 75 }),
      answer({ resolved_at: '2026-12-05T09:00:00.000Z' }), // the week before
    ];
    const recap = nextDigestRecap(answers, wednesday);
    expect(recap).toEqual({ ...WEEK_DEC_13, scored: 1, happened: 1, expected: 0.75 });
    expect(digestWeeksAhead(4, wednesday)[0]).toEqual(WEEK_DEC_13);

    // When the moment passes, the row reads the same window and counts.
    const sundayEvening = new Date('2026-12-13T18:00:00.000Z');
    expect(announcedWeekRecap(answers, sundayEvening)).toEqual(recap);
  });

  it('digestWeeksAhead gives tiling weeks from the next moment', () => {
    const weeks = digestWeeksAhead(4, MONDAY, SHOWING);
    expect(weeks[0]).toEqual(WEEK_DEC_13);
    for (let i = 1; i < weeks.length; i += 1) expect(weeks[i]!.weekStart).toBe(weeks[i - 1]!.weekEnd);
    expect(weeks.at(-1)!.weekEnd).toBe('2027-01-03T18:00:00.000Z');
  });
});

// Round 3, item 5: every route to the week card shows the fixed window while
// the row shows; the card's counts are the row's.
describe('the week card over the announced week', () => {
  it('counts what the row counts, half-open at both ends', () => {
    const answers = [
      answer({ resolved_at: WEEK_DEC_6.weekStart, confidence: 55 }),
      answer({ resolved_at: '2026-12-04T09:00:00.000Z', confidence: 85, status: 'resolved_no' }),
      answer({ resolved_at: WEEK_DEC_6.weekEnd, confidence: 95 }), // the next week's
      // Same-day: not scored on either.
      answer({ created_at: '2026-12-03T08:00:00.000Z', resolved_at: '2026-12-03T20:00:00.000Z' }),
    ];
    const recap = announcedWeekRecap(answers, MONDAY, SHOWING)!;
    const card = wrappedSummary(answers, 'week', MONDAY, recap);
    expect({ weekStart: card.start, weekEnd: card.end }).toEqual(WEEK_DEC_6);
    expect({ scored: card.resolved, happened: card.happened, expected: card.expected }).toEqual({
      scored: recap.scored,
      happened: recap.happened,
      expected: recap.expected,
    });
    expect(recap).toMatchObject({ scored: 2, happened: 1, expected: 1.4 });
    // No week: the rolling seven days to now, as always.
    expect(wrappedSummary(answers, 'week', MONDAY).start).toBe('2026-11-30T10:00:00.000Z');
  });

  it('leads with badge news from inside the week, never a badge earned after it', () => {
    const before = Array.from({ length: 19 }, (_, i) =>
      answer({
        resolved_at: '2026-11-20T12:00:00.000Z',
        status: i < 13 ? 'resolved_yes' : 'resolved_no',
      }),
    );
    const inside = answer({ resolved_at: '2026-12-02T12:00:00.000Z' });
    const workBefore = Array.from({ length: 19 }, (_, i) =>
      answer({
        category: 'work',
        resolved_at: '2026-11-20T12:00:00.000Z',
        status: i < 13 ? 'resolved_yes' : 'resolved_no',
      }),
    );
    // Work's 20th came on Monday, after the week ended.
    const workAfter = answer({ category: 'work', resolved_at: '2026-12-07T09:00:00.000Z' });
    const workInside = answer({ category: 'work', resolved_at: '2026-12-03T09:00:00.000Z', status: 'resolved_no' });
    const all = [...before, inside, ...workBefore.slice(1), workInside, workAfter];
    const changes = wrappedBadgeChanges(all, 'week', MONDAY, WEEK_DEC_6);
    expect(changes.map((c) => c.category)).toEqual(['health']);
    expect(changes[0]).toMatchObject({ from: 'guesser' });
  });
});

// Audit ruling round 2 (B1): the expected count is a sum, the same float on
// every surface, so expectedPhrase words it the same on Today's "So far", a
// run's end, the week card and the digest. 300 seeded sets.
describe('one expected count everywhere', () => {
  it('agrees to the bit, and in words, over 300 random sets', () => {
    const rand = seeded(20261211);
    const week: DigestWeek = WEEK_DEC_6;
    const startMs = Date.parse(week.weekStart);
    const span = Date.parse(week.weekEnd) - startMs;
    for (let set = 0; set < 300; set += 1) {
      const n = 1 + Math.floor(rand() * 40);
      const answers = Array.from({ length: n }, () =>
        answer({
          // Any whole number, and the 5s the two-choice scale and most people use.
          confidence: rand() < 0.5 ? Math.round(rand() * 100) : Math.round(rand() * 20) * 5,
          status: rand() < 0.5 ? 'resolved_yes' : 'resolved_no',
          resolved_at: new Date(startMs + Math.floor(rand() * span)).toISOString(),
        }),
      );
      const run = tallyAnswers(answers).expected;
      const today = overallCounts(answers)!.expected;
      const digest = weekTally(answers, week).expected;
      const card = buildWrapped(answers, 'week', MONDAY, week).expected;
      expect(today).toBe(run);
      expect(digest).toBe(run);
      expect(card).toBe(run);
      expect(expectedPhrase(today)).toBe(expectedPhrase(run));
      expect(expectedPhrase(card)).toBe(expectedPhrase(digest));
    }
  });

  // Owner, 2026-12-30: a run's end counted same-day answers where the row,
  // the digest and the card leave them out, so one record could end a run on
  // "2 happened. You expected about 2." and read 1 of 2 on the week card.
  it('leaves same-day answers out of a run’s end as the row, the digest and the card do', () => {
    const rand = seeded(20261230);
    const startMs = Date.parse(WEEK_DEC_6.weekStart);
    const span = Date.parse(WEEK_DEC_6.weekEnd) - startMs;
    let setsWithSameDay = 0;
    for (let set = 0; set < 300; set += 1) {
      const n = 1 + Math.floor(rand() * 12);
      const answers = Array.from({ length: n }, () => {
        const at = startMs + Math.floor(rand() * span);
        // A minute before the answer, in a zone or none: the same day, but
        // for the odd one over a midnight.
        const sameDay = rand() < 0.4 ? { created_at: new Date(at - 60_000).toISOString() } : {};
        return answer({
          confidence: Math.round(rand() * 100),
          status: rand() < 0.5 ? 'resolved_yes' : 'resolved_no',
          resolved_at: new Date(at).toISOString(),
          created_utc_offset_min: rand() < 0.5 ? -300 : null,
          ...sameDay,
        });
      });
      const run = tallyAnswers(answers);
      const week = weekTally(answers, WEEK_DEC_6);
      const card = wrappedSummary(answers, 'week', MONDAY, WEEK_DEC_6);
      const counts = { scored: run.resolved, happened: run.happened, expected: run.expected };
      expect(counts).toEqual(week);
      expect(counts).toEqual({
        scored: card.resolved,
        happened: card.happened,
        expected: card.expected,
      });
      expect(run.resolved + (run.notScored ?? 0)).toBe(n);
      if (run.notScored) setsWithSameDay += 1;
    }
    expect(setsWithSameDay).toBeGreaterThan(200);
  });

  it('words a set the old per-answer addition got wrong the way the card does', () => {
    // 0.7 + 0.35 + 0.7 one by one was 1.7499999999999998: "1 or 2" at a
    // run's end, "about 2" on the card.
    const answers = [answer({ confidence: 70 }), answer({ confidence: 35 }), answer({ confidence: 70 })];
    expect(expectedPhrase(tallyAnswers(answers).expected)).toBe(expectedPhrase(1.75));
    expect(expectedPhrase(overallCounts(answers)!.expected)).toBe(
      expectedPhrase(buildWrapped(answers, 'week', MONDAY, WEEK_DEC_6).expected),
    );
  });
});
