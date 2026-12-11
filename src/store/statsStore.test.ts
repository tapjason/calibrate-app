import { setDbForTests } from '@/db/client';
import { insertPrediction, resolvePrediction } from '@/db/predictions';
import { getUserStat, listCategoryStats, upsertCategoryStat, upsertUserStat } from '@/db/stats';
import { createTestDb } from '@/db/testing';
import type { Prediction } from '@/types';

import { useAuthStore } from './authStore';
import {
  __setPersistenceForTests,
  useSettingsStore,
} from './settingsStore';
import {
  confidenceRangeLow,
  coverageNudgeNow,
  selectScoredCount,
  unlockEstimateFor,
  useStatsStore,
} from './statsStore';

const USER = 'local-user-v1';

const p = (overrides: Partial<Prediction> = {}): Prediction => ({
  id: 'p',
  user_id: USER,
  title: 't',
  category: 'work',
  confidence: 50,
  created_at: '2026-01-01T00:00:00.000Z',
  due_date: '2026-02-01T00:00:00.000Z',
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
  ...overrides,
});

beforeEach(async () => {
  setDbForTests(await createTestDb());
  useAuthStore.getState().reset();
  useStatsStore.setState({
    userStat: null,
    categoryStats: [],
    calibration: { rating: 0, buckets: [] },
    categoryCalibration: {},
    stale: false,
  });
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  await useAuthStore.getState().initialize();
});

afterEach(() => {
  setDbForTests(null);
  __setPersistenceForTests(null);
});

