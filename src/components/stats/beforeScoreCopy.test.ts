import type { OverallCounts } from '@/types';

import {
  FIRST_LOOK_STEP,
  firstLookLine,
  firstLookStep,
  paceSpan,
  plainCountsLine,
  soFarLine,
  TODAY_PACE_MAX_DAYS,
  todayEstimateLine,
  todayOwnLine,
  unlockEstimateLine,
} from './beforeScoreCopy';

/** The line as read: no-break spaces as spaces. */
const plain = (s: string | null) => (s === null ? null : s.replace(/ /g, ' '));

/** n scored answers at `said` each, h of them happened: expected is the sum, n × said / 100. */
const counts = (n: number, h: number, said = 70): OverallCounts => ({
  resolved: n,
  happened: h,
  mean_stated: said,
  expected: (n * said) / 100,
});

// 1.3.0 B1, the owner's words (2026-12-10) after the record audit's S-1:
// nothing new from 1 to 4; from 5 to 9 the counts beside what was expected,
// "Early days." last; from 10 the first look, words unchanged.
describe('Today’s own line ("So far", the first look)', () => {
  it('says the counts beside what was expected from 5 to 9, in one template', () => {
    expect(plain(soFarLine(counts(6, 4, 5 * 100 / 6)))).toBe(
      'So far: 6 scored, 4 happened. You expected about 5. Early days.',
    );
    expect(plain(soFarLine(counts(5, 3)))).toBe(
      'So far: 5 scored, 3 happened. You expected 3 or 4. Early days.',
    );
    expect(plain(soFarLine(counts(9, 9)))).toBe(
      'So far: 9 scored, 9 happened. You expected 6 or 7. Early days.',
    );
    // Numerals always, and the expected count's own edge words.
    expect(plain(soFarLine(counts(5, 0, 10)))).toBe(
      'So far: 5 scored, 0 happened. You expected less than 1. Early days.',
    );
    expect(plain(soFarLine(counts(5, 0, 0)))).toBe(
      'So far: 5 scored, 0 happened. You expected none. Early days.',
    );
  });

  it('is the same sentence whether everything happened or nothing did', () => {
    const shape = /^So far: (\d+) scored, (\d+) happened\. You expected [^.]+\. Early days\.$/;
    for (let n = 5; n <= 9; n += 1) {
      for (const h of [0, n]) {
        const line = plain(soFarLine(counts(n, h)));
        expect(line).toMatch(shape);
        expect(line!.match(shape)!.slice(1, 3)).toEqual([String(n), String(h)]);
      }
    }
  });

  it('holds each number to its word, so neither splits at 320 pt', () => {
    expect(soFarLine(counts(6, 4))).toContain('6 scored, 4 happened');
  });

  it('gives Today’s own line by count: nothing to 4, "So far" 5 to 9, the first look 10 to 19, nothing from 20', () => {
    for (let n = 0; n <= 25; n += 1) {
      for (const h of [0, Math.floor(n / 2), n]) {
        const line = plain(todayOwnLine(n === 0 ? null : counts(n, h)));
        if (n < 5 || n >= 20) expect(line).toBeNull();
        else if (n < 10) expect(line).toMatch(/^So far: /);
        else expect(line).toBe(firstLookLine(counts(n, h)));
        if (line && n < 10) {
          // Counts only under 10 (D62 (c)): no percentage, range, lean or score.
          expect(line).not.toMatch(
            /%|–|range|too sure|too cautious|overconfident|underconfident|calibrated|lean|rating|score\b/,
          );
        }
      }
    }
    expect(todayOwnLine(null)).toBeNull();
  });

  it('names the first look as the one step, from 1 to 9 scored answers only', () => {
    expect(FIRST_LOOK_STEP).toBe('A first look comes at 10.');
    expect(firstLookStep(0)).toBeNull();
    for (let n = 1; n <= 9; n += 1) expect(firstLookStep(n)).toBe('A first look comes at 10.');
    for (const n of [10, 19, 20, 40]) expect(firstLookStep(n)).toBeNull();
  });
});

