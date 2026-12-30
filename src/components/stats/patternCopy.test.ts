import { furthestOffCategory } from '@/engine/patterns';
import { useCategoryStore } from '@/store/categoryStore';
import type { CategoryMiss } from '@/store/statsStore';
import type { BucketStat, Category, Direction, Prediction } from '@/types';

import { coachSample, furthestOffDetail, furthestOffLine, weekChangeLine } from './patternCopy';

describe('furthestOffLine (roadmap D37)', () => {
  const finance = {
    kind: 'pooled' as const,
    category: 'finance' as const,
    resolved: 21,
    happened: 9,
    mean_stated: 84.7,
    actual_rate: 9 / 21,
    direction: 'overconfident' as const,
  };

  // D76: the page keeps what was said and what happened; since 1.3.0 (D89) a
  // pooled lean says it is the average.
  it('names the category, what was said and what happened', () => {
    expect(furthestOffLine(finance)).toBe(
      'Furthest off: Finance. On average you said about 85%, and 9 of 21 happened.',
    );
    expect(furthestOffLine(finance, 'Your own category')).toBe(
      'Furthest off: Your own category. On average you said about 85%, and 9 of 21 happened.',
    );
  });

  // D76: what would have matched moves behind a tap, in its own words.
  it('keeps what would have matched for the detail', () => {
    expect(furthestOffLine(finance)).not.toMatch(/would have matched/);
    expect(furthestOffDetail(finance)).toBe('About 45% would have matched.');
  });
});

