import { computeCalibrationPoints } from '@/engine/calibration';
import { classifyDirection } from '@/engine/direction';
import type { WrappedSummary } from '@/engine/wrapped';
import { appStoreLink, shareCampaign } from '@/share/link';
import { useCategoryStore } from '@/store/categoryStore';
import type { BucketStat, Prediction } from '@/types';

import type { BadgeProgress } from './nextBadgeCopy';
import {
  badgeNewsLine,
  expectedLine,
  receiptLine,
  streakLine,
  wrappedCardSummary,
  wrappedShareText,
  wrappedStory,
} from './wrappedCopy';

// Roadmap step 48: counts against counts, in place of "86% came in".
describe('expectedLine', () => {
  it('sets what the stated numbers expected beside what happened', () => {
    expect(expectedLine({ resolved: 7, happened: 6, expected: 5.1 })).toBe(
      '6 happened. You expected about\u00A05.',
    );
    expect(expectedLine({ resolved: 146, happened: 93, expected: 96.6 })).toBe(
      '93 happened. You expected about\u00A097.',
    );
  });

  it('reads naturally at the edges', () => {
    expect(expectedLine({ resolved: 2, happened: 0, expected: 0.3 })).toBe(
      'None happened. You expected less than\u00A01.',
    );
    expect(expectedLine({ resolved: 3, happened: 0, expected: 2.4 })).toBe(
      'None happened. You expected 2\u00A0or\u00A03.',
    );
  });

  it('stays quiet for a single resolution, which the receipt already says', () => {
    expect(expectedLine({ resolved: 1, happened: 1, expected: 0.7 })).toBeNull();
  });
});

describe('receiptLine', () => {
  it('counts a mixed bucket', () => {
    expect(receiptLine({ low: 80, high: 100, said: 3, happened: 2 })).toBe(
      'You said 80–100% 3 times. 2 of 3 happened.',
    );
  });

  it('reads naturally at the edges', () => {
    expect(receiptLine({ low: 60, high: 80, said: 1, happened: 1 })).toBe(
      'You said 60–80% once. It happened.',
    );
    expect(receiptLine({ low: 60, high: 80, said: 1, happened: 0 })).toBe(
      "You said 60–80% once. It didn’t.",
    );
    expect(receiptLine({ low: 40, high: 60, said: 2, happened: 2 })).toBe(
      'You said 40–60% 2 times. Both happened.',
    );
    expect(receiptLine({ low: 80, high: 100, said: 4, happened: 4 })).toBe(
      'You said 80–100% 4 times. All 4 happened.',
    );
    expect(receiptLine({ low: 0, high: 20, said: 3, happened: 0 })).toBe(
      'You said 0–20% 3 times. None of them happened.',
    );
  });
});

function bucket(low: number, n: number, yes: number, stated: number): BucketStat {
  const actual = yes / n;
  const gap = stated / 100 - actual;
  return {
    low,
    high: low === 80 ? 100 : low + 20,
    total_resolved: n,
    resolved_yes: yes,
    stated_confidence_mean: stated,
    actual_rate: actual,
    bucket_error: Math.abs(gap),
    direction: gap > 0.05 ? 'overconfident' : gap < -0.05 ? 'underconfident' : 'calibrated',
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
  } as BucketStat;
}

function summary(buckets: BucketStat[]): WrappedSummary {
  const resolved = buckets.reduce((s, b) => s + b.total_resolved, 0);
  const yes = buckets.reduce((s, b) => s + b.resolved_yes, 0);
  return {
    span: 'year',
    start: '2026-01-01T06:00:00.000Z',
    end: '2027-01-01T05:59:59.999Z',
    resolved,
    hit_rate: yes / resolved,
    mean_confidence: 68,
    happened: yes,
    expected: (68 * resolved) / 100,
    score: 90,
    direction: 'calibrated',
    score_is_provisional: false,
    categories: [],
    boldest_hit: null,
    biggest_miss: null,
    receipt: null,
    buckets,
  };
}

