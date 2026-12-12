import { readFileSync } from 'fs';
import { join } from 'path';

import { closeToSaid as chartCloseToSaid } from '@/components/stats/chartTakeaway';
import * as luck from '@/engine/patternLuck';
import { CATEGORIES, MIN_N_CATEGORY, MIN_N_OVERALL } from '@/types';

import * as server from '../../supabase/functions/coach/contract';

import * as patterns from './coachPatterns';
import * as client from './coachValidate';

// The Coach's Edge Function (Deno) keeps its own copies of the gates, the
// limits and the pattern keys; the phone re-checks with these. Copied by
// hand, so a change to one (roadmap D46 moved the category gate to 20) must
// reach the other. The server module is plain TypeScript, so its constants
// are read directly rather than out of its source text.
describe('the Coach function gates on the same counts as the app', () => {
  it('uses the app’s MIN_N_CATEGORY and MIN_N_OVERALL', () => {
    expect(server.MIN_N_CATEGORY).toBe(MIN_N_CATEGORY);
    expect(server.MIN_N_OVERALL).toBe(MIN_N_OVERALL);
  });

  // No figure from fewer than 20 answers (2026-11-19): the weekday held to
  // MIN_N_BAND (10) until then, a drift to 20 answers in all (halves of 10).
  it('holds the weekday and each half of a drift to MIN_N_CATEGORY, on both sides', () => {
    expect(patterns.WEEKDAY_MIN_N).toBe(MIN_N_CATEGORY);
    expect(server.WEEKDAY_MIN_N).toBe(MIN_N_CATEGORY);
    expect(patterns.DRIFT_HALF_MIN_N).toBe(MIN_N_CATEGORY);
    expect(server.DRIFT_HALF_MIN_N).toBe(MIN_N_CATEGORY);
  });

  it('accepts the same categories, in the same order', () => {
    expect([...server.CATEGORIES]).toEqual([...CATEGORIES]);
  });

  it('names the same pattern kinds', () => {
    expect(server.WEEKDAY_KIND).toBe(patterns.WEEKDAY_KIND);
    expect(server.WEEKDAY_SCORE_KIND).toBe(patterns.WEEKDAY_SCORE_KIND);
    expect(server.WEEKDAY_ANSWERS_KIND).toBe(patterns.WEEKDAY_ANSWERS_KIND);
    expect(server.DRIFT_PREFIX).toBe(patterns.DRIFT_PREFIX);
    expect(server.DRIFT_HALF_ANSWERS_PREFIX).toBe(patterns.DRIFT_HALF_ANSWERS_PREFIX);
    // Every check reads the halves' kind before the drift's, which it starts with.
    expect(patterns.DRIFT_HALF_ANSWERS_PREFIX.startsWith(patterns.DRIFT_PREFIX)).toBe(true);
  });

  it('caps and rounds the same way', () => {
    expect(server.MAX_INSIGHTS).toBe(client.MAX_INSIGHTS);
    expect(server.MAX_MESSAGE_LENGTH).toBe(client.MAX_MESSAGE_LENGTH);
    expect(server.MAX_SUGGESTION_LENGTH).toBe(client.MAX_SUGGESTION_LENGTH);
    expect(server.MAX_LINE_BREAKS).toBe(client.MAX_LINE_BREAKS);
    expect(server.TOLERANCE_ABSOLUTE).toBe(client.TOLERANCE_ABSOLUTE);
    expect(server.TOLERANCE_RATE).toBe(client.TOLERANCE_RATE);
    expect(server.TOLERANCE_EXACT).toBe(client.TOLERANCE_EXACT);
    expect(server.TOLERANCE_EPSILON).toBe(client.TOLERANCE_EPSILON);
    expect(server.CLOSE_TO_SAID_POINTS).toBe(client.CLOSE_TO_SAID_POINTS);
  });

  // The weekday's three and, per built-in, a drift and its halves' count:
  // everything the app sends (it was 3 + one drift each until 2026-11-19).
  it('lets the server take as many patterns as the app can send', () => {
    expect(server.MAX_PATTERNS).toBe(3 + 2 * CATEGORIES.length);
    expect(server.MAX_CATEGORIES).toBe(CATEGORIES.length);
  });
});

