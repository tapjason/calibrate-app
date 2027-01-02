// D89 (1.3.0, A1): one read, every surface. The design's fixtures F1–F8
// (design-1.3.0-leans-coach-2026-12.md §4), each one category's record,
// through every surface that words a lean: Insights' Furthest off, the Trends
// row, the yearly recap, the chart title (and Today's read, its verdict), the
// chart's rows (D96), and the share card. Exact strings first, then the rules
// that hold them together (R11): no two surfaces name opposite leans, none says "well
// calibrated" where another names a lean, and Furthest off never repeats the
// chart title's words without its category (audit ruling S-3).

import { fireEvent, render, screen } from '@testing-library/react-native';

import { cardLeanLine } from '@/components/share/cardCopy';
import { wrappedStory } from '@/components/share/wrappedCopy';
import { holdRanges } from '@/components/ui/holdRanges';
import { palettes, type Palette } from '@/constants/theme';
import { computeCalibrationPoints } from '@/engine/calibration';
import { coachCategoryLean, furthestOffCategory } from '@/engine/patterns';
import { buildTrendSummary } from '@/engine/trends';
import { buildWrapped } from '@/engine/wrapped';
import { categoryLabel, useCategoryStore } from '@/store/categoryStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useStatsStore } from '@/store/statsStore';
import type { Category, Prediction } from '@/types';

import { chartTakeaway, chartVerdict } from './chartTakeaway';
import { furthestOffLine } from './patternCopy';
import { RangeRows } from './RangeRows';
import { TrendsPanel } from './TrendsPanel';
import { trendRowRead } from './trendsCopy';