// D89 (1.3.0, A1): one shape per read, from the engine's own misses (design
// §3.2, the owner's words of 2026-12-10 as edited under audit ruling S-3).
describe('furthestOffLine and its detail, by read (D89)', () => {
  let seq = 0;
  /** One category's scored answers from [confidence, n, happened] groups. */
  const record = (category: Category, ...groups: Array<[number, number, number]>): Prediction[] =>
    groups.flatMap(([confidence, n, yes]) =>
      Array.from({ length: n }, (_, i) => {
        seq += 1;
        return {
          id: `p${seq}`,
          user_id: 'u1',
          title: 'x',
          category,
          confidence,
          created_at: '2026-09-01T12:00:00.000Z',
          due_date: '2026-09-03T12:00:00.000Z',
          status: i < yes ? 'resolved_yes' : 'resolved_no',
          resolved_at: '2026-09-03T12:00:00.000Z',
          reflection: null,
          integrity_bonus: false,
        } satisfies Prediction;
      }),
    );
  const missOf = (...args: Parameters<typeof record>): CategoryMiss => furthestOffCategory(record(...args))!;
  const silver = { level: 'forecaster' as const, score: 76, giveOrTake: 5 };

  afterEach(() => useCategoryStore.setState({ defs: [] }));

  it('one range leans (F2b): the range, tied to the category', () => {
    const miss = missOf('finance', [90, 16, 9], [70, 10, 7]);
    expect(miss.kind).toBe('range');
    expect(furthestOffLine(miss)).toBe('Furthest off: Finance. Of 16 finance calls at 80–100%, 9 happened.');
    expect(furthestOffDetail(miss)).toBe('About 55% would have matched.');
    expect(furthestOffDetail(miss, silver)).toBe(
      'About 55% would have matched. That gap is already in its score, 76, which still clears Silver’s 70 at its low end.',
    );
  });

  it('both ways (F1): the chart’s sides, then its both-sides subtitle', () => {
    const miss = missOf('finance', [85, 15, 7], [65, 20, 18]);
    expect(miss.kind).toBe('both');
    expect(furthestOffLine(miss)).toBe(
      'Furthest off: Finance. There, too sure at 80–100% and too cautious at 60–80%.',
    );
    expect(furthestOffDetail(miss)).toBe(
      'Of 15 things you called 80–100% likely, 7 happened; about 45% would have matched. ' +
        'Of 20 at 60–80%, 18 happened; about 90% would have matched.',
    );
    // Two gaps, so the badge clause says "Those gaps are".
    expect(furthestOffDetail(miss, silver)).toBe(
      'Of 15 things you called 80–100% likely, 7 happened; about 45% would have matched. ' +
        'Of 20 at 60–80%, 18 happened; about 90% would have matched. ' +
        'Those gaps are already in its score, 76, which still clears Silver’s 70 at its low end.',
    );
    // Bronze's clause names no gap, so it reads the same either way.
    expect(furthestOffDetail(miss, { level: 'tracker', score: 64, giveOrTake: 6 })).toMatch(
      / Its score, 64, give or take 6, isn’t above 70 at its low end yet, so it has the Bronze badge, which counts answers only\.$/,
    );
  });

  it('no range has 10 (F4): the pooled answers, said as the average', () => {
    const miss = missOf('finance', [90, 9, 5], [70, 9, 4], [50, 4, 2]);
    expect(miss.kind).toBe('pooled');
    expect(furthestOffLine(miss)).toBe('Furthest off: Finance. On average you said about 75%, and 11 of 22 happened.');
    expect(furthestOffDetail(miss)).toBe('About 50% would have matched.');
    expect(furthestOffDetail(miss, silver)).toBe(
      'About 50% would have matched. That gap is already in its score, 76, which still clears Silver’s 70 at its low end.',
    );
  });

  it('counts "all" when every call in the range happened, as the chart does', () => {
    // 30 at 65%, all 30 happened: too cautious at 60–80%.
    const miss = missOf('health', [65, 30, 30]);
    expect(furthestOffLine(miss)).toBe('Furthest off: Health. Of 30 health calls at 60–80%, all 30 happened.');
  });

  it('groups counts past a thousand', () => {
    const miss = missOf('finance', [90, 16, 9], [70, 10, 7]);
    if (miss.kind !== 'range') throw new Error('expected a range');
    const of = (total_resolved: number, resolved_yes: number): CategoryMiss => ({
      ...miss,
      range: { ...miss.range, total_resolved, resolved_yes },
    });
    expect(furthestOffLine(of(1310, 1004))).toBe(
      'Furthest off: Finance. Of 1,310 finance calls at 80–100%, 1,004 happened.',
    );
    expect(furthestOffLine(of(1310, 1310))).toMatch(/, all 1,310 happened\.$/);
    const pooled = { ...missOf('finance', [90, 9, 5], [70, 9, 4], [50, 4, 2]), resolved: 2200, happened: 1100 };
    expect(furthestOffLine(pooled as CategoryMiss)).toMatch(/, and 1,100 of 2,200 happened\.$/);
  });

  // 57.5% is halfway between 55 and 60; as a share × 100 it is a hair under.
  it('rounds what would have matched up from an exact half, as the figures do', () => {
    const miss = missOf('finance', [80, 40, 23]);
    expect(miss.kind).toBe('range');
    expect(furthestOffDetail(miss)).toBe('About 60% would have matched.');
  });

  it('says one call in the singular', () => {
    // The engine never names a range under 10; the words still count right.
    const one = missOf('finance', [90, 16, 9], [70, 10, 7]);
    if (one.kind !== 'range') throw new Error('expected a range');
    const single: CategoryMiss = { ...one, range: { ...one.range, total_resolved: 1, resolved_yes: 0 } };
    expect(furthestOffLine(single)).toBe('Furthest off: Finance. Of 1 finance call at 80–100%, 0 happened.');
  });

  // Ruling S-3: an added category reads by its name, as the track record's
  // "Side business calls" does (`categoryLabel`).
  it('names an added or renamed category inside the sentence by its label', () => {
    useCategoryStore.setState({
      defs: [
        {
          id: 'c-side' as Category,
          user_id: 'u1',
          name: 'Side business',
          icon: null,
          hidden: false,
          position: 0,
          created_at: '2026-11-01T00:00:00.000Z',
        },
      ],
    });
    const miss = missOf('c-side' as Category, [90, 16, 9], [70, 10, 7]);
    expect(furthestOffLine(miss)).toBe(
      'Furthest off: Side business. Of 16 Side business calls at 80–100%, 9 happened.',
    );
  });
});

describe('weekChangeLine (roadmap D37)', () => {
  it('says the change since last week and the answers behind it', () => {
    expect(weekChangeLine({ before: 80, now: 87, answered: 10 }, 3)).toBe(
      'Up 7 since last week, from 10 answers given since then.',
    );
    expect(weekChangeLine({ before: 88, now: 86, answered: 1 }, 0)).toBe(
      'Down 2 since last week, from 1 answer given since then.',
    );
    expect(weekChangeLine({ before: 86, now: 86, answered: 4 }, 3)).toBe(
      'No change since last week, from 4 answers given since then.',
    );
  });

  it('says when the change is within its give-or-take', () => {
    expect(weekChangeLine({ before: 86, now: 88, answered: 6 }, 3)).toBe(
      'Up 2 since last week, from 6 answers given since then, within its give\u2060-\u2060or\u2060-\u2060take.',
    );
  });
});

