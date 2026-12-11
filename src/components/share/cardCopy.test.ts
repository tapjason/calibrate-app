import { chartTakeaway } from '@/components/stats/chartTakeaway';
import { computeCalibrationPoints, type CalibrationPoint } from '@/engine/calibration';
import { useCategoryStore } from '@/store/categoryStore';
import type { BucketStat, CategoryStat, ShareCard, UserStat } from '@/types';

import {
  buildShareCard,
  cardHiddenCategories,
  cardLeanLine,
  hiddenLine,
  identityCardSummary,
  shareHeadline,
  shareLines,
  shareSubline,
  shareText,
  showsRanges,
  SQUARES_KEY,
} from './cardCopy';

function userStat(over: Partial<UserStat> = {}): UserStat {
  return {
    user_id: 'u1',
    calibration_rating: 88.4,
    total_predictions: 60,
    total_resolved: 55,
    current_streak: 3,
    rating_is_provisional: false,
    ...over,
  };
}

function categoryStat(over: Partial<CategoryStat> = {}): CategoryStat {
  return {
    user_id: 'u1',
    category: 'health',
    predictions_made: 20,
    predictions_resolved: 20,
    calibration_score: 88,
    score_is_provisional: false,
    badge_level: 'sharp',
    ...over,
  };
}

describe('buildShareCard', () => {
  it('returns null with no stats to show', () => {
    expect(buildShareCard(null, [])).toBeNull();
    expect(buildShareCard(userStat(), [])).toBeNull();
  });

  it('ignores categories with nothing resolved yet', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({ category: 'finance', predictions_resolved: 0 }),
    ]);
    expect(card).toBeNull();
  });

  it('orders categories strongest badge first', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({ category: 'finance', badge_level: 'guesser' }),
      categoryStat({ category: 'health', badge_level: 'sharp' }),
      categoryStat({ category: 'work', badge_level: 'tracker' }),
    ]);
    expect(card?.categories.map((c) => c.category)).toEqual([
      'health',
      'work',
      'finance',
    ]);
  });

  it('breaks badge ties on the better-evidenced category', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({
        category: 'work',
        badge_level: 'tracker',
        predictions_resolved: 20,
      }),
      categoryStat({
        category: 'social',
        badge_level: 'tracker',
        predictions_resolved: 45,
      }),
    ]);
    expect(card?.categories[0].category).toBe('social');
  });

  it('names the weakest unlocked score as the contrast within a tier', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({ category: 'health', badge_level: 'sharp', predictions_resolved: 55 }),
      categoryStat({
        category: 'finance',
        badge_level: 'tracker',
        predictions_resolved: 24,
        calibration_score: 62,
      }),
      categoryStat({
        category: 'social',
        badge_level: 'tracker',
        predictions_resolved: 25,
        calibration_score: 68,
      }),
    ]);
    expect(shareLines(card!).contrast).toBe('Bronze in finance');
  });

  // CLAUDE.md: never present a number built on noise — least of all on the
  // most public artifact the app produces.
  it('withholds a provisional rating from the card', () => {
    const card = buildShareCard(
      userStat({ rating_is_provisional: true, total_resolved: 8 }),
      [categoryStat()],
    );
    expect(card?.rating).toBeNull();
  });

  it('rounds a settled rating for display', () => {
    const card = buildShareCard(userStat(), [categoryStat()]);
    expect(card?.rating).toBe(88);
  });
});

describe('shareHeadline', () => {
  it('contrasts the best and the weakest category past the count gate', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({ category: 'health', badge_level: 'sharp' }),
      categoryStat({ category: 'work', badge_level: 'tracker' }),
      categoryStat({ category: 'finance', badge_level: 'guesser' }),
    ])!;
    // Roadmap D27: finance, a Guesser (fewer than 20 answered), isn't named.
    expect(shareHeadline(card)).toBe('Gold in health · Bronze in work');
  });

  it('stands alone when there is only one category to show', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({ category: 'health', badge_level: 'forecaster' }),
    ])!;
    expect(shareHeadline(card)).toBe('Silver in health');
  });
});

