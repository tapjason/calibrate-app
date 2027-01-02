import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';

import { FoldChevron } from '@/components/ui/FoldChevron';
import { holdRanges } from '@/components/ui/holdRanges';
import { colors, space, type } from '@/constants/theme';
import { __setFileExportDepsForTests, type FileExportDeps } from '@/export/file';
import { computeRatingRange } from '@/engine/calibration';
import { buildTrendSummary } from '@/engine/trends';
import { useCategoryStore } from '@/store/categoryStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useStatsStore } from '@/store/statsStore';
import {
  FREE_ENTITLEMENT,
  MIN_N_OVERALL,
  type Category,
  type Prediction,
  type RatingRange,
  type UserStat,
} from '@/types';

import { TrendsPanel } from './TrendsPanel';

let seq = 0;
function p(
  confidence: number,
  yes: boolean,
  resolvedAt: string,
  category: Category = 'work',
): Prediction {
  seq += 1;
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: 'x',
    category,
    confidence,
    created_at: resolvedAt,
    due_date: resolvedAt,
    status: yes ? 'resolved_yes' : 'resolved_no',
    resolved_at: resolvedAt,
    reflection: null,
    integrity_bonus: confidence >= 35 && confidence <= 65,
  };
}

/** 20 well-covered resolutions across two months, enough to be non-provisional. */
function history(): Prediction[] {
  const rows: Prediction[] = [];
  for (let i = 0; i < 10; i++) rows.push(p(90, i < 9, `2026-08-1${i}T12:00:00.000Z`));
  for (let i = 0; i < 10; i++) rows.push(p(50, i < 5, `2026-09-1${i}T12:00:00.000Z`));
  return rows;
}

const day = (ym: string, i: number) => `${ym}-${String(i + 1).padStart(2, '0')}T12:00:00.000Z`;

/** n calls in one month at one confidence, the first `hits` happening. */
function monthOf(ym: string, n: number, hits: number, confidence: number): Prediction[] {
  return Array.from({ length: n }, (_, i) => p(confidence, i < hits, day(ym, i % 28)));
}

/** n calls in one category at one confidence, the first `hits` happening. */
function calls(n: number, hits: number, confidence: number, category: Category): Prediction[] {
  return Array.from({ length: n }, (_, i) => p(confidence, i < hits, day('2026-09', i % 28), category));
}

/** The user stat the store would build: provisional under MIN_N_OVERALL scored. */
function statFor(resolved: Prediction[]): UserStat {
  const total = resolved.filter((r) => r.status !== 'skipped').length;
  return {
    user_id: 'u1',
    calibration_rating: 80,
    total_predictions: resolved.length,
    total_resolved: total,
    current_streak: 0,
    rating_is_provisional: total < MIN_N_OVERALL,
  };
}

function seed({
  isPlus = true,
  resolved = history(),
  userStat = statFor(resolved),
}: { isPlus?: boolean; resolved?: Prediction[]; userStat?: UserStat | null } = {}) {
  useEntitlementStore.setState({
    entitlement: isPlus
      ? { is_plus: true, source: 'annual', expires_at: null }
      : FREE_ENTITLEMENT,
    isPlus,
    hydrated: true,
  });
  usePredictionStore.setState({ pending: [], resolved });
  useStatsStore.setState({
    trends: buildTrendSummary(resolved),
    userStat,
    categoryRanges: rangesFor(resolved),
  });
}

/** Each category's give-or-take, as the stats store works it out for Insights. */
function rangesFor(resolved: Prediction[]): Partial<Record<Category, RatingRange>> {
  const out: Partial<Record<Category, RatingRange>> = {};
  for (const category of new Set(resolved.map((r) => r.category))) {
    const range = computeRatingRange(resolved.filter((r) => r.category === category));
    if (range) out[category] = range;
  }
  return out;
}

/**
 * A scored row's text: its label, score, a give-or-take (a whole number, from
 * the bootstrap) and its read, the range held as it's drawn.
 */
const scored = (label: string, score: number, read: string) =>
  new RegExp(`^${label}${score}, give or take \\d+, ${holdRanges(read)}$`);

/** Trends' five sections, each a fold since D94, closed to start. */
const FOLDS = [
  'trends-fold-months',
  'trends-fold-categories',
  'trends-fold-horizons',
  'trends-fold-corrections',
  'trends-fold-coverage',
] as const;

/** Opens every fold the panel draws, one press each, as a person would. */
function openFolds() {
  for (const id of FOLDS) {
    const toggle = screen.queryByTestId(id);
    if (toggle) fireEvent.press(toggle);
  }
}

/** The panel with its sections open, so each test reads what it read before D94. */
function renderTrends(props: Parameters<typeof TrendsPanel>[0] = {}) {
  const view = render(<TrendsPanel {...props} />);
  openFolds();
  return view;
}

function fileDeps(overrides: Partial<FileExportDeps> = {}): FileExportDeps {
  return {
    writeCacheFile: jest.fn(async () => 'file:///cache/calibrate.csv'),
    isAvailable: jest.fn(async () => true),
    share: jest.fn(async () => {}),
    ...overrides,
  };
}

afterEach(() => {
  useCategoryStore.setState({ defs: [] });
  __setFileExportDepsForTests(null);
  jest.restoreAllMocks();
});