// Item 2 (2026-11-19): the Coach says "well calibrated" only where the chart
// and the recaps would, by their own helper's rule (roadmap D57). The
// validators can't import it (the server can't, and the app's validator sits
// below the components), so their copies are pinned to it here, rounding
// edges included.
describe('"well calibrated" follows the chart’s closeToSaid', () => {
  const stated = [0, 50, 59.5, 60, 60.4, 60.5, 64.49, 64.5, 75, 80, 100];
  const rates = [0, 0.5, 0.545, 0.55, 0.555, 0.575, 0.6, 0.645, 0.65, 0.7, 0.795, 0.8, 0.85, 1];

  it.each(stated)('agrees with the chart at %p stated, for every rate', (s) => {
    for (const r of rates) {
      const want = chartCloseToSaid(s, r * 100);
      expect([s, r, client.closeToSaid(s, r * 100)]).toEqual([s, r, want]);
      expect([s, r, server.closeToSaid(s, r * 100)]).toEqual([s, r, want]);
    }
  });

  it('is 5 whole points, each side rounded first', () => {
    expect(chartCloseToSaid(75, 79.4)).toBe(true);
    expect(chartCloseToSaid(75, 79.5)).toBe(false);
    expect(client.closeToSaid(75, 0.795 * 100)).toBe(false);
    expect(client.closeToSaid(75, 0.794 * 100)).toBe(true);
  });
});

// Round 6, item 8: without NFKC, both validators check the raw text against
// ALLOWED_CHARACTERS, which is only as strict as NFKC if NFKC leaves every
// allowed character as it is. Every UTF-16 unit the class takes is checked
// (no character outside the Basic Multilingual Plane can match: its two
// surrogates are outside the class).
describe('the characters a Coach card may hold', () => {
  it('are the same on both sides', () => {
    expect(server.ALLOWED_CHARACTERS.source).toBe(client.ALLOWED_CHARACTERS.source);
    expect(server.ALLOWED_CHARACTERS.flags).toBe(client.ALLOWED_CHARACTERS.flags);
  });

  it('are each left unchanged by NFKC, so the check without it is no looser', () => {
    const allowed: string[] = [];
    for (let unit = 0; unit <= 0xffff; unit += 1) {
      const ch = String.fromCharCode(unit);
      if (client.ALLOWED_CHARACTERS.test(ch)) allowed.push(ch);
    }
    // Printable ASCII, the line break, and the 15 typographic marks.
    expect(allowed).toHaveLength(95 + 1 + 15);
    for (const ch of allowed) expect([ch, ch.normalize('NFKC')]).toEqual([ch, ch]);
    // And as a run, so nothing composes with its neighbour.
    const all = allowed.join('');
    expect(all.normalize('NFKC')).toBe(all);
  });
});

// 1.3.0 (A2): the server's copy of the luck gate (contract.ts; Deno can't
// import src/engine/patternLuck.ts) is the app's, constant for constant and
// answer for answer, on the figures as shown and around each line.
describe('the luck gate is the same on both sides (1.3.0)', () => {
  it('uses the same constants', () => {
    expect(server.DRIFT_LUCK_K).toBe(luck.DRIFT_LUCK_K);
    expect(server.WEEKDAY_LUCK_K).toBe(luck.WEEKDAY_LUCK_K);
    expect(server.PATTERN_MIN_GAP).toBe(luck.PATTERN_MIN_GAP);
    expect(server.PATTERN_MIN_N).toBe(luck.PATTERN_MIN_N);
  });

  it('answers the same for every drift, half, stated confidence and share tried', () => {
    let tried = 0;
    for (const drift of [-40, -21, -20.5, -12, -6.5, -6, -5, -0.4, 0, 5, 5.5, 6, 7.3, 11, 12, 20, 21, 40]) {
      for (const half of [0, 19, 20, 22, 25, 50, 100, 126, 226, 250]) {
        for (const said of [15, 50, 55, 74.5, 80, 95]) {
          for (const rate of [0.05, 0.5, 0.55, 0.575, 0.72, 0.9]) {
            expect([drift, half, said, rate, server.driftBeyondLuck(drift, half, said, rate)]).toEqual([drift, half, said, rate, luck.driftBeyondLuck(drift, half, said, rate)]);
            expect([drift, half, said, rate, server.driftClearsLuck(drift, half, said, rate)]).toEqual([drift, half, said, rate, luck.driftClearsLuck(drift, half, said, rate)]);
            tried += 1;
          }
        }
      }
    }
    expect(tried).toBe(18 * 10 * 6 * 6);
  });

  it('answers the same for every weekday tried', () => {
    for (const rating of [50, 72, 72.4, 83.4, 85, 100]) {
      for (const score of [20, 44, 47, 58, 58.5, 61.5, 71, 79, 85]) {
        for (const answers of [12, 19, 20, 24, 30, 60, 61, 70, 100]) {
          for (const total of [40, 49, 81, 140, 400]) {
            expect([rating, score, answers, total, server.weekdayClearsLuck(score, answers, rating, total)]).toEqual([
              rating,
              score,
              answers,
              total,
              luck.weekdayClearsLuck(score, answers, rating, total),
            ]);
          }
        }
      }
    }
  });

  it('reads the three values of read the app sends', () => {
    expect([...server.READS]).toEqual(['close', 'no_lean', 'mixed']);
  });
});