describe('coachSample (roadmap D37)', () => {
  const bucket = (low: number, n: number, yes: number, direction: Direction): BucketStat => ({
    low,
    high: low + 20,
    total_resolved: n,
    resolved_yes: yes,
    stated_confidence_mean: low + 10,
    actual_rate: yes / n,
    bucket_error: 0,
    direction,
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
  });

  it('writes one card from the range used most', () => {
    expect(
      coachSample([bucket(60, 55, 42, 'underconfident'), bucket(80, 20, 8, 'overconfident')], 10),
    ).toEqual({
      figure: '76%',
      label: 'came true at 60–80%',
      message:
        "Your 60–80% calls came true more often than you said: 42 of 55. It’s the range you use most, so it weighs most in your rating.",
    });
  });

  it('prints an exact half as "Show the counts" does', () => {
    expect(coachSample([bucket(20, 200, 57, 'calibrated')], 10)?.figure).toBe('29%');
  });

  it('has nothing to say without a range that has enough answers', () => {
    expect(coachSample([bucket(60, 9, 6, 'calibrated')], 10)).toBeNull();
  });

  // Roadmap D57 (blind playtest 2026-11-10, run 7): "about as often as you
  // said" over 12 of 21 at about 66% read as wrong; inside luck, the counts.
  // Record audit 2026-11-10: a range also counts as calibrated within 5 points
  // outside its luck range (many answers); that isn't luck.
  it('says "within 5 points" rather than luck for a range outside its grey bar', () => {
    const near = {
      ...bucket(60, 200, 131, 'calibrated'),
      stated_confidence_mean: 70,
      expected_yes: 140,
      chance_low: 0.66,
      chance_high: 0.74,
    };
    expect(coachSample([near], 10)?.message).toBe(
      "Your 60–80% calls came true 131 of 200, against about\u00A0140 your numbers expected, within 5 points of what you said. It’s the range you use most, so it weighs most in your rating.",
    );
  });

  it('sets the counts against what the numbers expected for a range inside luck', () => {
    const inside = { ...bucket(60, 21, 12, 'calibrated'), stated_confidence_mean: 66, expected_yes: 13.86 };
    expect(coachSample([inside], 10)?.message).toBe(
      "Your 60–80% calls came true 12 of 21, against about\u00A014 your numbers expected, within what luck moves. It’s the range you use most, so it weighs most in your rating.",
    );
  });

  // Record audit of 1.2.0: "so it holds your rating up" could be false, as a
  // range with no lean can still carry most of the rating's miss. One sentence
  // for every read, true of the most-used range in a count-weighted rating.
  it('says the most-used range weighs most, whichever way it reads', () => {
    for (const direction of ['overconfident', 'underconfident', 'calibrated'] as const) {
      const message = coachSample([bucket(60, 30, 20, direction)], 10)?.message;
      expect(message).toMatch(/It’s the range you use most, so it weighs most in your rating\.$/);
      expect(message).not.toContain('holds your rating up');
    }
  });
});

// Step 173: the miss and the category's badge, together, so Insights doesn't
// read as contradicting itself (blind playtest 2026-11-12f, finding 5).
describe('furthestOffLine with the badge it sits beside', () => {
  const miss = {
    kind: 'pooled' as const,
    category: 'health' as const,
    resolved: 22,
    happened: 15,
    mean_stated: 88,
    actual_rate: 15 / 22,
    direction: 'overconfident' as const,
  };
  it('says the gap is already in the score, which still clears the tier', () => {
    expect(furthestOffLine(miss)).toBe('Furthest off: Health. On average you said about 88%, and 15 of 22 happened.');
    expect(furthestOffDetail(miss, { level: 'forecaster', score: 80, giveOrTake: 6 })).toBe(
      'About 70% would have matched. That gap is already in its score, 80, which still clears Silver’s 70 at its low end.',
    );
  });
  it('says why it has only the Bronze badge', () => {
    expect(furthestOffDetail(miss, { level: 'tracker', score: 64, giveOrTake: 6 })).toMatch(
      / Its score, 64, give or take 6, isn’t above 70 at its low end yet, so it has the Bronze badge, which counts answers only\.$/,
    );
    expect(furthestOffDetail(miss, { level: 'tracker', score: 64, giveOrTake: 0 })).toMatch(
      / Its score, 64, isn’t above 70/,
    );
  });
});