describe('statsStore.recomputeForUser', () => {
  it('writes user_stats and per-category stats from raw predictions', async () => {
    // Two predictions in 'work', one resolved yes, one no, both confidence 90
    await insertPrediction(p({ id: 'a', category: 'work', confidence: 90 }));
    await insertPrediction(p({ id: 'b', category: 'work', confidence: 90 }));
    await resolvePrediction('a', 'resolved_yes');
    await resolvePrediction('b', 'resolved_no');

    // One prediction in 'health', still pending — should appear in
    // predictions_made but not predictions_resolved.
    await insertPrediction(p({ id: 'c', category: 'health', confidence: 60 }));

    await useStatsStore.getState().recomputeForUser(USER);

    const { userStat, categoryStats } = useStatsStore.getState();
    expect(userStat).not.toBeNull();
    expect(userStat?.total_predictions).toBe(3);
    expect(userStat?.total_resolved).toBe(2);
    // 2 answered is far below MIN_N_OVERALL (20) → rating stays provisional.
    expect(userStat?.rating_is_provisional).toBe(true);

    const work = categoryStats.find((s) => s.category === 'work');
    expect(work?.predictions_made).toBe(2);
    expect(work?.predictions_resolved).toBe(2);
    // overconfident bucket: stated_mean=0.9 actual=0.5 → |0.9−0.5| = 0.40 → 60
    expect(work?.calibration_score).toBeCloseTo(60, 1);
    expect(work?.score_is_provisional).toBe(true);

    const health = categoryStats.find((s) => s.category === 'health');
    expect(health?.predictions_made).toBe(1);
    expect(health?.predictions_resolved).toBe(0); // still pending
  });

  // Roadmap D4: the give-or-take is computed alongside the rating.
  it('computes the rating range with the rating, and none with nothing resolved', async () => {
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().ratingRange).toBeNull();

    await insertPrediction(p({ id: 'a', confidence: 90 }));
    await insertPrediction(p({ id: 'b', confidence: 90 }));
    await resolvePrediction('a', 'resolved_yes');
    await resolvePrediction('b', 'resolved_no');
    await useStatsStore.getState().recomputeForUser(USER);
    const range = useStatsStore.getState().ratingRange;
    expect(range).not.toBeNull();
    expect(range!.low).toBeLessThanOrEqual(60);
    expect(range!.high).toBeGreaterThanOrEqual(60);
  });

  // Roadmap D24: the Brier score is derived with the rating, never stored.
  it('derives the Brier score with the rating, and none with nothing resolved', async () => {
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().brier).toBeNull();

    await insertPrediction(p({ id: 'a', confidence: 90 }));
    await insertPrediction(p({ id: 'b', confidence: 90 }));
    await resolvePrediction('a', 'resolved_yes');
    await resolvePrediction('b', 'resolved_no');
    await useStatsStore.getState().recomputeForUser(USER);
    // (0.01 + 0.81) / 2
    expect(useStatsStore.getState().brier).toBeCloseTo(0.41, 10);
  });

  it('assigns badge levels according to the calibration table', async () => {
    // 25 scored answers in work, all confidence 100 + resolved_yes
    // → perfect calibration → score = 100. Sharp requires ≥50 answered and
    // oracle ≥100, so 25 resolutions caps the badge at 'forecaster' (score >70
    // AND ≥20 answered). 25 ≥ MIN_N_CATEGORY (20) so the score is not provisional.
    for (let i = 0; i < 25; i++) {
      await insertPrediction(
        p({ id: `w${i}`, category: 'work', confidence: 100 }),
      );
      await resolvePrediction(`w${i}`, 'resolved_yes');
    }
    await useStatsStore.getState().recomputeForUser(USER);

    const { categoryStats } = useStatsStore.getState();
    const work = categoryStats.find((s) => s.category === 'work');
    expect(work?.badge_level).toBe('forecaster');
    expect(work?.score_is_provisional).toBe(false);
  });

  it('loadForUser restores the stats after a launch', async () => {
    // First recompute to populate, then mutate the in-memory store and reload.
    await insertPrediction(p({ id: 'x', category: 'work', confidence: 80 }));
    await resolvePrediction('x', 'resolved_yes');
    await useStatsStore.getState().recomputeForUser(USER);

    useStatsStore.setState({
      userStat: null,
      categoryStats: [],
      calibration: { rating: 0, buckets: [] },
    });
    await useStatsStore.getState().loadForUser(USER);

    expect(useStatsStore.getState().userStat).not.toBeNull();
    expect(useStatsStore.getState().categoryStats).toHaveLength(1);
  });

  // Stored stats come from whatever engine ran at the last write. D24 changed
  // the formula, and a launch kept showing the old rating and badges until
  // the next answer.
  it('loadForUser rebuilds stats an older engine stored, without a milestone', async () => {
    await insertPrediction(p({ id: 'x', category: 'health', confidence: 80 }));
    await resolvePrediction('x', 'resolved_yes');
    await useStatsStore.getState().recomputeForUser(USER);
    const fresh = (await getUserStat(USER))!;
    await upsertUserStat({ ...fresh, calibration_rating: 41 });
    const [cat] = await listCategoryStats(USER);
    await upsertCategoryStat({ ...cat, calibration_score: 41, badge_level: 'sharp' });

    useStatsStore.setState({ userStat: null, categoryStats: [], milestone: null });
    await useStatsStore.getState().loadForUser(USER);

    const state = useStatsStore.getState();
    expect(state.userStat?.calibration_rating).toBe(fresh.calibration_rating);
    expect(state.categoryStats[0]).toMatchObject({ badge_level: 'guesser' });
    expect(state.milestone).toBeNull();
    expect((await getUserStat(USER))!.calibration_rating).toBe(fresh.calibration_rating);
  });

  // Stats lists the badges in this order. A launch read them alphabetically
  // and a recompute in the app's order, so the rows moved after the first log.
  it('lists categories in the same order after a launch as after a recompute', async () => {
    for (const category of ['personal', 'finance', 'work', 'health'] as const) {
      await insertPrediction(p({ id: category, category }));
    }
    await useStatsStore.getState().recomputeForUser(USER);
    const recomputed = useStatsStore.getState().categoryStats.map((s) => s.category);

    useStatsStore.setState({ categoryStats: [] });
    await useStatsStore.getState().loadForUser(USER);
    const loaded = useStatsStore.getState().categoryStats.map((s) => s.category);

    expect(recomputed).toEqual(['work', 'health', 'finance', 'personal']);
    expect(loaded).toEqual(recomputed);
  });

  it('exposes calibration buckets in store state (no L3 import needed from screens)', async () => {
    // 4 confidence-90 predictions, 2 yes / 2 no → overconfident bucket [80,100).
    for (let i = 0; i < 4; i++) {
      await insertPrediction(
        p({ id: `q${i}`, category: 'work', confidence: 90 }),
      );
      await resolvePrediction(`q${i}`, i < 2 ? 'resolved_yes' : 'resolved_no');
    }
    await useStatsStore.getState().recomputeForUser(USER);

    const { calibration } = useStatsStore.getState();
    expect(calibration.buckets).toHaveLength(1);
    expect(calibration.buckets[0].low).toBe(80);
    expect(calibration.buckets[0].total_resolved).toBe(4);
    expect(calibration.buckets[0].actual_rate).toBe(0.5);

    // loadForUser must rebuild buckets too — they're not persisted.
    useStatsStore.setState({
      userStat: null,
      categoryStats: [],
      calibration: { rating: 0, buckets: [] },
    });
    await useStatsStore.getState().loadForUser(USER);
    expect(useStatsStore.getState().calibration.buckets).toHaveLength(1);
  });
});