describe('wrappedStory verdict', () => {
  // The demo account on the web build, 2026-10-04: the year card said "well
  // calibrated" from the averages while Stats said "overconfident at 80–100%".
  it('names the worst well-evidenced bucket instead of letting averages cancel', () => {
    const story = wrappedStory(
      summary([bucket(40, 24, 12, 48), bucket(60, 52, 36, 69), bucket(80, 57, 38, 88)]),
    );
    expect(story.verdict).toBe('This year, you ran overconfident at 80–100%.');
  });

  // Decided 2026-11-03 (playtest run 4): the year card named only the
  // overconfident half that Insights names beside a cautious one (D37).
  it('names both sides when there are both, as Insights does', () => {
    const story = wrappedStory(
      summary([bucket(40, 24, 13, 48), bucket(60, 52, 39, 69), bucket(80, 57, 38, 88)]),
    );
    expect(story.verdict).toBe(
      'This year, you ran too sure at 80–100% and too cautious at 40–60%.',
    );
  });

  it('keeps the averages line when every solid bucket is calibrated', () => {
    const story = wrappedStory({
      ...summary([bucket(60, 20, 14, 70), bucket(80, 20, 18, 88)]),
      mean_confidence: 79,
    });
    expect(story.verdict).toBe(
      'This year, you ran well calibrated — 79% confident on average, and 80% happened.',
    );
  });

  // Blind playtest 2026-11-04 (runs 2, 3, 4): "well calibrated — 66%
  // confident, right 81%" read as a contradiction.
  it('says "no clear lean" when no band leans but the averages are 5 or more apart', () => {
    // 77% said, 12 of 21 (57%) at 60–80%, inside luck; 88% said, 18 of 20 at
    // 80–100%: no band leans and the 41 together don't either.
    const calls = (confidence: number, n: number, yes: number) =>
      Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
    const { buckets } = computeCalibrationPoints([...calls(70, 21, 12), ...calls(88, 20, 18)]);
    // D76: the voice pass's words, with luck still saying why.
    expect(wrappedStory(summary(buckets)).verdict).toBe(
      'This year, no clear lean. You said about 79%, and 73% happened. On 41 answers, luck often moves it that far.',
    );
  });

  // D89 (1.3.0, A1): two bands on the line and a thin one far off, so the 40
  // answers together lean beyond luck (68% said, 80% happened). A band with
  // 10 decides, so no lean; and "luck often moves it that far" would be false
  // of the averages, so the sentence says where the lean isn't shown.
  it('says no band shows it when the averages lean but no band of 10 does', () => {
    const story = wrappedStory(
      summary([bucket(60, 20, 14, 70), bucket(80, 11, 10, 88), bucket(20, 9, 8, 352 / 9)]),
    );
    expect(story.verdict).toBe('This year, no clear lean in any one range. You said about 68%, and 80% happened.');
    expect(story.verdict).not.toMatch(/luck often moves/);
  });

  // Record audit 2026-11-10: the band with the biggest gap was inside luck,
  // so the recap fell back to the averages ("no clear lean") while a bigger
  // band leaned. Engine buckets, so the luck rule (D35) decides what leans.
  it('names the band that leans before a bigger gap inside luck', () => {
    const calls = (confidence: number, n: number, yes: number) =>
      Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
    const { buckets } = computeCalibrationPoints([...calls(62, 12, 10), ...calls(88, 30, 22)]);
    const mid = buckets.find((b) => b.low === 60)!;
    const top = buckets.find((b) => b.low === 80)!;
    expect(mid.direction).toBe('calibrated');
    expect(top.direction).toBe('overconfident');
    expect(mid.bucket_error).toBeGreaterThan(top.bucket_error);

    expect(wrappedStory(summary(buckets)).verdict).toBe(
      'This year, you ran overconfident at 80–100%.',
    );
  });

  // Record audit 2026-11-10 (D57, D42): the averages (77% said, 73%
  // happened) are close, but 60–80% is 9 points off, so Insights says "No
  // clear lean in any range yet"; the year card must not say "well calibrated".
  it('follows Insights when a band is 5 or more points off though the averages are close', () => {
    const calls = (confidence: number, n: number, yes: number) =>
      Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
    const { buckets } = computeCalibrationPoints([...calls(66, 21, 12), ...calls(88, 20, 18)]);
    expect(buckets.every((b) => b.direction === 'calibrated')).toBe(true);
    // D76 (the voice pass, 2026-11-23): "This week, no clear lean. You said
    // about 70%, and 66% happened."
    expect(wrappedStory({ ...summary(buckets), mean_confidence: 76.8 }).verdict).toBe(
      'This year, no clear lean. You said about 77%, and 73% happened.',
    );
  });

  it('counts one more scored answer in the singular', () => {
    const story = wrappedStory({
      ...summary([bucket(60, 19, 13, 70)]),
      score_is_provisional: true,
    });
    expect(story.provisionalNote).toBe(
      '1 more scored answer and this year earns a calibration read.',
    );
  });

  it('falls back to the averages when no bucket has enough in it', () => {
    const story = wrappedStory(
      summary([bucket(20, 5, 1, 25), bucket(60, 8, 5, 70), bucket(80, 9, 6, 90)]),
    );
    // The averages, in D76's words for a read with no clear lean.
    expect(story.verdict).toMatch(/You said about 68%, and 55% happened\./);
  });
});

