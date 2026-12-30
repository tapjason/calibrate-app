// Presentation helper for Calibration Wrapped. Pure and testable, like
// stats/ratingHeadline.ts and warmup/verdictCopy.ts.
//
// The load-bearing rule here: a recap window is usually small, and a verdict
// drawn from a handful of resolutions is noise wearing a conclusion's clothes.
// So `verdict` is null whenever the window is provisional, and the screen
// tells the activity story instead. Counts are always safe to print — they are
// facts, not inferences.
//
// A week almost never reaches MIN_N_OVERALL resolutions, so the weekly card is
// nearly always provisional. It must not read as "not enough data" every
// Sunday: it leads with counts and a receipt from the busiest bucket, and its
// provisional line points at the user's overall progress rather than asking
// for twenty resolutions inside seven days (DESIGN_SYSTEM §7.14).

import { closeToSaid, rangeLabel, recordRead } from '@/components/stats/chartTakeaway';
import { expectedPhrase } from '@/components/stats/expectedPhrase';
import { localCount } from '@/components/ui/count';
import { APP_NAME } from '@/constants/app';
import { BADGE_META } from '@/constants/badges';
import type { WrappedReceipt, WrappedSummary } from '@/engine/wrapped';
import { categoryLabel, categoryTitle } from '@/store/categoryStore';
import { MIN_N_OVERALL, type BadgeChange, type Category } from '@/types';

import { hiddenCountLine } from './cardCopy';
import type { BadgeProgress } from './nextBadgeCopy';

export interface WrappedStory {
  title: string;
  /** Plain counts — always safe to show. */
  stat: string;
  /**
   * The same fact split for the card: a big count, then what the user's own
   * numbers expected against what happened (roadmap step 48). Named for the
   * hit rate it replaced.
   */
  statCount: string;
  statRate: string | null;
  /** The calibration read, or null while the window is too small to support one. */
  verdict: string | null;
  /**
   * On the week's card, beside its own read: the read over every answer, as
   * Insights words it ("Across all 148 answers, you're too sure at
   * 80–100%."). Null without a week verdict or an all-time read.
   */
  allTime: string | null;
  /**
   * One factual line from the busiest confidence bucket ("You said 80–100% 3
   * times. 2 happened."). Counts only, so it shows provisional or not.
   */
  receipt: string | null;
  /** Why there is no verdict yet. Null once there is one. */
  provisionalNote: string | null;
  /** A closing line: calls at the unlikely end, or a nudge toward one. */
  note: string;
}

const TITLES = {
  week: 'Your week in predictions',
  year: 'Your year in predictions',
} as const;

const VERDICTS = {
  overconfident: 'you ran overconfident',
  underconfident: 'you ran underconfident',
  calibrated: 'you ran well calibrated',
} as const;

// The window, said first (2026-10-09): Today's all-time "You're overconfident
// at 80–100%" beside a week card's "You ran underconfident" read to a blind
// tester as a contradiction. Both are true, over different spans.
const WINDOW = { week: 'This week', year: 'This year' } as const;

// "Answered" (once "resolved"), not "came due": the week counts Yes and No answers given in it,
// so "Nothing came due" was false after a Can't tell (record audit, 2026-11-09).
const EMPTY_NOTE = {
  week: 'Nothing scored this week. Log a prediction and the story starts.',
  year: 'Nothing scored this year yet.',
} as const;

// With one already open, "Log a prediction" read as if it hadn't saved
// (blind playtest 2026-11-09b, finding 10).
const EMPTY_NOTE_WITH_OPEN = 'Nothing scored this week.';

/** The user's all-time progress toward an unlocked rating, from UserStat. */
export interface OverallProgress {
  resolved: number;
  provisional: boolean;
  /** The current daily streak (roadmap D2), for the card's streak line. */
  streak?: number;
  /**
   * Insights' chart read over every answer ("You're too sure at 80–100%"),
   * or null while it has none (chartVerdict).
   */
  lean?: string | null;
  /** The rating and its give-or-take, for the year's card (D62). */
  rating?: number | null;
  giveOrTake?: number;
}