// 1.3.0 (A1, A2): the word lists both validators read the new rules with,
// one list each, the same text on both sides. Copied by hand like
// ALLOWED_CHARACTERS above; a change to one must reach the other.
describe('the 1.3.0 word lists are the same on both sides', () => {
  it.each([
    'CLOSE_WORDS',
    'CHANGE_TIME_WORDS',
    'CHANGE_WORD_NOT_A_CLAIM',
    'PART_OF_WEEK_WORDS',
    'DAY_NAME_WORDS',
    'DAY_ABBREVIATIONS',
    'DAY_ALLOWED_DESCRIBERS',
    'DAY_DESCRIBERS',
    'TIME_OF_DAY_WORDS',
    'SEASON_WORDS',
    'MONTH_NAMES',
    'MAY_AS_VERB_AFTER',
    // 1.3.0, the record audit's S1: the shapes a category with no single lean may be described in.
    'NEUTRAL_SHAPES',
    'NEUTRAL_SHAPES_NO_LEAN',
    // The S1 follow-up: the lean words ("a touch optimistic"), beside CLOSE_WORDS above.
    'OVER_WORDS',
    'UNDER_WORDS',
    // The record audit's R12 (rounds 2 and 3): what ranks the categories, the
    // idioms set aside, a category set beside the overall rating (either
    // order) and a comparison with other calls. Round 2's RANK_HIGH, RANK_LOW
    // and RANK_SHAPE_AFTER went with its verification.
    'RANKING_WORDS',
    'RANKING_IDIOMS',
    'OVERALL_REFERENCE',
    'OVERALL_COMPARATIVE',
    'THAN_YOUR_CALLS',
  ] as const)('%s', (name) => {
    const c = client[name];
    const s = server[name];
    expect(c).toBeInstanceOf(RegExp);
    expect(s.source).toBe(c.source);
    expect(s.flags).toBe(c.flags);
  });

  // Round 3's confirmation: the words for a category off the built-in lists,
  // read only by the one-category rule, each category's list on both sides.
  it('OTHER_CATEGORY_WORDS', () => {
    const list = (l: Readonly<Record<string, RegExp>>) => CATEGORIES.map((c) => [c, l[c].source, l[c].flags]);
    expect(list(server.OTHER_CATEGORY_WORDS)).toEqual(list(client.OTHER_CATEGORY_WORDS));
    expect(Object.keys(client.OTHER_CATEGORY_WORDS).sort()).toEqual([...CATEGORIES].sort());
  });

  // The turned leans (negated and comparative words of praise, the S1
  // follow-up among them): each pattern and its marker, in order.
  it('TURNED_LEANS', () => {
    const list = (l: ReadonlyArray<[RegExp, string]>) => l.map(([re, marker]) => [re.source, re.flags, marker]);
    expect(list(server.TURNED_LEANS)).toEqual(list(client.TURNED_LEANS));
  });

  // The code that reads them (daysNamed, namesATime, daysAreBacked,
  // changeIsBacked) and the two citability tests sit in shared blocks, the
  // same text in both files. Read from the source, line endings aside.
  it.each([
    ['the change, times and days block', '// --- Change, times and days (1.3.0, A2)', '  return true;\n}\n'],
    ['the citability tests', "/**\n * Whether the weekday's score may be cited (1.3.0, A2)", '    driftClearsLuck(drift, half, stat.mean_stated_confidence, stat.actual_rate)\n  );\n}\n'],
    ['the close words', '/**\n * Words that say what was said matched what happened', "  ].join('|'),\n);\n"],
    // 1.3.0, the record audit's S1: the shapes, how a message is read for them, and the test.
    ['the neutral shapes', "// --- A category with no single lean (1.3.0, the record audit's S1)", '(noLean && NEUTRAL_SHAPES_NO_LEAN.test(s)));\n}\n'],
    // The record audit's R12 (rounds 2 and 3): the lists, how the text is read for them, and the test.
    ['the rankings', "// --- Rankings over categories (1.3.0, the record audit's R12, rounds 2 and", '  return RANKING_WORDS.test(rankingText(scan, cased, mentions));\n}\n'],
  ])('%s is the same text in both files', (_name, start, end) => {
    const read = (path: string) => readFileSync(join(__dirname, path), 'utf8').replace(/\r\n/g, '\n');
    const block = (text: string) => {
      const from = text.indexOf(start);
      const to = text.indexOf(end, from);
      expect(from).toBeGreaterThanOrEqual(0);
      expect(to).toBeGreaterThan(from);
      return text.slice(from, to + end.length);
    };
    expect(block(read('../../supabase/functions/coach/contract.ts'))).toBe(block(read('./coachValidate.ts')));
  });
});