describe('statsStore: coverage gap and the Log-screen nudge', () => {
  it('counts pending predictions, so a low log silences the nudge at once', async () => {
    // Eight high-confidence logs: enough history, low end untouched.
    for (let i = 0; i < 8; i++) {
      await insertPrediction(p({ id: `h${i}`, confidence: 90 }));
    }
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().coverageGap.low_end_empty).toBe(true);
    expect(coverageNudgeNow().show).toBe(true);

    // One prediction at 20%, still pending. The habit has changed today, not
    // whenever this happens to resolve.
    await insertPrediction(p({ id: 'low', confidence: 20 }));
    await useStatsStore.getState().recomputeForUser(USER);

    expect(useStatsStore.getState().coverageGap.low_end_empty).toBe(false);
    expect(coverageNudgeNow().show).toBe(false);
  });

  it('rebuilds the gap on loadForUser, not only on recompute', async () => {
    for (let i = 0; i < 8; i++) {
      await insertPrediction(p({ id: `h${i}`, confidence: 90 }));
    }
    await useStatsStore.getState().loadForUser(USER);

    expect(useStatsStore.getState().coverageGap.logged).toBe(8);
    expect(coverageNudgeNow().show).toBe(true);
  });

  it('respects the cooldown recorded in settings', async () => {
    for (let i = 0; i < 8; i++) {
      await insertPrediction(p({ id: `h${i}`, confidence: 90 }));
    }
    await useStatsStore.getState().recomputeForUser(USER);
    await useSettingsStore.getState().markCoverageNudgeShown();

    expect(coverageNudgeNow().show).toBe(false);
  });
});

describe('statsStore: per-category buckets (roadmap step 19)', () => {
  async function seedWorkAndHealth(): Promise<void> {
    await insertPrediction(p({ id: 'w1', category: 'work', confidence: 70 }));
    await insertPrediction(p({ id: 'w2', category: 'work', confidence: 75 }));
    await insertPrediction(p({ id: 'h1', category: 'health', confidence: 90 }));
    await resolvePrediction('w1', 'resolved_yes');
    await resolvePrediction('w2', 'resolved_no');
    await resolvePrediction('h1', 'resolved_yes');
  }

  it("finds a category's own bucket after a recompute", async () => {
    await seedWorkAndHealth();
    await useStatsStore.getState().recomputeForUser(USER);

    const { categoryBucketFor } = useStatsStore.getState();
    expect(categoryBucketFor('work', 65)).toMatchObject({
      low: 60,
      total_resolved: 2,
      resolved_yes: 1,
    });
    // Health has nothing in 60–80, and finance has nothing at all.
    expect(categoryBucketFor('health', 65)).toBeNull();
    expect(categoryBucketFor('finance', 65)).toBeNull();
  });

  it('rebuilds them on a fresh load, without a resolution', async () => {
    await seedWorkAndHealth();
    await useStatsStore.getState().recomputeForUser(USER);
    useStatsStore.setState({ categoryCalibration: {} });

    await useStatsStore.getState().loadForUser(USER);
    expect(useStatsStore.getState().categoryBucketFor('health', 95)).toMatchObject({
      low: 80,
      total_resolved: 1,
    });
  });
});