// The verdict's order now comes from `recordRead` (chartTakeaway), shared
// with trivia's headline and Trends' rows, which follow this recap (record
// audit of 1.2.0). These pin its strings, on the engine's own buckets and
// lean rule, so the shared helper can't drift from what the recap said.
describe('wrappedStory verdict, by recordRead', () => {
  /** A year of [confidence, answers, happened] groups, as the engine reads it. */
  const year = (groups: [number, number, number][]): WrappedSummary => {
    const points = groups.flatMap(([confidence, n, yes]) =>
      Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes })),
    );
    const { buckets } = computeCalibrationPoints(points);
    const mean = points.reduce((s, pt) => s + pt.confidence, 0) / points.length;
    const hit = points.filter((pt) => pt.yes).length / points.length;
    return {
      ...summary(buckets),
      mean_confidence: mean,
      direction: classifyDirection(mean, hit, points.length),
    };
  };

  it('reads a range at exactly 10 answers, and not one at 9', () => {
    expect(wrappedStory(year([[90, 10, 4], [50, 5, 3]])).verdict).toBe(
      'This year, you ran overconfident at 80–100%.',
    );
    expect(wrappedStory(year([[90, 9, 4], [50, 5, 3]])).verdict).toBe(
      'This year, you ran overconfident — 76% confident on average, and 50% happened.',
    );
  });

  it('names both sides while the pooled answers sit inside luck', () => {
    const both = year([[85, 15, 7], [65, 20, 18]]);
    expect(both.direction).toBe('calibrated');
    expect(wrappedStory(both).verdict).toBe(
      'This year, you ran too sure at 80–100% and too cautious at 60–80%.',
    );
  });

  it('names the pooled lean when no range has 10', () => {
    expect(wrappedStory(year([[90, 7, 2], [70, 7, 2], [50, 6, 1]])).verdict).toBe(
      'This year, you ran overconfident — 71% confident on average, and 25% happened.',
    );
  });

  // D89 (1.3.0): a range with 10 decides; the pooled answers name a lean
  // only when no range has 10.
  it('names no lean when the only range with 10 is on the line, though the averages lean', () => {
    expect(wrappedStory(year([[70, 12, 8], [90, 8, 2]])).verdict).toBe(
      'This year, no clear lean in any one range. You said about 78%, and 50% happened.',
    );
  });

  // 1.3.0, a loose end from A1: 400 answers at 70%, 260 happening (65%).
  // Exactly 5 apart, so the lean rule's floor keeps them calibrated; at 400,
  // luck rarely moves them that far (`pooled.beyondLuck`), so "luck often
  // moves it that far" would be false. The sentence for a no-lean read whose
  // pooled answers lean, week and year.
  it('never says luck moved averages exactly 5 apart that luck doesn’t explain (400 answers)', () => {
    const big = year([[70, 400, 260]]);
    expect(big.direction).toBe('calibrated');
    const verdict = 'no clear lean in any one range. You said about 70%, and 65% happened.';
    expect(wrappedStory(big).verdict).toBe(`This year, ${verdict}`);
    expect(wrappedStory({ ...big, span: 'week' }).verdict).toBe(`This week, ${verdict}`);
    expect(wrappedStory(big).verdict).not.toMatch(/luck often moves/);
  });

  // The same 5 points on 20 answers are inside luck, and luck still says why.
  it('keeps the luck sentence for the same gap on 20 answers, which luck explains', () => {
    expect(wrappedStory(year([[70, 20, 13]])).verdict).toBe(
      'This year, no clear lean. You said about 70%, and 65% happened. On 20 answers, luck often moves it that far.',
    );
  });
});