/**
 * The recap's lead badge news (D62): "New this week: Silver in health."
 * or "Back to Bronze in health this week. A badge follows the record both
 * ways." The recaps led with the next badge in a category barely used and
 * left out one earned that week (blind playtest 2026-11-13d, finding 13).
 */
export function badgeNewsLine(change: BadgeChange, span: keyof typeof WINDOW): string {
  const when = span === 'week' ? 'this week' : 'this year';
  const name = `${BADGE_META[change.to].label} in ${categoryLabel(change.category)}`;
  const gained =
    BADGE_ORDER.indexOf(change.to) > BADGE_ORDER.indexOf(change.from);
  return gained
    ? `New ${when}: ${name}.`
    : `Back to ${name} ${when}. A badge follows the record both ways.`;
}

const BADGE_ORDER = ['guesser', 'tracker', 'forecaster', 'sharp', 'oracle'] as const;

/**
 * The rating on the year's card (D62): the year card left it out (blind
 * playtest 2026-11-13d, finding 13). "All time: calibration rating 87/100, give or
 * take 3, from 148 scored answers.", the share card's words, said as all-time
 * beside the year's own count (record audit). Null while provisional.
 */
function yearRatingLine(overall: OverallProgress | null | undefined): string | null {
  if (!overall || overall.provisional || overall.rating == null) return null;
  const take = overall.giveOrTake ?? 0;
  return (
    `All time: calibration rating ${Math.round(overall.rating)}/100` +
    (take > 0 ? `, give or take ${take}` : '') +
    `, from ${localCount(overall.resolved)} scored answers.`
  );
}

/** A streak this long or more goes on the card: one day isn't a run yet. */
export const MIN_STREAK_ON_CARD = 2;

/** "15-day streak" for the card (roadmap step 63), or null below the minimum. */
export function streakLine(overall?: OverallProgress | null): string | null {
  const streak = overall?.streak ?? 0;
  return streak >= MIN_STREAK_ON_CARD ? `${localCount(streak)}-day streak` : null;
}

export function wrappedStory(
  summary: WrappedSummary,
  overall?: OverallProgress | null,
  /**
   * Open predictions due within the coming week. An empty week with some on
   * the way says what will be there (DESIGN_SYSTEM §7.14), not "nothing".
   */
  upcoming = 0,
  /** Whether any prediction is open at all, however far off its due date. */
  hasOpen = false,
): WrappedStory {
  const { span, resolved } = summary;

  if (resolved === 0 && span === 'week' && upcoming > 0) {
    const plural = upcoming === 1 ? 'prediction' : 'predictions';
    return {
      title: TITLES[span],
      stat: `${upcoming} ${plural} on the way`,
      statCount: `${upcoming} on the way`,
      statRate: null,
      verdict: null,
      allTime: null,
      receipt: null,
      provisionalNote: null,
      // D76 (the voice pass, 2026-11-23).
      note: `${localCount(upcoming)} ${plural} ${upcoming === 1 ? 'comes' : 'come'} due this week. This fills in as you answer ${upcoming === 1 ? 'it' : 'them'}.`,
    };
  }

  if (resolved === 0) {
    return {
      title: TITLES[span],
      stat: 'Nothing scored yet',
      statCount: 'Nothing scored yet',
      statRate: null,
      verdict: null,
      allTime: null,
      receipt: null,
      provisionalNote: null,
      note: span === 'week' && hasOpen ? EMPTY_NOTE_WITH_OPEN : EMPTY_NOTE[span],
    };
  }

  const plural = resolved === 1 ? 'prediction' : 'predictions';
  const expected = expectedLine(summary);
  const verdict = summary.score_is_provisional ? null : verdictLine(summary, span);

  return {
    title: TITLES[span],
    stat: expected
      ? `${localCount(resolved)} ${plural} scored. ${expected}`
      : `${localCount(resolved)} ${plural} scored`,
    statCount: `${localCount(resolved)} scored`,
    statRate: expected,
    verdict,
    allTime:
      span === 'week' ? (verdict ? allTimeLine(overall) : null) : yearRatingLine(overall),
    receipt: summary.receipt ? receiptLine(summary.receipt) : null,
    provisionalNote: summary.score_is_provisional
      ? provisionalLine(summary, overall)
      : null,
    note: rangeNote(summary),
  };
}