describe('shareSubline', () => {
  it('prints the rating once it has settled', () => {
    const card = buildShareCard(userStat(), [categoryStat()])!;
    expect(shareSubline(card)).toBe(
      'Calibration rating 88/100 from 55 scored answers',
    );
  });

  it('counts down to the threshold while provisional', () => {
    const card = buildShareCard(
      userStat({ rating_is_provisional: true, total_resolved: 8 }),
      [categoryStat()],
    )!;
    expect(shareSubline(card)).toBe(
      '12 more scored answers until my calibration rating unlocks',
    );
  });
});

describe('shareText', () => {
  const bucket = (low: number, direction: BucketStat['direction']): BucketStat => ({
    low,
    high: low + 20,
    total_resolved: 10,
    resolved_yes: 5,
    stated_confidence_mean: low + 10,
    actual_rate: 0.5,
    bucket_error: 0,
    direction,
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
  });
  const card = (rating: number | null): ShareCard => ({
    categories: [
      { category: 'health', badge_level: 'sharp' },
      { category: 'finance', badge_level: 'tracker' },
    ],
    rating,
    total_resolved: 40,
  });

  it('is Wordle-style once the rating is unlocked: one square per band', () => {
    const text = shareText(card(81), [
      bucket(20, 'calibrated'),
      bucket(40, 'calibrated'),
      bucket(60, 'overconfident'),
      bucket(80, 'underconfident'),
    ]);
    expect(text).toBe(
      'My calibration · Fairly Sure\nGold in health · Bronze in finance\n⬜🟩🟩🟧🟦 calibration rating 81\n' +
        SQUARES_KEY,
    );
  });

  // Step 173: a key under the squares, in the chart's words (🟩 is "no clear
  // lean", D57), so colour doesn't carry them alone; none without squares.
  it('says what the squares mean under them, and only with them', () => {
    expect(SQUARES_KEY).toBe(
      'Low to high: 🟩 no clear lean · 🟧 too sure · 🟦 too cautious · ⬜ under 10 answers',
    );
    const thin = (low: number) => ({ ...bucket(low, 'overconfident'), total_resolved: 8 });
    expect(shareText(card(81), [thin(60), thin(80)])).not.toContain(SQUARES_KEY);
    expect(shareText(card(null), [bucket(80, 'overconfident')])).not.toContain(SQUARES_KEY);
  });

  // The owner's note #61: the card's strip became one sentence; the text
  // share keeps its squares and their key as they were.
  it('keeps its squares and key, and carries no lean sentence of its own', () => {
    const buckets = [bucket(60, 'calibrated'), bucket(80, 'overconfident')];
    const text = shareText(card(81), buckets);
    expect(text.split('\n')[2]).toBe('⬜⬜⬜🟩🟧 calibration rating 81');
    expect(text).toContain(SQUARES_KEY);
    expect(text).not.toMatch(/I’m|No clear lean at/);
  });

  // Roadmap D58: a range under 10 answers shows no lean, here as on the card.
  it('gives a range under 10 answers the white square', () => {
    const thin = { ...bucket(80, 'overconfident'), total_resolved: 9 };
    const text = shareText(card(81), [bucket(60, 'calibrated'), thin]);
    expect(text.split('\n')[2]).toBe('⬜⬜⬜🟩⬜ calibration rating 81');
  });

  // Roadmap D58 (owner, 2026-11-10): all white squares say nothing, so
  // none until some range has 10; the score stays.
  it('drops the squares, keeping the score, while every range is under 10', () => {
    const thin = (low: number) => ({ ...bucket(low, 'overconfident'), total_resolved: 8 });
    const text = shareText({ ...card(81), give_or_take: 3 }, [thin(60), thin(80)]);
    expect(text.split('\n')[2]).toBe('Calibration rating 81, give or take 3');
    expect(text).not.toMatch(/⬜/);
  });

  // CLAUDE.md: never publish a verdict built on noise.
  it('drops the squares and score while provisional', () => {
    const text = shareText(card(null), [bucket(80, 'overconfident')]);
    expect(text).not.toMatch(/score \d|rating \d|🟧/);
    expect(text).toContain('40 answers scored so far');
  });

  // Playtest 2026-11-13c, finding 17: "1 answers scored so far".
  it('says one answer in the singular', () => {
    const text = shareText({ ...card(null), total_resolved: 1 }, []);
    expect(text).toContain('\n1 answer scored so far');
  });

  it('never carries a prediction title', () => {
    const text = shareText(card(81), []);
    expect(text.split('\n')).toHaveLength(3);
  });

  // GROWTH §0 step 1: the name alone doesn't find the app in the store.
  it('ends on the App Store link when there is one', () => {
    const link = 'https://apps.apple.com/app/apple-store/id1?pt=2&ct=share-card-text&mt=8';
    const text = shareText(card(81), [], link);
    expect(text.split('\n')).toHaveLength(4);
    expect(text.endsWith(`\n${link}`)).toBe(true);
    expect(shareText(card(81), [], null).split('\n')).toHaveLength(3);
  });
});

