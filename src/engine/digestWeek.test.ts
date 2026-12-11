// The digest's moment and its week (1.3.0 B2; audit rulings round 2 "B2" and
// round 3, items 5 and 6). Jest runs in UTC; the clock-change cases set New
// York through __setTimeZoneForTests.

import type { DigestSchedule, DigestWeek, DigestWeeks, Prediction } from '@/types';

import {
  announcedWeekRecap,
  digestMomentAfter,
  digestMomentAtOrBefore,
  digestWeekEndingAt,
  digestWeeksAfter,
  latestDigestWeek,
  nextDigestWeek,
  nextWeekRecap,
  rollDigestWeeks,
  weekRowInPeriod,
} from './digestWeek';
import { __setTimeZoneForTests } from './localTime';

afterEach(() => __setTimeZoneForTests(null));

/** The default: Sunday at 6 PM (D38). */
const SUNDAY_6PM: DigestSchedule = { weekday: 0, hour: 18, minute: 0 };
const WEDNESDAY_6PM: DigestSchedule = { weekday: 3, hour: 18, minute: 0 };

const at = (iso: string) => new Date(iso);
const HOUR = 3_600_000;
const hours = (w: DigestWeek) => (Date.parse(w.weekEnd) - Date.parse(w.weekStart)) / HOUR;

/** Sun 29 Nov 18:00 to Sun 6 Dec 2026 18:00, UTC. */
const WEEK_DEC_6: DigestWeek = {
  weekStart: '2026-11-29T18:00:00.000Z',
  weekEnd: '2026-12-06T18:00:00.000Z',
};
const WEEK_DEC_13: DigestWeek = {
  weekStart: '2026-12-06T18:00:00.000Z',
  weekEnd: '2026-12-13T18:00:00.000Z',
};