let seq = 0;
/** Scored answers from [confidence, n, happened] groups, answered two days after logging. */
function record(category: Category, ...groups: Array<[number, number, number]>): Prediction[] {
  return groups.flatMap(([confidence, n, yes]) =>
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
}

const NOW = new Date('2026-12-11T12:00:00.000Z');

/** What each surface says over one record (null where it shows no read). */
interface Surfaces {
  furthestOff: string | null;
  trendsRow: string;
  recap: string | null;
  chartTitle: string;
  today: string | null;
  card: string | null;
}

function surfaces(resolved: Prediction[]): Surfaces {
  const miss = furthestOffCategory(resolved);
  const [row] = buildTrendSummary(resolved).categories;
  const { buckets } = computeCalibrationPoints(
    resolved.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' })),
  );
  return {
    furthestOff: miss ? furthestOffLine(miss) : null,
    trendsRow: trendRowRead(row.buckets),
    recap: wrappedStory(buildWrapped(resolved, 'year', NOW)).verdict,
    chartTitle: chartTakeaway(buckets, false).title,
    today: chartVerdict(buckets, false)?.title ?? null,
    card: cardLeanLine({ categories: [{ category: 'finance', badge_level: 'tracker' }], rating: 80, total_resolved: resolved.length }, buckets),
  };
}

const F: Record<string, Array<[number, number, number]>> = {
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

const EXPECTED: Record<string, Surfaces> = {
  // Cancelling: the ranges lean both ways while the pooled answers are close.
  F1: {
    furthestOff: 'Furthest off: Finance. There, too sure at 80–100% and too cautious at 60–80%.',
    trendsRow: 'leans both ways',
    recap: 'This year, you ran too sure at 80–100% and too cautious at 60–80%.',
    chartTitle: 'You’re too sure at 80–100% and too cautious at 60–80%',
    today: 'You’re too sure at 80–100% and too cautious at 60–80%',
    card: 'I’m too sure at 80–100% and too cautious at 60–80%.',
  },
  // Band edge: one range leans, the pooled answers hide it.
  F2: {
    furthestOff: 'Furthest off: Finance. Of 12 finance calls at 80–100%, 7 happened.',
    trendsRow: 'overconfident at 80–100%',
    recap: 'This year, you ran overconfident at 80–100%.',
    chartTitle: 'You’re overconfident at 80–100%',
    today: 'You’re overconfident at 80–100%',
    card: 'I’m overconfident at 80–100%.',
  },
  F2b: {
    furthestOff: 'Furthest off: Finance. Of 16 finance calls at 80–100%, 9 happened.',
    trendsRow: 'overconfident at 80–100%',
    recap: 'This year, you ran overconfident at 80–100%.',
    chartTitle: 'You’re overconfident at 80–100%',
    today: 'You’re overconfident at 80–100%',
    card: 'I’m overconfident at 80–100%.',
  },
  // Band edge: a same-way tilt no range shows (D89's named cost).
  F3: {
    furthestOff: null,
    trendsRow: 'no clear lean',
    recap: 'This year, no clear lean in any one range. You said about 80%, and 68% happened.',
    chartTitle: 'No clear lean overall yet',
    today: 'No clear lean overall yet',
    card: 'No clear lean overall yet.',
  },
  // No range has 10, the pooled answers lean: "on average".
  F4: {
    furthestOff: 'Furthest off: Finance. On average you said about 75%, and 11 of 22 happened.',
    trendsRow: 'overconfident on average',
    recap: 'This year, you ran overconfident — 75% confident on average, and 50% happened.',
    chartTitle: 'Your chart so far',
    today: null,
    card: null,
  },
  // No range has 10, the pooled answers close: never "well calibrated".
  F5: {
    furthestOff: null,
    trendsRow: 'no clear lean',
    recap: 'This year, no clear lean. You said about 75%, and 73% happened.',
    chartTitle: 'Your chart so far',
    today: null,
    card: null,
  },
  // Close ranges, a thin range far off (ruling N-6).
  F6: {
    furthestOff: null,
    trendsRow: 'no clear lean',
    recap: 'This year, no clear lean in any one range. You said about 67%, and 80% happened.',
    chartTitle: 'No clear lean overall yet',
    today: 'No clear lean overall yet',
    card: 'No clear lean overall yet.',
  },
  F7: {
    furthestOff: null,
    trendsRow: 'well calibrated',
    recap: 'This year, you ran well calibrated — 78% confident on average, and 78% happened.',
    chartTitle: 'You’re well calibrated overall',
    today: 'You’re well calibrated overall',
    card: 'I’m well calibrated overall.',
  },
  // Exactly 5 apart in a range: not close, not a lean.
  F8: {
    furthestOff: null,
    trendsRow: 'no clear lean',
    recap: 'This year, no clear lean. You said about 80%, and 78% happened.',
    chartTitle: 'No clear lean overall yet',
    today: 'No clear lean overall yet',
    card: 'No clear lean overall yet.',
  },
};

type Side = 'over' | 'under' | 'calibrated';

/** Which leans a sentence names; "well calibrated" counts as its own claim. */
function sidesIn(text: string | null): Set<Side> {
  const sides = new Set<Side>();
  if (!text) return sides;
  if (/overconfident|too sure/.test(text)) sides.add('over');
  if (/underconfident|too cautious/.test(text)) sides.add('under');
  if (/well calibrated/.test(text)) sides.add('calibrated');
  return sides;
}

const HIDDEN = { includeHiddenElements: true } as const;

/** What Insights' rows say of one answered range, three ways. */
interface RowRead {
  /** In the words a screen reader hears; null where a range is under 10 and says nothing. */
  spoken: string | null;
  /** The word drawn under the track; null where there is none. */
  drawn: string | null;
  /** The palette colour its dot is filled with. */
  dot: keyof Palette | undefined;
}

/** Each answered range's read in the rows, by its lower edge. */
function rowReads(resolved: Prediction[]): Record<number, RowRead> {
  const { buckets } = computeCalibrationPoints(
    resolved.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' })),
  );
  const view = render(<RangeRows buckets={buckets} />);
  const reads = Object.fromEntries(
    buckets.map((b) => {
      const label: string = view.getByTestId(`range-row-${b.low}`).props.accessibilityLabel;
      // As react-native-svg hands them to the host: a text's words are a
      // span's `content`, a fill its light and dark numbers.
      const word = view.queryByTestId(`range-row-${b.low}-lean`, HIDDEN);
      const [span] = word?.findAll((n: SvgNode) => typeof n.type === 'string' && typeof n.props.content === 'string') ?? [];
      const { fill } = view.getByTestId(`range-row-${b.low}-happened`, HIDDEN).props;
      const light = `#${(fill.payload.dynamic.light & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
      return [
        b.low,
        {
          spoken: / happened(?:, (.+))?\.$/.exec(label)?.[1] ?? null,
          drawn: span?.props.content ?? null,
          dot: (Object.keys(palettes.light) as (keyof Palette)[]).find((key) => palettes.light[key] === light),
        },
      ];
    }),
  );
  view.unmount();
  return reads;
}

interface SvgNode {
  type: unknown;
  props: { content?: unknown };
}

/** The sides the rows name between them: one surface, as the title is. */
const rowSides = (reads: Record<number, RowRead>) =>
  new Set(Object.values(reads).flatMap((read) => [...sidesIn(read.spoken), ...sidesIn(read.drawn)]));

// Spoken, drawn and coloured: a word reversed or a dot in the wrong colour
// fails here too (the review of 2026-12-24).
const SURE: RowRead = { spoken: 'too sure', drawn: 'too sure', dot: 'overMark' };
const CAUTIOUS: RowRead = { spoken: 'too cautious', drawn: 'too cautious', dot: 'underMark' };
const NO_LEAN: RowRead = { spoken: 'no clear lean', drawn: null, dot: 'calibratedMark' };
const UNDER_10: RowRead = { spoken: null, drawn: null, dot: 'textSecondary' };

const ROW_READS: Record<string, Record<number, RowRead>> = {
  F1: { 60: CAUTIOUS, 80: SURE },
  F2: { 40: UNDER_10, 60: NO_LEAN, 80: SURE },
  F2b: { 60: NO_LEAN, 80: SURE },
  F3: { 60: NO_LEAN, 80: NO_LEAN },
  F4: { 40: UNDER_10, 60: UNDER_10, 80: UNDER_10 },
  F5: { 40: UNDER_10, 60: UNDER_10, 80: UNDER_10 },
  F6: { 20: UNDER_10, 60: NO_LEAN, 80: NO_LEAN },
  F7: { 60: NO_LEAN, 80: NO_LEAN },
  F8: { 60: NO_LEAN, 80: NO_LEAN },
};

describe('every surface over the D89 fixtures', () => {
  afterEach(() => useCategoryStore.setState({ defs: [] }));

  it.each(Object.keys(F))('%s: the exact words on each surface', (name) => {
    expect(surfaces(record('finance', ...F[name]))).toEqual(EXPECTED[name]);
  });

  // Roadmap D96: Insights' rows word a lean a range at a time, under the title
  // that words the whole chart's.
  it.each(Object.keys(F))('%s: the rows name the sides the chart title names, and no other', (name) => {
    const resolved = record('finance', ...F[name]);
    const reads = rowReads(resolved);
    expect(reads).toEqual(ROW_READS[name]);
    const title = sidesIn(surfaces(resolved).chartTitle);
    title.delete('calibrated');
    expect([...rowSides(reads)].sort()).toEqual([...title].sort());
  });

  it.each(Object.keys(F))('%s: no two surfaces name opposite leans, nor "well calibrated" beside a lean', (name) => {
    const resolved = record('finance', ...F[name]);
    const said = surfaces(resolved);
    const miss = furthestOffCategory(resolved);
    // Furthest off's range line is counts, not a lean word: its lean is the
    // read it words.
    const missSides = new Set<Side>(
      !miss ? [] : miss.kind === 'both' ? ['over', 'under'] : [miss.direction === 'overconfident' ? 'over' : 'under'],
    );
    // The Coach's context too (services' layer, the same read): a lean only
    // where the pooled answers agree, "close" only for row 3a.
    const coach = coachCategoryLean(resolved);
    const coachSides = new Set<Side>(
      coach.direction === 'overconfident'
        ? ['over']
        : coach.direction === 'underconfident'
          ? ['under']
          : coach.read === 'close'
            ? ['calibrated']
            : [],
    );
    const all = [
      missSides,
      sidesIn(said.trendsRow),
      sidesIn(said.recap),
      sidesIn(said.chartTitle),
      rowSides(rowReads(resolved)),
      sidesIn(said.today),
      sidesIn(said.card),
      coachSides,
    ];
    for (const a of all) {
      for (const b of all) {
        // One side alone against the other side alone is a contradiction; a
        // surface naming both ways agrees with either.
        const onlyOver = (s: Set<Side>) => s.has('over') && !s.has('under');
        const onlyUnder = (s: Set<Side>) => s.has('under') && !s.has('over');
        expect(onlyOver(a) && onlyUnder(b)).toBe(false);
        // "Well calibrated" never beside a lean.
        const leans = (s: Set<Side>) => s.has('over') || s.has('under');
        expect(a.has('calibrated') && leans(b)).toBe(false);
      }
    }
  });

  it('says "well calibrated" on no surface for F5 and F6', () => {
    for (const name of ['F5', 'F6']) {
      const resolved = record('finance', ...F[name]);
      const said = surfaces(resolved);
      const subtitle = chartTakeaway(
        computeCalibrationPoints(resolved.map((p) => ({ confidence: p.confidence, yes: p.status === 'resolved_yes' })))
          .buckets,
        false,
      ).subtitle;
      for (const text of [...Object.values(said), subtitle]) expect(text ?? '').not.toMatch(/well calibrated/i);
    }
  });

  // Ruling S-3: under a chart title that reads every category, the line ties
  // its range to its category, and never says the title's words bare.
  it.each(Object.keys(F))('%s: Furthest off never repeats the chart title without its category', (name) => {
    const resolved = record('finance', ...F[name]);
    const said = surfaces(resolved);
    if (!said.furthestOff) return;
    const word = categoryLabel('finance');
    const [, ...sentences] = said.furthestOff.split(/(?<=\.) /);
    for (const sentence of sentences) {
      if (/\d–\d/.test(sentence)) expect(sentence).toMatch(new RegExp(`^There, |\\b${word} calls? at \\d`));
    }
    expect(said.furthestOff).not.toMatch(/You’re|I’m|You called/);
    const bare = said.chartTitle.replace(/^You’re /, '');
    if (said.furthestOff.includes(bare)) expect(said.furthestOff).toContain(`There, ${bare}`);
  });

  it('ties the range to an added category by its own name', () => {
    useCategoryStore.setState({
      defs: [
        {
          id: 'c-grad' as Category,
          user_id: 'u1',
          name: 'Grad school',
          icon: null,
          hidden: false,
          position: 0,
          created_at: '2026-11-01T00:00:00.000Z',
        },
      ],
    });
    const miss = furthestOffCategory(record('c-grad' as Category, ...F.F2b))!;
    expect(furthestOffLine(miss)).toBe('Furthest off: Grad school. Of 16 Grad school calls at 80–100%, 9 happened.');
  });
});

// Audit ruling N-8 (round 2): Trends' correction lead and Furthest off name
// the same category, by one order (a leaning range before a pooled lean; then
// the gap the line shows), and the lead waits for 20 in the category.
describe('Trends’ lead and Furthest off name the same category', () => {
  const RANKING: Array<[string, Prediction[], Category | null]> = [
    [
      'a leaning range before a pooled lean',
      [...record('finance', [90, 9, 5], [70, 9, 4], [50, 4, 2]), ...record('health', [90, 10, 5], [70, 10, 7])],
      'health',
    ],
    [
      'a leaning range before a larger pooled gap',
      [...record('finance', [90, 9, 2], [70, 9, 2], [50, 4, 0]), ...record('health', [90, 10, 6], [70, 10, 7])],
      'health',
    ],
    ['the larger gap the line shows', [...record('finance', [90, 20, 12]), ...record('work', [90, 10, 5], [70, 10, 7])], 'work'],
    ['the same gap over more answers', [...record('work', [90, 10, 5], [70, 10, 7]), ...record('finance', [90, 20, 10])], 'finance'],
    ['both ways, by its larger side', [...record('work', [90, 20, 13]), ...record('finance', [85, 15, 7], [65, 20, 18])], 'finance'],
    ['past a top row under 20', [...record('finance', [90, 12, 5]), ...record('work', [90, 20, 12])], 'work'],
  ];

  beforeEach(() => {
    useEntitlementStore.setState({
      entitlement: { is_plus: true, source: 'annual', expires_at: null },
      isPlus: true,
      hydrated: true,
    });
  });

  it.each(RANKING)('%s', (_label, resolved, category) => {
    const miss = furthestOffCategory(resolved);
    expect(miss?.category).toBe(category);
    expect(buildTrendSummary(resolved).correction_lead?.category).toBe(category);

    usePredictionStore.setState({ pending: [], resolved });
    useStatsStore.setState({
      trends: buildTrendSummary(resolved),
      userStat: {
        user_id: 'u1',
        calibration_rating: 80,
        total_predictions: resolved.length,
        total_resolved: resolved.length,
        current_streak: 0,
        rating_is_provisional: false,
      },
      categoryRanges: {},
    });
    render(<TrendsPanel />);
    // Folded since D94: opened, as a person would, then read.
    fireEvent.press(screen.getByTestId('trends-fold-corrections'));
    expect(furthestOffLine(miss!)).toMatch(new RegExp(`^Furthest off: ${category![0].toUpperCase()}${category!.slice(1)}\\.`));
    expect(screen.getByTestId('trends-corrections-lead')).toHaveTextContent(
      new RegExp(`^${holdRanges(`In ${categoryLabel(category!)}, your `)}`),
    );
  });

  it('has no lead when Furthest off is a pooled lean', () => {
    const resolved = record('finance', ...F.F4);
    expect(furthestOffCategory(resolved)?.kind).toBe('pooled');
    expect(buildTrendSummary(resolved).correction_lead).toBeNull();
  });
});