describe('shareLines', () => {
  const card = (levels: Array<[string, string]>): ShareCard => ({
    categories: levels.map(([category, badge_level]) => ({
      category: category as ShareCard['categories'][number]['category'],
      badge_level: badge_level as ShareCard['categories'][number]['badge_level'],
    })),
    rating: null,
    total_resolved: 30,
  });

  it('splits best and worst into an identity line and a contrast line', () => {
    expect(shareLines(card([['health', 'sharp'], ['finance', 'tracker']]))).toEqual({
      identity: 'Gold in health',
      contrast: 'Bronze in finance',
    });
  });

  // Roadmap D27: Guesser means fewer than 20 answered, so it's never named.
  it('never names a Guesser as the contrast', () => {
    expect(shareLines(card([['health', 'sharp'], ['finance', 'guesser']]))).toEqual({
      identity: 'Gold in health',
      contrast: null,
    });
  });

  it('reads "Calibrating" until a category is past the count gate', () => {
    expect(shareLines(card([['work', 'guesser'], ['health', 'guesser']]))).toEqual({
      identity: 'Calibrating',
      contrast: null,
    });
  });

  it('draws no contrast when the tiers are the same', () => {
    expect(shareLines(card([['work', 'tracker'], ['health', 'tracker']])).contrast).toBeNull();
  });

  it('draws no contrast with a single category', () => {
    expect(shareLines(card([['work', 'tracker']]))).toEqual({
      identity: 'Bronze in work',
      contrast: null,
    });
  });
});

describe('shareSubline plural', () => {
  it('says "1 more scored answer", not "answers"', () => {
    expect(
      shareSubline({ categories: [], rating: null, total_resolved: 19 }),
    ).toBe('1 more scored answer until my calibration rating unlocks');
  });
});

// Roadmap step 45: the card is a picture; its summary says it in words,
// including each category's tier, which the chips show by emblem alone.
describe('identityCardSummary', () => {
  it('reads the headline, the score and every category with its tier', () => {
    const card = buildShareCard(userStat(), [
      categoryStat({ category: 'health', badge_level: 'sharp' }),
      categoryStat({ category: 'finance', badge_level: 'guesser', calibration_score: 62 }),
    ])!;
    // The lines name gated tiers only (D27); the chips, read in full, show all.
    expect(identityCardSummary(card)).toBe(
      'Share card. Gold in health. ' +
        'Calibration rating 88/100 from 55 scored answers. ' +
        'By category: Gold in health, Getting started in finance.',
    );
  });
});

