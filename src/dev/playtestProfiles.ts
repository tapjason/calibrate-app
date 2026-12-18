// Named start states for playtests and the owner's device checks
// (docs/app-profile.md §9). Development only: the one caller is the
// __DEV__-gated /dev/seed route, through loadProfile.ts.
//
// Deterministic and pure, like src/db/demoData.ts: the same profile, user and
// clock always give the same rows. Each one stands for where a persona is in
// the app (§10's "Where they are in the app" axis), so a round can start a run
// on the iPhone and on the web build from the same record.

import { buildDemoPredictions } from '@/db/demoData';
import { localMidnight, localParts } from '@/engine/localTime';
import type { Category, CategoryDef, Prediction } from '@/types';

export type ProfileId =
  | 'day1'
  | 'first-week'
  | 'first-week-school'
  | 'first-week-retired'
  | 'habit'
  | 'return'
  | 'so-far'
  | 'threshold'
  | 'long-time'
  | 'two-sided'
  | 'no-lean'
  | 'stress'
  | 'years';

export interface PlaytestProfile {
  id: ProfileId;
  /** The button on /dev/seed. */
  label: string;
  /** What the record holds, in a line. */
  summary: string;
  /** The §10 personas it suits, for the round's cast table. */
  personas: string[];
}

export interface ProfileData {
  predictions: Prediction[];
  categories: CategoryDef[];
}

export const PLAYTEST_PROFILES: readonly PlaytestProfile[] = [
  {
    id: 'day1',
    label: 'Day 1: the first answer is due',
    summary: 'Warm-up done; the first prediction is due tonight, one more next week.',
    personas: ['Maya', 'Grace', 'Destiny'],
  },
  {
    id: 'first-week',
    label: 'First week',
    summary:
      'Six days in: three answered (one Can’t tell, one same-day and not scored), two open, one due today; Social renamed.',
    personas: ['Mateus', 'Hiroshi', 'Rahel', 'Lucía'],
  },
  // The same week in other lives (round 23, 2026-11-14): an office runner's
  // record on a teenager's or a retiree's phone made testers talk about
  // someone else's week (blind playtest 2026-11-13e, runs 4 and 6).
  {
    id: 'first-week-school',
    label: 'First week, at school',
    summary:
      'The first week in a secondary-school pupil’s life: the same shape, with quizzes, the bus and volleyball; Work renamed School.',
    personas: ['Lucía', 'Nusrat', 'Nafisa', 'Kalani'],
  },
  {
    id: 'first-week-retired',
    label: 'First week, retired',
    summary:
      'The first week in a retiree’s life: the same shape, with blood sugar, the pension and a walking group; Social renamed Walking group.',
    personas: ['Hiroshi', 'Piotr', 'Prakash'],
  },
  {
    id: 'habit',
    label: 'A daily habit, three weeks',
    summary:
      'The same walk logged each evening for the next day, a streak through yesterday, misses at 90%; Personal renamed Recovery.',
    personas: ['Marcus', 'Piotr', 'Kiri', 'Hannah'],
  },
  {
    id: 'return',
    label: 'Back after three weeks away',
    summary: 'Six weeks in bursts, then nothing for 22 days: six came due while away.',
    personas: ['Jun', 'Carol', 'Conceição', 'Bea'],
  },
  // Today's "So far" line, from 5 to 9 scored answers (1.3.0 B1): no profile
  // had a record between the first week's two and the threshold's 19.
  {
    id: 'so-far',
    label: 'Seven scored, early days',
    summary:
      '7 scored answers in health (4 happened, 4 or 5 expected), so Today says "So far"; a same-day answer and a Can’t tell, neither scored; one due today, one next week.',
    personas: ['Mateus', 'Rahel', 'Tomás', 'Kai'],
  },
  {
    id: 'threshold',
    label: 'One answer from unlocking',
    summary:
      '19 scored answers, all in health, so the next scored one unlocks the rating and the health score at once; two thin ranges.',
    personas: ['Tomás', 'Ravi', 'Kai', 'Noor'],
  },
  {
    id: 'long-time',
    label: 'Five months (the demo record)',
    summary: 'The demo data: about 153 answered over five months, 7 open, every category unlocked.',
    personas: ['Priya', 'Bex', 'Keisha', 'Seun'],
  },
  // Three Insights layouts shown on three different reads (2026-12-18).
  {
    id: 'two-sided',
    label: 'Two-sided read: too sure and too cautious',
    summary:
      '105 scored over four months, all five categories; 30 answers at 85–95% with 18 happening and 25 at 45–55% with 20 happening, so the chart reads too sure at 80–100% and too cautious at 40–60%; 4 open.',
    personas: ['Priya', 'Bex', 'Keisha', 'Seun'],
  },
  {
    id: 'no-lean',
    label: 'No clear lean: every range inside luck',
    summary:
      '105 scored over four months, all five categories; every range with 10 answers sits inside luck, one more than 5 points off, so the chart reads "No clear lean"; 4 open.',
    personas: ['Priya', 'Bex', 'Keisha', 'Seun'],
  },
  {
    id: 'stress',
    label: 'Stress: long text, many scripts, a crowded list',
    summary:
      '36 open (12 overdue), 200-character titles, Arabic, Japanese, Ge’ez and Hindi titles, unbroken words, 8 added categories at the 24-character limit, 500-character notes, 0% and 100%.',
    personas: ['Dana', 'Rosa', 'Amira', 'Farah', 'Hiroshi'],
  },
  {
    id: 'years',
    label: 'Three years, every day',
    summary: 'A 1,000-day streak, one a day answered the next evening: four-digit counts everywhere.',
    personas: ['Piotr', 'Keisha', 'Tomás'],
  },
];