// D89 (1.3.0, A1): the design's fixtures F1–F8 (design-1.3.0-leans-coach
// §4), one record each, week and year: the recap's verdict, as the owner
// approved its words on 2026-12-10.
describe('wrappedStory verdict, the D89 fixtures', () => {
  const record = (span: 'week' | 'year', groups: [number, number, number][]): WrappedSummary => {
    const points = groups.flatMap(([confidence, n, yes]) =>
      Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes })),
    );
    const { buckets } = computeCalibrationPoints(points);
    const mean = points.reduce((s, pt) => s + pt.confidence, 0) / points.length;
    const hit = points.filter((pt) => pt.yes).length / points.length;
    return {
      ...summary(buckets),
      span,
      mean_confidence: mean,
      direction: classifyDirection(mean, hit, points.length),
    };
  };
  const F: Record<string, [number, number, number][]> = {
    F1: [[85, 15, 7], [65, 20, 18]],
    F2: [[90, 12, 7], [65, 10, 8], [50, 8, 6]],
    F2b: [[90, 16, 9], [70, 10, 7]],
    F3: [[70, 14, 8], [90, 14, 11]],
    F4: [[90, 9, 5], [70, 9, 4], [50, 4, 2]],
    F5: [[90, 9, 8], [70, 9, 6], [50, 4, 2]],
    F6: [[70, 20, 14], [90, 12, 11], [30, 9, 8]],
    F7: [[70, 20, 14], [90, 12, 11]],
    F8: [[70, 20, 13], [90, 20, 18]],
  };
  const EXPECTED: Record<string, string> = {
    F1: 'you ran too sure at 80–100% and too cautious at 60–80%.',
    // F2 (band edge): the 80–100% range leans though the averages are close.
    F2: 'you ran overconfident at 80–100%.',
    F2b: 'you ran overconfident at 80–100%.',
    // F3 (band edge): every range tilts the same way and none clears its
    // band; the 28 together lean, the cost D89 names.
    F3: 'no clear lean in any one range. You said about 80%, and 68% happened.',
    F4: 'you ran overconfident — 75% confident on average, and 50% happened.',
    F5: 'no clear lean. You said about 75%, and 73% happened.',
    F6: 'no clear lean in any one range. You said about 67%, and 80% happened.',
    F7: 'you ran well calibrated — 78% confident on average, and 78% happened.',
    F8: 'no clear lean. You said about 80%, and 78% happened.',
  };

  it.each(Object.keys(F))('%s, week and year', (name) => {
    expect(wrappedStory(record('year', F[name])).verdict).toBe(`This year, ${EXPECTED[name]}`);
    expect(wrappedStory(record('week', F[name])).verdict).toBe(`This week, ${EXPECTED[name]}`);
  });

  it('says "well calibrated" for F7 alone, never for F5 or F6', () => {
    for (const name of Object.keys(F)) {
      const verdict = wrappedStory(record('year', F[name])).verdict ?? '';
      expect(/well calibrated/.test(verdict)).toBe(name === 'F7');
    }
  });

  // Ruling N-5: the recap never names the range for "well calibrated", even
  // when only one range has 10 (the chart then does).
  it('never names a range for "well calibrated"', () => {
    const one = record('year', [[70, 20, 14], [30, 4, 1]]);
    expect(wrappedStory(one).verdict).toBe(
      'This year, you ran well calibrated — 63% confident on average, and 63% happened.',
    );
  });

  // The luck sentence only where the averages are inside luck (F3 and F6
  // lean beyond it).
  it('says "luck often moves it that far" only of averages luck allows', () => {
    for (const name of ['F3', 'F6']) {
      expect(wrappedStory(record('year', F[name])).verdict).not.toMatch(/luck often moves/);
    }
  });
});