// Decided 2026-11-03 (playtest run 4): the card carries the rating's
// give-or-take, and says when categories were left off it.
describe('the honest card', () => {
  it('prints the give-or-take beside the rating', () => {
    const card = buildShareCard(userStat(), [categoryStat()], { giveOrTake: 3.4 })!;
    expect(shareSubline(card)).toBe(
      'Calibration rating 88/100, give or take 3, from 55 scored answers',
    );
    // No ranges to show (D58), so no squares before it.
    expect(shareText(card, [])).toContain('Calibration rating 88, give or take 3');
  });

  it('prints no give-or-take while the rating is provisional, or when it is 0', () => {
    const provisional = buildShareCard(
      userStat({ rating_is_provisional: true, total_resolved: 8 }),
      [categoryStat()],
      { giveOrTake: 9 },
    )!;
    expect(provisional.give_or_take).toBeUndefined();
    const exact = buildShareCard(userStat(), [categoryStat()], { giveOrTake: 0 })!;
    expect(shareSubline(exact)).toBe('Calibration rating 88/100 from 55 scored answers');
  });

  it('says how many categories were left off', () => {
    const one = buildShareCard(userStat(), [categoryStat()], { hiddenCount: 1 })!;
    expect(hiddenLine(one)).toBe('1 category not shown (still counted)');
    const two = buildShareCard(userStat(), [categoryStat()], { hiddenCount: 2 })!;
    expect(hiddenLine(two)).toBe('2 categories not shown (still counted)');
    expect(shareText(two, []).split('\n')).toContain('2 categories not shown (still counted)');
    expect(identityCardSummary(two)).toMatch(/2 categories not shown \(still counted\)\.$/);
    expect(hiddenLine(buildShareCard(userStat(), [categoryStat()])!)).toBeNull();
  });
});

// Roadmap D54 (blind playtest 2026-11-09b, finding 10).
describe('shareLines and shareSubline, the headline that agrees with itself', () => {
  const card = (levels: Array<[string, string]>, rating: number | null): ShareCard => ({
    categories: levels.map(([category, badge_level]) => ({
      category: category as ShareCard['categories'][number]['category'],
      badge_level: badge_level as ShareCard['categories'][number]['badge_level'],
    })),
    rating,
    total_resolved: 148,
    give_or_take: rating === null ? undefined : 3,
  });

  it('names every category at the top tier', () => {
    expect(shareLines(card([['health', 'forecaster'], ['finance', 'forecaster'], ['work', 'tracker']], 80))).toEqual({
      identity: 'Silver in health and finance',
      contrast: 'Bronze in work',
    });
    expect(
      shareLines(card([['health', 'tracker'], ['finance', 'tracker'], ['work', 'tracker'], ['social', 'tracker']], 80))
        .identity,
    ).toBe('Bronze in health and 3 more');
  });

  it("pairs two names only when both are short, so a person's own long name doesn't shrink the card", () => {
    useCategoryStore.setState({
      defs: [
        { id: 'finance', user_id: 'u1', name: 'Grandchildren visits', icon: null, hidden: false, position: 0, created_at: '2026-01-01T00:00:00.000Z' },
      ],
    });
    expect(shareLines(card([['health', 'forecaster'], ['finance', 'forecaster']], 80)).identity).toBe(
      'Silver in health and 1 more',
    );
    useCategoryStore.setState({ defs: [] });
  });

  it('leads with the rating, once, when it is unlocked and no category has a badge', () => {
    const c = card([['health', 'guesser']], 89);
    expect(shareLines(c)).toEqual({ identity: 'Calibration rating 89/100', contrast: null });
    expect(shareSubline(c)).toBe('Give or take 3, from 148 scored answers');
    // The text share doesn't say the score a second time.
    expect(shareText(c, []).match(/89/g)).toHaveLength(1);
    expect(shareLines(card([['health', 'guesser']], null)).identity).toBe('Calibrating');
  });
});