/**
 * A clock time on the calendar day `daysAgo` before `now`, in the device's
 * zone. Counted in calendar days, not 24-hour blocks: across an autumn clock
 * change a block lands an hour early, and loaded late in the evening that put
 * a row logged the day before onto its due day (pre-push review, 2026-11-12).
 */
function at(now: Date, daysAgo: number, hour: number, minute = 0): string {
  // Through the engine's calendar, so a test can set the zone. Midnight plus
  // the time is an hour off on the clock-change day itself, but never on
  // another day, which is what the same-day rule (D41) reads.
  const { year, month, day } = localParts(now);
  const midnight = localMidnight(year, month, day - daysAgo);
  return new Date(midnight.getTime() + (hour * 60 + minute) * 60_000).toISOString();
}

/** A small seeded generator, so a profile is the same on every load. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface Row {
  title: string;
  category: Category;
  confidence: number;
  /** Days before now it was logged. */
  made: number;
  /** Days before now it was due (negative: still ahead). */
  due: number;
  status: Prediction['status'];
  reflection?: string | null;
  /** Answered on the day it was logged (D41), at 21:00 that day. */
  sameDay?: boolean;
}

function rows(tag: string, userId: string, now: Date, list: Row[]): Prediction[] {
  return list.map((r, i) => {
    const answeredDay = r.sameDay ? r.made : r.due;
    return {
      id: `${tag}-${i}`,
      user_id: userId,
      title: r.title,
      category: r.category,
      confidence: r.confidence,
      // Logged the evening before when it's due the next day (a habit's
      // "log the next one the evening before", D56), else in the morning.
      created_at: at(now, r.made, !r.sameDay && r.made - r.due === 1 ? 20 : 8, 30),
      due_date: at(now, r.due, 12),
      status: r.status,
      resolved_at:
        r.status === 'pending' ? null : at(now, Math.max(answeredDay, 0), r.sameDay ? 21 : 20),
      reflection: r.reflection ?? null,
      integrity_bonus: r.confidence >= 35 && r.confidence <= 65,
    };
  });
}

function def(
  userId: string,
  now: Date,
  id: Category,
  name: string | null,
  extra: Partial<CategoryDef> = {},
): CategoryDef {
  return {
    id,
    user_id: userId,
    name,
    icon: null,
    hidden: false,
    position: 0,
    created_at: at(now, 30, 9),
    ...extra,
  };
}