let seq = 0;
function answer(resolvedAt: string, over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Prediction ${seq}`,
    category: 'work',
    confidence: 70,
    // Logged well before, so the answer is scored (not same-day, D41).
    created_at: '2026-11-01T09:00:00.000Z',
    due_date: '2026-11-02T12:00:00.000Z',
    status: 'resolved_yes',
    resolved_at: resolvedAt,
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

describe('the digest moment', () => {
  it('is the latest at or before now, and the first strictly after it', () => {
    // Sunday 6 Dec 2026, a minute before, at, and a minute after 6 PM.
    expect(digestMomentAtOrBefore(SUNDAY_6PM, at('2026-12-06T17:59:00Z')).toISOString()).toBe(
      '2026-11-29T18:00:00.000Z',
    );
    expect(digestMomentAtOrBefore(SUNDAY_6PM, at('2026-12-06T18:00:00Z')).toISOString()).toBe(
      '2026-12-06T18:00:00.000Z',
    );
    expect(digestMomentAfter(SUNDAY_6PM, at('2026-12-06T17:59:00Z')).toISOString()).toBe(
      '2026-12-06T18:00:00.000Z',
    );
    expect(digestMomentAfter(SUNDAY_6PM, at('2026-12-06T18:00:00Z')).toISOString()).toBe(
      '2026-12-13T18:00:00.000Z',
    );
    // Midweek: back to Sunday, on to Sunday.
    expect(digestMomentAtOrBefore(SUNDAY_6PM, at('2026-12-09T12:00:00Z')).toISOString()).toBe(
      '2026-12-06T18:00:00.000Z',
    );
    expect(digestMomentAfter(SUNDAY_6PM, at('2026-12-09T12:00:00Z')).toISOString()).toBe(
      '2026-12-13T18:00:00.000Z',
    );
  });

  it('follows the chosen day and time', () => {
    const fridayMorning: DigestSchedule = { weekday: 5, hour: 7, minute: 45 };
    expect(digestMomentAtOrBefore(fridayMorning, at('2026-12-09T12:00:00Z')).toISOString()).toBe(
      '2026-12-04T07:45:00.000Z',
    );
    expect(digestMomentAfter(fridayMorning, at('2026-12-09T12:00:00Z')).toISOString()).toBe(
      '2026-12-11T07:45:00.000Z',
    );
  });

  it('is read on the phone’s calendar: Sunday 6 PM in New York is 23:00 UTC in winter', () => {
    __setTimeZoneForTests('America/New_York');
    // 22:00 UTC Sunday is 5 PM there: the moment is still to come.
    expect(digestMomentAfter(SUNDAY_6PM, at('2026-12-06T22:00:00Z')).toISOString()).toBe(
      '2026-12-06T23:00:00.000Z',
    );
  });
});

describe('the digest week', () => {
  it('ends at the moment and starts seven calendar days before it', () => {
    expect(digestWeekEndingAt(at('2026-12-06T18:00:00Z'), SUNDAY_6PM)).toEqual(WEEK_DEC_6);
    expect(latestDigestWeek(SUNDAY_6PM, at('2026-12-07T10:00:00Z'))).toEqual(WEEK_DEC_6);
    expect(nextDigestWeek(SUNDAY_6PM, at('2026-12-07T10:00:00Z'))).toEqual(WEEK_DEC_13);
  });

  // Round 3, item 5: a daylight-saving week is 167 or 169 hours, and the
  // weeks still tile.
  it('is 167 hours across the spring change and 169 across the autumn one, and the weeks tile', () => {
    __setTimeZoneForTests('America/New_York');
    const spring = latestDigestWeek(SUNDAY_6PM, at('2026-03-09T12:00:00Z'));
    expect(spring).toEqual({ weekStart: '2026-03-01T23:00:00.000Z', weekEnd: '2026-03-08T22:00:00.000Z' });
    expect(hours(spring)).toBe(167);
    const autumn = latestDigestWeek(SUNDAY_6PM, at('2026-11-02T12:00:00Z'));
    expect(autumn).toEqual({ weekStart: '2026-10-25T22:00:00.000Z', weekEnd: '2026-11-01T23:00:00.000Z' });
    expect(hours(autumn)).toBe(169);

    // A year of weeks from the first in 2026: each starts where the one
    // before ended, so no answer is in two weeks or in none.
    const weeks = digestWeeksAfter(SUNDAY_6PM, at('2026-01-01T12:00:00Z'), 53);
    for (let i = 1; i < weeks.length; i += 1) expect(weeks[i]!.weekStart).toBe(weeks[i - 1]!.weekEnd);
    expect(weeks.map(hours).filter((h) => h !== 168).sort()).toEqual([167, 169]);
    // And each week is the one its moment's own reading gives.
    for (const w of weeks) {
      expect(digestWeekEndingAt(new Date(w.weekEnd), SUNDAY_6PM)).toEqual(w);
      expect(latestDigestWeek(SUNDAY_6PM, new Date(w.weekEnd))).toEqual(w);
      expect(nextDigestWeek(SUNDAY_6PM, new Date(Date.parse(w.weekEnd) - 1))).toEqual(w);
    }
  });

  it('tiles when the chosen time falls in the hour the clocks skip', () => {
    __setTimeZoneForTests('America/New_York');
    const earlyHours: DigestSchedule = { weekday: 0, hour: 2, minute: 30 };
    const [before, skipped, after] = digestWeeksAfter(earlyHours, at('2026-02-25T12:00:00Z'), 3);
    // 1 March 2:30 EST; 8 March 2:30 doesn't exist, so 3:30 EDT; 15 March 2:30 EDT.
    expect(before!.weekEnd).toBe('2026-03-01T07:30:00.000Z');
    expect(skipped).toEqual({ weekStart: '2026-03-01T07:30:00.000Z', weekEnd: '2026-03-08T07:30:00.000Z' });
    expect(after).toEqual({ weekStart: '2026-03-08T07:30:00.000Z', weekEnd: '2026-03-15T06:30:00.000Z' });
  });
});

describe('rollDigestWeeks', () => {
  const NONE: DigestWeeks = { announced: null, next: null };

  // Round 3, item 5: the first digest's week is the moment minus seven
  // calendar days, with nothing before it.
  it('starts with no announced week, then announces the first moment’s week when it passes', () => {
    const before = rollDigestWeeks(NONE, SUNDAY_6PM, at('2026-12-02T09:00:00Z'));
    expect(before).toEqual({ announced: null, next: WEEK_DEC_6 });
    // A millisecond before the moment: nothing announced yet.
    expect(rollDigestWeeks(before, SUNDAY_6PM, at('2026-12-06T17:59:59.999Z'))).toEqual(before);
    // At the moment itself, the week it ends is announced.
    const after = rollDigestWeeks(before, SUNDAY_6PM, at('2026-12-06T18:00:00Z'));
    expect(after).toEqual({ announced: WEEK_DEC_6, next: WEEK_DEC_13 });
    expect(Date.parse(after.announced!.weekEnd) - Date.parse(after.announced!.weekStart)).toBe(
      7 * 24 * HOUR,
    );
  });

  it('announces nothing for a moment that passed before the first plan', () => {
    // Installed on a Monday: last night's moment was never planned.
    expect(rollDigestWeeks(NONE, SUNDAY_6PM, at('2026-12-07T09:00:00Z'))).toEqual({
      announced: null,
      next: WEEK_DEC_13,
    });
  });

  it('is idempotent, and rolling at two times is rolling at the later', () => {
    const start: DigestWeeks = { announced: null, next: WEEK_DEC_6 };
    for (const iso of ['2026-12-05T10:00:00Z', '2026-12-06T18:00:00Z', '2026-12-08T00:00:00Z', '2027-01-20T03:00:00Z']) {
      const once = rollDigestWeeks(start, SUNDAY_6PM, at(iso));
      expect(rollDigestWeeks(once, SUNDAY_6PM, at(iso))).toEqual(once);
    }
    let stepped = start;
    for (let day = 0; day <= 40; day += 1) {
      stepped = rollDigestWeeks(stepped, SUNDAY_6PM, new Date(Date.parse('2026-12-01T13:00:00Z') + day * 24 * HOUR));
    }
    expect(stepped).toEqual(rollDigestWeeks(start, SUNDAY_6PM, at('2027-01-10T13:00:00Z')));
  });

  it('catches up after several weeks the app wasn’t opened: the latest week that has ended', () => {
    const stale: DigestWeeks = {
      announced: { weekStart: '2026-11-01T18:00:00.000Z', weekEnd: '2026-11-08T18:00:00.000Z' },
      next: { weekStart: '2026-11-08T18:00:00.000Z', weekEnd: '2026-11-15T18:00:00.000Z' },
    };
    // Wednesday 9 December: the moments of 15, 22, 29 Nov and 6 Dec have passed.
    const rolled = rollDigestWeeks(stale, SUNDAY_6PM, at('2026-12-09T12:00:00Z'));
    expect(rolled).toEqual({ announced: WEEK_DEC_6, next: WEEK_DEC_13 });
    expect(rollDigestWeeks(rolled, SUNDAY_6PM, at('2026-12-09T12:00:00Z'))).toEqual(rolled);
  });

  // Round 3, item 5: a change of digest day while the row shows keeps that
  // week's row and card; the following week overlaps it once.
  it('keeps the announced week through a change of day, and the next week overlaps it once', () => {
    const showing: DigestWeeks = { announced: WEEK_DEC_6, next: WEEK_DEC_13 };
    const monday = at('2026-12-07T10:00:00Z');
    // As settings' setter does: the old schedule first, then the new.
    const replanned = rollDigestWeeks(
      rollDigestWeeks(showing, SUNDAY_6PM, monday),
      WEDNESDAY_6PM,
      monday,
    );
    expect(replanned.announced).toEqual(WEEK_DEC_6);
    // Wednesday 2 Dec 18:00 to Wednesday 9 Dec 18:00: from Wednesday to
    // Sunday it covers what the announced week did.
    expect(replanned.next).toEqual({ weekStart: '2026-12-02T18:00:00.000Z', weekEnd: '2026-12-09T18:00:00.000Z' });
    expect(Date.parse(replanned.next!.weekStart)).toBeLessThan(Date.parse(WEEK_DEC_6.weekEnd));
    // When it passes it is announced, and the week after starts where it
    // ends: one overlap, never two.
    const wednesday = at('2026-12-09T18:00:00Z');
    const later = rollDigestWeeks(replanned, WEDNESDAY_6PM, wednesday);
    expect(later.announced).toEqual(replanned.next);
    expect(later.next!.weekStart).toBe(replanned.next!.weekEnd);
  });

  it('keeps a passed moment announced as it was when the schedule moves to a later point the same night', () => {
    // The Sunday moment passed at 18:00 and nothing has rolled since; at
    // 19:00 the time moves to 18:30. Rolled with the old schedule first, the
    // Sunday 18:00 week is announced; the new time's moment that has also
    // passed (18:30) is not.
    const unrolled: DigestWeeks = { announced: null, next: WEEK_DEC_6 };
    const now = at('2026-12-06T19:00:00Z');
    const later: DigestSchedule = { weekday: 0, hour: 18, minute: 30 };
    const replanned = rollDigestWeeks(rollDigestWeeks(unrolled, SUNDAY_6PM, now), later, now);
    expect(replanned.announced).toEqual(WEEK_DEC_6);
    expect(replanned.next!.weekEnd).toBe('2026-12-13T18:30:00.000Z');
  });

  it('heals a next week stored ahead of the clock', () => {
    // The clock was set forward, rolled, then set back.
    const ahead: DigestWeeks = {
      announced: { weekStart: '2027-03-07T18:00:00.000Z', weekEnd: '2027-03-14T18:00:00.000Z' },
      next: { weekStart: '2027-03-14T18:00:00.000Z', weekEnd: '2027-03-21T18:00:00.000Z' },
    };
    const rolled = rollDigestWeeks(ahead, SUNDAY_6PM, at('2026-12-09T12:00:00Z'));
    expect(rolled.next).toEqual(WEEK_DEC_13);
    // No row for a week that hasn't ended.
    expect(weekRowInPeriod(rolled.announced, at('2026-12-09T12:00:00Z'))).toBe(false);
    // The next real moment replaces it.
    expect(rollDigestWeeks(rolled, SUNDAY_6PM, at('2026-12-13T18:00:00Z')).announced).toEqual(WEEK_DEC_13);
  });
});

describe('weekRowInPeriod', () => {
  it('runs from the moment to the end of the next local day', () => {
    expect(weekRowInPeriod(WEEK_DEC_6, at('2026-12-06T17:59:59.999Z'))).toBe(false);
    expect(weekRowInPeriod(WEEK_DEC_6, at('2026-12-06T18:00:00Z'))).toBe(true);
    expect(weekRowInPeriod(WEEK_DEC_6, at('2026-12-07T23:59:59.999Z'))).toBe(true);
    expect(weekRowInPeriod(WEEK_DEC_6, at('2026-12-08T00:00:00Z'))).toBe(false);
    expect(weekRowInPeriod(null, at('2026-12-07T10:00:00Z'))).toBe(false);
  });

  it('ends at the phone’s midnight', () => {
    __setTimeZoneForTests('America/New_York');
    const week = latestDigestWeek(SUNDAY_6PM, at('2026-12-07T12:00:00Z'));
    expect(week.weekEnd).toBe('2026-12-06T23:00:00.000Z');
    // Monday 11:59 PM there is 04:59 UTC on Tuesday.
    expect(weekRowInPeriod(week, at('2026-12-08T04:59:00Z'))).toBe(true);
    expect(weekRowInPeriod(week, at('2026-12-08T05:00:00Z'))).toBe(false);
  });
});

describe('announcedWeekRecap', () => {
  const showing: DigestWeeks = { announced: null, next: WEEK_DEC_6 };
  const monday = at('2026-12-07T10:00:00Z');

  beforeEach(() => {
    seq = 0;
  });

  // Round 3, item 6: half-open boundaries at both ends.
  it('counts an answer at exactly the start, and leaves one at exactly the end to the next week', () => {
    const answers = [
      answer(WEEK_DEC_6.weekStart, { confidence: 60 }), // in
      answer('2026-12-03T12:00:00.000Z', { confidence: 80, status: 'resolved_no' }), // in
      answer(WEEK_DEC_6.weekEnd, { confidence: 90 }), // the next week's
      answer('2026-11-29T17:59:59.999Z', { confidence: 90 }), // the week before
    ];
    expect(announcedWeekRecap(answers, showing, SUNDAY_6PM, monday)).toEqual({
      ...WEEK_DEC_6,
      scored: 2,
      happened: 1,
      expected: 1.4,
    });
    // The one at the end is the next week's first.
    const next = nextWeekRecap(answers, showing, SUNDAY_6PM, monday);
    expect(next).toEqual({ ...WEEK_DEC_13, scored: 1, happened: 1, expected: 0.9 });
  });

  it('leaves same-day answers, "Can’t tell" and open ones out, and is null with nothing scored', () => {
    const sameDay = answer('2026-12-03T20:00:00.000Z', { created_at: '2026-12-03T08:00:00.000Z' });
    const skipped = answer('2026-12-03T20:00:00.000Z', { status: 'skipped' });
    const open = answer('2026-12-03T20:00:00.000Z', { status: 'pending', resolved_at: null });
    expect(announcedWeekRecap([sameDay, skipped, open], showing, SUNDAY_6PM, monday)).toBeNull();
    const scored = answer('2026-12-04T20:00:00.000Z', { status: 'resolved_no' });
    expect(announcedWeekRecap([sameDay, skipped, open, scored], showing, SUNDAY_6PM, monday)).toEqual({
      ...WEEK_DEC_6,
      scored: 1,
      happened: 0,
      expected: 0.7,
    });
  });

  it('is null outside the row’s period, and before the first planned moment has passed', () => {
    const answers = [answer('2026-12-03T12:00:00.000Z')];
    expect(announcedWeekRecap(answers, showing, SUNDAY_6PM, at('2026-12-06T17:00:00Z'))).toBeNull();
    expect(announcedWeekRecap(answers, showing, SUNDAY_6PM, at('2026-12-06T18:00:00Z'))).not.toBeNull();
    expect(announcedWeekRecap(answers, showing, SUNDAY_6PM, at('2026-12-08T00:00:00Z'))).toBeNull();
    // Nothing ever planned: no announced week.
    expect(announcedWeekRecap(answers, { announced: null, next: null }, SUNDAY_6PM, monday)).toBeNull();
  });

  it('keeps its week when the digest day changes while it shows', () => {
    const answers = [answer('2026-12-03T12:00:00.000Z'), answer('2026-12-07T09:00:00.000Z')];
    const stored = rollDigestWeeks(
      rollDigestWeeks(showing, SUNDAY_6PM, monday),
      WEDNESDAY_6PM,
      monday,
    );
    expect(announcedWeekRecap(answers, stored, WEDNESDAY_6PM, monday)).toMatchObject({
      ...WEEK_DEC_6,
      scored: 1,
    });
  });

  // A correction keeps the first answer's time (D34): switched after the
  // week ended, it still counts in the week, with its answer as it is now.
  it('counts a corrected answer in the week it was first given', () => {
    const corrected = answer('2026-12-06T17:30:00.000Z', { status: 'resolved_no' });
    expect(announcedWeekRecap([corrected], showing, SUNDAY_6PM, monday)).toMatchObject({
      scored: 1,
      happened: 0,
    });
  });
});

describe('nextWeekRecap', () => {
  it('is the week a plan stores as next, with what it holds so far', () => {
    const weeks: DigestWeeks = { announced: WEEK_DEC_6, next: WEEK_DEC_13 };
    const now = at('2026-12-09T12:00:00Z');
    const answers = [
      answer('2026-12-06T18:00:00.000Z', { confidence: 75 }),
      answer('2026-12-08T09:00:00.000Z', { confidence: 75, status: 'resolved_no' }),
      answer('2026-12-05T09:00:00.000Z'), // the announced week's
    ];
    const recap = nextWeekRecap(answers, weeks, SUNDAY_6PM, now);
    expect({ weekStart: recap.weekStart, weekEnd: recap.weekEnd }).toEqual(
      rollDigestWeeks(weeks, SUNDAY_6PM, now).next,
    );
    expect(recap).toEqual({ ...WEEK_DEC_13, scored: 2, happened: 1, expected: 1.5 });
    // When its moment passes, the row reads the same window and counts.
    const announced = announcedWeekRecap(answers, weeks, SUNDAY_6PM, at('2026-12-13T18:00:00Z'));
    expect(announced).toEqual(recap);
  });
});
