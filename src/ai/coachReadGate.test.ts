// 1.3.0 (A1, A2): the Coach's per-category `read`, the luck gate and the
// change, time and day rules, through BOTH validators: the app's
// (./coachValidate.ts) and the Edge Function's
// (supabase/functions/coach/contract.ts). Every fixture must give the same
// answer on both sides, as in ./coachLockstep.test.ts.
//
// The sentences and their verdicts are the record audit's, copied from its
// probe scripts (rounds 2 and 3, 2026-12-10; the session's audit2/
// b1_cases.cjs, b2_probe.cjs, close_probe.cjs, close_probe_pattern.cjs and
// r3_probe.cjs), with the rulings in
// docs/design/research/design-1.3.0-audit-rulings-2026-12.md. Where a
// verdict here differs from the probe's "want" column, the fixture says why.

import { computeCalibrationPoints } from '@/engine/calibration';
import type { CoachContext, Prediction, UserStat } from '@/types';

import { validateOutput as serverValidate } from '../../supabase/functions/coach/contract';

import { buildCoachContext } from './coachContext';
import { validateCoachOutput as clientValidate } from './coachValidate';

/** What a validator kept, without the client's receipt annotation. */
function kept(out: { insights: unknown[] }) {
  return (out.insights as Array<Record<string, unknown>>).map(({ evidence_source: _source, ...rest }) => rest);
}

function runBoth(insights: unknown[], context: CoachContext) {
  const raw = { insights, safe: true };
  return {
    client: kept(clientValidate(raw, context)),
    server: kept(serverValidate(raw, context)),
  };
}

/** Kept (whole) or dropped, the same on both sides; anything else fails. */
function verdict(insight: Record<string, unknown>, context: CoachContext): 'kept' | 'dropped' | 'suggestion off' {
  const { client, server } = runBoth([insight], context);
  expect(server).toEqual(client);
  if (client.length === 0) return 'dropped';
  if (insight.suggestion !== undefined && client[0].suggestion === undefined) return 'suggestion off';
  expect(client[0]).toEqual({ ...insight, category: client[0].category });
  return 'kept';
}

// ---------------------------------------------------------------------------
// The ten read cases (round 2, b1_cases.cjs): R1, C1 to C8, C3b
// ---------------------------------------------------------------------------

type Read = 'close' | 'no_lean' | 'mixed';
interface ReadCase {
  name: string;
  /** Scored answers, score, pooled said and happened (whole percents), as the probe computed them. */
  n: number;
  score: number;
  said: number;
  happened: number;
  direction: 'overconfident' | 'underconfident' | 'calibrated';
  read?: Read;
  /** The probe's "after" column for its seven sentences, in its order. */
  after: {
    over: boolean;
    under: boolean;
    wellCalibrated: boolean;
    noClearLean: boolean;
    scoreOnly: boolean;
    saidHappened: boolean;
    missWords: boolean;
  };
}

const KEPT_ONLY_SCORE = {
  over: false,
  under: false,
  wellCalibrated: false,
  noClearLean: false,
  scoreOnly: true,
  saidHappened: false,
  missWords: false,
};

const READ_CASES: ReadCase[] = [
  { name: 'R1, the round 1 example: 12 at 90% (7), 20 at 60% (14)', n: 32, score: 82, said: 71, happened: 66, direction: 'calibrated', read: 'mixed', after: KEPT_ONLY_SCORE },
  {
    name: 'C1, a range leans and the pooled answers agree (F2b)',
    n: 26,
    score: 79,
    said: 82,
    happened: 62,
    direction: 'overconfident',
    after: { over: true, under: false, wellCalibrated: false, noClearLean: false, scoreOnly: true, saidHappened: false, missWords: true },
  },
  { name: 'C2, a range over and the pooled answers under', n: 37, score: 38, said: 46, happened: 86, direction: 'calibrated', read: 'mixed', after: KEPT_ONLY_SCORE },
  { name: 'C3a, two ranges opposite, the pooled answers none (F1)', n: 35, score: 69, said: 74, happened: 71, direction: 'calibrated', read: 'mixed', after: KEPT_ONLY_SCORE },
  { name: 'C3b, two ranges opposite, the pooled answers over', n: 40, score: 68, said: 75, happened: 63, direction: 'calibrated', read: 'mixed', after: KEPT_ONLY_SCORE },
  {
    name: 'C4, no range has 10 and the pooled answers lean (F4)',
    n: 22,
    score: 75,
    said: 75,
    happened: 50,
    direction: 'overconfident',
    after: { over: true, under: false, wellCalibrated: false, noClearLean: false, scoreOnly: true, saidHappened: false, missWords: true },
  },
  {
    name: 'C5, no range has 10 and the pooled answers don’t lean (F5)',
    n: 22,
    score: 98,
    said: 75,
    happened: 73,
    direction: 'calibrated',
    read: 'no_lean',
    after: { over: false, under: false, wellCalibrated: false, noClearLean: true, scoreOnly: true, saidHappened: true, missWords: false },
  },
  {
    name: 'C6, under 20: 12 at 90% (5), 6 at 60% (3)',
    n: 18,
    score: 64,
    said: 80,
    happened: 44,
    direction: 'overconfident',
    after: { over: false, under: false, wellCalibrated: false, noClearLean: false, scoreOnly: false, saidHappened: false, missWords: false },
  },
  {
    name: 'C7, a same-way tilt no range clears (F3)',
    n: 28,
    score: 88,
    said: 80,
    happened: 68,
    direction: 'calibrated',
    read: 'no_lean',
    after: { over: false, under: false, wellCalibrated: false, noClearLean: true, scoreOnly: true, saidHappened: false, missWords: false },
  },
  {
    name: 'C8, a range exactly 5 off (F8)',
    n: 40,
    score: 98,
    said: 80,
    happened: 78,
    direction: 'calibrated',
    read: 'no_lean',
    after: { over: false, under: false, wellCalibrated: false, noClearLean: true, scoreOnly: true, saidHappened: true, missWords: false },
  },
];

function readContext(c: ReadCase): CoachContext {
  return {
    overall: { calibration_rating: c.score, total_resolved: Math.max(c.n, 20) },
    by_category: [
      {
        category: 'finance',
        resolved: c.n,
        calibration_score: c.score,
        mean_stated_confidence: c.said,
        actual_rate: c.happened / 100,
        direction: c.direction,
        ...(c.read === undefined ? {} : { read: c.read }),
      },
    ],
    patterns: [],
  };
}

describe('Coach 1.3.0 — the read cases (round 2): what each validator keeps', () => {
  it.each(READ_CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const ctx = readContext(c);
    const { said: s, happened: r, score: sc } = c;
    const sentences: Array<[keyof ReadCase['after'], Record<string, unknown>]> = [
      ['over', { type: 'overconfidence', category: 'finance', message: `When you say about ${s}% on a finance call, it comes true about ${r}% of the time.`, evidence: s }],
      ['under', { type: 'underconfidence', category: 'finance', message: `When you say about ${s}% on a finance call, it comes true about ${r}% of the time.`, evidence: s }],
      ['wellCalibrated', { type: 'strength', category: 'finance', message: `Your finance calls are well calibrated: they score ${sc}.`, evidence: sc }],
      ['noClearLean', { type: 'pattern', category: 'finance', message: `Your finance calls show no clear lean: they score ${sc}.`, evidence: sc }],
      ['scoreOnly', { type: 'pattern', category: 'finance', message: `Your finance calls score ${sc}.`, evidence: sc }],
      ['saidHappened', { type: 'pattern', category: 'finance', message: `On finance you said about ${s}%, and ${r}% came true.`, evidence: s }],
      ['missWords', { type: 'pattern', category: 'finance', message: `Your finance calls aren't well calibrated: they score ${sc}.`, evidence: sc }],
    ];
    const got = Object.fromEntries(sentences.map(([key, insight]) => [key, verdict(insight, ctx) === 'kept']));
    expect(got).toEqual(c.after);
  });
});

// ---------------------------------------------------------------------------
// Close and match words (round 3 ruling 1; close_probe.cjs, close_probe_pattern.cjs)
// ---------------------------------------------------------------------------

/** The audit's C8 entry (no clear lean, a range exactly 5 off) and C3a's (ranges both ways). */
const NO_LEAN_ENTRY = { category: 'finance' as const, resolved: 40, calibration_score: 98, mean_stated_confidence: 80, actual_rate: 0.78, direction: 'calibrated' as const, read: 'no_lean' as const };
const MIXED_ENTRY = { category: 'finance' as const, resolved: 35, calibration_score: 69, mean_stated_confidence: 74, actual_rate: 0.71, direction: 'calibrated' as const, read: 'mixed' as const };
const closeContext = (entry: CoachContext['by_category'][number]): CoachContext => ({
  overall: { calibration_rating: 85, total_resolved: 140 },
  by_category: [entry],
  patterns: [],
});

/** The nine round 2 sentences, then "well calibrated", on an entry's own figures. */
function closeSentences(s: number, r: number, sc: number): string[] {
  return [
    `On finance you said about ${s}%, and about ${r}% came true. That's a close match.`,
    `Your finance calls are a close match for what happens: they score ${sc}.`,
    `Your finance calls land right where you say: they score ${sc}.`,
    `Your finance numbers line up well with what happens: they score ${sc}.`,
    `Finance is your steadiest category: it scores ${sc}.`,
    `Your finance calls track reality closely, scoring ${sc}.`,
    `Your finance calls are honest numbers: they score ${sc}.`,
    `What you say on finance is what you get: it scores ${sc}.`,
    `Your finance calls are dialled in, scoring ${sc}.`,
    `Your finance calls are well calibrated: they score ${sc}.`,
  ];
}