function day1(tag: string, userId: string, now: Date): ProfileData {
  return {
    predictions: rows(tag, userId, now, [
      { title: 'I finish my most important task tomorrow', category: 'work', confidence: 70, made: 1, due: 0, status: 'pending' },
      { title: 'I cook at home four nights this week', category: 'health', confidence: 60, made: 1, due: -6, status: 'pending' },
    ]),
    categories: [],
  };
}

/**
 * The first week's shape, the same in every life: a No, a Yes, a Can't tell,
 * a same-day Yes that isn't scored, one due today and one ahead.
 */
function firstWeekOf(
  tag: string,
  userId: string,
  now: Date,
  titles: readonly [string, string, string, string, string, string],
  categories: readonly [Category, Category, Category, Category, Category, Category],
  renamed: CategoryDef,
): ProfileData {
  const [c0, c1, c2, c3, c4, c5] = categories;
  const [t0, t1, t2, t3, t4, t5] = titles;
  return {
    predictions: rows(tag, userId, now, [
      { title: t0, category: c0, confidence: 80, made: 5, due: 4, status: 'resolved_no' },
      { title: t1, category: c1, confidence: 60, made: 5, due: 3, status: 'resolved_yes' },
      { title: t2, category: c2, confidence: 70, made: 4, due: 2, status: 'skipped' },
      { title: t3, category: c3, confidence: 75, made: 3, due: 1, status: 'resolved_yes', sameDay: true },
      { title: t4, category: c4, confidence: 85, made: 2, due: 0, status: 'pending' },
      { title: t5, category: c5, confidence: 40, made: 1, due: -2, status: 'pending' },
    ]),
    categories: [renamed],
  };
}

function firstWeek(tag: string, userId: string, now: Date): ProfileData {
  return firstWeekOf(
    tag,
    userId,
    now,
    [
      'The 08:12 tram is on time',
      'I run 10 km under 55 minutes on Sunday',
      'The sprint review moves to Thursday',
      'At least eight people come to the club run',
      'The release ships before Friday',
      'It rains during Saturday’s long run',
    ],
    ['personal', 'health', 'work', 'social', 'work', 'health'],
    def(userId, now, 'social', 'Running club'),
  );
}

function firstWeekSchool(tag: string, userId: string, now: Date): ProfileData {
  return firstWeekOf(
    tag,
    userId,
    now,
    [
      'The school bus comes before 7:15',
      'I make the starting six at volleyball on Saturday',
      'The bio quiz gets moved to Monday',
      'At least five friends come to the beach on Sunday',
      'I get a B or better on the history essay',
      'It rains during Saturday’s volleyball game',
    ],
    ['personal', 'health', 'work', 'social', 'work', 'health'],
    def(userId, now, 'work', 'School'),
  );
}

function firstWeekRetired(tag: string, userId: string, now: Date): ProfileData {
  return firstWeekOf(
    tag,
    userId,
    now,
    [
      'The 7:30 bus to the market is on time',
      'My fasting sugar is under 130 on Sunday',
      'The pension office answers my letter this week',
      'At least eight people come to the walking group',
      'The electricity bill comes in under 2,000',
      'It rains during Saturday’s morning walk',
    ],
    ['personal', 'health', 'finance', 'social', 'finance', 'health'],
    def(userId, now, 'social', 'Walking group'),
  );
}