// D76 (the voice pass, 2026-11-23): "3 predictions come due this week. This
// fills in as you answer them."
describe('wrappedStory, a week with nothing scored yet', () => {
  const empty = (): WrappedSummary => ({
    ...summary([bucket(60, 1, 1, 70)]),
    span: 'week',
    resolved: 0,
  });

  it('says what comes due, in the plural and the singular', () => {
    expect(wrappedStory(empty(), null, 3).note).toBe(
      '3 predictions come due this week. This fills in as you answer them.',
    );
    expect(wrappedStory(empty(), null, 1).note).toBe(
      '1 prediction comes due this week. This fills in as you answer it.',
    );
    expect(wrappedStory(empty(), null, 3).statCount).toBe('3 on the way');
  });
});

// Decided 2026-11-03 (playtest runs 2 and 4): the week's read beside the
// whole record's, so the two don't read as a contradiction.
describe('wrappedStory allTime', () => {
  const week = (buckets: BucketStat[]): WrappedSummary => ({ ...summary(buckets), span: 'week' });
  const solidWeek = [bucket(60, 12, 11, 68), bucket(80, 10, 9, 88)];
  const overall = {
    resolved: 148,
    provisional: false,
    lean: 'You’re too sure at 80–100% and too cautious at 60–80%',
  };

  it("sets the whole record's read beside the week's", () => {
    const story = wrappedStory(week(solidWeek), overall);
    expect(story.verdict).toMatch(/^This week, /);
    expect(story.allTime).toBe(
      'Across all 148 scored answers, you’re too sure at 80–100% and too cautious at 60–80%.',
    );
    expect(wrappedCardSummary(story)).toContain('Across all 148 scored answers');
  });

  // Roadmap D57: the all-time read can now say there's no clear lean; on a
  // shared card it reads as one sentence.
  it('carries a "no clear lean" read too', () => {
    const story = wrappedStory(week(solidWeek), { ...overall, lean: 'No clear lean in any range yet' });
    expect(story.allTime).toBe('Across all 148 scored answers, no clear lean in any range yet.');
    const one = wrappedStory(week(solidWeek), { ...overall, lean: 'No clear lean at 60–80%' });
    expect(one.allTime).toBe('Across all 148 scored answers, no clear lean at 60–80%.');
  });

  it('says nothing more without a week verdict, an all-time read, or on the year', () => {
    const small = { ...week([bucket(80, 4, 3, 88)]), score_is_provisional: true };
    expect(wrappedStory(small, overall).allTime).toBeNull();
    expect(wrappedStory(week(solidWeek), { ...overall, lean: null }).allTime).toBeNull();
    expect(wrappedStory(summary(solidWeek), overall).allTime).toBeNull();
  });
});

describe('wrappedCardSummary (roadmap step 45)', () => {
  it('joins what the card shows into sentences, skipping empty parts', () => {
    expect(
      wrappedCardSummary({
        title: 'Your week in predictions',
        stat: '4 predictions resolved. 3 happened. You expected about\u00A03.',
        statCount: '4 scored',
        statRate: '3 happened. You expected about\u00A03.',
        verdict: null,
        allTime: null,
        receipt: 'You said 80–100% 3 times. 2 of 3 happened.',
        provisionalNote: 'A week is too short for a verdict.',
        note: '1 call under 40% this week. The unlikely end keeps your calibration rating honest.',
      }),
    ).toBe(
      'Your week in predictions. 4 predictions resolved. 3 happened. You expected about\u00A03. ' +
        'You said 80–100% 3 times. 2 of 3 happened. A week is too short for a verdict. ' +
        '1 call under 40% this week. The unlikely end keeps your calibration rating honest.',
    );
  });
});