// Roadmap D53 (blind playtest 2026-11-09b, finding 2).
describe('plainCountsLine', () => {
  it('says what was said and what happened, with no verdict', () => {
    expect(plainCountsLine({ resolved: 9, happened: 7, mean_stated: 88.3 })).toBe(
      'You said about 88%, and 7 of 9 scored predictions happened. Too early to read.',
    );
    expect(plainCountsLine({ resolved: 1, happened: 0, mean_stated: 80 })).toBe(
      'Its one scored prediction: you said 80%, and it didn’t happen. Too early to read.',
    );
    expect(plainCountsLine({ resolved: 1, happened: 1, mean_stated: 80 })).toMatch(/and it happened\./);
    expect(plainCountsLine({ resolved: 0, happened: 0, mean_stated: 0 })).toBeNull();
  });
});

describe('unlockEstimateLine', () => {
  it('rounds the span and gives a date', () => {
    expect(paceSpan(1)).toBe('about 1 day');
    expect(paceSpan(9)).toBe('about 9 days');
    expect(paceSpan(20)).toBe('about 3 weeks');
    expect(paceSpan(126)).toBe('about 4 months');
    expect(paceSpan(532)).toBe('more than a year');
    const now = new Date(2026, 10, 9, 12);
    const line = unlockEstimateLine({ remaining: 13, days: 20, at: new Date(2026, 10, 29, 12) }, now);
    expect(unlockEstimateLine({ remaining: 19, days: 400, at: new Date(2027, 11, 14, 12) }, now)).toBe(
      'At your recent pace, more than a year.',
    );
    expect(line).toMatch(/^At your recent pace, about 3 weeks \(around (Nov\u00A029|29\u00A0Nov)\)\.$/);
  });
});

// Step 181 (blind playtest 2026-11-14, finding 5): "about 6 weeks" on Today,
// right after a first-week answer, was the round's lowest mood twice.
describe('todayEstimateLine', () => {
  const now = new Date(2026, 10, 9, 12);
  const days = (n: number) => ({
    remaining: 10,
    days: n,
    at: new Date(now.getTime() + n * 24 * 60 * 60 * 1000),
  });

  it('says when only while the unlock is three weeks off or nearer', () => {
    expect(TODAY_PACE_MAX_DAYS).toBe(21);
    expect(todayEstimateLine(days(21), now)).toBe(unlockEstimateLine(days(21), now));
    expect(todayEstimateLine(days(3), now)).toMatch(/^At your recent pace, about 3 days/);
    expect(todayEstimateLine(days(22), now)).toBeNull();
    expect(todayEstimateLine(days(42), now)).toBeNull();
  });
});

// D62 (blind playtest 2026-11-13d, finding 4), worded for D76.
describe('firstLookLine', () => {
  it('gives plain counts from 10 scored answers until the rating unlocks', () => {
    expect(firstLookLine({ resolved: 12, happened: 6, mean_stated: 74.6 })).toBe(
      'First look: you said about 75%, and 6 of your 12 scored predictions happened. Too early to rate.',
    );
    // Counts only, never a lean (D35), however far apart the two are.
    expect(firstLookLine({ resolved: 19, happened: 3, mean_stated: 90 })).toBe(
      'First look: you said about 90%, and 3 of your 19 scored predictions happened. Too early to rate.',
    );
    // Predictions happen; answers don't (code review 2026-11-23, round 2).
    expect(firstLookLine({ resolved: 12, happened: 6, mean_stated: 75 })).not.toMatch(/answers happened/);
    expect(firstLookLine({ resolved: 19, happened: 3, mean_stated: 90 })).not.toMatch(
      /too sure|too cautious|overconfident|underconfident|calibrated/,
    );
    expect(firstLookLine({ resolved: 9, happened: 6, mean_stated: 70 })).toBeNull();
    expect(firstLookLine({ resolved: 20, happened: 14, mean_stated: 70 })).toBeNull();
    expect(firstLookLine(null)).toBeNull();
  });
});