function habit(tag: string, userId: string, now: Date): ProfileData {
  const list: Row[] = [];
  for (let d = 21; d >= 1; d--) {
    // Logged the evening before, answered the next evening: scored (D56).
    // Fixed misses (one day in four, 16 of 21 at 90%), so the lean shows.
    const walked = d % 4 !== 0;
    list.push({
      title: 'I walk 30 minutes today',
      category: 'health',
      confidence: 90,
      made: d + 1,
      due: d,
      status: walked ? 'resolved_yes' : 'resolved_no',
    });
    if (d % 3 === 0) {
      list.push({
        title: 'I make my 7pm meeting tonight',
        category: 'personal',
        confidence: 85,
        made: d + 1,
        due: d,
        status: d % 9 === 0 ? 'resolved_no' : 'resolved_yes',
      });
    }
  }
  list.push({ title: 'I walk 30 minutes today', category: 'health', confidence: 90, made: 1, due: 0, status: 'pending' });
  list.push({ title: 'I make my 7pm meeting tonight', category: 'personal', confidence: 85, made: 1, due: 0, status: 'pending' });
  return {
    predictions: rows(tag, userId, now, list),
    categories: [def(userId, now, 'personal', 'Recovery')],
  };
}

function returning(tag: string, userId: string, now: Date): ProfileData {
  const rnd = seeded(11);
  const ideas: Array<[string, Category]> = [
    ['I finish the chem problem set before midnight', 'work'],
    ['I go to the gym', 'health'],
    ['Ana replies to my message today', 'social'],
    ['I wake up before 9', 'personal'],
    ['I spend under 20 on food delivery this week', 'finance'],
    ['I sleep 7 hours', 'health'],
  ];
  const confs = [55, 70, 80, 90, 95, 60, 75];
  const list: Row[] = [];
  let n = 0;
  for (let d = 64; d >= 22; d--) {
    if (rnd() < 0.4) continue;
    const burst = 1 + Math.floor(rnd() * 3);
    for (let b = 0; b < burst; b++) {
      const [title, category] = ideas[n % ideas.length];
      const lead = 1 + (n % 4);
      const due = d - lead;
      // Due after he left: still open, now overdue.
      const open = due < 22;
      list.push({
        title,
        category,
        confidence: confs[n % confs.length],
        made: d,
        due,
        status: open ? 'pending' : rnd() < 0.6 ? 'resolved_yes' : 'resolved_no',
      });
      n += 1;
    }
  }
  return { predictions: rows(tag, userId, now, list), categories: [] };
}

/**
 * The threshold's record trimmed to seven scored answers, between Today's
 * "So far" (5) and the first look (10): three at 70% (two happened), two at
 * 90% (one), one at 30% (no) and one at 50% (yes), so 4 happened against 4.7
 * expected ("You expected 4 or 5"). The same-day answer and the Can't tell
 * stay, so the line is seen to count scored answers only.
 */
function soFar(tag: string, userId: string, now: Date): ProfileData {
  const list: Row[] = [];
  const plan: Array<[number, boolean]> = [
    [70, true],
    [70, true],
    [70, false],
    [90, true],
    [90, false],
    [30, false],
    [50, true],
  ];
  plan.forEach(([confidence, yes], i) => {
    list.push({
      title: ['I run before work', 'I sleep before 11', 'I drink no alcohol this week'][i % 3],
      category: 'health',
      confidence,
      made: 16 - i * 2,
      due: 14 - i * 2,
      status: yes ? 'resolved_yes' : 'resolved_no',
    });
  });
  // Not scored: answered the day it was logged (D41). And one Can't tell.
  list.push({ title: 'I stretch tonight', category: 'health', confidence: 95, made: 3, due: 2, status: 'resolved_yes', sameDay: true });
  list.push({ title: 'The physio slot opens up', category: 'health', confidence: 50, made: 6, due: 4, status: 'skipped' });
  // Ready to answer today, and one due next week.
  list.push({ title: 'I run before work', category: 'health', confidence: 70, made: 1, due: 0, status: 'pending' });
  list.push({ title: 'The quarterly numbers beat the forecast', category: 'work', confidence: 65, made: 2, due: -5, status: 'pending' });
  return { predictions: rows(tag, userId, now, list), categories: [] };
}