// Roadmap D23: the closing note counts calls at the unlikely end, not 35–65%.
describe('wrappedStory note', () => {
  it('counts the calls under 40% in the window', () => {
    const story = wrappedStory(
      summary([bucket(0, 1, 0, 10), bucket(20, 2, 1, 30), bucket(60, 20, 14, 70)]),
    );
    expect(story.note).toBe('3 calls under 40% this year. The unlikely end keeps your calibration rating honest.');
  });

  it('says one call in the singular', () => {
    const story = wrappedStory(summary([bucket(20, 1, 0, 25), bucket(80, 20, 18, 88)]));
    expect(story.note).toBe('1 call under 40% this year. The unlikely end keeps your calibration rating honest.');
  });

  it('asks for one when there were none, and never mentions a bonus', () => {
    const story = wrappedStory(summary([bucket(40, 3, 2, 50), bucket(80, 20, 18, 88)]));
    expect(story.note).toBe("Nothing under 40% answered this year. Log something you think won’t happen.");
    expect(story.note).not.toMatch(/coin-flip|honest-uncertainty|35/);
  });
});

// Roadmap step 63: the daily streak travels with the recap.
describe('streakLine', () => {
  it('names a run of two days or more', () => {
    expect(streakLine({ resolved: 40, provisional: false, streak: 15 })).toBe('15-day streak');
    expect(streakLine({ resolved: 40, provisional: false, streak: 2 })).toBe('2-day streak');
  });

  it('stays off the card for one day or none', () => {
    expect(streakLine({ resolved: 40, provisional: false, streak: 1 })).toBeNull();
    expect(streakLine({ resolved: 40, provisional: false })).toBeNull();
    expect(streakLine(null)).toBeNull();
  });
});

describe('the recap leads with its own badge news (D62)', () => {
  it('says a badge gained or lost over the span', () => {
    expect(badgeNewsLine({ category: 'health', from: 'tracker', to: 'forecaster' }, 'week')).toBe(
      'New this week: Silver in health.',
    );
    expect(badgeNewsLine({ category: 'health', from: 'forecaster', to: 'tracker' }, 'year')).toBe(
      'Back to Bronze in health this year. A badge follows the record both ways.',
    );
  });

  it('puts the rating on the year card once it is unlocked', () => {
    const s = summary([bucket(60, 20, 14, 70), bucket(80, 20, 18, 88)]);
    expect(
      wrappedStory(s, { resolved: 148, provisional: false, rating: 87.4, giveOrTake: 3 }).allTime,
    ).toBe('All time: calibration rating 87/100, give or take 3, from 148 scored answers.');
    expect(wrappedStory(s, { resolved: 12, provisional: true, rating: 80 }).allTime).toBeNull();
  });
});