/**
 * The window's calibration read, by D89's one rule (`recordRead`, the Stats
 * chart title's `chartRead` with the pooled answers beside it): a range with
 * 10 answers that leans decides, both sides when both (headlineRange,
 * bothSides). Averages alone can cancel — underconfident in the middle and
 * overconfident at the top averages out to "well calibrated" while Stats says
 * "overconfident at 80–100%" — so the averages name a lean only when no range
 * has 10, and say "on average"; with a range at 10 and none leaning they never
 * do (1.3.0, A1). "Well calibrated" only for the `close` read, without a range
 * (audit ruling N-5). Trends' rows and trivia's headline share the helper.
 */
function verdictLine(summary: WrappedSummary, span: keyof typeof WINDOW): string {
  const w = WINDOW[span];
  // The pooled answers come from the same buckets (recordRead): the window's
  // own mean, share and lean, as `summary` carries them. Printed from the
  // read, so the numbers and the words can't part.
  const read = recordRead(summary.buckets);
  const stated = Math.round(read.pooled.statedPercent);
  const hitRate = Math.round(read.pooled.happenedPercent);
  // "happened", never "right": a 15% call that doesn't happen isn't wrong
  // (playtest 2026-11-04b, run 5).
  const averages = `${stated}% confident on average, and ${hitRate}% happened.`;
  // "Well calibrated" only when the averages are close. A gap the luck rule
  // lets pass (D35) is "no clear lean", as the Warm-up says: "well
  // calibrated — 66% confident, right 81%" read as a contradiction to three
  // blind testers (2026-11-04, runs 2, 3 and 4).
  // When the averages agree, the gap is a range's, not theirs: "70% and 70%
  // happened… luck often moves it that far" pointed at a gap of nothing
  // (blind playtest 2026-11-13c, finding 18). Not "luck" there: a range can
  // miss a lean by the 5-point floor, not by luck (record audit 2026-11-13).
  // D76 (the voice pass, 2026-11-23): "This week, no clear lean. You said
  // about 70%, and 66% happened.", without the sentence on the ranges further
  // off. With the averages apart, luck still says why it isn't a lean.
  const saidAbout = `You said about ${stated}%, and ${hitRate}% happened.`;
  // Never of a gap luck doesn't explain (1.3.0, a loose end from A1): at
  // large counts the averages can sit exactly 5 points apart, which the lean
  // rule's floor keeps calibrated while luck rarely moves them that far
  // (`pooled.beyondLuck`). Then the sentence stops at what was said.
  const noLean = () =>
    closeToSaid(stated, hitRate) || read.pooled.beyondLuck
      ? `${w}, no clear lean. ${saidAbout}`
      : `${w}, no clear lean. ${saidAbout} On ${summary.resolved} answers, luck often moves it that far.`;

  switch (read.kind) {
    // Both sides, as Insights names them (D37): the year card named only
    // "overconfident at 80–100%" over the same 148 answers Insights read as
    // too sure there and too cautious at 60–80% (playtest 2026-11-03, run 4).
    case 'both':
      return `${w}, you ran too sure at ${rangeLabel(read.sure)} and too cautious at ${rangeLabel(read.cautious)}.`;
    // A range that leans before any range inside luck (headlineRange, D35).
    case 'lean':
      return `${w}, ${VERDICTS[read.direction]} at ${rangeLabel(read.range)}.`;
    // No range has 10: the whole window's lean, said as its average.
    case 'pooled_lean':
      return `${w}, ${VERDICTS[read.direction]} — ${averages}`;
    // As Insights (D57): every range with 10 and the averages fewer than 5
    // whole points off (`closeToSaid`; exactly 5 reads "no clear lean").
    case 'close':
      return `${w}, ${VERDICTS.calibrated} — ${averages}`;
    // Ranges with 10, none leaning, while the answers taken together lean
    // beyond luck (D89 row 3b, the cost it names), or sit outside luck by the
    // floor alone (`beyondLuck`, exactly 5 apart at large counts): "luck
    // often moves it that far" would be false of the averages, so the
    // sentence says where the lean isn't shown.
    case 'no_lean':
      return read.pooled.direction !== 'calibrated' || read.pooled.beyondLuck
        ? `${w}, no clear lean in any one range. ${saidAbout}`
        : noLean();
    // No range has 10 and the averages don't lean: never "well calibrated",
    // which no range has enough answers to vouch for (D89 row 4b).
    case 'pooled_no_lean':
      return noLean();
  }
}