function threshold(tag: string, userId: string, now: Date): ProfileData {
  const list: Row[] = [];
  // 19 scored in health: 11 at 70%, 5 at 90%, and three lower down (two thin
  // ranges).
  const plan: Array<[number, boolean]> = [
    ...Array.from({ length: 11 }, (_, i): [number, boolean] => [70, i < 8]),
    ...Array.from({ length: 5 }, (_, i): [number, boolean] => [90, i < 3]),
    [30, false],
    [30, true],
    [50, true],
  ];
  plan.forEach(([confidence, yes], i) => {
    list.push({
      title: ['I run before work', 'I sleep before 11', 'I drink no alcohol this week'][i % 3],
      category: 'health',
      confidence,
      made: 40 - i * 2,
      due: 38 - i * 2,
      status: yes ? 'resolved_yes' : 'resolved_no',
    });
  });
  // Not scored: answered the day it was logged (D41). And one Can't tell.
  list.push({ title: 'I stretch tonight', category: 'health', confidence: 95, made: 3, due: 2, status: 'resolved_yes', sameDay: true });
  list.push({ title: 'The physio slot opens up', category: 'health', confidence: 50, made: 6, due: 4, status: 'skipped' });
  // Due today: the answer that crosses both bars.
  list.push({ title: 'I run before work', category: 'health', confidence: 70, made: 1, due: 0, status: 'pending' });
  list.push({ title: 'The quarterly numbers beat the forecast', category: 'work', confidence: 65, made: 2, due: -5, status: 'pending' });
  return { predictions: rows(tag, userId, now, list), categories: [] };
}

/** At the title limit (200), the way someone pastes a paragraph in. */
const LONG_TITLE = (
  'I will ship the quarterly report before the board meeting, keep the garden alive through ' +
  'the heatwave, finish the half-marathon training block and still be home for dinner every ' +
  'night this week without fail'
).slice(0, 200);
/** At the reflection limit (500). */
const LONG_NOTE = (
  'Notes to self, written in a hurry: ' +
  'the plan slipped because the supplier called on Tuesday and the whole afternoon went on it; '.repeat(6)
).slice(0, 500);

const STRESS_TITLES: Array<[string, number]> = [
  [LONG_TITLE, 70],
  ['سأنهي تقرير المرضى قبل نهاية المناوبة', 80],
  ['ستتصل بي ليلى قبل يوم الجمعة لتأكيد موعد العشاء مع العائلة', 60],
  ['明日の朝、七時までに散歩を終える', 75],
  ['週末までに確定申告の書類をすべて揃えて税務署に提出する', 55],
  ['ሰኞ ቀጠሮው በሰዓቱ ይጀምራል', 65],
  ['मैं इस हफ़्ते तीन बार योग करूँगा', 50],
  ['Supercalifragilisticexpialidociousnessesqueextraordinarilylongword happens', 40],
  ['https://example.com/a/very/long/link/that/someone/pasted/into/the/title/field', 30],
  ['🏃‍♀️🏃‍♀️🏃‍♀️ 💯', 90],
  ['I', 85],
  ['Wir gewinnen am Samstag gegen den FC — endlich wieder drei Punkte!', 35],
  ['The 1,000,000th visitor arrives before 23:59 on 31/12', 0],
  ['The sun rises tomorrow', 100],
];