// The owner's note #61: the card's strip and its key became one sentence,
// Insights' chart title in the first person, from the chart's own read.
describe('cardLeanLine (the owner’s note #61)', () => {
  /** `n` answers at `confidence`, the first `yes` of them happened. */
  const calls = (confidence: number, n: number, yes: number): CalibrationPoint[] =>
    Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
  // Through the engine, so the luck rule (D35) decides what leans.
  const bucketsOf = (...groups: CalibrationPoint[][]) =>
    computeCalibrationPoints(groups.flat()).buckets;
  const cardOf = (rating: number | null): ShareCard => ({
    categories: [{ category: 'health', badge_level: 'sharp' }],
    rating,
    total_resolved: 148,
  });

  /**
   * What Insights' chart title says over the same buckets, in the card's
   * voice, or null where Insights has no verdict. Worded here on its own, so
   * the card can't pass by sharing a bug with the code it is checked against.
   */
  function insightsAsMe(buckets: readonly BucketStat[], provisional: boolean): string | null {
    const t = chartTakeaway(buckets, provisional);
    return t.lean === null ? null : `${t.title.replace(/^You’re /, 'I’m ')}.`;
  }

  const FIXTURES: Array<[string, BucketStat[], string | null]> = [
    ['one range too sure', bucketsOf(calls(88, 60, 45)), 'I’m overconfident at 80–100%.'],
    ['one range too cautious', bucketsOf(calls(65, 40, 39)), 'I’m underconfident at 60–80%.'],
    [
      'both sides',
      bucketsOf(calls(88, 40, 20), calls(65, 40, 39)),
      'I’m too sure at 80–100% and too cautious at 60–80%.',
    ],
    ['well calibrated in one range', bucketsOf(calls(70, 20, 14)), 'I’m well calibrated at 60–80%.'],
    [
      'well calibrated in every range',
      bucketsOf(calls(70, 20, 14), calls(88, 20, 18)),
      'I’m well calibrated overall.',
    ],
    ['no clear lean in one range', bucketsOf(calls(66, 21, 12)), 'No clear lean at 60–80%.'],
    [
      'no clear lean across ranges',
      bucketsOf(calls(66, 21, 12), calls(88, 20, 18)),
      'No clear lean overall yet.',
    ],
    // Ruling N-6 (1.3.0): ranges close, the pooled answers 5 or more apart
    // (design fixture F6, and the same with one range at 10).
    [
      'ranges close, the answers together apart',
      bucketsOf(calls(70, 20, 14), calls(90, 12, 11), calls(30, 9, 8)),
      'No clear lean overall yet.',
    ],
    ['one range close, the answers together apart', bucketsOf(calls(70, 20, 14), calls(30, 9, 8)), 'No clear lean yet.'],
    ['nothing with 10 answers', bucketsOf(calls(66, 9, 5), calls(88, 8, 4)), null],
    ['no answers', [], null],
  ];

  it.each(FIXTURES)('%s', (_label, buckets, expected) => {
    expect(cardLeanLine(cardOf(87), buckets)).toBe(expected);
  });

  it.each(FIXTURES)(
    '%s: Insights’ title in the first person, or nothing exactly when the strip had nothing',
    (_label, buckets) => {
      for (const rating of [87, null]) {
        const card = cardOf(rating);
        const line = cardLeanLine(card, buckets);
        expect(line).toBe(insightsAsMe(buckets, rating === null));
        expect(line === null).toBe(!showsRanges(card, buckets));
      }
    },
  );

  // CLAUDE.md: never publish a verdict built on noise.
  it('says nothing while the rating is provisional, whatever the ranges', () => {
    expect(cardLeanLine(cardOf(null), bucketsOf(calls(88, 60, 45)))).toBeNull();
    expect(cardLeanLine(cardOf(null), bucketsOf(calls(88, 40, 20), calls(65, 40, 39)))).toBeNull();
  });

  it('agrees with Insights over many records, by the one lean rule', () => {
    let seed = 20261205;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 300; trial++) {
      const points: CalibrationPoint[] = [];
      for (const low of [0, 20, 40, 60, 80]) {
        if (rnd() < 0.4) continue;
        const n = 1 + Math.floor(rnd() * 40);
        const confidence = Math.min(100, low + Math.floor(rnd() * 20));
        const rate = rnd();
        for (let i = 0; i < n; i++) points.push({ confidence, yes: rnd() < rate });
      }
      if (points.length === 0) continue;
      const { buckets } = computeCalibrationPoints(points);
      const card = cardOf(trial % 3 === 0 ? null : 87);
      const line = cardLeanLine(card, buckets);
      expect(line).toBe(insightsAsMe(buckets, card.rating === null));
      expect(line === null).toBe(!showsRanges(card, buckets));
    }
  });

  // VoiceOver hears the line as it is printed, where the strip's per-range
  // words were.
  it('is said in the card’s one label, after the receipt', () => {
    expect(identityCardSummary(cardOf(87), bucketsOf(calls(88, 60, 45)))).toBe(
      'Share card. Gold in health. Calibration rating 87/100 from 148 scored answers. ' +
        'I’m overconfident at 80–100%. By category: Gold in health.',
    );
    const quiet = identityCardSummary(cardOf(87), bucketsOf(calls(66, 9, 5)));
    expect(quiet).toBe(
      'Share card. Gold in health. Calibration rating 87/100 from 148 scored answers. By category: Gold in health.',
    );
    expect(identityCardSummary(cardOf(null), bucketsOf(calls(88, 60, 45)))).not.toMatch(/I’m|lean/);
  });
});