/**
 * The week's read set against the whole record (decided 2026-11-03). "This
 * week, you ran underconfident" beside Insights' "too sure at 80–100%" read
 * as a contradiction to two blind testers (2026-11-03, runs 2 and 4): both
 * are right, over different spans, and only the week's said which it was.
 */
function allTimeLine(overall: OverallProgress | null | undefined): string | null {
  if (!overall?.lean || overall.provisional) return null;
  const read = overall.lean.charAt(0).toLowerCase() + overall.lean.slice(1);
  // "scored": Insights counts a Can't tell among the answers, this doesn't.
  return `Across all ${localCount(overall.resolved)} scored answers, ${read}.`;
}

/**
 * Why there's no verdict. A year can plausibly reach the minimum, so it gets
 * the countdown. A week can't, so it points at the unlock that is actually in
 * reach — the overall rating — or, once that's unlocked, at where it lives.
 */
function provisionalLine(
  summary: WrappedSummary,
  overall: OverallProgress | null | undefined,
): string {
  if (summary.span === 'year') {
    const toGo = MIN_N_OVERALL - summary.resolved;
    return `${toGo} more scored ${toGo === 1 ? 'answer' : 'answers'} and this year earns a calibration read.`;
  }
  if (overall?.provisional) {
    return `${overall.resolved} of ${MIN_N_OVERALL} scored answers toward your first calibration rating.`;
  }
  return 'A week is too short for a verdict. Your all-time calibration rating has the full story.';
}


/**
 * "6 happened. You expected about 5." The card's second line (roadmap step
 * 48), in place of "86% came in": a hit rate rewards safe calls, which is
 * correctness, and the app rewards calibration (CLAUDE.md). Expected against
 * happened is the calibration comparison told in counts, so it is honest at
 * any sample size and makes no verdict. The sum itself comes from the engine;
 * this only rounds it for reading.
 *
 * Outcome first: the other order put two numbers side by side ("about 4. 6
 * happened"), which read as 4.6 on the card.
 *
 * Null for a single resolution, where the receipt line already says it.
 */
export function expectedLine(summary: Pick<WrappedSummary, 'resolved' | 'happened' | 'expected'>): string | null {
  if (summary.resolved < 2) return null;
  // No-break spaces keep the number with its words: on the card, "about"
  // ended one line and "4." stood alone on the next.
  const expected = expectedPhrase(summary.expected);
  const happened = summary.happened === 0 ? 'None' : localCount(summary.happened);
  return `${happened} happened. You expected ${expected}.`;
}

/** "You said 80–100% 3 times. 2 happened." Bucket labels match TrendsPanel. */
export function receiptLine(receipt: WrappedReceipt): string {
  const { low, high, said, happened } = receipt;
  const range = `${low}–${high}%`;
  if (said === 1) {
    return `You said ${range} once. ${happened === 1 ? 'It happened.' : "It didn’t."}`;
  }
  const outcome =
    happened === said
      ? said === 2
        ? 'Both happened.'
        : `All ${said} happened.`
      : happened === 0
        ? 'None of them happened.'
        : `${happened} of ${said} happened.`;
  return `You said ${range} ${said} times. ${outcome}`;
}

/** Below this stated confidence, a call is at the unlikely end (the 0–20 and 20–40 bands). */
const UNLIKELY_BELOW = 40;

/**
 * The closing line is about range, not a band (roadmap D23, 2026-10-10): a
 * score built only from confident calls measures only that end, so the calls
 * under 40% get the last word, counted when present and asked for when absent.
 * It used to praise 35–65% "honest-uncertainty" calls, which paid for a number.
 */
function rangeNote(summary: WrappedSummary): string {
  // The span by name: "this time" read oddly on a year (playtest 2026-11-05).
  const when = summary.span === 'week' ? 'this week' : 'this year';
  const n = summary.buckets
    .filter((b) => b.low < UNLIKELY_BELOW)
    .reduce((sum, b) => sum + b.total_resolved, 0);
  if (n === 0) {
    // "Answered" (D62): an open 30% call logged an hour before made "nothing
    // under 40%" read as wrong (blind playtest 2026-11-13d, run 1).
    return `Nothing under 40% answered ${when}. Log something you think won’t happen.`;
  }
  const plural = n === 1 ? 'call' : 'calls';
  return `${n} ${plural} under 40% ${when}. The unlikely end keeps your calibration rating honest.`;
}