function stress(tag: string, userId: string, now: Date): ProfileData {
  const names = [
    'Weekend football bets ⚽',
    'العمل في المستشفى ليلاً',
    '家族と週末のこと',
    'Side hustle (Etsy shop)',
    'Kids: school & sport 🏫',
    'Long-distance cycling',
    'ማህበራዊ ጉዳዮች',
    'Supercalifragilisticexpi',
  ];
  const emoji = ['⚽', '🏥', '🏯', '🧶', '🎒', '🚴', '☕', '🌀'];
  const ids = names.map((_, i) => `c-stress${i}a1b2` as Category);
  const categories: CategoryDef[] = names.map((name, i) =>
    def(userId, now, ids[i], name, {
      icon: { kind: 'emoji', emoji: emoji[i] },
      position: i + 1,
    }),
  );
  // A built-in hidden from Log, and one renamed to the limit.
  categories.push(def(userId, now, 'finance', null, { hidden: true }));
  categories.push(def(userId, now, 'social', 'Friends, family & neighbours'.slice(0, 24)));

  const all: Category[] = ['work', 'health', 'social', 'personal', 'finance', ...ids];
  const rnd = seeded(5);
  const list: Row[] = [];
  // 72 answered over ten weeks, so the rating and several categories unlock.
  for (let i = 0; i < 72; i++) {
    const [title, confidence] = STRESS_TITLES[i % STRESS_TITLES.length];
    const due = 2 + i;
    list.push({
      title,
      category: all[i % all.length],
      confidence,
      made: due + 1 + (i % 5),
      due,
      status: rnd() < confidence / 100 ? 'resolved_yes' : 'resolved_no',
      reflection: i % 4 === 0 ? LONG_NOTE : null,
    });
  }
  // 36 open: 12 overdue, 6 due today, 18 ahead.
  for (let i = 0; i < 36; i++) {
    const [title, confidence] = STRESS_TITLES[(i + 3) % STRESS_TITLES.length];
    const due = i < 12 ? 1 + (i % 6) : i < 18 ? 0 : -(1 + (i - 18) * 3);
    list.push({
      title,
      category: all[(i * 3) % all.length],
      confidence,
      made: Math.max(due + 1, 1),
      due,
      status: 'pending',
    });
  }
  return { predictions: rows(tag, userId, now, list), categories };
}

/**
 * A four-month unlocked record from a plan of [confidences, answers, yes]
 * ranges: the yes answers are spread evenly through each range, the answers
 * are shuffled (seeded) over the days and dealt over the five built-in
 * categories, each with its own repeating titles. Every answer is logged the
 * evening before it is due, so none is same-day (D41). Four open ones.
 */
const SPREAD_TITLES: Record<Category, readonly string[]> = {
  work: ['The sprint review stays on Thursday', 'I send the report before noon', 'My manager replies by tonight'],
  health: ['I run before work', 'I sleep before 11', 'I drink no alcohol today'],
  finance: ['I spend under 20 on food today', 'The refund lands this week', 'I stay under the weekly budget'],
  social: ['Ana replies to my message today', 'At least four people come on Saturday', 'I call my sister tonight'],
  personal: ['I wake up before 8', 'I read for 30 minutes tonight', 'I tidy the desk before bed'],
};

function spreadRecord(
  tag: string,
  userId: string,
  now: Date,
  plan: ReadonlyArray<{ confidences: readonly number[]; n: number; yes: number }>,
  seed: number,
): ProfileData {
  const points: Array<{ confidence: number; yes: boolean }> = [];
  for (const { confidences, n, yes } of plan) {
    for (let i = 0; i < n; i++) {
      points.push({
        confidence: confidences[i % confidences.length],
        yes: Math.floor(((i + 1) * yes) / n) > Math.floor((i * yes) / n),
      });
    }
  }
  const rnd = seeded(seed);
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [points[i], points[j]] = [points[j], points[i]];
  }
  const cats: Category[] = ['work', 'health', 'finance', 'social', 'personal'];
  const list: Row[] = points.map((pt, i) => {
    const category = cats[i % cats.length];
    const due = 2 + Math.floor((i * 115) / points.length);
    return {
      title: SPREAD_TITLES[category][Math.floor(i / cats.length) % 3],
      category,
      confidence: pt.confidence,
      made: due + 1,
      due,
      status: pt.yes ? 'resolved_yes' : 'resolved_no',
    };
  });
  list.push({ title: SPREAD_TITLES.health[0], category: 'health', confidence: 70, made: 1, due: 0, status: 'pending' });
  list.push({ title: SPREAD_TITLES.work[1], category: 'work', confidence: 85, made: 2, due: 0, status: 'pending' });
  list.push({ title: SPREAD_TITLES.social[1], category: 'social', confidence: 60, made: 2, due: -3, status: 'pending' });
  list.push({ title: SPREAD_TITLES.finance[2], category: 'finance', confidence: 50, made: 1, due: -6, status: 'pending' });
  return { predictions: rows(tag, userId, now, list), categories: [] };
}