describe('buildShareCard with every category left off (code review, step 179)', () => {
  const stat = (category: string) =>
    ({
      user_id: 'u1',
      category,
      predictions_made: 25,
      predictions_resolved: 25,
      calibration_score: 85,
      score_is_provisional: false,
      badge_level: 'forecaster',
    }) as never;
  const user = (provisional: boolean) =>
    ({
      user_id: 'u1',
      calibration_rating: 86.6,
      total_predictions: 25,
      total_resolved: provisional ? 12 : 25,
      current_streak: 1,
      rating_is_provisional: provisional,
    }) as never;

  it('keeps the rating and how many are off', () => {
    const card = buildShareCard(user(false), [], { hiddenCount: 2 })!;
    expect(card.categories).toEqual([]);
    expect(shareLines(card)).toEqual({ identity: 'Calibration rating 87/100', contrast: null });
    expect(hiddenLine(card)).toBe('2 categories not shown (still counted)');
    expect(shareLines(buildShareCard(user(true), [], { hiddenCount: 1 })!).identity).toBe('Calibrating');
  });

  it('is still nothing with no answers at all', () => {
    expect(buildShareCard(user(false), [])).toBeNull();
    expect(buildShareCard(user(false), [stat('work')], { hiddenCount: 1 })!.categories).toHaveLength(1);
  });
});

describe('identityCardSummary with no categories (code review, step 179)', () => {
  it('says no empty list', () => {
    const card = buildShareCard(
      {
        user_id: 'u1',
        calibration_rating: 86.6,
        total_predictions: 25,
        total_resolved: 25,
        current_streak: 1,
        rating_is_provisional: false,
      },
      [],
      { hiddenCount: 2 },
    )!;
    const said = identityCardSummary(card);
    expect(said).not.toMatch(/By category/);
    expect(said).toMatch(/Calibration rating 87\/100.*2 categories not shown \(still counted\)\.$/);
  });
});

describe('cardHiddenCategories, every one off (owner, 2026-11-14)', () => {
  const stat = (category: string, resolved = 5) =>
    ({ category, predictions_resolved: resolved }) as never;
  it('keeps a choice that leaves none on', () => {
    const stats = [stat('work'), stat('health'), stat('social', 0)];
    expect([...cardHiddenCategories(stats, ['work', 'health'])].sort()).toEqual(['health', 'work']);
    expect([...cardHiddenCategories(stats, ['social'])]).toEqual([]);
  });
});
