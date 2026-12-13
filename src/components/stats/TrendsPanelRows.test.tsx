import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { holdRanges } from '@/components/ui/holdRanges';
import { computeRatingRange } from '@/engine/calibration';
import { buildTrendSummary } from '@/engine/trends';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useStatsStore } from '@/store/statsStore';
import type { Category, Prediction, RatingRange, UserStat } from '@/types';

import { TrendsPanel } from './TrendsPanel';

// Trends' label-and-figure rows (DESIGN_SYSTEM §7.16) at 320, 375 and 402 pt
// and at large text. At 320 "12 scored answers, too few for a score" (257 pt)
// beside "Next day or sooner" (131 pt) ran off the row, and beside a category
// squeezed its name to about 19 pt. Now the figure goes under the label when
// the row can't hold both, as a settings row sets its value at large text
// (§7.21), and the label keeps its own width at every size: the line is
// Yoga's call from the measured words, so no width or text size has a branch
// that could squeeze it.

const mockWindow = { width: 320, height: 568, scale: 2, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

afterEach(() => {
  Object.assign(mockWindow, { width: 320, fontScale: 1 });
});

let seq = 0;
function p(confidence: number, yes: boolean, category: Category, due: string): Prediction {
  seq += 1;
  return {
    id: `r${seq}`,
    user_id: 'u1',
    title: 'x',
    category,
    confidence,
    created_at: due,
    due_date: due,
    status: yes ? 'resolved_yes' : 'resolved_no',
    resolved_at: due,
    reflection: null,
    integrity_bonus: false,
  };
}

const at = (i: number) => `2026-09-${String((i % 28) + 1).padStart(2, '0')}T12:00:00.000Z`;
const calls = (n: number, hits: number, confidence: number, category: Category) =>
  Array.from({ length: n }, (_, i) => p(confidence, i < hits, category, at(i)));

/**
 * 20 scored in work (a score), 12 in finance (too few), and personal's 30
 * with the longest figure a row has: a score, its give-or-take and one
 * range's lean ("66, give or take 8, underconfident at 60–80%"). Unlocked.
 */
function seed() {
  const resolved = [
    ...calls(20, 16, 80, 'work'),
    ...calls(12, 8, 70, 'finance'),
    ...calls(12, 11, 70, 'personal'),
    ...calls(9, 3, 90, 'personal'),
    ...calls(9, 2, 50, 'personal'),
  ];
  const categoryRanges: Partial<Record<Category, RatingRange>> = {};
  for (const c of ['work', 'finance', 'personal'] as const) {
    const range = computeRatingRange(resolved.filter((r) => r.category === c));
    if (range) categoryRanges[c] = range;
  }
  const userStat: UserStat = {
    user_id: 'u1',
    calibration_rating: 90,
    total_predictions: resolved.length,
    total_resolved: resolved.length,
    current_streak: 0,
    rating_is_provisional: false,
  };
  useEntitlementStore.setState({
    entitlement: { is_plus: true, source: 'annual', expires_at: null },
    isPlus: true,
    hydrated: true,
  });
  usePredictionStore.setState({ pending: [], resolved });
  useStatsStore.setState({ trends: buildTrendSummary(resolved), userStat, categoryRanges });
}

const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

/** Trends' sections, folded since D94. */
const FOLDS = [
  'trends-fold-months',
  'trends-fold-categories',
  'trends-fold-horizons',
  'trends-fold-corrections',
  'trends-fold-coverage',
];

/** The panel with every section opened, one press each. */
function renderOpen() {
  const view = render(<TrendsPanel />);
  for (const id of FOLDS) {
    const toggle = screen.queryByTestId(id);
    if (toggle) fireEvent.press(toggle);
  }
  return view;
}

const ROWS = [
  'trend-category-finance',
  'trend-category-work',
  'trend-category-personal',
  'trend-horizon-next_day',
  'trend-period-2026-09',
];

describe('Trends rows', () => {
  it.each([
    [320, 1],
    [375, 1],
    [402, 1],
    [320, 1.24],
    [375, 1.5],
    [402, 2],
  ])('at %ipt and %s× text, put the figure under a label they can’t sit beside, never squeezing it', (width, fontScale) => {
    Object.assign(mockWindow, { width, fontScale });
    seed();
    renderOpen();

    for (const row of ROWS) {
      // One line when both fit, else a second line for the figure.
      expect(flat(row)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' });
      // The label keeps its own width, up to the row's.
      expect(flat(`${row}-label`)).toMatchObject({ flexShrink: 0, maxWidth: '100%' });
      // The figure gives way: on its own line it wraps within the row.
      expect(flat(`${row}-value`)).toMatchObject({ flexShrink: 1, maxWidth: '100%' });
    }
    expect(screen.getByTestId('trend-category-finance-value')).toHaveTextContent(
      '12 scored answers, too few for a score',
    );
    expect(screen.getByTestId('trend-horizon-next_day-label')).toHaveTextContent('Next day or sooner');
  });

  // The longest figure, about 309 pt at 1× (Instrument Sans 15 pt), is wider
  // than a 320 pt phone's 288 pt row: it goes under "Personal" and wraps
  // there, its range held whole ("60–80%" never split at the dash), and the
  // label keeps its width.
  it('at 320pt sets the longest figure under its label, free to wrap, the range held whole', () => {
    seed();
    renderOpen();
    const range = useStatsStore.getState().categoryRanges.personal!.giveOrTake;
    expect(range).toBeGreaterThan(0);
    const figure = `66, give or take ${range}, underconfident at 60–80%`;

    expect(screen.getByTestId('trend-category-personal-value')).toHaveTextContent(holdRanges(figure));
    expect(screen.getByTestId('trend-category-personal-label')).toHaveTextContent('Personal');
    expect(flat('trend-category-personal')).toMatchObject({ flexWrap: 'wrap' });
    expect(flat('trend-category-personal-label')).toMatchObject({ flexShrink: 0, maxWidth: '100%' });
    expect(flat('trend-category-personal-value')).toMatchObject({ flexShrink: 1, maxWidth: '100%' });
    // One VoiceOver element, read without the joiners that hold the range.
    expect(screen.getByTestId('trend-category-personal').props.accessibilityLabel).toBe(`Personal, ${figure}`);
  });

  it('ends a person’s own category name in "…" only past the row’s width', () => {
    seed();
    renderOpen();
    expect(screen.getByTestId('trend-category-finance-label').props.numberOfLines).toBe(1);
    // A horizon's label is the app's own and wraps by word if it must.
    expect(screen.getByTestId('trend-horizon-next_day-label').props.numberOfLines).toBeUndefined();
  });

  // The correction table keeps its decided layout (§7.16): the label wraps,
  // the figure ("67%, 8 of 12") stays on one line beside it.
  it('leaves the correction rows as they were', () => {
    seed();
    renderOpen();
    expect(flat('trend-correction-finance-60').flexWrap).toBeUndefined();
  });
});

// D94: each section's name is a fold. On the iPhone a width comes from
// longhands only (app-profile §18): the toggle is as wide as its words and
// chevron, up to the row, and the words wrap before the chevron is pushed off.
describe('Trends folds', () => {
  it.each([
    [320, 1],
    [320, 2],
    [402, 1],
  ])('at %ipt and %s× text, size the toggle by its content and let its words give way', (width, fontScale) => {
    Object.assign(mockWindow, { width, fontScale });
    seed();
    render(<TrendsPanel />);
    for (const id of FOLDS) {
      const toggle = flat(id);
      expect(toggle).toMatchObject({ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' });
      expect(toggle.flex).toBeUndefined();
      expect(toggle.flexBasis).toBeUndefined();
      const words = StyleSheet.flatten(
        screen.getByTestId(id).findAll((n: { type: unknown }) => n.type === 'Text')[0].props.style,
      );
      expect(words.flexShrink).toBe(1);
      expect(words.flex).toBeUndefined();
    }
  });
});