/** What the recap card is drawn from: the props `WrappedCard` takes, less its look. */
export interface WrappedShareInput {
  summary: WrappedSummary;
  overall?: OverallProgress | null;
  upcoming?: number;
  hasOpen?: boolean;
  /** The badge closest to hand (nextBadgeProgress), among the card's categories. */
  badge?: BadgeProgress | null;
  /** A badge gained or lost over the span (D62), among the card's categories. */
  badgeNews?: BadgeChange | null;
  /** Categories left off the cards (cardHiddenCategories, D42). */
  hidden?: ReadonlySet<Category>;
}

const NONE_HIDDEN: ReadonlySet<Category> = new Set();

/**
 * The recap card as text (1.3.0 C2), so its share can carry the App Store
 * link an image can't. Only the card's own lines, in the card's order and in
 * its words (`WrappedCard`): the title beside the name in its footer, as the
 * category card's text opens, then the count, what was expected, the streak,
 * the receipt, the read, the badge line, each category shown with its count,
 * how many are left off, the two surest calls and the closing note. Never a
 * prediction's words, whatever the titles switch says (DESIGN_SYSTEM §7.5:
 * the plain-text share carries no titles), and no category the person left
 * off (D42): the same `hidden` the card reads, its news and next badge
 * already chosen among the categories shown.
 *
 *   Your week in predictions · Fairly Sure
 *   4 scored
 *   3 happened. You expected 3 or 4.
 *   You said 60–80% 3 times. 2 of 3 happened.
 *   12 of 20 scored answers toward your first calibration rating.
 *   Health, 3 scored; Work, 1 scored
 *   Surest call that happened: 80%
 *   Nothing under 40% answered this week. Log something you think won’t happen.
 *   https://apps.apple.com/app/apple-store/id…?pt=…&ct=share-weekly-text&mt=8
 *
 * The link (`appStoreLink(shareCampaign('weekly' | 'yearly', 'text'))`) is the
 * last line, and absent while the app has no App Store id.
 */
export function wrappedShareText(input: WrappedShareInput, link: string | null = null): string {
  const {
    summary,
    overall,
    upcoming = 0,
    hasOpen = false,
    badge = null,
    badgeNews = null,
    hidden = NONE_HIDDEN,
  } = input;
  const story = wrappedStory(summary, overall, upcoming, hasOpen);
  const shown = summary.categories.filter((c) => !hidden.has(c.category));
  const lines = [
    `${story.title} · ${APP_NAME}`,
    story.statCount,
    story.statRate,
    streakLine(overall),
    story.receipt,
    story.verdict,
    story.allTime,
    story.provisionalNote,
    // The news leads in the next badge's place, as on the card.
    badgeNews ? badgeNewsLine(badgeNews, summary.span) : (badge?.text ?? null),
    shown.length > 0
      ? shown.map((c) => `${categoryTitle(c.category)}, ${c.resolved} scored`).join('; ')
      : null,
    hiddenCountLine(summary.categories.filter((c) => hidden.has(c.category)).length),
    summary.boldest_hit ? `Surest call that happened: ${summary.boldest_hit.confidence}%` : null,
    summary.biggest_miss ? `Surest call that didn’t happen: ${summary.biggest_miss.confidence}%` : null,
    story.note,
    link,
  ];
  return lines.filter((line): line is string => Boolean(line)).join('\n');
}

/** What a screen reader hears for the Wrapped card: one element (step 45). */
export function wrappedCardSummary(story: WrappedStory, streak: string | null = null): string {
  return [
    story.title,
    story.stat,
    streak,
    story.verdict,
    story.allTime,
    story.receipt,
    story.provisionalNote,
    story.note,
  ]
    .filter((part): part is string => Boolean(part))
    .map((part) => part.replace(/[.\s]+$/, ''))
    .join('. ')
    .concat('.');
}