// Roadmap step 51: History filters by range without knowing the edges.
describe('confidenceRangeLow', () => {
  it('follows the fixed bucket convention, lower edge inclusive, top closed', () => {
    expect(confidenceRangeLow(0)).toBe(0);
    expect(confidenceRangeLow(19)).toBe(0);
    expect(confidenceRangeLow(20)).toBe(20);
    expect(confidenceRangeLow(65)).toBe(60);
    expect(confidenceRangeLow(80)).toBe(80);
    expect(confidenceRangeLow(100)).toBe(80);
  });
});

// Roadmap D53: the store does the filtering, so the store is tested for it
// (review, 2026-11-09).
describe('statsStore before the score', () => {
  const NOW = new Date('2026-11-09T12:00:00.000Z');
  const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
  const answered = (id: string, d: number, extra: Partial<Prediction> = {}): Prediction =>
    p({ id, created_at: daysAgo(d + 3), status: 'resolved_yes', resolved_at: daysAgo(d), ...extra });

  it('leaves same-day answers and skips out of the pace and what remains', () => {
    const scored = [answered('a', 1), answered('b', 2), answered('e', 3)];
    const sameDay = p({ id: 'c', created_at: daysAgo(1), status: 'resolved_yes', resolved_at: daysAgo(1) });
    const skip = answered('d', 1, { status: 'skipped' });
    const base = unlockEstimateFor(scored, [], NOW);
    const withNoise = unlockEstimateFor([...scored, sameDay, skip], [], NOW);
    expect(withNoise).toEqual(base);
    expect(base?.remaining).toBe(17);
  });

  it('reads the window from the first prediction, open ones included', () => {
    const scored = [answered('a', 1), answered('b', 2), answered('e', 3)];
    const old = p({ id: 'o', created_at: daysAgo(20) });
    // 3 answers over 20 days, 17 to go: 114 days; over 7 (the floor), 40.
    expect(unlockEstimateFor(scored, [old], NOW)?.days).toBe(114);
  });

  // Blind playtest 2026-11-13c, finding 19: "One is ready to answer now"
  // beside "about 2 days".
  it('gives no estimate when the answers ready now would unlock it', () => {
    const scored = Array.from({ length: 19 }, (_, i) => answered(`s${i}`, i + 1));
    const ready = p({ id: 'r', created_at: daysAgo(2), due_date: daysAgo(0) });
    expect(unlockEstimateFor(scored, [ready], NOW)).toBeNull();
    // Logged today, an answer today isn't scored (D41): the estimate stays.
    const loggedToday = p({ id: 't', created_at: NOW.toISOString(), due_date: NOW.toISOString() });
    expect(unlockEstimateFor(scored, [loggedToday], NOW)).not.toBeNull();
    // Due later: the estimate stays.
    const later = p({ id: 'l', created_at: daysAgo(2), due_date: daysAgo(-3) });
    expect(unlockEstimateFor(scored, [later], NOW)).not.toBeNull();
  });

  it('keeps same-day answers out of the category counts, on both paths', async () => {
    await insertPrediction(p({ id: 'a', category: 'health', confidence: 80, created_at: '2026-01-01T09:00:00.000Z' }));
    await resolvePrediction('a', 'resolved_yes');
    await insertPrediction(
      p({ id: 'b', category: 'health', confidence: 60, created_at: new Date().toISOString() }),
    );
    await resolvePrediction('b', 'resolved_no'); // same day: not scored
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().categoryCounts.health).toEqual({ resolved: 1, happened: 1, mean_stated: 80 });

    useStatsStore.setState({ categoryCounts: {} });
    await useStatsStore.getState().loadForUser(USER);
    expect(useStatsStore.getState().categoryCounts.health).toEqual({ resolved: 1, happened: 1, mean_stated: 80 });
  });
});