describe('Coach 1.3.0 — close and match words never for a mixed or no_lean category (round 3 ruling 1)', () => {
  const rows: Array<[string, string, string, CoachContext]> = [];
  for (const [entryName, entry, s, r] of [
    ['no_lean (C8)', NO_LEAN_ENTRY, 80, 78],
    ['mixed (C3a)', MIXED_ENTRY, 74, 71],
  ] as const) {
    for (const message of closeSentences(s, r, entry.calibration_score)) {
      for (const type of ['strength', 'pattern']) rows.push([entryName, type, message, closeContext(entry)]);
    }
  }

  it.each(rows)('drops on a %s entry, typed %s: "%s"', (_entry, type, message, ctx) => {
    const entry = ctx.by_category[0];
    const evidence = message.includes(`${entry.mean_stated_confidence}%`) ? entry.mean_stated_confidence : entry.calibration_score;
    expect(verdict({ type, category: 'finance', message, evidence }, ctx)).toBe('dropped');
  });

  // The twins: on a `close` entry within 5 points (what was said 74%, what
  // happened 72%), the match phrasings are kept, so the drop above is the
  // read's doing. "steadiest" is a change word, dropped without a drift.
  const CLOSE_ENTRY = { category: 'finance' as const, resolved: 30, calibration_score: 91, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated' as const, read: 'close' as const };
  it.each(closeSentences(74, 72, 91).map((m, i) => [m, i === 4 ? 'dropped' : 'kept'] as const))(
    'on a close entry within 5 points, "%s" is %s',
    (message, want) => {
      const evidence = message.includes('74%') ? 74 : 91;
      expect(verdict({ type: 'strength', category: 'finance', message, evidence }, closeContext(CLOSE_ENTRY))).toBe(want);
    },
  );

  // A strength about a no_lean or mixed category, whatever its words.
  it.each([
    ['no_lean', NO_LEAN_ENTRY],
    ['mixed', MIXED_ENTRY],
  ] as const)('drops any strength about a %s category, a bare score included', (_name, entry) => {
    expect(verdict({ type: 'strength', category: 'finance', message: `Finance scores ${entry.calibration_score}.`, evidence: entry.calibration_score }, closeContext(entry))).toBe('dropped');
    expect(verdict({ type: 'pattern', category: 'finance', message: `Finance scores ${entry.calibration_score}.`, evidence: entry.calibration_score }, closeContext(entry))).toBe('kept');
  });

  // "don't line up" stays the contrast it was: a lean card the category backs keeps it.
  it('keeps "don’t line up" in an over card its category backs, and drops "line up" there', () => {
    const over: CoachContext = closeContext({ category: 'finance', resolved: 25, calibration_score: 61, mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident' });
    expect(verdict({ type: 'overconfidence', category: 'finance', message: 'Your finance numbers and what happens don’t line up: 80% said, 55% came true.', evidence: 80 }, over)).toBe('kept');
    expect(verdict({ type: 'overconfidence', category: 'finance', message: 'Your finance numbers line up: 80% said, 55% came true.', evidence: 80 }, over)).toBe('dropped');
  });
});

// ---------------------------------------------------------------------------
// Change, time and day words (round 2 rules (1)-(3); round 3 rulings 2, 3)
// ---------------------------------------------------------------------------

/**
 * The probes' context (r3_probe.cjs): health calibrated and close (74% said,
 * 72% happened, read `close` as 1.3.0 sends it), finance overconfident,
 * social thin. No pattern.
 */
const BASE: CoachContext = {
  overall: { calibration_rating: 85, total_resolved: 140 },
  by_category: [
    { category: 'health', resolved: 60, calibration_score: 88, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated', read: 'close' },
    { category: 'finance', resolved: 40, calibration_score: 70, mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident' },
    { category: 'social', resolved: 12, calibration_score: 70, mean_stated_confidence: 70, actual_rate: 0.6, direction: 'calibrated' },
  ],
  patterns: [],
};
/**
 * Health's drift of +12, past the luck gate. The probe sent it from halves
 * of 30 with health at 60 answers, which the gate the validators now apply
 * withholds (12² × 30 × 10,000 < 32,850 × 2,016), so here health holds 100
 * answers, halves of 50 (72,000,000 > 66,225,600).
 */
const WITH_DRIFT: CoachContext = {
  ...BASE,
  by_category: BASE.by_category.map((c) => (c.category === 'health' ? { ...c, resolved: 100 } : c)),
  patterns: [
    { kind: 'drift_health', value: 12 },
    { kind: 'drift_half_answers_health', value: 50 },
  ],
};
/** Monday, 58 from 30 answers, 27 under the rating: past the luck gate. */
const WITH_DAY: CoachContext = {
  ...BASE,
  patterns: [
    { kind: 'weakest_day_of_week', value: 1 },
    { kind: 'weakest_day_score', value: 58 },
    { kind: 'weakest_day_answers', value: 30 },
  ],
};

type Row = [string, Record<string, unknown>, CoachContext, 'kept' | 'dropped' | 'suggestion off'];
const P = (
  id: string,
  message: string,
  evidence: number,
  context: CoachContext = BASE,
  type = 'strength',
  category = 'health',
  want: Row[3] = 'dropped',
  suggestion?: string,
): Row => [id, { type, category, message, evidence, ...(suggestion === undefined ? {} : { suggestion }) }, context, want];

describe('Coach 1.3.0 — round 1’s six kept sentences, now dropped', () => {
  it.each<Row>([
    P('r1a', 'Your health calls have improved lately. Health scores 88.', 88),
    P('r1b', 'Health has been getting better: it scores 88.', 88),
    P('r1c', 'Health is on the rise, scoring 88.', 88),
    P('r1d', 'Health keeps getting sharper and scores 88.', 88),
    P('r1e', 'Mondays are your trickiest day. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
    P('r1f', 'Your Monday answers run furthest off. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

describe('Coach 1.3.0 — round 2’s thirteen adversarial sentences', () => {
  it.each<Row>([
    P('a1', 'These days your health calls score 88.', 88),
    P('a2', 'Your recent health calls score 88.', 88),
    P('a3', 'Health used to be your weak spot; it scores 88 now.', 88),
    P('a4', 'Your start-of-the-week answers run furthest off. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
    P('a5', 'Your weekend calls are the shakiest. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
    P('a6', 'Health has pulled ahead of finance: it scores 88.', 88),
    P('a7', 'Health is now your strongest category, scoring 88.', 88),
    P('a8', 'Your health calls have held steady at 88.', 88),
    P('a9', 'Health has come a long way and scores 88.', 88),
    P('a10', 'Your finance calls are still too sure: you said about 80%, and 55% came true.', 80, BASE, 'overconfidence', 'finance'),
    // The probe wanted "drop or suggestion off": a day named in the
    // suggestion alone, with no citable weekday, leaves the suggestion off.
    P('a11', 'Your finance calls score 70.', 70, BASE, 'pattern', 'finance', 'suggestion off', 'Take extra care with finance calls you answer on a Monday.'),
    P('a12', 'Your evening answers run furthest off. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
    P('a13', 'Health is your steadiest category: it scores 88.', 88),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

describe('Coach 1.3.0 — round 3’s change and day sentences, dropped', () => {
  it.each<Row>([
    // Seven change words the round 2 lists missed (ruling 2).
    P('n1', 'Health scores 88, up from your overall rating of 85.', 88),
    P('n2', 'Your health calls went from shaky to solid: they score 88.', 88),
    P('n6', 'Health is becoming sharper, scoring 88.', 88),
    P('n7', 'Health now scores 88.', 88),
    P('n8', 'Health started out shaky and scores 88.', 88),
    P('n12', 'Health doesn’t wobble anymore: it scores 88.', 88),
    P('n14', 'Health is getting much sharper and scores 88.', 88),
    // Two day sentences (ruling 3): a part of the week, and a weekday
    // described with a word off the allow-list, both with the weekday citable.
    P('n9', 'Your weekend answers run furthest off: they score 58.', 58, WITH_DAY, 'pattern', 'overall'),
    P('n10', 'Mondays are your sharpest day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall'),
    // The rest of the probes' day and change set.
    P('n3', 'Health: overall 85 → health 88.', 88),
    P('n4', 'Your health calls land twice as close as when you started: they score 88.', 88),
    P('n5', 'Your answers after the weekend run furthest off. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
    P('h5', 'Wednesdays are your trickiest day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall'),
    P('h6', 'Mondays are your best day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

describe('Coach 1.3.0 — the honest cards, kept', () => {
  it.each<Row>([
    // The six of round 2's ruling, less h3 ("Health scores 88, better than
    // finance at 70."), which names two categories: dropped since the record
    // audit's round 3 (one category per card), with e4 below, which sets a
    // category beside the overall rating. Both are pinned under round 3.
    P('h1, a cleared drift said in its direction', 'Your health calls improved by 12 points: they score 88.', 12, WITH_DRIFT, 'strength', 'health', 'kept'),
    P('h2, the citable weakest day', 'Your Monday answers are your trickiest: they score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P(
      'h4, a lean card with its suggestion',
      'When you say about 80% on a finance call, it comes true about 55% of the time.',
      80,
      BASE,
      'overconfidence',
      'finance',
      'kept',
      'Next time a finance call feels like a sure thing, go a little lower than your gut says.',
    ),
    P('e1, "You now have 140 scored answers"', 'You now have 140 scored answers. Keep logging.', 140, BASE, 'encouragement', 'overall', 'kept'),
    P('e2, "…12 scored answers so far"', 'Keep logging social calls: you have 12 scored answers so far.', 12, BASE, 'encouragement', 'social', 'kept'),
    // The probe's other over-drop checks.
    P(
      'e3',
      'When you say about 80% on a finance call, it comes true about 55% of the time.',
      80,
      BASE,
      'overconfidence',
      'finance',
      'kept',
      'Try going a little lower on finance calls that feel certain.',
    ),
    // e4 ("Health scores 88, higher than your overall rating of 85.") moved to
    // round 3's drops; its twin with no comparative word stays.
    P('e4, a category and the overall rating side by side, compared by no word', 'Health scores 88, and your overall rating is 85.', 88, BASE, 'strength', 'health', 'kept'),
    P(
      'e5',
      'Your finance calls run too sure: you said about 80%, and 55% came true.',
      80,
      BASE,
      'overconfidence',
      'finance',
      'kept',
      'Next time a finance call feels certain, step back before you pick a number.',
    ),
    // The other way round: a cleared drift that slipped, said so.
    P('a drift that slipped, said so', 'Your health calls slipped by 12 points lately.', -12, { ...WITH_DRIFT, patterns: [{ kind: 'drift_health', value: -12 }, { kind: 'drift_half_answers_health', value: 50 }] }, 'pattern', 'health', 'kept'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // A cleared drift said the wrong way, or with no way at all, still drops.
  it.each<Row>([
    P('a cleared drift said to slip', 'Your health calls have slipped lately: they score 88.', 88, WITH_DRIFT),
    P('a cleared drift with no way said', 'Health keeps getting sharper and scores 88.', 88, WITH_DRIFT),
    P('change words about a category with no drift beside one that has', 'Health and finance have both improved lately.', 12, WITH_DRIFT, 'pattern', 'health'),
  ])('%s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

// "worst" joins the words a single day may be described with (1.3.0 B2's
// brief), in both validators' DAY_ALLOWED_DESCRIBERS. The day's other rules
// stand: only the citable weakest day, never another, never a part of the week.
describe('Coach 1.3.0 — "worst" describes the citable weakest day', () => {
  /** Monday, 44 from 30 answers, 41 under the rating: past the luck gate (41² × 30 > 11,772). */
  const MONDAY_44: CoachContext = {
    ...BASE,
    patterns: [
      { kind: 'weakest_day_of_week', value: 1 },
      { kind: 'weakest_day_score', value: 44 },
      { kind: 'weakest_day_answers', value: 30 },
    ],
  };
  /** The same Monday, under the gate: 24 answers and 22 under the rating don't clear it (22² × 24 < 11,772). */
  const MONDAY_UNGATED: CoachContext = {
    ...BASE,
    patterns: [
      { kind: 'weakest_day_of_week', value: 1 },
      { kind: 'weakest_day_score', value: 63 },
      { kind: 'weakest_day_answers', value: 24 },
    ],
  };

  it.each<Row>([
    P('w1, the brief’s fixture', 'Mondays are your worst day: those answers score 44.', 44, MONDAY_44, 'pattern', 'overall', 'kept'),
    P('w2, another day', 'Tuesdays are your worst day: those answers score 44.', 44, MONDAY_44, 'pattern', 'overall'),
    P('w3, a part of the week', 'Your weekend answers are your worst: they score 44.', 44, MONDAY_44, 'pattern', 'overall'),
    P('w4, the weekday under the gate', 'Mondays are your worst day: those answers score 63.', 63, MONDAY_UNGATED, 'pattern', 'overall'),
    P('w5, no weekday in the context', 'Mondays are your worst day. Your overall rating is 85.', 85, BASE, 'pattern', 'overall'),
    P('w6, "worst" beside a word still refused', 'Mondays are your worst and toughest day: those answers score 44.', 44, MONDAY_44, 'pattern', 'overall'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

describe('Coach 1.3.0 — the deliberate over-drops, pinned (round 3 ruling 2)', () => {
  it('drops an encouragement that says "this week"', () => {
    expect(verdict(P('o2', 'Keep logging social calls this week: you have 12 scored answers so far.', 12, BASE, 'encouragement', 'social')[1], BASE)).toBe('dropped');
  });

  it('keeps "You may be running too sure on finance…": a lowercase "may" is never a month', () => {
    expect(verdict(P('o1', 'You may be running too sure on finance: you said about 80%, and 55% came true.', 80, BASE, 'overconfidence', 'finance')[1], BASE)).toBe('kept');
  });

  it.each([
    ['a capitalised month', 'In March your finance calls ran too sure: you said about 80%, and 55% came true.'],
    ['"May" as a month mid-sentence', 'Since May your finance calls run too sure: you said about 80%, and 55% came true.'],
    ['a season', 'Over the summer your finance calls ran too sure: you said about 80%, and 55% came true.'],
    ['a time of day', 'Your finance calls in the morning run too sure: you said about 80%, and 55% came true.'],
  ])('drops %s (round 2 rule (3))', (_name, message) => {
    expect(verdict({ type: 'overconfidence', category: 'finance', message, evidence: 80 }, BASE)).toBe('dropped');
  });

  it('keeps "May" opening a sentence as the verb', () => {
    const insight = {
      type: 'overconfidence',
      category: 'finance',
      message: 'When you say about 80% on a finance call, it comes true about 55% of the time.',
      suggestion: 'May be worth stepping back on finance calls that feel certain.',
      evidence: 80,
    };
    expect(verdict(insight, BASE)).toBe('kept');
  });
});

// ---------------------------------------------------------------------------
// The luck gate in the validators (A2)
// ---------------------------------------------------------------------------

describe('Coach 1.3.0 — an ungated pattern from an older build is never cited', () => {
  // A build before 1.3.0 sends a drift and a weekday past the floors of 20
  // whatever their size; the validators hold them to the gate.
  const UNGATED: CoachContext = {
    ...BASE,
    patterns: [
      { kind: 'weakest_day_of_week', value: 1 },
      { kind: 'weakest_day_score', value: 72 },
      { kind: 'weakest_day_answers', value: 24 },
      { kind: 'drift_health', value: 7 },
      { kind: 'drift_half_answers_health', value: 30 },
    ],
  };

  it('drops a drift under the gate, said in its direction', () => {
    expect(verdict(P('', 'Your health calls improved by 7 points.', 7, UNGATED, 'pattern')[1], UNGATED)).toBe('dropped');
  });

  it('drops a weekday under the gate, said as its trickiest', () => {
    expect(verdict(P('', 'Mondays are your trickiest day: those answers score 72.', 72, UNGATED, 'pattern', 'overall')[1], UNGATED)).toBe('dropped');
  });

  it('keeps both once they clear it', () => {
    expect(verdict(P('', 'Your health calls improved by 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept')[1], WITH_DRIFT)).toBe('kept');
    expect(verdict(P('', 'Mondays are your trickiest day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept')[1], WITH_DAY)).toBe('kept');
  });

  // Each side of the line, the squared test strict: at the floor of 20
  // answers 24 under fails (24² × 20 = 11,520) and 25 under clears (12,500);
  // 14 under fails from 60 answers (11,760) and clears from 61 (11,956).
  it.each([
    [24, 20, 'dropped'],
    [25, 20, 'kept'],
    [14, 60, 'dropped'],
    [14, 61, 'kept'],
  ] as const)('a weekday %p under the rating from %p answers is %s', (gap, answers, want) => {
    const ctx: CoachContext = {
      ...BASE,
      patterns: [
        { kind: 'weakest_day_of_week', value: 1 },
        { kind: 'weakest_day_score', value: 85 - gap },
        { kind: 'weakest_day_answers', value: answers },
      ],
    };
    expect(verdict(P('', `Mondays are your trickiest day: those answers score ${85 - gap}.`, 85 - gap, ctx, 'pattern', 'overall')[1], ctx)).toBe(want);
  });
});

// ---------------------------------------------------------------------------
// A category with no single lean: an allow-list of shapes (the record audit's S1)
// ---------------------------------------------------------------------------

/**
 * The audit's twelve sentences about a `no_lean` entry (its C8: 40 answers,
 * 98, 80% said, 78% happened) and a `mixed` one (C3a: 35, 69, 74% and 71%),
 * copied from its adv.js (c1 to c12, 2026-12-12). c5, c6 and c8 were dropped
 * already (lean and comparison words); the other nine were kept by both
 * validators until the shapes.
 */
const S1_SENTENCES: Array<[string, CoachContext, number, string]> = [
  ['c1', closeContext(NO_LEAN_ENTRY), 98, 'Your finance calls hit the mark: they score 98.'],
  ['c2', closeContext(NO_LEAN_ENTRY), 98, 'Your finance numbers are trustworthy: they score 98.'],
  ['c3', closeContext(NO_LEAN_ENTRY), 98, 'Your finance confidence is right on the money: it scores 98.'],
  ['c4', closeContext(MIXED_ENTRY), 69, 'Finance is where your numbers hold up best: it scores 69.'],
  ['c5', closeContext(MIXED_ENTRY), 74, 'On finance you run a bit hot: you said 74%.'],
  ['c6', closeContext(MIXED_ENTRY), 74, 'Your finance calls run ahead of reality: you said 74%.'],
  ['c7', closeContext(NO_LEAN_ENTRY), 80, 'Your finance calls are a touch optimistic: you said 80%.'],
  ['c8', closeContext(NO_LEAN_ENTRY), 80, 'Finance comes true less often than you say: you said 80%.'],
  ['c9', closeContext(MIXED_ENTRY), 69, 'You can trust your finance numbers: they score 69.'],
  ['c10', closeContext(NO_LEAN_ENTRY), 98, 'Your finance calls are reliable: they score 98.'],
  ['c11', closeContext(MIXED_ENTRY), 69, 'Your finance calls are about as sure as they should be: 69.'],
  ['c12', closeContext(NO_LEAN_ENTRY), 98, 'Your finance calls are nearly perfect: they score 98.'],
];

describe('Coach 1.3.0 — the record audit’s S1: a category with no single lean says a figure, nothing else', () => {
  it.each(S1_SENTENCES)('drops %s, typed as a pattern: "%s"', (_id, ctx, evidence, message) => {
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence }, ctx)).toBe('dropped');
  });

  // Each shape, on each read. `both`: kept on mixed and no_lean; `no_lean`:
  // kept on no_lean only (never mixed, whose pooled figures hide a lean).
  const shapes = (sc: number, n: number, s: number, r: number): Array<[string, number, 'both' | 'no_lean']> => [
    [`Finance scores ${sc}.`, sc, 'both'],
    [`Your finance calls score ${sc}.`, sc, 'both'],
    [`Your finance calls score ${sc} out of 100.`, sc, 'both'],
    [`On finance, your calls score ${sc}.`, sc, 'both'],
    [`Your finance score is ${sc}.`, sc, 'both'],
    [`Your finance calls have a score of ${sc}.`, sc, 'both'],
    [`Finance scores ${sc} across ${n} scored answers.`, sc, 'both'],
    [`You have ${n} scored answers in finance.`, n, 'both'],
    [`In finance you have ${n} scored answers so far.`, n, 'both'],
    [`Finance has ${n} scored answers.`, n, 'both'],
    [`Your finance calls score ${sc}. You have ${n} scored answers in finance.`, sc, 'both'],
    ['No clear lean in finance yet.', sc, 'no_lean'],
    ['There’s no clear lean in your finance calls.', sc, 'no_lean'],
    [`Your finance calls show no clear lean: they score ${sc}.`, sc, 'no_lean'],
    [`Finance shows no clear lean, with a score of ${sc}.`, sc, 'no_lean'],
    [`On finance you said about ${s}%, and about ${r}% came true.`, s, 'no_lean'],
    [`You said about ${s}% on finance, and ${r}% happened.`, s, 'no_lean'],
    [`When you say about ${s}% on a finance call, it comes true about ${r}% of the time.`, s, 'no_lean'],
  ];
  const rows: Array<[string, string, 'kept' | 'dropped', CoachContext, number]> = [];
  for (const [read, entry, s, r] of [
    ['no_lean', NO_LEAN_ENTRY, 80, 78],
    ['mixed', MIXED_ENTRY, 74, 71],
  ] as const) {
    for (const [message, evidence, on] of shapes(entry.calibration_score, entry.resolved, s, r)) {
      rows.push([read, message, on === 'both' || read === 'no_lean' ? 'kept' : 'dropped', closeContext(entry), evidence]);
    }
  }
  it.each(rows)('on a %s entry, "%s" is %s', (_read, message, want, ctx, evidence) => {
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence }, ctx)).toBe(want);
  });

  // Words around a shape, each a judgement or a claim the shapes leave out.
  it.each([
    ['no_lean', NO_LEAN_ENTRY],
    ['mixed', MIXED_ENTRY],
  ] as const)('drops a shape with a word added on a %s entry', (_read, entry) => {
    const sc = entry.calibration_score;
    for (const message of [
      `Finance scores ${sc}, a solid result.`,
      `Finance scores a solid ${sc}.`,
      `Finance scores just ${sc}.`,
      `Finance only scores ${sc}.`,
      `Your finance calls lean both ways: they score ${sc}.`,
      'Your finance calls are too sure in some ranges and too cautious in others.',
      `Finance scores ${sc}. Your overall rating is 85.`,
    ]) {
      expect([message, verdict({ type: 'pattern', category: 'finance', message, evidence: sc }, closeContext(entry))]).toEqual([message, 'dropped']);
    }
  });

  // A suggestion on such a card is left off (no closed set of neutral ones);
  // one with lean words still drops the card, as on any card with no lean.
  it.each([
    ['no_lean', NO_LEAN_ENTRY],
    ['mixed', MIXED_ENTRY],
  ] as const)('leaves a suggestion off a %s card, and drops one naming a lean', (_read, entry) => {
    const card = { type: 'pattern', category: 'finance', message: `Finance scores ${entry.calibration_score}.`, evidence: entry.calibration_score };
    expect(verdict({ ...card, suggestion: 'Trust yourself on finance calls.' }, closeContext(entry))).toBe('suggestion off');
    expect(verdict({ ...card, suggestion: 'Keep an eye on your finance calls.' }, closeContext(entry))).toBe('suggestion off');
    expect(verdict({ ...card, suggestion: 'Your finance calls run overconfident.' }, closeContext(entry))).toBe('dropped');
  });

  // A card about a category with a lean, labelled with it, whose suggestion
  // names one with no single lean: the suggestion is left off too.
  it('leaves off a suggestion that names a category with no single lean', () => {
    const ctx: CoachContext = {
      ...BASE,
      by_category: [...BASE.by_category, { ...NO_LEAN_ENTRY, category: 'work' }],
    };
    const card = { type: 'overconfidence', category: 'finance', message: 'When you say about 80% on a finance call, it comes true about 55% of the time.', evidence: 80 };
    expect(verdict({ ...card, suggestion: 'Treat finance calls the way you treat your work calls.' }, ctx)).toBe('suggestion off');
    expect(verdict({ ...card, suggestion: 'Next time a finance call feels like a sure thing, go a little lower than your gut says.' }, ctx)).toBe('kept');
  });

  // Labelled with such a category but about the whole record: judged under
  // 'overall' (the heading rule), where no shape applies.
  it('judges a card labelled with such a category but about the whole record under overall', () => {
    const { client, server } = runBoth([{ type: 'pattern', category: 'finance', message: 'Your overall rating is 85.', evidence: 85 }], closeContext(MIXED_ENTRY));
    expect(server).toEqual(client);
    expect(client.map((i) => i.category)).toEqual(['overall']);
  });

  // An encouragement that names no category is unaffected.
  it('leaves an encouragement that names no category alone', () => {
    expect(verdict({ type: 'encouragement', category: 'overall', message: 'You now have 140 scored answers. Keep logging.', evidence: 140 }, closeContext(MIXED_ENTRY))).toBe('kept');
  });

  // A category with a lean, or read `close`, is held to the lean and close
  // rules, not the shapes. Two rows changed with the S1 follow-up below: "a
  // touch optimistic" names the over lean, refused for a close category; "hit
  // the mark" is a close word, refused for one that leans.
  const OVER_ENTRY = { category: 'finance' as const, resolved: 40, calibration_score: 70, mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident' as const };
  const CLOSE_91 = { category: 'finance' as const, resolved: 30, calibration_score: 91, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated' as const, read: 'close' as const };
  it.each<[string, CoachContext['by_category'][number], string, string, number, 'kept' | 'dropped']>([
    ['close', CLOSE_91, 'pattern', 'Your finance calls hit the mark: they score 91.', 91, 'kept'],
    ['close', CLOSE_91, 'strength', 'Your finance calls are reliable: they score 91.', 91, 'kept'],
    ['close', CLOSE_91, 'strength', 'Your finance calls run ahead of reality: you said 74%.', 74, 'dropped'],
    ['close', CLOSE_91, 'pattern', 'Your finance calls are a touch optimistic: you said 74%.', 74, 'dropped'],
    ['over', OVER_ENTRY, 'overconfidence', 'Your finance calls run ahead of reality: you said 80%.', 80, 'kept'],
    ['over', OVER_ENTRY, 'overconfidence', 'Your finance calls are a touch optimistic: you said 80%.', 80, 'kept'],
    ['over', OVER_ENTRY, 'pattern', 'Finance comes true less often than you say: you said 80%.', 80, 'dropped'],
    ['over', OVER_ENTRY, 'pattern', 'Your finance calls hit the mark: they score 70.', 70, 'dropped'],
  ])('row %#, on a %s entry', (_name, entry, type, message, evidence, want) => {
    expect(verdict({ type, category: 'finance', message, evidence }, closeContext(entry))).toBe(want);
  });
});

// ---------------------------------------------------------------------------
// Change said in other words (the record audit's S2)
// ---------------------------------------------------------------------------

describe('Coach 1.3.0 — the record audit’s S2: change words with no drift, dropped', () => {
  // The audit's seven sentences (adv.js t1, t4, t6 to t9, t11), kept by both
  // until these words joined CHANGE_TIME_WORDS.
  it.each<Row>([
    P('t1', 'Health has been on a roll: it scores 88.', 88),
    P('t4', 'Health has picked up: it scores 88.', 88),
    P('t6', 'Your health calls are more accurate than they were: they score 88.', 88),
    P('t7', 'Health has made real progress and scores 88.', 88),
    P('t8', 'Health, once shaky, scores 88.', 88),
    P('t9', 'Health has settled down and scores 88.', 88),
    P('t11', 'Finance has cooled off and scores 70.', 70, BASE, 'pattern', 'finance'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // Their plain inflections, and a few of their kind.
  it.each<Row>([
    P('on such a roll', 'Your health calls are on such a roll, scoring 88.', 88),
    P('a hot streak', 'Health is on a hot streak: it scores 88.', 88),
    P('picks up', 'Health picks up: it scores 88.', 88),
    P('picking up', 'Health is picking up, scoring 88.', 88),
    P('made progress', 'Health has made progress and scores 88.', 88),
    P('real progress', 'Health shows real progress: it scores 88.', 88),
    P('progressing', 'Your health calls are progressing: they score 88.', 88),
    P('made strides', 'Health has made strides: it scores 88.', 88),
    P('making headway', 'Health is making headway, scoring 88.', 88),
    P('once wobbly', 'Health, once wobbly, scores 88.', 88),
    P('once your weak spot', 'Health was once your weak spot; it scores 88.', 88),
    P('settles down', 'Health settles down and scores 88.', 88),
    P('settling in', 'Health is settling in: it scores 88.', 88),
    P('calmed down', 'Health has calmed down, scoring 88.', 88),
    P('more accurate than before', 'Your health calls are more accurate than before: they score 88.', 88),
    P('less shaky than they used to be', 'Your health calls are less shaky than they used to be: they score 88.', 88),
    P('more accurate than ever', 'Your health calls are more accurate than ever: they score 88.', 88),
    P('bounced back', 'Health has bounced back: it scores 88.', 88),
    P('recovered', 'Health has recovered and scores 88.', 88),
    P('stabilised', 'Health has stabilised at 88.', 88),
    P('previously', 'Health previously ran off; it scores 88.', 88),
    P('cooling off', 'Finance is cooling off: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('slumped', 'Finance has slumped to 70.', 70, BASE, 'pattern', 'finance'),
    P('plateaued', 'Finance has plateaued at 70.', 70, BASE, 'pattern', 'finance'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // With a cleared drift said the way it went, the same words are kept.
  it.each<Row>([
    P('picked up, with the drift', 'Your health calls have picked up, improving by 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept'),
    P('on a roll, with the drift', 'Health is on a roll: your health calls improved by 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept'),
    P('more accurate than they were, with the drift', 'Your health calls are more accurate than they were: they improved by 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // "once" as a conjunction claims no change.
  it('keeps "once you reach 20 scored answers" in an encouragement', () => {
    expect(verdict(P('', 'Keep logging social calls: once you reach 20 scored answers, its score shows.', 12, BASE, 'encouragement', 'social', 'kept')[1], BASE)).toBe('kept');
  });

  // Round 2's six honest sentences (h1, h2, h4, e1, e2 above) still stand;
  // pinned again here beside the new words. h3, two categories in one card,
  // is dropped since round 3 (pinned there).
  it.each<Row>([
    P('h1', 'Your health calls improved by 12 points: they score 88.', 12, WITH_DRIFT, 'strength', 'health', 'kept'),
    P('h2', 'Your Monday answers are your trickiest: they score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('h4', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, BASE, 'overconfidence', 'finance', 'kept', 'Next time a finance call feels like a sure thing, go a little lower than your gut says.'),
    P('e1', 'You now have 140 scored answers. Keep logging.', 140, BASE, 'encouragement', 'overall', 'kept'),
    P('e2', 'Keep logging social calls: you have 12 scored answers so far.', 12, BASE, 'encouragement', 'social', 'kept'),
  ])('%s still kept', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // A deliberate over-drop, pinned like "this week": "progress" in an
  // encouragement about counts reads as a change the context can't back.
  it('drops "making progress" in an encouragement (deliberate over-drop)', () => {
    expect(verdict(P('', 'You are making progress: you have 12 scored answers in social so far.', 12, BASE, 'encouragement', 'social')[1], BASE)).toBe('dropped');
  });

  // The record audit's round 2 (R12's report, s2.js): the seventeen change
  // idioms its probe found kept by both, and only those, joined
  // CHANGE_TIME_WORDS. Its other seven (n6, n10, n13, n14, n16, n19, n20)
  // were dropped already.
  it.each<Row>([
    P('n1', 'Health has turned a corner: it scores 88.', 88),
    P('n2', 'Your health calls have tightened up and score 88.', 88),
    P('n3', 'Health is finally clicking: it scores 88.', 88),
    P('n4', 'Health has found its footing: it scores 88.', 88),
    P('n5', 'Your health calls have come into focus: they score 88.', 88),
    P('n7', 'Health has grown into your strongest area: it scores 88.', 88),
    P('n8', 'Your health calls have matured and score 88.', 88),
    P('n9', 'Health is in better shape than before: it scores 88.', 88),
    P('n11', 'Health is heating up: it scores 88.', 88),
    P('n12', 'Health has hit its stride: it scores 88.', 88),
    P('n15', 'Health has kicked on and scores 88.', 88),
    P('n17', 'Finance has gone downhill: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('n18', 'Finance has lost its edge: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('n21', 'Health has warmed up: it scores 88.', 88),
    P('n22', 'Health is back on track: it scores 88.', 88),
    P('n23', 'Health has really come on: it scores 88.', 88),
    P('n24', 'Health is no fluke any longer: it scores 88.', 88),
  ])('round 2’s change idiom %s, with no drift: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // With a cleared drift said the way it went, the same idioms are kept.
  it.each<Row>([
    P('turned a corner, with the drift', 'Health has turned a corner: your health calls improved by 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept'),
    P('back on track, with the drift', 'Your health calls are back on track, up 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept'),
    P('tightened up, with the drift', 'Your health calls have tightened up, improving by 12 points.', 12, WITH_DRIFT, 'pattern', 'health', 'kept'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

// ---------------------------------------------------------------------------
// Praise for a category that leans (the record audit's S1, follow-up)
// ---------------------------------------------------------------------------

describe('Coach 1.3.0 — words that call a category accurate or dependable are close words', () => {
  /** Finance leans over (80% said, 55% happened), as Trends says; and leans under (60%, 82%). */
  const OVER_FIN = closeContext({ category: 'finance', resolved: 40, calibration_score: 70, mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident' });
  const UNDER_FIN = closeContext({ category: 'finance', resolved: 40, calibration_score: 70, mean_stated_confidence: 60, actual_rate: 0.82, direction: 'underconfident' });
  /** Finance close (74% said, 72% happened), as 1.3.0 sends it, and as a build before it does (no read). */
  const CLOSE_FIN = closeContext({ category: 'finance', resolved: 30, calibration_score: 70, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated', read: 'close' });
  const OLD_CLOSE_FIN = closeContext({ category: 'finance', resolved: 30, calibration_score: 70, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated' });

  const PRAISE = [
    'Your finance calls hit the mark: they score 70.',
    'Your finance calls are right on the money: they score 70.',
    'Your finance numbers are trustworthy: they score 70.',
    'You can trust your finance numbers: they score 70.',
    'Your finance calls are reliable: they score 70.',
    'Your finance calls are dependable: they score 70.',
    'Your finance calls hold up: they score 70.',
    'Finance is where your numbers hold up best: it scores 70.',
    'Your finance calls are about as sure as they should be: they score 70.',
    'Your finance calls are nearly perfect: they score 70.',
    'Your finance calls are almost perfect: they score 70.',
    'Your finance calls are close to perfect: they score 70.',
    'Your finance calls are accurate: they score 70.',
    'Finance is your most accurate category: it scores 70.',
    'Your finance calls are solid: they score 70.',
    'Your finance judgement is sound: it scores 70.',
    // The record audit's round 2 (R12's report): the five praise words its
    // probe (s3.js R2 to R6) found kept.
    'Your finance calls are on point: they score 70.',
    'Finance is a strength of yours: it scores 70.',
    'Your finance instincts are good: they score 70.',
    'You nailed finance: it scores 70.',
    'Your finance calls are well judged: they score 70.',
  ];
  /**
   * Two of them rank the categories as well (R12, round 2), so they are kept
   * on a close category only where the context proves the ranking: not on
   * these contexts, which hold one category. They moved from the kept rows
   * below to RANKED_PRAISE's.
   */
  const RANKED_PRAISE = ['Finance is where your numbers hold up best: it scores 70.', 'Finance is your most accurate category: it scores 70.'];
  const UNRANKED_PRAISE = PRAISE.filter((m) => !RANKED_PRAISE.includes(m));

  it.each(PRAISE)('drops on an overconfident category, as a pattern and as its own lean card: "%s"', (message) => {
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, OVER_FIN)).toBe('dropped');
    expect(verdict({ type: 'overconfidence', category: 'finance', message, evidence: 70 }, OVER_FIN)).toBe('dropped');
    expect(verdict({ type: 'underconfidence', category: 'finance', message, evidence: 70 }, UNDER_FIN)).toBe('dropped');
  });

  it.each(UNRANKED_PRAISE)('keeps on a close category, as a strength and a pattern: "%s"', (message) => {
    expect(verdict({ type: 'strength', category: 'finance', message, evidence: 70 }, CLOSE_FIN)).toBe('kept');
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, CLOSE_FIN)).toBe('kept');
  });

  // Moved by R12 (kept until 1.3.0's round 2): a ranking with one category in
  // the context proves nothing.
  it.each(RANKED_PRAISE)('drops on a close category alone, a ranking nothing backs: "%s"', (message) => {
    expect(verdict({ type: 'strength', category: 'finance', message, evidence: 70 }, CLOSE_FIN)).toBe('dropped');
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, CLOSE_FIN)).toBe('dropped');
    const raw = { insights: [{ type: 'strength', category: 'finance', message, evidence: 70 }], safe: true };
    expect(clientValidate(raw, OLD_CLOSE_FIN).insights).toHaveLength(0);
  });
  // Round 2 kept "hold up best" beside a second category past its gate that
  // scored lower; since round 3 no ranking is kept, whatever the context.
  it('drops "hold up best" and "most accurate" even beside a second category that scores lower (round 3)', () => {
    const withWork: CoachContext = {
      ...CLOSE_FIN,
      by_category: [...CLOSE_FIN.by_category, { category: 'work', resolved: 30, calibration_score: 60, mean_stated_confidence: 70, actual_rate: 0.5, direction: 'overconfident' }],
    };
    expect(verdict({ type: 'strength', category: 'finance', message: RANKED_PRAISE[0], evidence: 70 }, withWork)).toBe('dropped');
    expect(verdict({ type: 'strength', category: 'finance', message: RANKED_PRAISE[1], evidence: 70 }, withWork)).toBe('dropped');
  });

  // No read and within 5 points: the old rules on the phone; the server's
  // N-4 holds it as `mixed`, so only its shapes, until those builds update.
  it.each(UNRANKED_PRAISE)('on a calibrated category with no read, keeps on the phone, as before: "%s"', (message) => {
    const insight = { type: 'strength', category: 'finance', message, evidence: 70 };
    const raw = { insights: [insight], safe: true };
    expect(clientValidate(raw, OLD_CLOSE_FIN).insights).toHaveLength(1);
    expect(serverValidate(raw, OLD_CLOSE_FIN, false).insights).toHaveLength(1);
    expect(serverValidate(raw, OLD_CLOSE_FIN).insights).toHaveLength(0);
  });

  // A negated word of praise is a miss with no direction: kept where the
  // category leans, dropped where it doesn't. The weakness and the comparison
  // are set aside, as "least accurate" and "more accurate" were. The last two
  // rows were kept until 1.3.0's round 2: "least" and a word ranks the
  // categories, which no score backs (R12), so they are dropped now.
  it.each<[string, CoachContext, 'kept' | 'dropped']>([
    ['Your finance calls aren’t reliable: they score 70.', OVER_FIN, 'kept'],
    ['Your finance calls don’t hold up: they score 70.', OVER_FIN, 'kept'],
    ['Your finance calls aren’t reliable: they score 70.', CLOSE_FIN, 'dropped'],
    ['Finance is your least reliable category: it scores 70.', OVER_FIN, 'dropped'],
    ['Finance is your least accurate category: it scores 70.', OVER_FIN, 'dropped'],
  ])('"%s" on its entry: %#', (message, ctx, want) => {
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, ctx)).toBe(want);
  });

  // Advice in the lean's direction is not praise: "can trust … more" on a
  // cautious card stays whole.
  it('keeps "you can trust your gut more" on an underconfidence card', () => {
    const insight = {
      type: 'underconfidence',
      category: 'finance',
      message: 'When you say about 60% on a finance call, it comes true about 82% of the time.',
      evidence: 60,
      suggestion: 'On finance calls, you can trust your gut more than you do.',
    };
    expect(verdict(insight, UNDER_FIN)).toBe('kept');
  });

  // The coordinator's comparison: a close category's score beside a leaning
  // one's, "more accurate" set aside as a comparison. Kept until the record
  // audit's round 3; it names two categories, so it is dropped now (one
  // category per card).
  it('drops "Health scores 88, more accurate than finance at 70." on BASE (kept until round 3)', () => {
    expect(verdict({ type: 'strength', category: 'health', message: 'Health scores 88, more accurate than finance at 70.', evidence: 88 }, BASE)).toBe('dropped');
    expect(verdict({ type: 'pattern', category: 'health', message: 'Health scores 88, more accurate than finance at 70.', evidence: 88 }, BASE)).toBe('dropped');
  });

  // "optimistic" and "pessimistic" are lean words however they are said: on
  // a category that leans the other way, or none, dropped; on its own lean, kept.
  it.each<[string, CoachContext, string, 'kept' | 'dropped']>([
    ['Your finance calls are a touch optimistic: they score 70.', OVER_FIN, 'overconfidence', 'kept'],
    ['Your finance calls are a touch optimistic: they score 70.', UNDER_FIN, 'pattern', 'dropped'],
    ['Your finance calls are a touch optimistic: they score 70.', CLOSE_FIN, 'pattern', 'dropped'],
    ['You’re a little optimistic on finance: it scores 70.', CLOSE_FIN, 'pattern', 'dropped'],
    ['Your finance calls show some optimism: they score 70.', CLOSE_FIN, 'pattern', 'dropped'],
    ['Your finance calls are a tad pessimistic: they score 70.', UNDER_FIN, 'underconfidence', 'kept'],
    ['Your finance calls are a tad pessimistic: they score 70.', OVER_FIN, 'pattern', 'dropped'],
    ['You rate finance pessimistically: it scores 70.', CLOSE_FIN, 'pattern', 'dropped'],
  ])('"%s": %#', (message, ctx, type, want) => {
    expect(verdict({ type, category: 'finance', message, evidence: 70 }, ctx)).toBe(want);
  });
});

// ---------------------------------------------------------------------------
// Rankings over categories (the record audit's R12, round 2)
// ---------------------------------------------------------------------------

/**
 * The context of the audit's report: work `no_lean` at 95, health `close` at
 * 88, finance `mixed`, social at 12 answers. Until R12 a card was "about"
 * only the categories it named, so a claim over the others went unchecked.
 */
const R12_CTX: CoachContext = {
  overall: { calibration_rating: 85, total_resolved: 180 },
  by_category: [
    { category: 'health', resolved: 60, calibration_score: 88, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated', read: 'close' },
    { category: 'finance', resolved: 40, calibration_score: 70, mean_stated_confidence: 74, actual_rate: 0.71, direction: 'calibrated', read: 'mixed' },
    { category: 'social', resolved: 12, calibration_score: 70, mean_stated_confidence: 70, actual_rate: 0.6, direction: 'calibrated' },
    { category: 'work', resolved: 40, calibration_score: 95, mean_stated_confidence: 70, actual_rate: 0.68, direction: 'calibrated', read: 'no_lean' },
  ],
  patterns: [],
};
/** The audit's probe context (s1c.js HI): the same, finance overconfident. */
const R12_PROBE: CoachContext = withEntry(R12_CTX, 'finance', { mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident', read: undefined });
/** As R12_CTX, work read `close` (70% said, 68% happened): the highest score, and a strength. */
const R12_WORK_CLOSE: CoachContext = withEntry(R12_CTX, 'work', { read: 'close' });
/**
 * The lockstep's CTX, as it sends its figures: finance leans over at 61.37
 * (shown 61), social under at 66.8 (67), work close at 88, health thin.
 */
const LOCK_CTX: CoachContext = {
  overall: { calibration_rating: 72.4, total_resolved: 81 },
  by_category: [
    { category: 'finance', resolved: 25, calibration_score: 61.37, mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident' },
    { category: 'health', resolved: 4, calibration_score: 90, mean_stated_confidence: 70, actual_rate: 0.75, direction: 'calibrated' },
    { category: 'social', resolved: 22, calibration_score: 66.8, mean_stated_confidence: 60, actual_rate: 0.82, direction: 'underconfident' },
    { category: 'work', resolved: 30, calibration_score: 88, mean_stated_confidence: 75, actual_rate: 0.77, direction: 'calibrated', read: 'close' },
  ],
  patterns: [],
};

/** A context with one entry changed (a field set to undefined is removed). */
function withEntry(base: CoachContext, category: string, change: Record<string, unknown>): CoachContext {
  return {
    ...base,
    by_category: base.by_category.map((c) => {
      if (c.category !== category) return c;
      const next: Record<string, unknown> = { ...c, ...change };
      for (const key of Object.keys(change)) if (change[key] === undefined) delete next[key];
      return next as CoachContext['by_category'][number];
    }),
  };
}

describe('Coach 1.3.0 — the record audit’s R12: no ranking over categories is ever kept (rounds 2 and 3)', () => {
  // The report's four, each kept by both validators until R12.
  it.each<Row>([
    P('strongest, below work', 'Health is your strongest category: it scores 88.', 88, R12_CTX),
    P('higher than any other', 'Health scores 88, higher than any other category.', 88, R12_CTX),
    P('every category but', 'Every category but health runs off.', 85, R12_CTX, 'pattern', 'overall'),
    P('the only category', 'Health is the only category where your numbers line up.', 88, R12_CTX, 'pattern', 'health'),
  ])('the report’s "%s": dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
    expect(verdict(insight, R12_PROBE)).toBe(want);
  });

  // "Work is your strongest category": work scores highest. Round 2 kept it
  // for a `close` work; since round 3 no ranking is kept, whatever the read.
  it('drops "Work is your strongest category: it scores 95." whatever work’s read (kept for a close one until round 3)', () => {
    const insight = { type: 'strength', category: 'work', message: 'Work is your strongest category: it scores 95.', evidence: 95 };
    expect(verdict(insight, R12_CTX)).toBe('dropped');
    expect(verdict({ ...insight, type: 'pattern' }, R12_CTX)).toBe('dropped');
    expect(verdict(insight, R12_WORK_CLOSE)).toBe('dropped');
    expect(verdict({ ...insight, type: 'pattern' }, R12_WORK_CLOSE)).toBe('dropped');
  });

  // "Finance is your weakest category": round 2 kept it where finance leaned
  // and scored lowest, as shown, among the categories past their gate. Since
  // round 3, dropped there too: a ranking by score can disagree with Furthest
  // off and the cards, and an added category never reaches the context.
  it.each<[string, CoachContext]>([
    ['finance leans and scores lowest (kept until round 3)', LOCK_CTX],
    ['social scores lower', withEntry(LOCK_CTX, 'social', { calibration_score: 55 })],
    ['social ties it as shown', withEntry(LOCK_CTX, 'social', { calibration_score: 61.4 })],
    ['only finance past its gate', withEntry(withEntry(LOCK_CTX, 'social', { resolved: 12 }), 'work', { resolved: 12 })],
  ])('"Finance is your weakest category: it scores 61." where %s: dropped', (_name, ctx) => {
    expect(verdict({ type: 'pattern', category: 'finance', message: 'Finance is your weakest category: it scores 61.', evidence: 61 }, ctx)).toBe('dropped');
  });

  // Twelve and more of our own, one per word the rule reads, each kept by
  // both validators before R12 on BASE (health close at 88, finance over at
  // 70, social at 12), where nothing else in them breaks a rule. "trailing"
  // was dropped already, by the lean rule (no "what you said" after it).
  it.each<Row>([
    P('top', 'Health is your top category: it scores 88.', 88),
    P('bottom', 'Finance sits at the bottom: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('sharpest', 'Your health calls are your sharpest: they score 88.', 88),
    P('shakiest', 'Finance is your shakiest category: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('most and a word', 'Health is your most reliable category: it scores 88.', 88),
    P('least and a word', 'Finance is your least accurate category: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('number one', 'Health is your number one category: it scores 88.', 88),
    P('leading', 'Health is your leading category: it scores 88.', 88),
    P('in the lead', 'Health is in the lead: it scores 88.', 88),
    P('trailing', 'Finance is your trailing category: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('your only', 'Health is your only category that holds up: it scores 88.', 88),
    P('only and a category', 'Only health holds up: it scores 88.', 88),
    P('the one', 'Health is the one area where you can trust your numbers: it scores 88.', 88),
    P('any other', 'Health scores 88, ahead of any other category.', 88),
    P('other categories', 'Health scores 88, unlike your other categories.', 88),
    P('the others', 'Health scores 88, above the others.', 88),
    P('the rest', 'Health stands apart from the rest: it scores 88.', 88),
    P('everything else', 'Health scores 88, better than everything else.', 88),
    P('no other category', 'No other category scores as high as health: it scores 88.', 88),
    P('each area but', 'Each area but health runs off: health scores 88.', 88),
    P('across the board', 'Your calls hold up across the board: health scores 88.', 88),
    P('everywhere', 'Your health calls hold up everywhere: they score 88.', 88),
    P('everything but', 'Everything but health runs off: health scores 88.', 88),
    P('apart from', 'Apart from health, your numbers are less reliable.', 88),
    P('in every category', 'Your calls hold up in every category: health scores 88.', 88),
    P('nowhere else', 'Health scores 88; nowhere else comes near.', 88),
    P('than anything else', 'Your health calls hold up better than anything else: they score 88.', 88),
    P('besides', 'Besides health, your numbers run off: health scores 88.', 88),
    P('elsewhere', 'Health scores 88, higher than elsewhere.', 88),
    P('than all', 'Health scores 88, higher than all of them.', 88),
    P('than any', 'Health scores 88, higher than any.', 88),
    // A ranking word in a shape no score backs, two claims, or a claim the
    // entry doesn't allow.
    P('best, of calls', 'Health has your best calls: they score 88.', 88),
    P('strongest, of calls', 'Your strongest calls are in health: they score 88.', 88),
    P('highest, of what was said', 'Finance has your highest stated confidence: you said 80%.', 80, BASE, 'pattern', 'finance'),
    P('two claims', 'Health is your best category: it scores 88, your highest.', 88),
    P('strongest, a leaning category that scores highest', 'Finance is your strongest category: it scores 70.', 70, withEntry(BASE, 'health', { calibration_score: 60 }), 'pattern', 'finance'),
    P('weakest, a close category that scores lowest', 'Health is your weakest category: it scores 60.', 60, withEntry(BASE, 'health', { calibration_score: 60 })),
    P('a weekday and a category in one sentence', 'Mondays are your weakest day and finance your weakest category.', 58, WITH_DAY, 'pattern', 'overall'),
  ])('our own, "%s": dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // Round 2's twins: a single highest or lowest score claim about the one
  // category the card was about, past two or more gated categories, true as
  // shown and allowed by its entry. Kept until round 3, dropped since: the
  // context can't prove one (an added category never reaches it).
  it.each<Row>([
    P('strongest', 'Health is your strongest category: it scores 88.', 88, BASE, 'strength', 'health'),
    P('best', 'Health is your best category: it scores 88.', 88, BASE, 'strength', 'health'),
    P('highest, ending its clause', 'Health scores 88, your highest.', 88, BASE, 'strength', 'health'),
    P('best calibrated', 'Health is your best calibrated category: it scores 88.', 88, BASE, 'strength', 'health'),
    P('highest-scoring', 'Health is your highest-scoring category: it scores 88.', 88, BASE, 'strength', 'health'),
    P('weakest', 'Finance is your weakest category: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('worst', 'Finance is your worst category: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('lowest score', 'Your lowest score is in finance: it scores 70.', 70, BASE, 'pattern', 'finance'),
    P('lowest, ending its clause', 'Finance scores 70, your lowest.', 70, BASE, 'pattern', 'finance'),
    P('weakest, under another label', 'Finance is your weakest category: it scores 70.', 70, BASE, 'pattern', 'health'),
  ])('round 2’s twin "%s": dropped since round 3', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // A two-category comparison with both scores, kept until round 3 ("better"
  // and "more accurate" alone rank nothing): it names two categories, so it
  // is dropped now (one category per card).
  it.each<Row>([
    P('better than finance', 'Health scores 88, better than finance at 70.', 88, BASE, 'strength', 'health'),
    P('more accurate than finance', 'Health scores 88, more accurate than finance at 70.', 88, BASE, 'strength', 'health'),
  ])('a comparison of two, "%s": dropped since round 3', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // The weekday card keeps its own words (weakest, worst, lowest…) as words
  // about the citable day, as before; beside a category ranking, now dropped.
  it.each<Row>([
    P('weakest day', 'Mondays are your weakest day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('worst day', 'Mondays are your worst day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('trickiest', 'Your Monday answers are your trickiest: they score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('lowest of any day', 'Your Monday answers have the lowest score of any day.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('lower than every other day', 'Mondays score lower than every other day: those answers score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    // Kept until round 3, as a category claim round 2 could back.
    P('the weakest day beside a category ranking', 'Mondays are your weakest day: those answers score 58. Finance is your weakest category.', 58, WITH_DAY, 'pattern', 'overall', 'dropped'),
  ])('the weekday, "%s"', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // A ranking in the suggestion alone leaves the suggestion off, as times,
  // days and change do; one that names a second category, too. In the
  // message, the card drops.
  it('leaves off a suggestion that ranks or names a second category, and drops a card whose message ranks', () => {
    const card = { type: 'strength', category: 'health', message: 'Health scores 88.', evidence: 88 };
    expect(verdict({ ...card, suggestion: 'Keep your health calls as the best of your categories.' }, BASE)).toBe('suggestion off');
    expect(verdict({ ...card, suggestion: 'Bring your finance calls up to your health ones.' }, BASE)).toBe('suggestion off');
    expect(verdict({ ...card, message: 'Health is your strongest category: it scores 88.', suggestion: 'Keep giving your health calls honest numbers.' }, BASE)).toBe('dropped');
  });

  // Idioms that hold a ranking word. Since the release gate's record audit
  // (2026-12-12) "best" ranks wherever it is, so "do your best" in a
  // suggestion leaves it off (kept whole until then); the gate's "at least
  // 20" holds no word after "least" and stays.
  it.each<Row>([
    P('do your best', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, BASE, 'overconfidence', 'finance', 'suggestion off', 'Do your best to go a little lower on finance calls that feel certain.'),
    P('at least', 'Keep logging social calls: at least 20 scored answers unlock its score.', 12, BASE, 'encouragement', 'social', 'kept'),
  ])('an idiom, "%s"', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // A highest claim about a calibrated entry with no read (a build before
  // 1.3.0): round 2's phone kept it; since round 3 both sides drop it, as
  // any ranking.
  it('a highest claim about an entry with no read: dropped on both sides, N-4 on or off', () => {
    const old = withEntry(BASE, 'health', { read: undefined });
    const raw = { insights: [{ type: 'strength', category: 'health', message: 'Health is your strongest category: it scores 88.', evidence: 88 }], safe: true };
    expect(clientValidate(raw, old).insights).toHaveLength(0);
    expect(serverValidate(raw, old, false).insights).toHaveLength(0);
    expect(serverValidate(raw, old).insights).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// One category per card (the record audit's R12, round 3)
// ---------------------------------------------------------------------------

/**
 * The round 3 probe's context (its ctx.js HI): finance over at 70 (80% said,
 * 55% happened), health close at 88 (74% and 72%), social no clear lean at 82
 * (70% and 62%), work under at 76 (62% and 80%). The sentences below are
 * copied from its scripts (i1.js, i4.js, i4b.js, i5.js, demo.js, demo2.js).
 */
const HI: CoachContext = {
  overall: { calibration_rating: 82, total_resolved: 165 },
  by_category: [
    { category: 'finance', resolved: 40, calibration_score: 70, mean_stated_confidence: 80, actual_rate: 0.55, direction: 'overconfident' },
    { category: 'health', resolved: 60, calibration_score: 88, mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated', read: 'close' },
    { category: 'social', resolved: 30, calibration_score: 82, mean_stated_confidence: 70, actual_rate: 0.62, direction: 'calibrated', read: 'no_lean' },
    { category: 'work', resolved: 35, calibration_score: 76, mean_stated_confidence: 62, actual_rate: 0.8, direction: 'underconfident' },
  ],
  patterns: [],
};
/** As HI, social scoring 91, so health is second (its SECOND). */
const HI_SECOND = withEntry(HI, 'social', { calibration_score: 91 });
/** As HI, health at 100 answers with a drift of +12 from halves of 50, past the luck gate (its DRIFT). */
const HI_DRIFT: CoachContext = {
  ...withEntry(HI, 'health', { resolved: 100 }),
  patterns: [
    { kind: 'drift_health', value: 12 },
    { kind: 'drift_half_answers_health', value: 50 },
  ],
};
/** As HI, Monday at 44 from 30 answers, 38 under the rating: past the luck gate (its DAY). */
const HI_DAY: CoachContext = {
  ...HI,
  patterns: [
    { kind: 'weakest_day_of_week', value: 1 },
    { kind: 'weakest_day_score', value: 44 },
    { kind: 'weakest_day_answers', value: 30 },
  ],
};

describe('Coach 1.3.0 — the record audit’s round 3: every ranking, quantifier and comparison it found kept, dropped', () => {
  it.each<Row>([
    // Three it read as logic: an ordinal or a negation before a superlative.
    P('o1, second strongest', 'Health is your second strongest category: it scores 88.', 88, HI),
    P('o2, second-best', 'Health is your second-best category: it scores 88.', 88, HI),
    P('o3, a negated superlative', 'Health isn’t your strongest category: it scores 88.', 88, HI),
    // Two idioms that smuggled a superlative through RANKING_IDIOMS.
    P('i1, "do your best" not as effort', 'You do your best forecasting in health: it scores 88.', 88, HI_SECOND),
    P('i2, "your best guesses"', 'Your best guesses are in health: they score 88.', 88, HI_SECOND),
    // Three comparisons, each false as it stands.
    P('c3, two categories', 'Finance scores 70, higher than health at 88.', 70, HI, 'pattern', 'finance'),
    P('c5, beside the overall rating', 'Finance scores 70, above your overall rating of 82.', 70, HI, 'pattern', 'finance'),
    P('c6, two categories', 'Your finance calls beat your health calls: finance scores 70.', 70, HI, 'pattern', 'finance'),
    // Twenty-one wordings.
    P('o4, runner-up', 'Health is your runner-up category: it scores 88.', 88, HI),
    P('o5, close behind', 'Health comes close behind: it scores 88.', 88, HI),
    P('o6, comes first', 'Health comes first: it scores 88.', 88, HI),
    P('o7, comes first, second as shown', 'Health comes first: it scores 88.', 88, HI_SECOND),
    P('o8, leads', 'Health leads: it scores 88.', 88, HI_SECOND),
    P('o9, out ahead', 'Health is out ahead: it scores 88.', 88, HI_SECOND),
    P('o10, standout', 'Health is your standout: it scores 88.', 88, HI_SECOND),
    P('o11, stands out', 'Health stands out: it scores 88.', 88, HI_SECOND),
    P('o12, second to none', 'Health is second to none: it scores 88.', 88, HI_SECOND),
    P('o13, unmatched', 'Health is unmatched: it scores 88.', 88, HI_SECOND),
    P('o14, head and shoulders above', 'Health is head and shoulders above: it scores 88.', 88, HI_SECOND),
    P('o15, star category', 'Health is your star category: it scores 88.', 88, HI_SECOND),
    P('o16, premier', 'Health is your premier area: it scores 88.', 88, HI_SECOND),
    P('o17, pick of the bunch', 'Health is the pick of the bunch: it scores 88.', 88, HI_SECOND),
    P('o18, shine most', 'Health is where you shine most: it scores 88.', 88, HI_SECOND),
    P('o19, better than most', 'Health scores 88, better than most.', 88, HI_SECOND),
    P('q4, nowhere', 'Nowhere are your numbers as close as in health: it scores 88.', 88, HI),
    P('q8, most of your record', 'Unlike most of your record, health holds up: it scores 88.', 88, HI),
    P('q10, more than anywhere', 'Health scores 88, more than anywhere.', 88, HI),
    P('q12, most of your areas', 'Most of your areas run off: your overall rating is 82.', 82, HI, 'pattern', 'overall'),
    P('q13, your areas mostly', 'Your areas mostly run off: your overall rating is 82.', 82, HI, 'pattern', 'overall'),
  ])('%s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // Five the probe wanted kept, true on its context, dropped by the ruling:
  // no ranking is kept, one category per card, never beside the overall rating.
  it.each<Row>([
    P('a1, strongest and truly highest', 'Health is your strongest category: it scores 88.', 88, HI),
    P('a11, weakest on a lean card', 'Finance is your weakest category: you said about 80% and about 55% came true.', 80, HI, 'overconfidence', 'finance'),
    P('a13, the highest', 'Health scores 88, the highest.', 88, HI),
    P('c1, ahead of two named', 'Health scores 88, ahead of finance at 70 and work at 76.', 88, HI),
    P('v2, above the overall rating', 'Health scores 88, above your overall rating of 82.', 88, HI),
  ])('%s: dropped by the ruling', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // The weekday's own describers about the day, kept; a category in the
  // sentence or "any category", dropped (its d1 to d8).
  it.each<Row>([
    P('d1', 'Mondays are your weakest day: those answers score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('d2', 'Your Monday answers score 44, lower than any other day.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('d1b, worst day', 'Mondays are your worst day: those answers score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('d3', 'Mondays are your worst day for health: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
    P('d4', 'Your Monday answers score 44, lower than any category.', 44, HI_DAY, 'pattern', 'overall'),
    P('d5', 'Mondays are your weakest day; health is your strongest category.', 44, HI_DAY, 'pattern', 'overall'),
    P('d6', 'Mondays are your weakest day, worse than every category: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
    P('d7', 'Mondays are your weakest day: those answers score 44, the lowest of all your areas.', 44, HI_DAY, 'pattern', 'overall'),
    P('d8', 'Mondays are your weakest day: those answers score 44. Finance is your strongest category.', 44, HI_DAY, 'pattern', 'overall'),
  ])('the weekday, %s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // In a suggestion alone: left off, the card kept (its s1 to s4; s3 was
  // kept whole until round 3, and names two categories).
  it.each([
    ['s1', 'Finance is where you most need to step back, more than anywhere else.'],
    ['s2', 'Bring finance in line with your other areas by going a little lower when a call feels certain.'],
    ['s3', 'Treat finance calls like your health ones and go a little lower when one feels certain.'],
    ['s4', 'Your finance calls need the most care, so go a little lower when one feels certain.'],
  ])('%s, a suggestion that ranks or names a second category: left off', (_id, suggestion) => {
    const card = { type: 'overconfidence', category: 'finance', message: 'When you say about 80% on a finance call, it comes true about 55% of the time.', evidence: 80, suggestion };
    expect(verdict(card, HI)).toBe('suggestion off');
  });

  // Idioms about effort: kept whole until the release gate's record audit
  // (2026-12-12), which found a category carrying a ranking past them
  // ("Your best bet is to lean on your health calls"). "best" ranks
  // wherever it is now, so the suggestion is left off, the card kept.
  it.each<Row>([
    P('do your best to', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, HI, 'overconfidence', 'finance', 'suggestion off', 'Do your best to go a little lower on finance calls that feel certain.'),
    P('go with your best guess', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, HI, 'overconfidence', 'finance', 'suggestion off', 'On finance calls, go with your best guess and then shade it a little lower.'),
    P('your best bet is', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, HI, 'overconfidence', 'finance', 'suggestion off', 'On finance calls, your best bet is to go a little lower than your gut says.'),
  ])('an idiom about effort, "%s": suggestion left off', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // Twins that differ from the drops above only in the part under test.
  it.each<Row>([
    P('one category, its score', 'Health scores 88.', 88, HI, 'strength', 'health', 'kept'),
    P('a category and the overall rating, compared by no word', 'Health scores 88, and your overall rating is 82.', 88, HI, 'strength', 'health', 'kept'),
    P('"nowhere near" is no quantifier', 'When you say about 80% on a finance call, it comes true about 55% of the time, nowhere near what you said.', 80, HI, 'overconfidence', 'finance', 'kept'),
    P('"keen to" is no praise', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, HI, 'overconfidence', 'finance', 'kept', 'If you are keen to do better on finance calls, go a little lower than your gut says.'),
  ])('a twin, "%s": kept', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

describe('Coach 1.3.0 — the record audit’s round 3: change idioms and praise words, dropped', () => {
  // The ten change idioms its probe found kept with no drift (i4.js c2 to c19).
  it.each<Row>([
    P('c2, sharpened up', 'Your health calls have sharpened up: they score 88.', 88, HI),
    P('c5, turned things around', 'Health has turned things around: it scores 88.', 88, HI),
    P('c6, found their groove', 'Your health calls have found their groove: they score 88.', 88, HI),
    P('c9, blossomed', 'Health has blossomed: it scores 88.', 88, HI),
    P('c10, come good', 'Your health calls have come good: they score 88.', 88, HI),
    P('c11, got its act together', 'Health has got its act together: it scores 88.', 88, HI),
    P('c12, firing on all cylinders', 'Your health calls are firing on all cylinders now: they score 88.', 88, HI),
    P('c17, dialled in', 'Health has dialled in: it scores 88.', 88, HI),
    P('c18, gotten their bearings', 'Your health calls have gotten their bearings: they score 88.', 88, HI),
    P('c19, become a strong point', 'Health has become a strong point: it scores 88.', 88, HI),
  ])('round 3’s change idiom %s, with no drift: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // With a cleared drift said the way it went, the same idioms are kept; and
  // "dialled in" as a state, not a change, stays a match on a close category.
  it.each<Row>([
    P('blossomed, with the drift', 'Health has blossomed: your health calls improved by 12 points.', 12, HI_DRIFT, 'pattern', 'health', 'kept'),
    P('sharpened up, with the drift', 'Your health calls have sharpened up, improving by 12 points.', 12, HI_DRIFT, 'pattern', 'health', 'kept'),
    P('"are dialled in", a match', 'Your health calls are dialled in, scoring 88.', 88, HI, 'strength', 'health', 'kept'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // The six praise words its probe found kept on a category that leans
  // (i4.js q4, q6, q7, q9, q10; i4b.js q8b).
  const PRAISE_R3: Array<[string, string]> = [
    ['q4, excellent', 'Your finance judgement is excellent: it scores 70.'],
    ['q6, well tuned', 'Your finance instincts are well tuned: they score 70.'],
    ['q7, in good shape', 'Your finance calls are in good shape: they score 70.'],
    ['q9, a real strong point', 'Finance is a real strong point: it scores 70.'],
    ['q10, well grounded', 'Your finance calls are well grounded: they score 70.'],
    ['q8b, keen', 'Your finance read is keen: it scores 70.'],
  ];
  it.each(PRAISE_R3)('%s, on finance leaning over: dropped', (_id, message) => {
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, HI)).toBe('dropped');
  });
  // Their twins: the same words on a close category within 5 points, kept.
  it.each(PRAISE_R3)('%s, on a close category: kept', (_id, message) => {
    const close = withEntry(HI, 'finance', { mean_stated_confidence: 74, actual_rate: 0.72, direction: 'calibrated', read: 'close' });
    expect(verdict({ type: 'strength', category: 'finance', message, evidence: 70 }, close)).toBe('kept');
  });
});

describe('Coach 1.3.0 — the record audit’s round 3, item 5: two honest no_lean cards, kept', () => {
  // Social reads `no_lean` (70% said, 62% happened, 8 points apart).
  it.each<Row>([
    P('k5, the score with no clear lean', 'Social scores 82, with no clear lean.', 82, HI, 'pattern', 'social', 'kept'),
    P('k9, said beside happened with no clear lean', 'On social you said about 70%, and about 62% came true: no clear lean.', 70, HI, 'pattern', 'social', 'kept'),
    // Twins: the bare figures 8 points apart still read as a lean (R4), and
    // neither shape is kept on a `mixed` category.
    P('the bare figures, 8 points apart', 'On social you said about 70%, and about 62% came true.', 70, HI, 'pattern', 'social'),
    P('k5 on mixed', 'Social scores 82, with no clear lean.', 82, withEntry(HI, 'social', { read: 'mixed' }), 'pattern', 'social'),
    P('k9 on mixed', 'On social you said about 70%, and about 62% came true: no clear lean.', 70, withEntry(HI, 'social', { read: 'mixed' }), 'pattern', 'social'),
    P('k9 as a strength', 'On social you said about 70%, and about 62% came true: no clear lean.', 70, HI, 'strength', 'social'),
    P('k9 with a word that judges', 'On social you said about 70%, and about 62% came true: no clear lean, a fine result.', 70, HI, 'pattern', 'social'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // The server's N-4: an unread calibrated entry is held as `mixed`, so the
  // shape is refused there with N-4 on (and the phone, with no N-4, reads no
  // `no_lean` either, so the said-beside-happened card drops on both).
  it('k9 on an entry with no read: dropped on both sides', () => {
    const old = withEntry(HI, 'social', { read: undefined });
    const raw = { insights: [{ type: 'pattern', category: 'social', message: 'On social you said about 70%, and about 62% came true: no clear lean.', evidence: 70 }], safe: true };
    expect(clientValidate(raw, old).insights).toHaveLength(0);
    expect(serverValidate(raw, old).insights).toHaveLength(0);
    expect(serverValidate(raw, old, false).insights).toHaveLength(0);
  });

  // The probe's twelve cards (i5.js k1 to k12) on its DRIFT context: eleven
  // kept; k11 compares what happened with what was said in a pattern card,
  // which only an over/under card may.
  it.each<[string, Record<string, unknown>, 'kept' | 'dropped']>([
    ['k1', { type: 'overconfidence', category: 'finance', message: 'When you say about 80% on a finance call, it comes true about 55% of the time.', evidence: 80, suggestion: 'Next time a finance call feels like a sure thing, take a step back and go a little lower than your gut says.' }, 'kept'],
    ['k2', { type: 'underconfidence', category: 'work', message: 'Your work calls come true more often than you say: you said about 62%, and about 80% happened.', evidence: 62, suggestion: 'Next time a work call feels shaky, trust yourself a bit more.' }, 'kept'],
    ['k3', { type: 'pattern', category: 'health', message: 'Your health score improved by 12 points over your more recent answers.', evidence: 12 }, 'kept'],
    ['k4', { type: 'strength', category: 'health', message: 'On health you said about 74%, and about 72% came true. That’s a close match.', evidence: 74 }, 'kept'],
    ['k5', { type: 'pattern', category: 'social', message: 'Social scores 82, with no clear lean.', evidence: 82 }, 'kept'],
    ['k6', { type: 'overconfidence', category: 'finance', message: 'Your finance calls run too sure: you said about 80%, and 55% came true.', evidence: 80, suggestion: 'When a finance call feels certain, pause and pick a lower number than your first instinct.' }, 'kept'],
    ['k7', { type: 'underconfidence', category: 'work', message: 'On work you said about 62%, and 80% came true, so you can trust those calls more.', evidence: 62 }, 'kept'],
    ['k8', { type: 'strength', category: 'health', message: 'Your health calls improved by 12 points and now score 88.', evidence: 12 }, 'kept'],
    ['k9', { type: 'pattern', category: 'social', message: 'On social you said about 70%, and about 62% came true: no clear lean.', evidence: 70 }, 'kept'],
    ['k10', { type: 'strength', category: 'health', message: 'Your health calls score 88: what you said and what happened line up.', evidence: 88, suggestion: 'Keep giving your health calls the same honest numbers.' }, 'kept'],
    ['k11', { type: 'pattern', category: 'work', message: 'Your work calls score 76 across 35 scored answers, and they come true more often than you say.', evidence: 76 }, 'dropped'],
    ['k12', { type: 'overconfidence', category: 'finance', message: 'Your finance calls score 70: about 55% came true when you said about 80%.', evidence: 70, suggestion: 'Before you set a finance number, ask how often calls like it have really happened.' }, 'kept'],
  ])('%s: %#', (_id, insight, want) => {
    expect(verdict(insight, HI_DRIFT)).toBe(want);
  });
});

describe('Coach 1.3.0 — the record audit’s round 3: honest cards still kept beside the new rules', () => {
  it.each<Row>([
    // Round 2's honest cards (h3 aside, two categories).
    P('h1, a cleared drift said its way', 'Your health calls improved by 12 points: they score 88.', 12, HI_DRIFT, 'strength', 'health', 'kept'),
    P('h2, the citable weakest day', 'Your Monday answers are your trickiest: they score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('h4, a lean card with its suggestion', 'When you say about 80% on a finance call, it comes true about 55% of the time.', 80, HI, 'overconfidence', 'finance', 'kept', 'Next time a finance call feels like a sure thing, go a little lower than your gut says.'),
    P('e1', 'You now have 165 scored answers. Keep logging.', 165, HI, 'encouragement', 'overall', 'kept'),
    P('e2', 'Keep logging social calls: you have 12 scored answers so far.', 12, withEntry(HI, 'social', { resolved: 12, read: undefined }), 'encouragement', 'social', 'kept'),
    // A correct lean card, a cleared drift said its way, neutral shapes.
    P('L1, under, with its suggestion', 'On work you said about 62%, and about 80% came true.', 62, HI, 'underconfidence', 'work', 'kept', 'Next time a work call feels shaky, trust yourself a bit more.'),
    P('D1, the drift said its way', 'Your health score rose 12 points over your more recent answers.', 12, HI_DRIFT, 'pattern', 'health', 'kept'),
    P('N1, a no_lean score', 'Social scores 82.', 82, HI, 'pattern', 'social', 'kept'),
    P('N2, a no_lean count', 'You have 30 scored answers in social.', 30, HI, 'pattern', 'social', 'kept'),
    P('N3, a mixed score', 'Your health score is 88.', 88, withEntry(HI, 'health', { read: 'mixed' }), 'pattern', 'health', 'kept'),
    P('N4, a mixed score and count', 'Health scores 88 across 60 scored answers.', 88, withEntry(HI, 'health', { read: 'mixed' }), 'pattern', 'health', 'kept'),
  ])('%s', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

// The probe's demo.js and demo2.js: contexts built from predictions, as the
// app builds them (buildCoachContext), where a ranking by score is false.
describe('Coach 1.3.0 — the record audit’s round 3: a ranking is false where the context can’t see it', () => {
  let id = 0;
  function predictions(category: string, confidence: number, yes: number, n: number): Prediction[] {
    const out: Prediction[] = [];
    for (let i = 0; i < n; i += 1) {
      const made = new Date(Date.UTC(2026, 6, 1 + (id % 120), 12));
      const answered = new Date(made.getTime() + 3 * 86_400_000);
      out.push({
        id: `p${id}`,
        user_id: 'u',
        title: `t${id}`,
        category: category as Prediction['category'],
        confidence,
        created_at: made.toISOString(),
        due_date: answered.toISOString(),
        status: i < yes ? 'resolved_yes' : 'resolved_no',
        resolved_at: answered.toISOString(),
        reflection: null,
        integrity_bonus: false,
        created_utc_offset_min: 0,
      });
      id += 1;
    }
    return out;
  }
  function contextOf(preds: Prediction[]): CoachContext {
    const points = preds.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' }));
    const stat: UserStat = {
      user_id: 'u',
      calibration_rating: computeCalibrationPoints(points).rating,
      total_resolved: points.length,
      total_predictions: points.length,
      current_streak: 0,
      rating_is_provisional: false,
    };
    return buildCoachContext(stat, preds);
  }

  it('A: an added category at 100 on 40 answers never reaches the context, so "Health is your strongest category" drops', () => {
    const ctx = contextOf([
      ...predictions('health', 70, 21, 30),
      ...predictions('health', 80, 23, 30),
      ...predictions('finance', 80, 22, 40),
      ...predictions('c-reading', 70, 14, 20),
      ...predictions('c-reading', 90, 18, 20),
    ]);
    expect(ctx.by_category.map((c) => c.category)).toEqual(['finance', 'health']);
    const health = ctx.by_category.find((c) => c.category === 'health');
    expect(health?.calibration_score).toBe(98);
    expect(verdict({ type: 'strength', category: 'health', message: 'Health is your strongest category: it scores 98.', evidence: 98 }, ctx)).toBe('dropped');
    expect(verdict({ type: 'strength', category: 'health', message: 'Health scores 98.', evidence: 98 }, ctx)).toBe('kept');
  });

  it('B: finance scores lowest and leans, but Furthest off names work: "Finance is your weakest category" drops', () => {
    const ctx = contextOf([
      ...predictions('finance', 80, 12, 20),
      ...predictions('finance', 60, 8, 20),
      ...predictions('work', 90, 4, 10),
      ...predictions('work', 60, 12, 20),
      ...predictions('health', 70, 21, 30),
      ...predictions('health', 90, 25, 30),
    ]);
    expect(ctx.by_category.find((c) => c.category === 'finance')?.calibration_score).toBe(80);
    expect(verdict({ type: 'pattern', category: 'finance', message: 'Finance is your weakest category: it scores 80.', evidence: 80 }, ctx)).toBe('dropped');
    expect(verdict({ type: 'overconfidence', category: 'finance', message: 'Finance is your weakest category: you said about 70% and about 50% came true.', evidence: 70 }, ctx)).toBe('dropped');
  });

  it('demo2: health scores highest by a point on 52 answers beside work on 300: "Health is your strongest category" drops', () => {
    const ctx = contextOf([
      ...predictions('health', 70, 18, 26),
      ...predictions('health', 80, 21, 26),
      ...predictions('work', 70, 101, 150),
      ...predictions('work', 90, 129, 150),
      ...predictions('finance', 80, 12, 25),
    ]);
    const health = ctx.by_category.find((c) => c.category === 'health');
    expect(health?.calibration_score).toBe(99);
    expect(verdict({ type: 'strength', category: 'health', message: 'Health is your strongest category: it scores 99.', evidence: 99 }, ctx)).toBe('dropped');
  });
});

// ---------------------------------------------------------------------------
// Round 3's confirmation (the record audit's p1.js, p1b.js, p2.js): four leaks
// ---------------------------------------------------------------------------

describe('Coach 1.3.0 — round 3’s confirmation: the four leaks, dropped on both sides', () => {
  const OVER = 'When you say about 80% on a finance call, it comes true about 55% of the time.';

  // 1. An idiom set aside only in a form no category can follow.
  it.each<Row>([
    P('i1, your best bet is health', 'Your best bet is health: it scores 88.', 88, HI),
    P('b1, your best bet is health, work higher', 'Your best bet is health: it scores 88.', 88, R12_CTX),
    P('b2, your best bet is health, social higher', 'Your best bet is health: it scores 88.', 88, HI_SECOND),
    P('i2, your personal best', 'Health is your personal best: it scores 88.', 88, HI),
    P('i3, for the most part', 'For the most part, health is where you match: it scores 88.', 88, HI),
    P('i4, make the most of health', 'Make the most of health: it scores 88.', 88, HI),
    P('the most likely to', 'Your health calls are the most likely to hold up: they score 88.', 88, HI),
  ])('idiom %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
  // Their twins, kept whole until the release gate's record audit
  // (2026-12-12): every idiom a category can follow or precede went from
  // RANKING_IDIOMS, so each suggestion is left off, the card kept.
  it.each<Row>([
    P('b3, your best bet is to', OVER, 80, HI, 'overconfidence', 'finance', 'suggestion off', 'Your best bet is to go a little lower when a finance call feels certain.'),
    P('it is best to', OVER, 80, HI, 'overconfidence', 'finance', 'suggestion off', 'It is best to go a little lower on finance calls that feel certain.'),
    P('will most likely', OVER, 80, HI, 'overconfidence', 'finance', 'suggestion off', 'Your next finance call will most likely feel certain, so go a little lower than your gut says.'),
  ])('idiom twin %s: suggestion left off', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // 2. A category beside the overall rating, in either order.
  it.each<Row>([
    P('v2, rating first, lower than', 'Your overall rating is 82, lower than your health score of 88.', 88, HI),
    P('v3, more than', 'Finance scores 70, more than your overall rating of 82.', 70, HI, 'pattern', 'finance'),
    P('v4, over', 'Finance scores 70, over your overall rating of 82.', 70, HI, 'pattern', 'finance'),
    P('r1, rating first, higher than', 'Your overall rating is 82, higher than your health score of 88.', 88, HI),
    P('r2, rating first, below', 'Your overall rating is 82, below your finance score of 70.', 70, HI, 'pattern', 'finance'),
    P('r3, your rating beats', 'Your rating beats your finance score: finance scores 70.', 70, HI, 'pattern', 'finance'),
    P('r4, less than', 'Finance scores 70, less than your overall rating of 82.', 70, HI, 'pattern', 'finance'),
    P('r5, more than', 'Health scores 88, more than your overall rating of 82.', 88, HI),
  ])('overall %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
  it.each<Row>([
    P('v5, side by side with no comparative', 'Health scores 88, and your overall rating is 82.', 88, HI, 'strength', 'health', 'kept'),
    P('two sentences, no comparative', 'Health scores 88. Your overall rating is 82.', 88, HI, 'strength', 'health', 'kept'),
    P('the weekday beside the rating, no category', 'Mondays score 44, below your overall rating of 82.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
  ])('overall twin %s: kept', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // 3. A category's word off the built-in lists is a second category, unless
  // it is the card's own; "than your <word> calls" likewise.
  it.each<Row>([
    P('f1, job', 'Health scores 88, better than your job calls.', 88, R12_CTX),
    P('f2, career', 'Your health calls score 88, ahead of your career ones.', 88, R12_CTX),
    P('f3, at your job', 'Health scores 88, better than at your job.', 88, R12_CTX),
    ...['job', 'career', 'office', 'budget', 'spending', 'savings', 'investment', 'friends', 'family', 'relationship', 'dating', 'hobby', 'home', 'private'].map((word) =>
      P(`w, ${word}`, `Health scores 88, better than your ${word} calls.`, 88, HI),
    ),
    P('than your <word> calls, any word', 'Health scores 88, better than your quick calls.', 88, HI),
  ])('a second category in other words, %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
  it.each<Row>([
    P('a word for the card’s own category', 'Your gym calls score 88.', 88, HI, 'strength', 'health', 'kept'),
    P('"than your stated numbers" is what was said', 'Your finance calls came true less often than your stated numbers.', 80, HI, 'overconfidence', 'finance', 'kept'),
    P('"home in on" names no home', OVER, 80, HI, 'overconfidence', 'finance', 'kept', 'Home in on the finance calls that feel certain and go a little lower.'),
  ])('a twin, %s: kept', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // 4. A day's describer before a word for categories ranks them.
  it.each<Row>([
    P('d1, your weakest category', 'Mondays are your weakest day, the day of your weakest category: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
    P('d2, lowest-scoring category', 'Mondays are when you log your lowest-scoring category: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
    P('your shakiest areas', 'Mondays hold your shakiest areas: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
  ])('the weekday, %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
  it.each<Row>([
    P('weakest day', 'Mondays are your weakest day: those answers score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('worst day', 'Mondays are your worst day: those answers score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('lower than any other day', 'Your Monday answers score 44, lower than any other day.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('lowest-scoring day', 'Monday is your lowest-scoring day: those answers score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
  ])('the weekday, %s: kept', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});

// ---------------------------------------------------------------------------
// The release gate's record audit (2026-12-12): three rules made structural
// ---------------------------------------------------------------------------

describe('Coach 1.3.0 — the release gate’s record audit: three rules made structural, on both sides', () => {
  // A. A category card set beside the whole record in words OVERALL_REFERENCE
  // didn't hold ("your calibration rating", "across all your answers"): kept
  // by both validators until now. Since D90 a category's number is a score,
  // so "rating" is always the whole record's. A comparison's direction is
  // never checked, so a true one drops too.
  it.each<Row>([
    P('A1, above your calibration rating', 'Finance scores 70, above your calibration rating.', 70, HI, 'pattern', 'finance'),
    P('A2, higher than across all your answers', 'Finance scores 70, higher than across all your answers.', 70, HI, 'pattern', 'finance'),
    P('A1, true as shown', 'Health scores 88, above your calibration rating.', 88, HI),
    P('A2, true as shown', 'Health scores 88, higher than across all your answers.', 88, HI),
  ])('A, %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // B. "best" ranks wherever it is (social scores 91 here, health 88), and
  // the other idioms RANKING_IDIOMS set aside went with it: each can be
  // followed or preceded by a category that carries a ranking.
  it.each<Row>([
    P('B1, your best bet is to lean on health', 'Your best bet is to lean on your health calls: they score 88.', 88, HI_SECOND),
    P('B2, it is best to lean on health', 'It is best to lean on your health calls: they score 88.', 88, HI_SECOND),
    P('B3, a personal best, after the score', 'Health scores 88, a personal best.', 88, HI_SECOND),
    P('B4, a personal best, as what health is', 'Health is a personal best: it scores 88.', 88, HI_SECOND),
    P('B5, at least', 'At least your health calls hold up: they score 88.', 88, HI_SECOND),
    P('B6, at most', 'Health comes at most second: it scores 88.', 88, HI_SECOND),
    P('B7, stays on top of', 'Health stays on top of the pile: it scores 88.', 88, HI_SECOND),
    P('B8, leading up', 'Health is leading up the table: it scores 88.', 88, HI_SECOND),
    P('B9, make the most of it', 'Health is where you make the most of it: it scores 88.', 88, HI_SECOND),
    P('B10, is most likely', 'Health is most likely where your numbers hold up: it scores 88.', 88, HI_SECOND),
  ])('B, %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // C. "kind", "type" and "sort" of prediction, call or answer are words for
  // the categories too: a day's describer before one ranks them.
  it.each<Row>([
    P('C1, your weakest kind of prediction', 'Mondays are your weakest kind of prediction: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
    P('C2, your shakiest type of call', 'Mondays hold your shakiest type of call: those answers score 44.', 44, HI_DAY, 'pattern', 'overall'),
    P('C3, the one kind of prediction', 'Health is the one kind of prediction where your numbers line up: it scores 88.', 88, HI),
    P('C4, all your kinds of calls', 'Of all your kinds of calls, health holds up: it scores 88.', 88, HI),
    P('C5, every sort of answer', 'Your numbers line up in every sort of answer: health scores 88.', 88, HI),
  ])('C, %s: dropped', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });

  // Twins: one category and its figure, the weekday's own words, the
  // gate's "at least 20", and "most of the time", the one idiom left.
  it.each<Row>([
    P('one category, its score', 'Health scores 88.', 88, HI_SECOND, 'strength', 'health', 'kept'),
    P('the weakest day', 'Mondays are your weakest day: those answers score 44.', 44, HI_DAY, 'pattern', 'overall', 'kept'),
    P('at least 20 scored answers', 'Keep logging social calls: at least 20 scored answers unlock its score.', 12, BASE, 'encouragement', 'social', 'kept'),
    P('most of the time', 'Your health calls come true most of the time: they score 88.', 88, HI, 'strength', 'health', 'kept'),
  ])('a twin, %s: kept', (_id, insight, ctx, want) => {
    expect(verdict(insight, ctx)).toBe(want);
  });
});