// 1.3.0 C2: the recap card as text, so its share carries a counted link.
describe('wrappedShareText', () => {
  const weekLink = appStoreLink(shareCampaign('weekly', 'text'));
  const answered = (confidence: number, status: Prediction['status'], title: string): Prediction => ({
    id: title,
    user_id: 'u1',
    title,
    category: 'health',
    confidence,
    created_at: '2026-12-01T08:30:00.000Z',
    due_date: '2026-12-02T12:00:00.000Z',
    status,
    resolved_at: '2026-12-02T20:00:00.000Z',
    reflection: null,
    integrity_bonus: false,
  });
  const week: WrappedSummary = {
    ...summary([bucket(60, 3, 2, 70), bucket(80, 1, 1, 85)]),
    span: 'week',
    start: '2026-11-26T15:00:00.000Z',
    end: '2026-12-03T15:00:00.000Z',
    resolved: 4,
    happened: 3,
    expected: 2.95,
    mean_confidence: 73.75,
    score_is_provisional: true,
    categories: [
      { category: 'health', resolved: 3, score: 80, direction: 'calibrated' },
      { category: 'c-trips', resolved: 1, score: 85, direction: 'calibrated' },
    ],
    boldest_hit: answered(85, 'resolved_yes', 'Ship the beta'),
    biggest_miss: answered(70, 'resolved_no', 'Call Ana back'),
    receipt: { low: 60, high: 80, said: 3, happened: 2 },
  };
  const badge: BadgeProgress = {
    category: 'health',
    badge: 'tracker',
    badgeLabel: 'Bronze',
    text: 'To reach Bronze or higher in health: 17 more scored answers',
    line: '17 more scored answers to your first badge in health.',
    progress: 3 / 20,
  };
  const overall = { resolved: 12, provisional: true, streak: 4 };

  beforeEach(() =>
    useCategoryStore.setState({
      defs: [
        {
          id: 'c-trips',
          user_id: 'u1',
          name: 'Trips',
          icon: { kind: 'emoji', emoji: '🧳' },
          hidden: false,
          position: 1,
          created_at: '2026-11-01T00:00:00.000Z',
        },
      ],
    }),
  );
  afterEach(() => useCategoryStore.setState({ defs: [] }));

  it('is the card’s own lines, in its order, then the link with its own campaign', () => {
    const text = wrappedShareText(
      { summary: week, overall, badge, hidden: new Set(['c-trips']) },
      weekLink,
    );
    expect(text).toBe(
      [
        'Your week in predictions · Fairly Sure',
        '4 scored',
        '3 happened. You expected about\u00A03.',
        '4-day streak',
        'You said 60–80% 3 times. 2 of 3 happened.',
        '12 of 20 scored answers toward your first calibration rating.',
        'To reach Bronze or higher in health: 17 more scored answers',
        'Health, 3 scored',
        '1 category not shown (still counted)',
        'Surest call that happened: 85%',
        'Surest call that didn’t happen: 70%',
        'Nothing under 40% answered this week. Log something you think won’t happen.',
        'https://apps.apple.com/app/apple-store/id6831917395?pt=129758335&ct=share-weekly-text&mt=8',
      ].join('\n'),
    );
    const last = text.split('\n').pop()!;
    expect(last).toBe(weekLink);
    expect(new URL(last).searchParams.get('ct')).toBe('share-weekly-text');
  });

  it('names a category the card shows under the person’s own name, never its icon', () => {
    const text = wrappedShareText({ summary: week, overall, badge }, weekLink);
    expect(text.split('\n')).toContain('Health, 3 scored; Trips, 1 scored');
    expect(text).not.toContain('🧳');
    expect(text).not.toMatch(/not shown/);
  });

  // D42: a category left off the card stays off its text, name and count.
  it('leaves off what the person left off the card', () => {
    const text = wrappedShareText(
      { summary: week, overall, badge, hidden: new Set(['c-trips']) },
      weekLink,
    );
    expect(text).not.toMatch(/Trips/);
    expect(text).toContain('1 category not shown (still counted)');
  });

  // DESIGN_SYSTEM §7.5: the plain-text share carries no prediction's words.
  it('never carries a prediction’s words', () => {
    const text = wrappedShareText({ summary: week, overall, badge }, weekLink);
    expect(text).not.toMatch(/Ship the beta|Call Ana back/);
  });

  it('leads with the span’s badge news in the next badge’s place, as the card does', () => {
    const text = wrappedShareText(
      {
        summary: week,
        overall,
        badge,
        badgeNews: { category: 'health', from: 'tracker', to: 'forecaster' },
      },
      weekLink,
    );
    expect(text).toContain('New this week: Silver in health.');
    expect(text).not.toContain(badge.text);
  });

  it('carries the year card’s rating line, and its own campaign', () => {
    const yearLink = appStoreLink(shareCampaign('yearly', 'text'));
    const year = summary([bucket(60, 20, 14, 70), bucket(80, 20, 18, 88)]);
    const text = wrappedShareText(
      { summary: year, overall: { resolved: 148, provisional: false, rating: 87.4, giveOrTake: 3 } },
      yearLink,
    );
    const lines = text.split('\n');
    expect(lines[0]).toBe('Your year in predictions · Fairly Sure');
    expect(lines).toContain('All time: calibration rating 87/100, give or take 3, from 148 scored answers.');
    expect(lines[lines.length - 1]).toBe(yearLink);
    expect(new URL(lines[lines.length - 1]).searchParams.get('ct')).toBe('share-yearly-text');
  });

  it('has no link line while the app has no App Store id', () => {
    const none = appStoreLink(shareCampaign('weekly', 'text'), { id: null, providerToken: null });
    expect(none).toBeNull();
    const text = wrappedShareText({ summary: week, overall, badge }, none);
    expect(text).not.toMatch(/https?:/);
    expect(text.split('\n').pop()).toBe(
      'Nothing under 40% answered this week. Log something you think won’t happen.',
    );
  });
});