describe('TrendsPanel — free', () => {
  it('shows the locked section rather than hiding the feature', () => {
    seed({ isPlus: false });
    renderTrends();

    expect(screen.getByTestId('trends-upsell')).toBeTruthy();
    expect(screen.queryByTestId('trends-panel')).toBeNull();
  });

  it('routes to the paywall', () => {
    seed({ isPlus: false });
    const onUpgrade = jest.fn();
    render(<TrendsPanel onUpgrade={onUpgrade} />);

    fireEvent.press(screen.getByTestId('trends-upsell-cta'));
    expect(onUpgrade).toHaveBeenCalled();
  });

  // The teaser may say how much history is waiting, but not what it says.
  it('gives away no scores in the teaser', () => {
    seed({ isPlus: false });
    renderTrends();

    expect(screen.queryByTestId('trends-delta')).toBeNull();
    expect(screen.queryByTestId('trend-period-2026-09')).toBeNull();
    expect(screen.queryByTestId('trends-export')).toBeNull();
    expect(screen.queryByTestId('trend-correction-work-80')).toBeNull();
  });

  // Blind playtest 2026-11-01: it counted calendar months with an answer in
  // them, so August 10 to September 19 read "2 months on file".
  it('counts whole months since the first answer, and names none under one', () => {
    jest.useFakeTimers({ now: new Date('2026-11-20T12:00:00.000Z') });
    try {
      seed({ isPlus: false });
      renderTrends();
      expect(screen.getByText(/3 months on file/)).toBeTruthy();
      // Trends has rows, not a chart (record audit of 1.2.0, round 4).
      // A trial usually holds no scored month, so it says when one scores (A3).
      expect(
        screen.getByText(
          'Plus shows your answers month by month — 3 months on file — each scored once it holds 20, and drills into each category.',
        ),
      ).toBeTruthy();
      expect(screen.queryByText(/tracks your calibration/)).toBeNull();
      expect(screen.queryByText(/charts/)).toBeNull();

      seed({ isPlus: false, resolved: [p(70, true, '2026-11-02T12:00:00.000Z')] });
      renderTrends();
      expect(screen.queryByText(/on file/)).toBeNull();
      expect(
        screen.getByText(
          'Plus shows your answers month by month, each scored once it holds 20, and drills into each category.',
        ),
      ).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('TrendsPanel — Plus', () => {
  it('renders the month-by-month record', () => {
    seed();
    renderTrends();

    expect(screen.getByTestId('trend-period-2026-08')).toBeTruthy();
    expect(screen.getByTestId('trend-period-2026-09')).toBeTruthy();
  });

  it('renders the per-category drill-down and the range coverage', () => {
    seed();
    renderTrends();

    expect(screen.getByTestId('trend-category-work')).toBeTruthy();
    expect(screen.getByTestId('trends-coverage')).toBeTruthy();
  });

  // The same rule the headline rating follows: no number built on noise.
  it('shows a count, not a score, for a provisional month', () => {
    const thin = [p(90, true, '2026-07-01T12:00:00.000Z')];
    seed({ resolved: thin });
    renderTrends();

    const row = screen.getByTestId('trend-period-2026-07');
    expect(row).toHaveTextContent('Jul 20261 scored answer, too few for a score');
    expect(row).not.toHaveTextContent('·');
  });

  // Roadmap step 20: the personal correction table. Since 1.3.0 the lead is
  // Furthest off's category, which needs 20 scored answers (ruling N-8).
  it('translates each well-used band into how often it came true', () => {
    const finance = Array.from({ length: 20 }, (_, i) =>
      p(90, i < 9, '2026-09-20T12:00:00.000Z', 'finance'),
    );
    seed({ resolved: [...history(), ...finance] });
    renderTrends();

    expect(screen.getByTestId('trend-correction-finance-80')).toHaveTextContent(
      holdRanges('Finance at 80–100%45%, 9 of 20'),
    );
    // The worst band leads, as a sentence.
    expect(screen.getByTestId('trends-corrections-lead')).toHaveTextContent(
      holdRanges('In finance, your 80–100% has come true 45% of the time.'),
    );
    // Calibrated bands get rows too, but never the lead.
    expect(screen.getByTestId('trend-correction-work-80')).toBeTruthy();
  });

  // 57.5%, as Insights' figures print the same range.
  it('rounds an exact half up in a row and in the lead', () => {
    const finance = Array.from({ length: 40 }, (_, i) => p(90, i < 23, '2026-09-20T12:00:00.000Z', 'finance'));
    seed({ resolved: finance });
    renderTrends();
    expect(screen.getByTestId('trend-correction-finance-80')).toHaveTextContent(
      holdRanges('Finance at 80–100%58%, 23 of 40'),
    );
    expect(screen.getByTestId('trends-corrections-lead')).toHaveTextContent(
      holdRanges('In finance, your 80–100% has come true 58% of the time.'),
    );
  });

  // Record audit 2026-11-10: the lead took the top row by gap, so a row inside
  // luck there dropped the lead while a row below it leaned.
  it('leads with the largest gap that leans, past a bigger gap inside luck', () => {
    const at = '2026-09-20T12:00:00.000Z';
    const work = Array.from({ length: 10 }, (_, i) => p(70, i < 5, at, 'work'));
    const finance = Array.from({ length: 60 }, (_, i) => p(88, i < 45, at, 'finance'));
    seed({ resolved: [...work, ...finance] });
    renderTrends();

    expect(screen.getByTestId('trend-correction-work-60')).toBeTruthy();
    expect(screen.getByTestId('trends-corrections-lead')).toHaveTextContent(
      holdRanges('In finance, your 80–100% has come true 75% of the time.'),
    );
  });

  // Audit ruling N-8 (round 3, item 6): the table's top row can belong to a
  // category under 20; the lead is Furthest off's, which waits for 20, so the
  // two never name different categories.
  it('leads past a top row whose category has fewer than 20 answers', () => {
    const at = '2026-09-20T12:00:00.000Z';
    const finance = Array.from({ length: 12 }, (_, i) => p(90, i < 5, at, 'finance')); // 42%, 12 in all
    const work = Array.from({ length: 20 }, (_, i) => p(90, i < 12, at, 'work')); // 60%, 20 in all
    seed({ resolved: [...finance, ...work] });
    const { corrections, correction_lead } = useStatsStore.getState().trends;
    expect(corrections[0]).toMatchObject({ category: 'finance', direction: 'overconfident' });
    expect(correction_lead).toMatchObject({ category: 'work' });
    renderTrends();

    expect(screen.getByTestId('trends-corrections-lead')).toHaveTextContent(
      holdRanges('In work, your 80–100% has come true 60% of the time.'),
    );
    // The finance row still shows, its count in it.
    expect(screen.getByTestId('trend-correction-finance-80')).toHaveTextContent(
      holdRanges('Finance at 80–100%42%, 5 of 12'),
    );
  });

  it('has no lead when the only leaning row’s category is under 20', () => {
    const at = '2026-09-20T12:00:00.000Z';
    const finance = Array.from({ length: 12 }, (_, i) => p(90, i < 5, at, 'finance'));
    const work = Array.from({ length: 20 }, (_, i) => p(80, i < 16, at, 'work')); // on the line
    seed({ resolved: [...finance, ...work] });
    renderTrends();

    expect(screen.queryByTestId('trends-corrections-lead')).toBeNull();
    expect(screen.getByTestId('trend-correction-finance-80')).toBeTruthy();
  });

  // Record audit 2026-11-10: rows capitalised the stored id, so an added
  // category read "C-side at 80–100%" while the lead above it used its name.
  it('names an added category by its own name in its row', () => {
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
    const at = '2026-09-20T12:00:00.000Z';
    seed({
      resolved: Array.from({ length: 12 }, (_, i) => p(90, i < 6, at, 'c-side' as Category)),
    });
    renderTrends();

    expect(screen.getByTestId('trend-correction-c-side-80')).toHaveTextContent(
      holdRanges('Side business at 80–100%'),
      { exact: false },
    );
  });

  it('names the closest band while none has enough for a row', () => {
    const thin = Array.from({ length: 4 }, (_, i) => p(90, i < 2, '2026-07-01T12:00:00.000Z'));
    seed({ resolved: thin });
    renderTrends();

    expect(screen.getByTestId('trends-corrections-progress')).toHaveTextContent(
      holdRanges('Closest: work at 80–100%, with 4.'),
      { exact: false },
    );
    expect(screen.queryByTestId('trend-correction-work-80')).toBeNull();
  });

  // Roadmap step 21: calibration by how far ahead the call was made.
  it('scores each horizon with enough behind it, and counts the rest', () => {
    const due = '2026-09-20T12:00:00.000Z';
    const made = (daysAhead: number) =>
      new Date(Date.parse(due) - daysAhead * 86_400_000).toISOString();
    const nextDay = Array.from({ length: 20 }, (_, i) => ({
      ...p(80, i < 16, due),
      created_at: made(1),
    }));
    const farOut = Array.from({ length: 3 }, (_, i) => ({
      ...p(80, i < 1, due),
      created_at: made(60),
    }));
    seed({ resolved: [...nextDay, ...farOut] });
    renderTrends();

    // 80% said, 16 of 20 happened: under 5 points, so "well calibrated" (D57)
    // at its one range, with its own give-or-take, as a score has (D35).
    expect(screen.getByTestId('trend-horizon-next_day')).toHaveTextContent(
      scored('Next day or sooner', 100, 'well calibrated at 80–100%'),
    );
    expect(screen.getByTestId('trend-horizon-longer')).toHaveTextContent(
      'Further out3 scored answers, too few for a score',
    );
    expect(screen.queryByTestId('trend-horizon-week')).toBeNull();
  });

  // Record audit of 1.2.0: a row inside luck read "89, calibrated" off 77%
  // said and 67% happened. "Well calibrated" only under 5 points, else "no
  // clear lean", as the chart and the recaps say it (D57, closeToSaid).
  it('says "well calibrated" only under 5 points, else "no clear lean"', () => {
    const at = '2026-09-20T12:00:00.000Z';
    // 77% said, 14 of 20 happened (70%): inside luck, 7 points off.
    const work = Array.from({ length: 20 }, (_, i) => p(77, i < 14, at, 'work'));
    // 80% said, 16 of 20 happened (80%): on the line.
    const health = Array.from({ length: 20 }, (_, i) => p(80, i < 16, at, 'health'));
    seed({ resolved: [...work, ...health] });
    const summary = useStatsStore.getState().trends;
    // Both inside luck by the engine's rule, so the words are the panel's.
    expect(summary.categories.every((c) => c.direction === 'calibrated')).toBe(true);
    renderTrends();

    expect(screen.getByTestId('trend-category-work')).toHaveTextContent(scored('Work', 93, 'no clear lean'));
    expect(screen.getByTestId('trend-category-health')).toHaveTextContent(
      scored('Health', 100, 'well calibrated at 80–100%'),
    );
    expect(screen.queryByText(/\d, calibrated$/)).toBeNull();
  });
});

// Record audit of 1.2.0 (BLOCKER): a row read its lean off pooled averages,
// where opposite leans cancel. Each row now reads its ranges, as Insights'
// chart, the recaps and trivia do (recordRead, the one lean rule, D35).
describe('TrendsPanel — each row reads its ranges', () => {
  // The audit's case: 15 at 85% (7 happened), 20 at 65% (18 happened). Pooled,
  // 74% said and 71% happened: it read "Finance 69, well calibrated".
  it('says a compressor leans both ways, as the table under it shows', () => {
    seed({ resolved: [...calls(15, 7, 85, 'finance'), ...calls(20, 18, 65, 'finance')] });
    const [finance] = useStatsStore.getState().trends.categories;
    expect(finance.direction).toBe('calibrated');
    renderTrends();

    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(
      scored('Finance', 69, 'leans both ways'),
    );
    // A horizon reads its ranges the same way: every call here was due the day it was made.
    expect(screen.getByTestId('trend-horizon-next_day')).toHaveTextContent(
      scored('Next day or sooner', 69, 'leans both ways'),
    );
    expect(screen.queryByText(/well calibrated/)).toBeNull();
    // The ranges it leans in are rows of the correction table below.
    expect(screen.getByTestId('trend-correction-finance-80')).toHaveTextContent(
      holdRanges('Finance at 80–100%47%, 7 of 15'),
    );
    expect(screen.getByTestId('trend-correction-finance-60')).toHaveTextContent(
      holdRanges('Finance at 60–80%90%, 18 of 20'),
    );
  });

  // One range too sure, the other inside luck: pooled, 54% said and 50%
  // happened read "well calibrated". The range is named, as the recap and
  // the chart name it.
  it('names the one side a range leans to, and the range', () => {
    seed({ resolved: [...calls(20, 13, 90, 'health'), ...calls(30, 12, 30, 'health')] });
    const [health] = useStatsStore.getState().trends.categories;
    expect(health.direction).toBe('calibrated');
    expect(health.buckets.map((b) => b.direction)).toEqual(['calibrated', 'overconfident']);
    renderTrends();

    expect(screen.getByTestId('trend-category-health')).toHaveTextContent(
      scored('Health', 84, 'overconfident at 80–100%'),
    );
  });

  // Record audit of 1.2.0, round 3: "66, underconfident" read as the whole
  // category's lean while Furthest off said finance runs too sure. 12 at 70%
  // (11 happened) lean cautious; the 9 at 90% (3) and 9 at 50% (2) have too
  // few for a lean word of their own and pull the pooled answers too sure.
  it('says which range leans, so it isn’t read as the whole category', () => {
    seed({
      resolved: [...calls(12, 11, 70, 'finance'), ...calls(9, 3, 90, 'finance'), ...calls(9, 2, 50, 'finance')],
    });
    const [finance] = useStatsStore.getState().trends.categories;
    expect(finance.direction).toBe('overconfident');
    renderTrends();

    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(
      scored('Finance', 66, 'underconfident at 60–80%'),
    );
  });

  it('says "well calibrated" when every range with 10 is under 5 points off', () => {
    // 70% said, 8 of 12 (67%); 90% said, 18 of 20 (90%).
    seed({ resolved: [...calls(12, 8, 70, 'work'), ...calls(20, 18, 90, 'work')] });
    renderTrends();

    expect(screen.getByTestId('trend-category-work')).toHaveTextContent(scored('Work', 99, 'well calibrated'));
  });

  it('says "no clear lean" when a range inside luck is 5 or more points off', () => {
    // 77% said, 14 of 20 (70%): inside luck, 7 points off.
    seed({ resolved: calls(20, 14, 77, 'social') });
    renderTrends();

    expect(screen.getByTestId('trend-category-social')).toHaveTextContent(scored('Social', 93, 'no clear lean'));
  });

  // D89 (1.3.0, A1): a range of 12 on the line beside one of 8 far off (too
  // few for its own lean word, D58): pooled, 78% said and 50% happened, a
  // lean by the engine's rule. A range with 10 decides, so no lean, as the
  // chart, the recap ("no clear lean in any one range") and Furthest off
  // (none) say; before 1.3.0 the row said "overconfident".
  it('names no lean when a range has 10 and none leans, though the pooled answers do', () => {
    seed({ resolved: [...calls(12, 8, 70, 'personal'), ...calls(8, 2, 90, 'personal')] });
    const [personal] = useStatsStore.getState().trends.categories;
    expect(personal.direction).toBe('overconfident');
    renderTrends();

    expect(screen.getByTestId('trend-category-personal')).toHaveTextContent(
      scored('Personal', 72, 'no clear lean'),
    );
  });

  // Design fixture F3 (band edge): 14 at 70% (8) and 14 at 90% (11), each
  // range exactly on its band's edge, the 28 together too sure.
  it('F3: no clear lean, where only the pooled answers lean', () => {
    seed({ resolved: [...calls(14, 8, 70, 'finance'), ...calls(14, 11, 90, 'finance')] });
    expect(useStatsStore.getState().trends.categories[0].direction).toBe('overconfident');
    renderTrends();

    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(/, no clear lean$/);
  });

  // Design fixture F4: no range has 10, the pooled answers lean: said as the
  // average, as the recap and Furthest off say it.
  it('F4: the pooled lean, on average', () => {
    seed({
      resolved: [...calls(9, 5, 90, 'finance'), ...calls(9, 4, 70, 'finance'), ...calls(4, 2, 50, 'finance')],
    });
    renderTrends();

    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(/, overconfident on average$/);
  });

  // R11 (D35): the give-or-take beside a category's score is the one Insights'
  // badge row shows, from the stats store, not a second bootstrap.
  it('gives a category the give-or-take Insights shows', () => {
    const health = [...calls(20, 13, 90, 'health'), ...calls(30, 12, 30, 'health')];
    seed({ resolved: health });
    const insights = useStatsStore.getState().categoryRanges.health!.giveOrTake;
    expect(insights).toBeGreaterThan(0);
    renderTrends();

    expect(screen.getByTestId('trend-category-health')).toHaveTextContent(
      holdRanges(`Health84, give or take ${insights}, overconfident at 80–100%`),
    );
    // Without one (give or take 0), the score stands alone, as on Insights.
    act(() => useStatsStore.setState({ categoryRanges: {} }));
    expect(screen.getByTestId('trend-category-health')).toHaveTextContent(
      holdRanges('Health84, overconfident at 80–100%'),
    );
  });

  // DESIGN_SYSTEM §8: a number and its label are one element.
  it('is one VoiceOver element per row, its label then its figure', () => {
    seed({ resolved: calls(20, 14, 77, 'social') });
    renderTrends();
    const row = screen.getByTestId('trend-category-social');
    expect(row.props.accessible).toBe(true);
    expect(row.props.accessibilityLabel).toMatch(/^Social, 93, give or take \d+, no clear lean$/);
  });

  // With no range at 10, the pooled answers can name a lean, never "well
  // calibrated": no range has enough to vouch for it (record audit of 1.2.0,
  // round 4).
  it('reads a pooled lean when no range has 10, and no "well calibrated"', () => {
    // 7 at 90%, 7 at 70%, 6 at 50%: 71% said, 5 of 20 happened.
    const overconfident = [
      ...calls(7, 2, 90, 'finance'),
      ...calls(7, 2, 70, 'finance'),
      ...calls(6, 1, 50, 'finance'),
    ];
    // 7 at 30%, 7 at 50%, 6 at 70%: 49% said, 10 of 20 happened.
    const onTheLine = [
      ...calls(7, 2, 30, 'social'),
      ...calls(7, 4, 50, 'social'),
      ...calls(6, 4, 70, 'social'),
    ];
    seed({ resolved: [...overconfident, ...onTheLine] });
    const summary = useStatsStore.getState().trends;
    expect(summary.categories.every((c) => c.buckets.every((b) => b.total_resolved < 10))).toBe(true);
    renderTrends();

    // Said as the average (D89, 1.3.0), as the recap says it.
    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(
      scored('Finance', 54, 'overconfident on average'),
    );
    expect(screen.getByTestId('trend-category-social')).toHaveTextContent(
      scored('Social', 96, 'no clear lean'),
    );
  });

  // The auditor's case (round 4): 7 at 90% (4 happened, 57%), 7 at 50% (6,
  // 86%), 6 at 70% (4). Pooled, 70% said and 70% happened: it read "75, give
  // or take 12, well calibrated" over two ranges far off either way.
  it('says "no clear lean" over a thin compressor whose pooled answers match', () => {
    seed({
      resolved: [...calls(7, 4, 90, 'finance'), ...calls(7, 6, 50, 'finance'), ...calls(6, 4, 70, 'finance')],
    });
    const [finance] = useStatsStore.getState().trends.categories;
    expect(finance.direction).toBe('calibrated');
    renderTrends();

    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(
      scored('Finance', 75, 'no clear lean'),
    );
    expect(screen.queryByText(/well calibrated/)).toBeNull();
  });

  // The auditor's case (round 4): one range of 10 on the line (70%, 7
  // happened) beside 9 at 95% (4) and 9 at 30% (7). The chart says "well
  // calibrated at 60–80%"; the row said it of the whole category.
  it('names the range when only one range has 10 and it is close', () => {
    seed({
      resolved: [...calls(10, 7, 70, 'finance'), ...calls(9, 4, 95, 'finance'), ...calls(9, 7, 30, 'finance')],
    });
    renderTrends();

    expect(screen.getByTestId('trend-category-finance')).toHaveTextContent(
      scored('Finance', 68, 'well calibrated at 60–80%'),
    );
  });
});

// Record audit of 1.2.0: at 20 answers a half, luck alone told 55% of
// perfectly calibrated people of a 5-point change between the halves. No
// recent-versus-earlier line in 1.2.0; it returns with a give-or-take on the
// difference, as Insights' since-last-week has (D37).
describe('TrendsPanel — no recent-versus-earlier line', () => {
  it.each([
    // 90% said, 10 of 20 (60); then 18 of 20 (100): 40 points.
    ['a 40-point change', 10, 18, 90],
    // 90% said, 18 of 20 (100); then 84% said, 16 of 20 (96): 4 points.
    ['a 4-point change', 18, 16, 84],
  ])('says nothing of %s between halves of 20', (_case, earlier, later, laterSaid) => {
    seed({
      resolved: [...monthOf('2026-08', 20, earlier, 90), ...monthOf('2026-09', 20, later, laterSaid)],
    });
    // The engine still works it out; the panel doesn't show it.
    expect(useStatsStore.getState().trends.delta_recent).not.toBeNull();
    renderTrends();

    expect(screen.queryByTestId('trends-delta')).toBeNull();
    expect(screen.queryByText(/recent calls|earlier ones|points (better|worse)|about the same/)).toBeNull();
    expect(screen.queryByTestId('trends-calibrating')).toBeNull();
    expect(screen.getByTestId('trend-period-2026-09')).toHaveTextContent(
      /^Sep 2026\d+, give or take \d+, from 20 scored$/,
    );
  });
});

describe('TrendsPanel — the range you use', () => {
  const spread = (each: number) =>
    [10, 30, 50, 70, 90].flatMap((c) =>
      Array.from({ length: each }, (_, i) => p(c, i < Math.round((each * c) / 100), day('2026-09', i))),
    );

  // Record audit of 1.2.0: it praised the whole range as what "makes the
  // score trustworthy", before there was a score (round 1) and after one
  // answer in a range (round 4). The count alone says it, unlocked or not.
  it('says only the count when all five ranges are used', () => {
    seed({ resolved: spread(2) }); // 10 scored: calibrating
    const first = renderTrends();
    expect(screen.getByText('5 of 5 ranges of how sure.')).toBeTruthy();
    first.unmount();

    // 16 at 90% and one call each at 10, 30, 50 and 70%: 20 scored, unlocked.
    const once = [...calls(16, 14, 90, 'work'), ...[10, 30, 50, 70].map((c) => p(c, c > 40, day('2026-09', 1)))];
    seed({ resolved: once });
    renderTrends();
    expect(screen.getByText('5 of 5 ranges of how sure.')).toBeTruthy();
    expect(screen.queryByText(/trustworthy|all five ranges/)).toBeNull();
  });

  it('names the ranges not used yet, unlocked or not', () => {
    seed({ resolved: calls(4, 2, 90, 'work') });
    renderTrends();
    expect(screen.getByTestId('trends-coverage')).toHaveTextContent(
      holdRanges('Nothing yet in 0–20%, 20–40%, 40–60%, 60–80% — a score only covers the range you actually use.'),
      { exact: false },
    );
  });
});

describe('TrendsPanel — Plus, empty and export', () => {

  it('says so when there is nothing to chart yet', () => {
    seed({ resolved: [] });
    renderTrends();

    expect(screen.getByTestId('trends-empty')).toBeTruthy();
  });

  it('exports the full history, pending predictions included', async () => {
    const deps = fileDeps();
    __setFileExportDepsForTests(deps);
    seed();
    usePredictionStore.setState({
      pending: [
        {
          ...p(60, false, '2026-09-20T12:00:00.000Z'),
          status: 'pending',
          resolved_at: null,
        },
      ],
      resolved: history(),
    });
    renderTrends();

    fireEvent.press(screen.getByTestId('trends-export'));

    await waitFor(() => expect(deps.share).toHaveBeenCalled());
    const [, content] = (deps.writeCacheFile as jest.Mock).mock.calls[0];
    expect(String(content).trim().split('\r\n')).toHaveLength(22); // header + 21
  });

  it('reports an export failure instead of throwing', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    __setFileExportDepsForTests(
      fileDeps({
        share: jest.fn(async () => {
          throw new Error('no sheet');
        }),
      }),
    );
    seed();
    renderTrends();

    fireEvent.press(screen.getByTestId('trends-export'));

    await waitFor(() =>
      expect(screen.getByTestId('trends-export-message')).toBeTruthy(),
    );
  });
});

// Record audit of 1.2.0 (R2): Trends had no unlock gate, so a Plus user with
// 12 scored answers, all in one month, read the provisional rating as that
// month's score, and a comparison of halves built on 6 answers each.
describe('TrendsPanel — Plus, while the rating calibrates', () => {
  const twelve = () =>
    Array.from({ length: 12 }, (_, i) =>
      p(90, i < 6 || i === 6, `2026-12-${String(i + 1).padStart(2, '0')}T12:00:00.000Z`),
    );

  it('shows each month as a count, with no score and no comparison', () => {
    seed({ resolved: twelve() });
    renderTrends();

    // A month under 20 reads as a category under 20 does.
    expect(screen.getByTestId('trend-period-2026-12')).toHaveTextContent(
      'Dec 202612 scored answers, too few for a score',
    );
    expect(screen.queryByText(/, from \d+ scored/)).toBeNull();
    expect(screen.queryByTestId('trends-delta')).toBeNull();
    expect(screen.queryByText(/points (better|worse) calibrated|about the same/)).toBeNull();
    expect(screen.getByTestId('trends-calibrating')).toHaveTextContent(
      'Scores by month show up here once your rating unlocks and a month holds 20.',
    );
    expect(screen.getByTestId('trend-category-work')).toHaveTextContent(
      'Work12 scored answers, too few for a score',
    );
  });

  // The panel's own gate, apart from the engine's floors: a month of 40 has a
  // score and the halves a comparison, and neither shows while the rating
  // reads provisional.
  it('withholds a month’s score and the comparison while the rating calibrates', () => {
    const forty = monthOf('2026-12', 40, 36, 90);
    seed({ resolved: forty, userStat: { ...statFor(forty), rating_is_provisional: true } });
    const summary = useStatsStore.getState().trends;
    expect(summary.periods[0]?.provisional).toBe(false);
    expect(summary.delta_recent).not.toBeNull();
    renderTrends();

    expect(screen.getByTestId('trend-period-2026-12')).toHaveTextContent('Dec 202640 scored answers');
    expect(screen.queryByTestId('trends-delta')).toBeNull();
    expect(screen.getByTestId('trends-calibrating')).toBeTruthy();
    expect(screen.getByTestId('trend-category-work')).toHaveTextContent('Work40 scored answers');
  });

  // The lead names the worst leaning range: a verdict, which waits for the
  // unlock as the chart's title does (chartTakeaway). The rows' counts stay.
  it('names no leaning range above the correction rows', () => {
    const at = '2026-12-05T12:00:00.000Z';
    // 12 at 90% in finance, 5 happened: leans by the engine's rule.
    const finance = Array.from({ length: 12 }, (_, i) => p(90, i < 5, at, 'finance'));
    seed({ resolved: finance });
    const rows = useStatsStore.getState().trends.corrections;
    expect(rows.some((r) => r.direction !== 'calibrated')).toBe(true);
    renderTrends();

    expect(screen.queryByTestId('trends-corrections-lead')).toBeNull();
    expect(screen.queryByText(/has come true/)).toBeNull();
    expect(screen.getByTestId('trend-correction-finance-80')).toHaveTextContent(
      holdRanges('Finance at 80–100%42%, 5 of 12'),
    );
  });

  // Insights' own rule: no user stat yet reads as calibrating. Then even a
  // category with 20 shows its count alone, not "too few".
  it('reads no user stat yet as calibrating, as Insights does', () => {
    seed({ resolved: history(), userStat: null });
    renderTrends();

    expect(screen.getByTestId('trend-period-2026-08')).toHaveTextContent(
      'Aug 202610 scored answers, too few for a score',
    );
    expect(screen.queryByTestId('trends-delta')).toBeNull();
    expect(screen.getByTestId('trends-calibrating')).toBeTruthy();
    expect(screen.getByTestId('trend-category-work')).toHaveTextContent('Work20 scored answers');
  });

  it('shows the scores once the rating unlocks', () => {
    seed({ resolved: [...monthOf('2026-08', 20, 18, 90), ...monthOf('2026-09', 20, 10, 50)] });
    renderTrends();

    // A month's score with its own give-or-take (D35), as the engine's
    // bootstrap gives it.
    const [aug] = useStatsStore.getState().trends.periods;
    expect(aug.give_or_take).toBeGreaterThan(0);
    expect(screen.getByTestId('trend-period-2026-08')).toHaveTextContent(
      `Aug 2026${Math.round(aug.score)}, give or take ${aug.give_or_take}, from 20 scored`,
    );
    expect(screen.queryByTestId('trends-calibrating')).toBeNull();
  });

  // Record audit of 1.2.0: a month scored from 8 while every other score
  // needs 20 (R2). Unlocked, a thinner month reads as a thin category does.
  it('scores a month only from 20, once unlocked', () => {
    seed({ resolved: [...monthOf('2026-08', 19, 17, 90), ...monthOf('2026-09', 20, 18, 90)] });
    renderTrends();

    expect(screen.getByTestId('trend-period-2026-08')).toHaveTextContent(
      'Aug 202619 scored answers, too few for a score',
    );
    expect(screen.getByTestId('trend-period-2026-09')).toHaveTextContent(
      /^Sep 2026\d+, give or take \d+, from 20 scored$/,
    );
  });
});

// "Hide the words" is gone (2026-11-25): Trends names a category as the person
// named it.
describe('TrendsPanel names every category', () => {
  it('shows a renamed one under its own name', () => {
    useCategoryStore.setState({
      defs: [
        {
          id: 'work' as Category,
          user_id: 'u1',
          name: 'Recovery',
          icon: null,
          hidden: false,
          position: 0,
          created_at: '2026-11-01T00:00:00.000Z',
        },
      ],
    });
    try {
      seed();
      renderTrends();
      expect(screen.getByTestId('trend-category-work')).toHaveTextContent(/Recovery/);
      expect(screen.queryByText(/Your own category/)).toBeNull();
    } finally {
      useCategoryStore.setState({ defs: [] });
    }
  });
});

// D94 (the owner, 2026-12-13: "the Insights tab has WAY too much text"): each
// section is a fold under its own name, closed on every visit, opening in
// place to exactly what it showed under that name before.
describe('TrendsPanel — each section a fold (D94)', () => {
  type Fold = (typeof FOLDS)[number];
  const NAMES: Record<Fold, string> = {
    'trends-fold-months': 'Month by month',
    'trends-fold-categories': 'By category',
    'trends-fold-horizons': 'By how far ahead',
    'trends-fold-corrections': 'What your confidence means',
    'trends-fold-coverage': 'Range you use',
  };
  /** Something each fold holds, by its testID. */
  const INSIDE: Record<Fold, string> = {
    'trends-fold-months': 'trend-period-2026-09',
    'trends-fold-categories': 'trend-category-finance',
    'trends-fold-horizons': 'trend-horizon-next_day',
    'trends-fold-corrections': 'trend-correction-finance-80',
    'trends-fold-coverage': 'trends-coverage',
  };
  /** A record that fills every section: finance has a range of 20 at 90%. */
  const full = () => [
    ...history(),
    ...Array.from({ length: 20 }, (_, i) => p(90, i < 9, '2026-09-20T12:00:00.000Z', 'finance')),
  ];
  type Node = { props?: { testID?: string }; children?: (Node | string)[] | null } | string;
  /** Every testID in render order. */
  function ids(): string[] {
    const out: string[] = [];
    const walk = (n: Node | Node[] | null): void => {
      if (n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if (n.props?.testID) out.push(n.props.testID);
      (n.children ?? []).forEach(walk);
    };
    walk(screen.toJSON() as Node | Node[] | null);
    return out;
  }
  const chevron = (id: string, ios: string) =>
    screen
      .getByTestId(id)
      .findAll((n: { props: { name?: { ios?: string } } }) => n.props.name?.ios === ios).length > 0;

  it('draws every section closed, under its present name, as the app’s one fold', () => {
    seed({ resolved: full() });
    render(<TrendsPanel />);
    for (const id of FOLDS) {
      const toggle = screen.getByTestId(id);
      expect(toggle).toHaveTextContent(NAMES[id]);
      expect(toggle.props.accessibilityRole).toBe('button');
      expect(toggle.props.accessibilityState).toEqual({ expanded: false });
      expect(toggle.props.hitSlop).toBe(8);
      expect(chevron(id, 'chevron.down')).toBe(true);
      expect(screen.queryByTestId(INSIDE[id])).toBeNull();
      // "More about your record"'s words: ink, semibold, subhead.
      const words = StyleSheet.flatten(
        toggle.findAll((n: { type: unknown }) => n.type === 'Text')[0].props.style,
      );
      expect(words).toMatchObject({ fontSize: type.subhead.fontSize, fontWeight: '600', color: colors.actionText });
    }
    // "Trends" stays the section's heading.
    expect(screen.getByRole('header', { name: 'Trends' })).toBeTruthy();
  });

  it('opens each in place with one press, under its own name, and closes it with a second', () => {
    seed({ resolved: full() });
    render(<TrendsPanel />);
    for (const [i, id] of FOLDS.entries()) {
      fireEvent.press(screen.getByTestId(id));
      expect(screen.getByTestId(id).props.accessibilityState).toEqual({ expanded: true });
      expect(screen.getByTestId(id)).toHaveTextContent(NAMES[id]);
      // The one down chevron, turned (D97; the turn is FoldChevron's test).
      expect(screen.getByTestId(id).findByType(FoldChevron).props.expanded).toBe(true);
      expect(screen.getByTestId(INSIDE[id])).toBeTruthy();
      // Right under its name, before the next fold.
      const order = ids();
      expect(order.indexOf(INSIDE[id])).toBeGreaterThan(order.indexOf(id));
      const next = FOLDS[i + 1];
      if (next) expect(order.indexOf(INSIDE[id])).toBeLessThan(order.indexOf(next));
      // The others stay as they were.
      for (const other of FOLDS.filter((f) => f !== id)) {
        expect(screen.getByTestId(other).props.accessibilityState).toEqual({ expanded: false });
      }

      fireEvent.press(screen.getByTestId(id));
      expect(screen.getByTestId(id).props.accessibilityState).toEqual({ expanded: false });
      expect(screen.queryByTestId(INSIDE[id])).toBeNull();
    }
  });

  // D97: the fold's body is a view of its own, so the section's gap is set in it too.
  it('keeps the rows of an open section as far apart as the section sets', () => {
    seed({ resolved: full() });
    render(<TrendsPanel />);
    fireEvent.press(screen.getByTestId('trends-fold-months'));
    const gaps = screen
      .getByTestId('trends-panel')
      .findAll((n: { type: unknown; props: { style?: unknown } }) => n.type === 'View')
      .map((n: { props: { style?: ViewStyle } }) => StyleSheet.flatten(n.props.style) ?? {})
      .filter((s: ViewStyle) => s.gap === 4 && s.flexDirection !== 'row');
    // The five sections, and the open one's body.
    expect(gaps).toHaveLength(FOLDS.length + 1);
  });

  it('closes every section when Insights is left, and keeps them while it stays in view', () => {
    seed({ resolved: full() });
    const view = render(<TrendsPanel focused />);
    openFolds();
    view.rerender(<TrendsPanel focused />);
    for (const id of FOLDS) expect(screen.getByTestId(id).props.accessibilityState).toEqual({ expanded: true });

    view.rerender(<TrendsPanel focused={false} />);
    view.rerender(<TrendsPanel focused />);
    for (const id of FOLDS) {
      expect(screen.getByTestId(id).props.accessibilityState).toEqual({ expanded: false });
      expect(screen.queryByTestId(INSIDE[id])).toBeNull();
    }
  });

  // The review of D94: 12 pt apart with 8 of slop each, two closed folds'
  // targets overlapped by 4, and on iOS the later one took the touch.
  it('spaces the folds so each has a 44 pt target that meets the next without overlapping', () => {
    seed({ resolved: full() });
    render(<TrendsPanel />);
    const toggles = FOLDS.map((id) => screen.getByTestId(id));
    // The box the five sit in, one level above each fold's own section.
    const groupOf = (node: (typeof toggles)[number]) => {
      let at = node.parent;
      while (at && !(typeof at.type === 'string' && StyleSheet.flatten(at.props.style)?.rowGap !== undefined)) {
        at = at.parent;
      }
      return at;
    };
    const group = groupOf(toggles[0]);
    expect(group).not.toBeNull();
    for (const toggle of toggles) expect(groupOf(toggle)).toBe(group);
    const between = StyleSheet.flatten(group!.props.style).rowGap as number;
    // Layout only: no testID, so the iPhone flattens it and its bounds can't
    // cut off the first fold's slop above or the last's below.
    expect(group!.props.testID).toBeUndefined();
    for (const toggle of toggles) {
      const slop = toggle.props.hitSlop as number;
      const row = StyleSheet.flatten(toggle.props.style);
      // 44 at every text size: the row's least height and the slop each way.
      expect((row.minHeight as number) + 2 * slop).toBeGreaterThanOrEqual(44);
      // Neighbours' slop meets in the gap and no further.
      expect(between).toBeGreaterThanOrEqual(2 * slop);
      expect(row.marginTop ?? 0).toBe(0);
      expect(row.marginBottom ?? 0).toBe(0);
    }
    // And no looser than that: one fold every 44 pt at the default size.
    expect(between).toBe(2 * (toggles[0].props.hitSlop as number));
    expect(between).toBe(space.lg);
  });

  it('keeps the calibrating line, the empty state, the export and the upsell outside the folds', () => {
    // Calibrating: its line and the export in view with every fold closed.
    seed({ resolved: calls(12, 7, 90, 'work') });
    const calibrating = render(<TrendsPanel />);
    expect(screen.getByTestId('trends-calibrating')).toBeTruthy();
    expect(screen.getByTestId('trends-export')).toBeTruthy();
    expect(screen.getByTestId('trends-fold-months').props.accessibilityState).toEqual({ expanded: false });
    calibrating.unmount();

    // Nothing answered: the empty line, and no fold to open.
    seed({ resolved: [] });
    const empty = render(<TrendsPanel />);
    expect(screen.getByTestId('trends-empty')).toBeTruthy();
    for (const id of FOLDS) expect(screen.queryByTestId(id)).toBeNull();
    empty.unmount();

    // A free user's panel is as it was.
    seed({ isPlus: false });
    render(<TrendsPanel />);
    expect(screen.getByTestId('trends-upsell')).toBeTruthy();
    for (const id of FOLDS) expect(screen.queryByTestId(id)).toBeNull();
  });
});