/** Too sure at 80–100% (30 at 85–95%, 18 happen) and too cautious at 40–60% (25 at 45–55%, 20 happen). */
function twoSided(tag: string, userId: string, now: Date): ProfileData {
  return spreadRecord(
    tag,
    userId,
    now,
    [
      { confidences: [10], n: 15, yes: 2 },
      { confidences: [30], n: 15, yes: 4 },
      { confidences: [45, 50, 55], n: 25, yes: 20 },
      { confidences: [65, 70, 75], n: 20, yes: 14 },
      { confidences: [85, 90, 95], n: 30, yes: 18 },
    ],
    23,
  );
}

/** Every range with 10 inside luck, the 80–100% one still 7 points off: "No clear lean". */
function noLean(tag: string, userId: string, now: Date): ProfileData {
  return spreadRecord(
    tag,
    userId,
    now,
    [
      { confidences: [10], n: 15, yes: 2 },
      { confidences: [30], n: 15, yes: 4 },
      { confidences: [45, 50, 55], n: 20, yes: 12 },
      { confidences: [65, 70, 75], n: 25, yes: 15 },
      { confidences: [85, 90, 95], n: 30, yes: 25 },
    ],
    29,
  );
}

function years(tag: string, userId: string, now: Date): ProfileData {
  const rnd = seeded(7);
  const confs = [15, 30, 50, 65, 75, 85, 95];
  // Each habit keeps its own category, as a person files it (playtest
  // 2026-11-12, run 7: cycling the two lists in step filed every walk
  // under Work).
  const habits: Array<[string, Category]> = [
    ['I tick off today’s walk', 'health'],
    ['The 7:40 tram is on time', 'personal'],
    ['I finish the crossword before lunch', 'personal'],
    ['My daughter calls on Sunday', 'social'],
    ['I stay under the weekly shopping budget', 'finance'],
  ];
  const list: Row[] = [];
  for (let d = 1000; d >= 1; d--) {
    const confidence = confs[d % confs.length];
    list.push({
      title: habits[d % habits.length][0],
      category: habits[d % habits.length][1],
      confidence,
      made: d + 1,
      due: d,
      status: rnd() < confidence / 100 ? 'resolved_yes' : 'resolved_no',
    });
  }
  list.push({ title: 'I tick off today’s walk', category: 'health', confidence: 85, made: 1, due: 0, status: 'pending' });
  return { predictions: rows(tag, userId, now, list), categories: [] };
}

/**
 * Every row a profile puts on the device, for this user at this moment.
 * `nonce` makes the ids unique to one load: profiles are guest only, so the
 * user id is the same on every device, and ids are global primary keys on the
 * server should the rows ever be signed in and pushed (see /dev/seed).
 */
export function buildProfile(
  id: ProfileId,
  userId: string,
  now: Date,
  nonce = 'fixed',
): ProfileData {
  const tag = `pt-${id}-${nonce}`;
  switch (id) {
    case 'day1':
      return day1(tag, userId, now);
    case 'first-week':
      return firstWeek(tag, userId, now);
    case 'first-week-school':
      return firstWeekSchool(tag, userId, now);
    case 'first-week-retired':
      return firstWeekRetired(tag, userId, now);
    case 'habit':
      return habit(tag, userId, now);
    case 'return':
      return returning(tag, userId, now);
    case 'so-far':
      return soFar(tag, userId, now);
    case 'threshold':
      return threshold(tag, userId, now);
    case 'long-time':
      return {
        predictions: buildDemoPredictions(userId, now).map((p) => ({
          ...p,
          id: `${tag}-${p.id}`,
        })),
        categories: [],
      };
    case 'two-sided':
      return twoSided(tag, userId, now);
    case 'no-lean':
      return noLean(tag, userId, now);
    case 'stress':
      return stress(tag, userId, now);
    case 'years':
      return years(tag, userId, now);
  }
}