// 1.3.0 B1 (audit finding N-12): Today's provisional bar and its "So far"
// line read one value, on every load path.
describe('statsStore: the scored count Today reads', () => {
  const CONFIDENCES = [70, 35, 70, 80, 55, 90];

  async function sixScoredAndOneSameDay(): Promise<void> {
    for (const [i, confidence] of CONFIDENCES.entries()) {
      await insertPrediction(p({ id: `s${i}`, confidence, created_at: '2026-01-01T09:00:00.000Z' }));
      await resolvePrediction(`s${i}`, i < 4 ? 'resolved_yes' : 'resolved_no');
    }
    // Answered the day it was logged (D41): not scored, on either path.
    await insertPrediction(p({ id: 'same', confidence: 95, created_at: new Date().toISOString() }));
    await resolvePrediction('same', 'resolved_yes');
  }

  it('is set, with what was expected, on a load with no stored user stat', async () => {
    await sixScoredAndOneSameDay();
    expect(await getUserStat(USER)).toBeNull();

    await useStatsStore.getState().loadForUser(USER);
    const state = useStatsStore.getState();
    expect(state.userStat).toBeNull();
    // Expected is the sum, 400 / 100, as the week card counts it.
    expect(state.overallCounts).toEqual({ resolved: 6, happened: 4, mean_stated: 400 / 6, expected: 4 });
    expect(selectScoredCount(state)).toBe(6);
  });

  it('equals the user stat’s count once there is one', async () => {
    await sixScoredAndOneSameDay();
    await useStatsStore.getState().recomputeForUser(USER);
    const state = useStatsStore.getState();
    expect(state.userStat?.total_resolved).toBe(6);
    expect(selectScoredCount(state)).toBe(6);
    expect(state.overallCounts?.expected).toBe(4);

    // And after a launch that rebuilds from the stored stat.
    useStatsStore.setState({ userStat: null, overallCounts: null });
    await useStatsStore.getState().loadForUser(USER);
    expect(selectScoredCount(useStatsStore.getState())).toBe(useStatsStore.getState().userStat?.total_resolved);
  });

  it('is 0 with nothing scored', async () => {
    await useStatsStore.getState().loadForUser(USER);
    expect(useStatsStore.getState().overallCounts).toBeNull();
    expect(selectScoredCount(useStatsStore.getState())).toBe(0);
  });
});

// Roadmap D60 (a): the drop the answer's recompute leaves, for Resolve to say;
// never kept past the next recompute (code review, step 176).
describe('statsStore.tierDrop', () => {
  const answer = async (id: string, confidence: number, yes: boolean) => {
    await insertPrediction(p({ id, category: 'health', confidence }));
    await resolvePrediction(id, yes ? 'resolved_yes' : 'resolved_no');
  };

  it('is set by the recompute that took a badge back, then cleared by the next', async () => {
    for (let i = 0; i < 20; i += 1) await answer(`h${i}`, 60, i < 12);
    await useStatsStore.getState().recomputeForUser(USER);
    const health = () => useStatsStore.getState().categoryStats.find((c) => c.category === 'health');
    expect(health()?.badge_level).toBe('forecaster');
    expect(useStatsStore.getState().tierDrop).toBeNull();

    for (let i = 0; i < 10; i += 1) await answer(`m${i}`, 95, false);
    await useStatsStore.getState().recomputeForUser(USER);
    expect(health()?.badge_level).toBe('tracker');
    expect(useStatsStore.getState().tierDrop).toEqual({
      category: 'health',
      from: 'forecaster',
      to: 'tracker',
    });

    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().tierDrop).toBeNull();
  });

  it('is cleared with the milestone', () => {
    useStatsStore.setState({ tierDrop: { category: 'health', from: 'sharp', to: 'forecaster' } });
    useStatsStore.getState().clearMilestone();
    expect(useStatsStore.getState().tierDrop).toBeNull();
  });
});

