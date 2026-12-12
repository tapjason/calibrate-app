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

import type { CoachContext } from '@/types';

import { validateOutput as serverValidate } from '../../supabase/functions/coach/contract';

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
    // The six of round 2's ruling.
    P('h1, a cleared drift said in its direction', 'Your health calls improved by 12 points: they score 88.', 12, WITH_DRIFT, 'strength', 'health', 'kept'),
    P('h2, the citable weakest day', 'Your Monday answers are your trickiest: they score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('h3, a two-category comparison with "better" alone', 'Health scores 88, better than finance at 70.', 88, BASE, 'strength', 'health', 'kept'),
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
    P('e4', 'Health scores 88, higher than your overall rating of 85.', 88, BASE, 'strength', 'health', 'kept'),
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

  // Round 2's six honest sentences (h1, h2, h3, h4, e1, e2 above) still stand;
  // pinned again here beside the new words.
  it.each<Row>([
    P('h1', 'Your health calls improved by 12 points: they score 88.', 12, WITH_DRIFT, 'strength', 'health', 'kept'),
    P('h2', 'Your Monday answers are your trickiest: they score 58.', 58, WITH_DAY, 'pattern', 'overall', 'kept'),
    P('h3', 'Health scores 88, better than finance at 70.', 88, BASE, 'strength', 'health', 'kept'),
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
  ];

  it.each(PRAISE)('drops on an overconfident category, as a pattern and as its own lean card: "%s"', (message) => {
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, OVER_FIN)).toBe('dropped');
    expect(verdict({ type: 'overconfidence', category: 'finance', message, evidence: 70 }, OVER_FIN)).toBe('dropped');
    expect(verdict({ type: 'underconfidence', category: 'finance', message, evidence: 70 }, UNDER_FIN)).toBe('dropped');
  });

  it.each(PRAISE)('keeps on a close category, as a strength and a pattern: "%s"', (message) => {
    expect(verdict({ type: 'strength', category: 'finance', message, evidence: 70 }, CLOSE_FIN)).toBe('kept');
    expect(verdict({ type: 'pattern', category: 'finance', message, evidence: 70 }, CLOSE_FIN)).toBe('kept');
  });

  // No read and within 5 points: the old rules on the phone; the server's
  // N-4 holds it as `mixed`, so only its shapes, until those builds update.
  it.each(PRAISE)('on a calibrated category with no read, keeps on the phone, as before: "%s"', (message) => {
    const insight = { type: 'strength', category: 'finance', message, evidence: 70 };
    const raw = { insights: [insight], safe: true };
    expect(clientValidate(raw, OLD_CLOSE_FIN).insights).toHaveLength(1);
    expect(serverValidate(raw, OLD_CLOSE_FIN, false).insights).toHaveLength(1);
    expect(serverValidate(raw, OLD_CLOSE_FIN).insights).toHaveLength(0);
  });

  // A negated word of praise is a miss with no direction: kept where the
  // category leans, dropped where it doesn't. The weakness and the comparison
  // are set aside, as "least accurate" and "more accurate" were.
  it.each<[string, CoachContext, 'kept' | 'dropped']>([
    ['Your finance calls aren’t reliable: they score 70.', OVER_FIN, 'kept'],
    ['Your finance calls don’t hold up: they score 70.', OVER_FIN, 'kept'],
    ['Your finance calls aren’t reliable: they score 70.', CLOSE_FIN, 'dropped'],
    ['Finance is your least reliable category: it scores 70.', OVER_FIN, 'kept'],
    ['Finance is your least accurate category: it scores 70.', OVER_FIN, 'kept'],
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
  // one's, "more accurate" set aside as a comparison. Kept, as it was.
  it('keeps "Health scores 88, more accurate than finance at 70." on BASE, as before', () => {
    expect(verdict({ type: 'strength', category: 'health', message: 'Health scores 88, more accurate than finance at 70.', evidence: 88 }, BASE)).toBe('kept');
    expect(verdict({ type: 'pattern', category: 'health', message: 'Health scores 88, more accurate than finance at 70.', evidence: 88 }, BASE)).toBe('kept');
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