// Review round 5: a write rolled back after its recompute had set the
// numbers here, and reading them again failed too. Until the next read from
// the database, nothing is claimed from them.
describe('statsStore when stale', () => {
  /** Twenty scored answers, the rating unlocked and stored. */
  async function unlockedAndStored(): Promise<void> {
    for (let i = 0; i < 20; i += 1) {
      await insertPrediction(p({ id: `s${i}`, confidence: 70 }));
      await resolvePrediction(`s${i}`, i % 10 < 7 ? 'resolved_yes' : 'resolved_no');
    }
    await useStatsStore.getState().recomputeForUser(USER);
    useStatsStore.getState().clearMilestone();
    expect(useStatsStore.getState().userStat?.rating_is_provisional).toBe(false);
  }

  const provisional = {
    user_id: USER,
    calibration_rating: 90,
    total_predictions: 19,
    total_resolved: 19,
    current_streak: 0,
    rating_is_provisional: true,
  };

  it('never claims a moment from numbers that may be wrong: "before" comes from the database', async () => {
    await unlockedAndStored();
    // Memory says provisional, but the database stored the unlock already.
    useStatsStore.setState({ userStat: provisional });
    useStatsStore.getState().markStale();
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().milestone).toBeNull();
    expect(useStatsStore.getState().stale).toBe(false);

    // Without the mark, the same memory would claim the unlock again.
    useStatsStore.setState({ userStat: provisional });
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().milestone).toMatchObject({ kind: 'rating_unlocked' });
  });

  it('still earns the moment the database says was crossed', async () => {
    for (let i = 0; i < 19; i += 1) {
      await insertPrediction(p({ id: `s${i}`, confidence: 70 }));
      await resolvePrediction(`s${i}`, i % 10 < 7 ? 'resolved_yes' : 'resolved_no');
    }
    await useStatsStore.getState().recomputeForUser(USER);
    // Memory ran ahead (an unlock that was rolled back), then went stale.
    useStatsStore.setState({ userStat: { ...provisional, rating_is_provisional: false } });
    useStatsStore.getState().markStale();
    await insertPrediction(p({ id: 's19', confidence: 70 }));
    await resolvePrediction('s19', 'resolved_yes');
    await useStatsStore.getState().recomputeForUser(USER);
    expect(useStatsStore.getState().milestone).toMatchObject({ kind: 'rating_unlocked' });
  });

  it('reads the rating before an answer as unknown', async () => {
    await unlockedAndStored();
    useStatsStore.getState().noteRatingBefore('x');
    expect(useStatsStore.getState().takeRatingBefore('x')).toEqual(expect.any(Number));
    useStatsStore.getState().markStale();
    useStatsStore.getState().noteRatingBefore('x');
    expect(useStatsStore.getState().takeRatingBefore('x')).toBeNull();
  });

  it('puts back the numbers it is given, drops any moment, and a load clears it', async () => {
    await unlockedAndStored();
    const held = useStatsStore.getState().heldStats();
    useStatsStore.setState({
      userStat: provisional,
      milestone: { kind: 'rating_unlocked', rating: 80 },
      tierDrop: { category: 'work', from: 'forecaster', to: 'tracker' },
    });
    useStatsStore.getState().markStale(held);
    expect(useStatsStore.getState()).toMatchObject({
      stale: true,
      milestone: null,
      tierDrop: null,
      userStat: held.userStat,
      calibration: held.calibration,
    });
    await useStatsStore.getState().loadForUser(USER);
    expect(useStatsStore.getState().stale).toBe(false);
  });
});
