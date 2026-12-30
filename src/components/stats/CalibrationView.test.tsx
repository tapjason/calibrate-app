import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, type TextStyle } from 'react-native';
import { getAnimatedStyle } from 'react-native-reanimated';

import {
  CalibrationView,
  deletedLine,
  postponedLine,
  refiledLine,
  sameDayLine,
  skippedLine,
} from '@/components/stats/CalibrationView';
import { FOLD_FADE_MS, FoldBody } from '@/components/ui/FoldBody';
import { FoldChevron } from '@/components/ui/FoldChevron';
import { holdRanges } from '@/components/ui/holdRanges';
import { LAST_LINE_SLACK } from '@/components/ui/lastLineSlack';
import { colors, space, type } from '@/constants/theme';
import { computeCalibrationPoints } from '@/engine/calibration';
import { useCategoryStore } from '@/store/categoryStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import type { CalibrationResult, Category, CategoryStat, NextBadgeTarget, Prediction, UserStat } from '@/types';
import { MIN_N_CATEGORY } from '@/types';

const EMPTY_CAL: CalibrationResult = { rating: 0, buckets: [] };

/**
 * One prediction logged a day, `days` days in a row, the last of them
 * `lastDaysAgo` days before `now` (0 = today). Open, due well after: only
 * the days they were logged matter to the streak.
 */
function loggedDaily(days: number, lastDaysAgo = 0, now = new Date()): Prediction[] {
  return Array.from({ length: days }, (_, i) => {
    const back = lastDaysAgo + i;
    const at = new Date(now);
    at.setDate(at.getDate() - back);
    // Earlier days at noon; today at the moment itself, never later.
    if (back > 0) at.setHours(12, 0, 0, 0);
    const due = new Date(now);
    due.setDate(due.getDate() + 30);
    return {
      id: `daily-${back}`,
      user_id: 'u1',
      title: `Logged ${back} days ago`,
      category: 'work',
      confidence: 70,
      created_at: at.toISOString(),
      due_date: due.toISOString(),
      status: 'pending',
      resolved_at: null,
      reflection: null,
      integrity_bonus: false,
    };
  });
}

const userStat = (overrides: Partial<UserStat> = {}): UserStat => ({
  user_id: 'u1',
  calibration_rating: 0,
  total_predictions: 0,
  total_resolved: 0,
  current_streak: 0,
  rating_is_provisional: true,
  ...overrides,
});

/** Opens "More about your record", where the fine print lives (D62). */
function fine<T extends ReturnType<typeof render>>(view: T): T {
  const toggle = view.queryByTestId('stats-fine-toggle');
  if (toggle) fireEvent.press(toggle);
  return view;
}

/**
 * Opens "See what’s here so far": while the rating calibrates, the chart and
 * the badges wait behind it (owner's note #2).
 */
function early<T extends ReturnType<typeof render>>(view: T): T {
  fireEvent.press(view.getByTestId('insights-early-toggle'));
  return view;
}

type Node = ReturnType<typeof screen.getByTestId>;
/** The fold body around an element, or null outside one. */
function foldBodyOver(element: Node): Node | null {
  let node: Node | null = element;
  while (node && node.type !== FoldBody) node = node.parent;
  return node;
}

/** One scored answer, enough for the calibrating fold to offer itself. */
const ONE_SCORED: CalibrationResult = {
  rating: 70,
  buckets: [
    {
      low: 60,
      high: 80,
      total_resolved: 1,
      resolved_yes: 1,
      stated_confidence_mean: 70,
      actual_rate: 1,
      bucket_error: 0.3,
      direction: 'calibrated',
      chance_low: 0,
      chance_high: 1,
      expected_yes: 0.7,
    },
  ],
};

describe('CalibrationView headline', () => {
  it('shows progress-to-unlock, not a number, while provisional', () => {
    const { queryByTestId, getByTestId, getByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 8, calibration_rating: 91 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    // The misleading raw rating must NOT be headlined…
    expect(queryByTestId('rating-value')).toBeNull();
    // …instead the remaining count (20 − 8 = 12) is shown, in UnlockProgress's
    // one line (D76).
    expect(getByTestId('rating-provisional')).toBeTruthy();
    expect(getByText(/12 more scored answers unlock your rating/)).toBeTruthy();
  });

  it('headlines the rounded rating once non-provisional', () => {
    const { getByTestId, queryByTestId } = render(
      <CalibrationView
        userStat={userStat({
          total_resolved: 40,
          calibration_rating: 82.6,
          rating_is_provisional: false,
        })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    expect(getByTestId('rating-value').props.children).toBe(83);
    expect(queryByTestId('rating-provisional')).toBeNull();
  });
});

// Roadmap step 29; D76: one link with the rating. While it calibrates, "What
// does this mean?" under the progress; once it unlocks, the rating's own line
// (D95, owner's note #76: as few words as can be between number and chart).
describe('CalibrationView — the way to How scoring works', () => {
  it('offers "What does this mean?" while the rating calibrates', () => {
    const onExplain = jest.fn();
    const { getByTestId, getAllByRole, queryByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 8, rating_is_provisional: true })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        onExplain={onExplain}
      />,
    );
    expect(getByTestId('stats-explain')).toHaveTextContent('What does this mean?');
    expect(getByTestId('stats-explain').props.accessibilityRole).toBe('button');
    expect(getByTestId('stats-explain').props.accessibilityHint).toBe('Opens How scoring works');
    // One way to the explanation, not two.
    expect(getAllByRole('button', { name: /What does this mean\?|How is this scored\?/ })).toHaveLength(1);
    expect(queryByText('How is this scored?')).toBeNull();
    fireEvent.press(getByTestId('stats-explain'));
    expect(onExplain).toHaveBeenCalledTimes(1);
  });

  it('makes the rating’s own line the link once it unlocks, with no "What does this mean?"', () => {
    const onExplain = jest.fn();
    const { getByTestId, getAllByRole, queryByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        onExplain={onExplain}
      />,
    );
    expect(queryByText(/What does this mean/)).toBeNull();
    expect(queryByText('How is this scored?')).toBeNull();
    const link = getByTestId('stats-explain');
    // The lead's words, unchanged, inside the button.
    expect(link).toHaveTextContent('On average you’re about 14 points off.');
    expect(within(link).getByTestId('stats-rating-meaning')).toHaveTextContent(
      'On average you’re about 14 points off.',
    );
    expect(link.props.accessibilityRole).toBe('button');
    expect(link.props.accessibilityHint).toBe('Opens How scoring works');
    expect(link.props.hitSlop).toBe(space.sm);
    // A link row, as "How badges work" is: its words and a chevron.right.
    expect(
      link.findAll((n: { props: { name?: { ios?: string } } }) => n.props.name?.ios === 'chevron.right').length,
    ).toBeGreaterThan(0);
    // One way to the explanation, not two.
    expect(getAllByRole('button', { name: /points off|What does this mean\?/ })).toHaveLength(1);
    fireEvent.press(link);
    expect(onExplain).toHaveBeenCalledTimes(1);
  });

  it('keeps the rating’s line as plain words with no way to the sheet', () => {
    const { getByTestId, queryByTestId, queryAllByRole, queryByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    expect(queryByTestId('stats-explain')).toBeNull();
    expect(queryByText(/What does this mean/)).toBeNull();
    const lead = getByTestId('stats-rating-meaning');
    expect(lead).toHaveTextContent('On average you’re about 14 points off.');
    expect(lead.props.accessibilityRole).toBeUndefined();
    expect(queryAllByRole('button', { name: /points off/ })).toHaveLength(0);
    // Set as before: the lead's own 12 below the bar.
    expect(StyleSheet.flatten(lead.props.style).marginTop).toBe(space.md);
  });
});

describe('CalibrationView — next due date while calibrating (roadmap step 35)', () => {
  it('adds it to the calibrating caption', () => {
    const { getByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 3, rating_is_provisional: true })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        nextDue="The next one comes due Tue, Oct 6."
      />,
    );
    expect(getByText(/unlock your rating\. The next one comes due Tue, Oct 6\.$/)).toBeTruthy();
  });
});

describe('CalibrationView provisional progress', () => {
  // Since D76 the bar alone draws the ones on their way (UnlockProgress).
  it('counts open predictions as on their way', () => {
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 4 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        pendingCount={3}
      />,
    );
    expect(getByTestId('rating-provisional').props.accessibilityValue).toEqual({
      min: 0,
      max: 20,
      now: 4,
    });
  });
});

describe('CalibrationView chart section', () => {
  const bucket = {
    low: 80,
    high: 100,
    total_resolved: 12,
    resolved_yes: 7,
    stated_confidence_mean: 88,
    actual_rate: 7 / 12,
    bucket_error: 0.3,
    direction: 'overconfident' as const,
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
  };

  it('titles the chart with its takeaway once the rating is unlocked', () => {
    const { getByTestId, getByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 25, rating_is_provisional: false })}
        calibration={{ rating: 70, buckets: [bucket] }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    // The range's dash is held to its numbers so it never splits (step 70).
    expect(getByTestId('chart-takeaway').props.children).toBe(
      'You’re overconfident at 80\u2060–\u2060100%',
    );
    // Roadmap D57: what would have matched, for a range that leans; the
    // counts in D76's words.
    expect(
      getByText(
        holdRanges(
          'You called 12 things 80–100% likely. 7 happened. You said about 88%; about 60% would have matched.',
        ),
      ),
    ).toBeTruthy();
  });

  // Roadmap D96: Insights' chart is a row a range; the scatter stays on the
  // Warm-up and trivia, and the range chips are gone, their two lines kept.
  it('draws a row for every range, in place of the scatter and the range chips', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 25, rating_is_provisional: false })}
        calibration={{ rating: 70, buckets: [bucket] }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    for (const low of [0, 20, 40, 60, 80]) expect(view.getByTestId(`range-row-${low}`)).toBeTruthy();
    expect(view.getByTestId('range-row-80-count')).toHaveTextContent('7 of 12');
    const hidden = { includeHiddenElements: true };
    for (const gone of ['calibration-chart', 'coverage-row', 'coverage-80']) {
      expect(view.queryByTestId(gone, hidden)).toBeNull();
    }
  });

  it('shows coverage, and flags an unused low range', () => {
    const { getByTestId } = early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [bucket] }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    ));
    for (const low of [0, 20, 40, 60]) {
      expect(getByTestId(`range-row-${low}-count`)).toHaveTextContent('none');
    }
    // D76's words.
    expect(getByTestId('coverage-note')).toHaveTextContent(
      'No scored answers under 40% yet, so your rating doesn’t cover things you thought were unlikely.',
    );
  });

  it('says nothing about the low range once it has an answer, nor on an empty record', () => {
    const low = { ...bucket, low: 20, high: 40, total_resolved: 1, resolved_yes: 0, actual_rate: 0 };
    for (const buckets of [[low, bucket], []]) {
      const view = render(
        <CalibrationView
          userStat={userStat({ total_resolved: 25, rating_is_provisional: false })}
          calibration={{ rating: 70, buckets }}
          categoryStats={[]}
          nextBadges={{}}
          onSelectRange={() => {}}
        />,
      );
      expect(view.queryByTestId('coverage-note')).toBeNull();
      // Nothing to tap on an empty record.
      expect(view.queryByTestId('coverage-tap-hint') !== null).toBe(buckets.length > 0);
      view.unmount();
    }
  });

  // Roadmap step 51: a range with predictions in it opens them in History.
  it('opens a filled range, and leaves empty ones inert', () => {
    const onSelectRange = jest.fn();
    const { getByTestId } = early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [bucket] }}
        categoryStats={[]}
        nextBadges={{}}
        onSelectRange={onSelectRange}
      />,
    ));
    const filled = getByTestId('range-row-80');
    expect(filled.props.accessibilityRole).toBe('button');
    // Its numbers; the lean waits for the unlock ("the rows’ lean words").
    expect(filled.props.accessibilityLabel).toBe(
      '80–100%: you said about 88%, 7 of 12 happened. Show them.',
    );
    expect(getByTestId('range-row-80-label')).toHaveTextContent('80–100%');
    fireEvent.press(filled);
    expect(onSelectRange).toHaveBeenCalledWith(80);

    expect(getByTestId('range-row-0').props.accessibilityRole).not.toBe('button');
    fireEvent.press(getByTestId('range-row-0'));
    expect(onSelectRange).toHaveBeenCalledTimes(1);
    expect(getByTestId('coverage-tap-hint')).toHaveTextContent(
      'Tap a range to see the predictions behind it.',
    );
  });

  it('keeps the rows as plain counts without a handler', () => {
    const { getByTestId, queryByTestId } = early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [bucket] }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    ));
    expect(getByTestId('range-row-80').props.accessibilityRole).toBe('text');
    expect(getByTestId('range-row-80').props.accessibilityLabel).not.toMatch(/Show them/);
    expect(queryByTestId('coverage-tap-hint')).toBeNull();
  });

  it('keeps the numbers table behind a disclosure', () => {
    const { getByTestId, queryByTestId } = early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [bucket] }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    ));
    expect(queryByTestId('bucket-80')).toBeNull();
    const chev = () =>
      getByTestId('chart-table-toggle')
        .findAll((n: { props: { name?: { ios?: string } } }) => !!n.props.name?.ios?.startsWith('chevron'))
        .map((n: { props: { name: { ios: string } } }) => n.props.name.ios);
    expect(getByTestId('chart-table-toggle')).toHaveTextContent('Show the counts');
    expect(getByTestId('chart-table-toggle').props.accessibilityState).toEqual({ expanded: false });
    expect(chev()).toContain('chevron.down');
    fireEvent.press(getByTestId('chart-table-toggle'));
    expect(getByTestId('bucket-80')).toBeTruthy();
    expect(getByTestId('chart-table-toggle')).toHaveTextContent('Hide the counts');
    expect(getByTestId('chart-table-toggle').props.accessibilityState).toEqual({ expanded: true });
    // The one down chevron, turned (D97; the turn is FoldChevron's test).
    expect(getByTestId('chart-table-toggle').findByType(FoldChevron).props.expanded).toBe(true);
  });
});

// D96: before the unlock the title withholds a lean, and so do the rows under
// it; the dot keeps its colour (D58).
describe('CalibrationView, the rows’ lean words', () => {
  const HIDDEN = { includeHiddenElements: true } as const;
  // 12 calls at 90%, 4 happened: a lean from 10 answers.
  const { buckets } = computeCalibrationPoints(
    Array.from({ length: 12 }, (_, i) => ({ confidence: 90, yes: i < 4 })),
  );
  const show = (stat: UserStat) => {
    const view = render(
      <CalibrationView
        userStat={stat}
        calibration={{ rating: 43, buckets }}
        categoryStats={[]}
        nextBadges={{}}
        onSelectRange={() => {}}
      />,
    );
    if (stat.rating_is_provisional) early(view);
    fireEvent(view.getByTestId('range-rows'), 'layout', { nativeEvent: { layout: { width: 370 } } });
    return view;
  };

  it('says none in "See what’s here so far", on the row or aloud', () => {
    const view = show(userStat({ total_resolved: 12 }));
    expect(view.getByTestId('chart-takeaway')).toHaveTextContent('Your chart so far');
    expect(view.getByTestId('range-row-80-happened', HIDDEN)).toBeTruthy();
    expect(view.queryByTestId('range-row-80-lean', HIDDEN)).toBeNull();
    expect(view.getByTestId('range-row-80').props.accessibilityLabel).toBe(
      '80–100%: you said about 90%, 4 of 12 happened. Show them.',
    );
  });

  it.each([
    ['holds the colours back in the open key too while it calibrates', { total_resolved: 12 }, false],
    ['names them in the key once the rating unlocks', { total_resolved: 20, rating_is_provisional: false }, true],
  ])('%s', (_name, stat, named) => {
    const view = show(userStat(stat));
    fireEvent.press(view.getByTestId('chart-key-toggle'));
    expect(view.getByTestId('chart-glance')).toBeTruthy();
    const caption = view.getByTestId('chart-caption');
    expect(caption).toHaveTextContent(/^Grey bars: /);
    // The one dot drawn, as the legend (D99).
    if (named) expect(caption).toHaveTextContent(/perfect calibration\. Orange, left of your line: too sure\.$/);
    else expect(caption).not.toHaveTextContent(/orange|blue|green|too sure|too cautious|lean|grey dot/i);
  });

  it('says it once the rating unlocks, with the title', () => {
    const view = show(userStat({ total_resolved: 20, rating_is_provisional: false, calibration_rating: 43 }));
    expect(view.getByTestId('chart-takeaway')).toHaveTextContent(holdRanges('You’re overconfident at 80–100%'));
    expect(view.getByTestId('range-row-80-lean', HIDDEN)).toBeTruthy();
    expect(view.getByTestId('range-row-80').props.accessibilityLabel).toBe(
      '80–100%: you said about 90%, 4 of 12 happened, too sure. Show them.',
    );
  });
});

// D98: the counts list, drawn one way for every range, the gap between what
// happened and what was expected in the lean's colour.
describe('CalibrationView, the counts list', () => {
  const HIDDEN = { includeHiddenElements: true } as const;
  /** Buckets from [confidence, answers, of those that happened]. */
  const from = (ranges: [number, number, number][]) =>
    computeCalibrationPoints(
      ranges.flatMap(([confidence, n, yes]) => Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }))),
    ).buckets;
  const UNLOCKED = { total_resolved: 40, rating_is_provisional: false, calibration_rating: 70 };
  let screenWidth = 402;
  beforeEach(() => {
    screenWidth = 402;
    jest
      .spyOn(require('react-native/Libraries/Utilities/useWindowDimensions'), 'default')
      .mockImplementation(() => ({ width: screenWidth, height: 874, scale: 3, fontScale: 1 }));
  });
  afterEach(() => jest.restoreAllMocks());
  const layOut = (view: ReturnType<typeof render>, width: number) =>
    fireEvent(view.getByTestId('counts-measure'), 'layout', { nativeEvent: { layout: { width } } });
  /** As it is before any layout. */
  const open = (ranges: [number, number, number][], { stat = UNLOCKED }: { stat?: Partial<UserStat> } = {}) => {
    const view = render(
      <CalibrationView
        userStat={userStat(stat)}
        calibration={{ rating: 70, buckets: from(ranges) }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    if (stat.rating_is_provisional !== false) early(view);
    fireEvent.press(view.getByTestId('chart-table-toggle'));
    return view;
  };
  const flat = (view: ReturnType<typeof render>, id: string) =>
    StyleSheet.flatten(view.getByTestId(id, HIDDEN).props.style);
  /** Every text of a range in order, its held dashes and spaces plain. */
  const words = (view: ReturnType<typeof render>, id: string) =>
    view
      .getByTestId(id)
      .findAll((n: Node) => n.type === 'Text')
      .map((n: Node) => [n.props.children].flat(9).join('').replace(/\u2060/g, '').replace(/\u00a0/g, ' '))
      .join('|');
  /** Too sure at 80–100%, too cautious at 40–60%, no lean at 60–80%, and 4 answers at 20–40%. */
  const FOUR: [number, number, number][] = [
    [30, 4, 0],
    [50, 12, 11],
    [70, 10, 7],
    [90, 12, 4],
  ];

  /** Which drawing each range has, "dots", "bar" or neither. */
  const forms = (view: ReturnType<typeof render>, lows: number[]) =>
    lows.map((low) => {
      if (view.queryByTestId(`bucket-${low}-dots-dot-0`, HIDDEN)) return 'dots';
      return view.queryByTestId(`bucket-${low}-dots-happened`, HIDDEN) ? 'bar' : null;
    });

  // Before any layout, so what is asserted is the first frame.
  it.each([
    [402, 33],
    [375, 31],
    [320, 26],
  ])('on a %i pt screen: dots for every range up to %i in one, bars for every range past it', (width, fits) => {
    screenWidth = width;
    const dots = open([[70, fits, 20], [90, 4, 3]]);
    expect(forms(dots, [60, 80])).toEqual(['dots', 'dots']);
    expect(dots.getByTestId(`bucket-60-dots-dot-${fits - 1}`, HIDDEN)).toBeTruthy();
    dots.unmount();
    const bars = open([[70, fits + 1, 20], [90, 4, 3]]);
    expect(forms(bars, [60, 80])).toEqual(['bar', 'bar']);
  });

  /** Every named piece of the drawings, with its style. */
  const drawn = (view: ReturnType<typeof render>) =>
    view
      .getAllByTestId(/^bucket-\d+-dots/, HIDDEN)
      .map((n: Node) => [n.props.testID, StyleSheet.flatten(n.props.style)]);

  // One frame of the wrong drawing would show as a flicker: the list started
  // at no width, and took its form from the layout.
  it.each([
    ['dots', 30, 402],
    ['bar', 30, 320],
  ])('draws its first frame as the layout then has it: %s for %i in a range at %i pt', (form, n, width) => {
    screenWidth = width;
    const view = open([[70, n, 20], [90, 12, 4]]);
    expect(forms(view, [60, 80])).toEqual([form, form]);
    const before = drawn(view);
    layOut(view, width - 2 * space.lg);
    expect(drawn(view)).toEqual(before);
  });

  it('takes the width the layout gives over the window’s', () => {
    const view = open([[70, 30, 20]]);
    expect(forms(view, [60])).toEqual(['dots']);
    layOut(view, 288);
    expect(forms(view, [60])).toEqual(['bar']);
    // A tab laid out at no width while it is hidden says nothing.
    layOut(view, 0);
    expect(forms(view, [60])).toEqual(['dots']);
  });

  it('never has a dot stand for several', () => {
    for (const n of [20, 40, 153]) {
      const view = open([[70, n, Math.floor(n / 2)]]);
      expect(view.queryByText(/each dot is/i, HIDDEN)).toBeNull();
      view.unmount();
    }
  });

  it('heads each range with its dot’s colour, its lean in words from 10 answers, and its count', () => {
    const view = open(FOUR);
    const mark = (low: number) => flat(view, `bucket-${low}-mark`);
    expect(mark(80)).toMatchObject({ backgroundColor: colors.overMark, height: 8, width: 8, borderRadius: 4 });
    expect(mark(40).backgroundColor).toBe(colors.underMark);
    expect(mark(60).backgroundColor).toBe(colors.calibratedMark);
    expect(mark(20).backgroundColor).toBe(colors.textSecondary);

    const over = view.getByTestId('bucket-80-lean');
    expect(over).toHaveTextContent('too sure');
    expect(StyleSheet.flatten(over.props.style)).toMatchObject({
      color: colors.overText,
      fontSize: type.caption.fontSize,
      fontWeight: '600',
    });
    const under = view.getByTestId('bucket-40-lean');
    expect(under).toHaveTextContent('too cautious');
    expect(StyleSheet.flatten(under.props.style).color).toBe(colors.underText);
    // Inside luck, and under 10: no words.
    for (const low of [20, 60]) expect(view.queryByTestId(`bucket-${low}-lean`)).toBeNull();

    // The header, then the numbers on a line of their own, then the sentence.
    expect(words(view, 'bucket-80')).toBe(
      '80–100%|too sure|n=12|said 90%, happened 33%, chance 75–100%|4 of 12 happened; your numbers expected about 11.',
    );
  });

  // DESIGN_SYSTEM §8: a row of facts is one stop. It was three: the range,
  // the lean's words, "n=61".
  it('speaks each range’s header as one, with the lean’s words only where they are printed', () => {
    const headers = (view: ReturnType<typeof render>) =>
      Object.fromEntries(
        view.getAllByTestId(/^bucket-\d+-header$/).map((h: Node) => {
          expect([h.props.accessible, h.props.accessibilityRole]).toEqual([true, 'text']);
          return [h.props.testID, h.props.accessibilityLabel];
        }),
      );
    const ranges = [[10, 1, 0], ...FOUR] as [number, number, number][];
    const unlocked = open(ranges);
    expect(headers(unlocked)).toEqual({
      'bucket-0-header': '0–20%, 1 answer',
      'bucket-20-header': '20–40%, 4 answers',
      'bucket-40-header': '40–60%, too cautious, 12 answers',
      'bucket-60-header': '60–80%, 10 answers',
      'bucket-80-header': '80–100%, too sure, 12 answers',
    });
    unlocked.unmount();
    expect(headers(open(ranges, { stat: { total_resolved: 12 } }))).toMatchObject({
      'bucket-40-header': '40–60%, 12 answers',
      'bucket-80-header': '80–100%, 12 answers',
    });
  });

  // Centred, the count sat between the range and the lean's words once large
  // text wrapped them.
  it('sets the header on the range’s baseline, as the rating’s row is', () => {
    const view = open(FOUR);
    expect(flat(view, 'bucket-40-header').alignItems).toBe('baseline');
    let name = view.getByTestId('bucket-40-lean').parent!;
    while (StyleSheet.flatten(name.props.style)?.flexWrap !== 'wrap') name = name.parent!;
    expect(StyleSheet.flatten(name.props.style).alignItems).toBe('baseline');
    // The words' own, not the mark's, which stands first in their box.
    expect(flat(view, 'bucket-40-label').alignSelf).toBe('baseline');
  });

  // The rows' own figures, "1,204 of 1,310".
  it('groups its counts as the rows do', () => {
    const view = open([[70, 1310, 1204]]);
    expect(view.getByTestId('range-row-60-count')).toHaveTextContent('1,204 of 1,310');
    expect(view.getByTestId('bucket-60-n')).toHaveTextContent('n=1,310');
    expect(view.getByTestId('bucket-60-expected')).toHaveTextContent('1,204 of 1,310 happened; your numbers expected about 917.');
    expect(view.getByTestId('bucket-60-header').props.accessibilityLabel).toBe('60–80%, too cautious, 1,310 answers');
  });

  // "too sure" stood over "happened 13%, chance 13–23%": 12.5% against 13.3%.
  it('prints a decimal under a lean’s words where whole percents hide it, and no sentence', () => {
    const detail = (view: ReturnType<typeof render>) => view.getByTestId('bucket-0-detail');
    const view = open([[18, 120, 15], [90, 12, 4]]);
    expect(view.getByTestId('bucket-0-lean')).toHaveTextContent('too sure');
    expect(detail(view)).toHaveTextContent(holdRanges('said 18%, happened 12.5%, chance 13.3–22.5%'));
    // Only in the range that needs it.
    expect(view.getByTestId('bucket-80-detail')).toHaveTextContent(holdRanges('said 90%, happened 33%, chance 75–100%'));
    view.unmount();
    // No lean is said while the rating calibrates, so there is nothing to square.
    expect(detail(open([[18, 120, 15]], { stat: { total_resolved: 12 } }))).toHaveTextContent(
      holdRanges('said 18%, happened 13%, chance 13–23%'),
    );
  });

  // One sum for every expected count (`expectedCount`): this said "about 17"
  // and the recap "about 18".
  it('expects what the yearly recap expects', () => {
    expect(open([[65, 26, 15], [60, 1, 1]]).getByTestId('bucket-60-expected')).toHaveTextContent(
      '16 of 27 happened; your numbers expected about 18.',
    );
  });

  it.each([
    ['dots', FOUR],
    ['bars', [...FOUR.slice(0, 2), [70, 40, 28], FOUR[3]] as [number, number, number][]],
  ])('colours the gap of a leaning range only, in %s', (drawing, ranges) => {
    const view = open(ranges);
    /** Every lean colour a range's drawing uses. */
    const hues = (low: number) => [
      ...new Set(
        view
          .getByTestId(`bucket-${low}-dots`, HIDDEN)
          .findAll((n: Node) => typeof n.type === 'string')
          .flatMap((n: Node) => {
            const s = StyleSheet.flatten(n.props.style) ?? {};
            return [s.backgroundColor, s.borderColor];
          })
          .filter((c: unknown) => c === colors.overMark || c === colors.underMark || c === colors.calibratedMark),
      ),
    ];
    expect(view.queryByTestId('bucket-80-dots-dot-0', HIDDEN) !== null).toBe(drawing === 'dots');
    expect(hues(80)).toEqual([colors.overMark]);
    expect(hues(40)).toEqual([colors.underMark]);
    expect(hues(60)).toEqual([]);
    expect(hues(20)).toEqual([]);
  });

  // The rows' gate: the title withholds a lean until the rating unlocks.
  it.each([
    ['dots', FOUR],
    ['bars', [...FOUR.slice(0, 2), [70, 40, 28], FOUR[3]] as [number, number, number][]],
  ])('while the rating calibrates, keeps the mark’s colour and says and colours no lean, in %s', (drawing, ranges) => {
    const view = open(ranges, { stat: { total_resolved: 12 } });
    expect(flat(view, 'bucket-80-mark').backgroundColor).toBe(colors.overMark);
    expect(flat(view, 'bucket-40-mark').backgroundColor).toBe(colors.underMark);
    for (const low of [20, 40, 60, 80]) {
      expect(view.queryByTestId(`bucket-${low}-lean`)).toBeNull();
      const list = view.getByTestId(`bucket-${low}-dots`, HIDDEN);
      expect(view.queryByTestId(`bucket-${low}-dots-dot-0`, HIDDEN) !== null).toBe(drawing === 'dots');
      for (const n of list.findAll((c: Node) => typeof c.type === 'string')) {
        const s = StyleSheet.flatten(n.props.style) ?? {};
        for (const hue of [colors.overMark, colors.underMark]) {
          expect(s.backgroundColor).not.toBe(hue);
          expect(s.borderColor).not.toBe(hue);
        }
      }
    }
    // The numbers are all still there.
    expect(words(view, 'bucket-80')).toBe(
      '80–100%|n=12|said 90%, happened 33%, chance 75–100%|4 of 12 happened; your numbers expected about 11.',
    );
  });
});

describe('CalibrationView — the rating as one stop (roadmap step 43)', () => {
  it('reads number and label together', () => {
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 91.6 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
      />,
    );
    expect(getByTestId('stats-rating-group').props.accessibilityLabel).toBe(
      'Your rating, 92 out of 100.',
    );
  });
});

// Roadmap D4: the rating's give-or-take, once the rating has unlocked. Since
// D76 the bar draws it and the rating speaks it; its sentence is in How
// scoring works.
describe('CalibrationView rating range', () => {
  it('draws how far the rating could move, and says it to a screen reader', () => {
    const { getByTestId, queryByTestId, queryByText } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false, calibration_rating: 92 })}
        calibration={{ rating: 92, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={{ giveOrTake: 3, low: 89, high: 95 }}
      />,
    );
    expect(queryByTestId('stats-rating-range')).toBeNull();
    expect(queryByText(/Give or take 3 points/)).toBeNull();
    expect(getByTestId('stats-score-bar-range', { includeHiddenElements: true })).toBeTruthy();
    expect(getByTestId('stats-rating-group').props.accessibilityLabel).toBe(
      'Your rating, 92 out of 100, give or take 3.',
    );
  });

  it('speaks no give-or-take when it is 0', () => {
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false, calibration_rating: 92 })}
        calibration={{ rating: 92, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={{ giveOrTake: 0, low: 92, high: 92 }}
      />,
    );
    expect(getByTestId('stats-rating-group').props.accessibilityLabel).toBe(
      'Your rating, 92 out of 100.',
    );
  });

  it('stays quiet while calibrating', () => {
    const { queryByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={{ giveOrTake: 9, low: 61, high: 79 }}
      />,
    );
    expect(queryByTestId('stats-rating-range')).toBeNull();
  });
});

// Roadmap D24: the Brier score, one quiet line, only once the rating unlocks.
describe('CalibrationView Brier score', () => {
  it('shows one line under the rating, in the fine print', () => {
    const { getByTestId, queryByTestId } = fine(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false })}
        calibration={{ rating: 92, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        brier={0.1423}
        brierBaseline={{ rate: 0.64, score: 0.2304 }}
      />,
    ));
    expect(queryByTestId('stats-fine-toggle')).toHaveTextContent('Show less');
    expect(getByTestId('stats-brier')).toHaveTextContent(
      'Brier score\u00A00.14, lower is better. Saying 64%\u00A0every time, how often your calls came true, would score\u00A00.23.',
    );
  });

  it('waits for 50 scored answers (D62)', () => {
    const { queryByTestId } = fine(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 49, rating_is_provisional: false })}
        calibration={{ rating: 88, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        brier={0.2}
        brierBaseline={{ rate: 0.64, score: 0.2304 }}
      />,
    ));
    expect(queryByTestId('stats-brier')).toBeNull();
  });

  it('stays out of sight while calibrating', () => {
    const { queryByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        brier={0.2}
      />,
    );
    expect(queryByTestId('stats-brier')).toBeNull();
  });
});

// Roadmap D36: when a first badge can come, until one has.
describe('CalibrationView first badge', () => {
  const cat = (category: 'health' | 'work', resolved: number) => ({
    user_id: 'u1',
    category,
    predictions_made: resolved,
    predictions_resolved: resolved,
    calibration_score: 80,
    score_is_provisional: resolved < MIN_N_CATEGORY,
    badge_level: resolved >= 20 ? ('tracker' as const) : ('guesser' as const),
  });
  // While calibrating, the badges are behind the fold (owner's note #2).
  const view = (
    stats: ReturnType<typeof cat>[],
    onExplainBadges: () => void = () => {},
    nextBadges: Partial<Record<Category, NextBadgeTarget | null>> = {},
  ) =>
    early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 1 })}
        calibration={ONE_SCORED}
        categoryStats={stats}
        nextBadges={nextBadges}
        onExplainBadges={onExplainBadges}
      />,
    ));

  // The review of 1.2.0: "Each category earns its first badge at 20 scored
  // answers." sat right under the intro, which already says Bronze comes with
  // 20 scored answers. Since D94 the intro is How scoring works → Badges'
  // first line (scoringCopy's test holds it there). A row under 20 says how
  // many it has to go, in view without a tap (record audit of D94, R2: before
  // the gate, progress shows in a score's place); not again elsewhere.
  it('says when a first badge comes on each row under 20, in view, and not again on the page', () => {
    const NEXT: Partial<Record<Category, NextBadgeTarget | null>> = {
      health: { badge: 'tracker', needResolved: 20, needScore: null },
      work: { badge: 'forecaster', needResolved: null, needScore: 70 },
    };
    for (const stats of [[], [cat('health', 19)], [cat('health', 19), cat('work', 20)]]) {
      const v = view(stats, () => {}, NEXT);
      if (stats.length > 0) {
        // No tap on the row: it isn't a button.
        expect(v.getByTestId('category-health').props.accessibilityRole).toBe('text');
        expect(v.getByTestId('category-health-hint')).toHaveTextContent('1 more scored answer to reach Bronze');
      }
      expect(v.queryByText(/Bronze comes with 20 scored answers/)).toBeNull();
      expect(v.queryByTestId('badges-intro')).toBeNull();
      expect(v.queryByTestId('badges-first')).toBeNull();
      expect(v.queryByText(/first badge at 20/)).toBeNull();
      v.unmount();
    }
  });

  // Roadmap D80: what the medals are, where badges are introduced; since D94
  // (the owner: "WAY too much text") one link to the sheet that opens with
  // it, whatever the record holds.
  it('offers "How badges work" once, at the top of the section, as a link to the sheet', () => {
    for (const stats of [[], [cat('health', 19), cat('work', 20)]]) {
      const onExplainBadges = jest.fn();
      const v = view(stats, onExplainBadges);
      expect(v.getAllByTestId('badges-explain')).toHaveLength(1);
      const link = v.getByTestId('badges-explain');
      expect(link).toHaveTextContent('How badges work');
      expect(link.props.accessibilityRole).toBe('button');
      expect(link.props.accessibilityHint).toBe('Opens How scoring works');
      // A link row, as "What does this mean?" is: its words and a chevron.right.
      expect(
        link.findAll((n: { props: { name?: { ios?: string } } }) => n.props.name?.ios === 'chevron.right').length,
      ).toBeGreaterThan(0);
      expect(v.queryByText(/^Badges go Bronze, Silver, Gold, Platinum\./)).toBeNull();
      fireEvent.press(link);
      expect(onExplainBadges).toHaveBeenCalledTimes(1);
      v.unmount();
    }
  });

  it('sits under the badges’ header, before Furthest off and the rows', () => {
    const v = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false })}
        calibration={EMPTY_CAL}
        categoryStats={[cat('health', 22)]}
        nextBadges={{}}
        onExplainBadges={() => {}}
        furthestOff={{
          kind: 'pooled',
          category: 'finance',
          resolved: 21,
          happened: 9,
          mean_stated: 85,
          actual_rate: 9 / 21,
          direction: 'overconfident',
        }}
      />,
    );
    type Node = { props?: { testID?: string }; children?: (Node | string)[] | null } | string;
    const ids: string[] = [];
    const walk = (n: Node | Node[] | null): void => {
      if (n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if (n.props?.testID) ids.push(n.props.testID);
      (n.children ?? []).forEach(walk);
    };
    walk(v.toJSON() as Node | Node[] | null);
    const at = (id: string) => ids.indexOf(id);
    expect(at('badges-explain')).toBeGreaterThan(-1);
    expect(at('stats-furthest-off-toggle')).toBeGreaterThan(at('badges-explain'));
    expect(at('category-health')).toBeGreaterThan(at('stats-furthest-off-toggle'));
    // Furthest off is as it was.
    expect(v.getByTestId('stats-furthest-off')).toHaveTextContent(
      'Furthest off: Finance. On average you said about 85%, and 9 of 21 happened.',
    );
  });

  it('draws no link without a way to the sheet', () => {
    const v = early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 1 })}
        calibration={ONE_SCORED}
        categoryStats={[]}
        nextBadges={{}}
      />,
    ));
    expect(v.queryByTestId('badges-explain')).toBeNull();
  });
});

// Roadmap D34: the Can't tell answers the rating leaves out, said beside it.
describe('CalibrationView skipped answers', () => {
  it("says how many answers were Can't tell, once the rating unlocks", () => {
    const view = (skippedCount: number, total = 161, answered = total + skippedCount) =>
      fine(render(
        <CalibrationView
          userStat={userStat({ total_resolved: total, rating_is_provisional: total < 20 })}
          calibration={{ rating: 87, buckets: [] }}
          categoryStats={[]}
          nextBadges={{}}
          skippedCount={skippedCount}
          answeredCount={answered}
        />,
      ));
    expect(view(2).getByTestId('stats-skipped')).toHaveTextContent(
      '2 answers are Can’t tell, so they aren’t scored.',
    );
    // Roadmap D57: at zero too, so a sceptic needn't count rows.
    expect(view(0).getByTestId('stats-skipped')).toHaveTextContent('No answers are Can’t tell.');
    // Step 173: from the first answer, not only once unlocked, so skipping
    // every miss while it calibrates shows.
    expect(view(3, 12).getByTestId('stats-skipped')).toHaveTextContent(
      '3 answers are Can’t tell, so they aren’t scored.',
    );
    // A skip alone counts as an answer.
    expect(view(1, 0, 1).getByTestId('stats-skipped')).toHaveTextContent(
      '1 answer is Can’t tell, so it isn’t scored.',
    );
    // Nothing answered yet: no line.
    expect(view(0, 0, 0).queryByTestId('stats-skipped')).toBeNull();
  });

  it('words one', () => {
    expect(skippedLine(1)).toBe('1 answer is Can’t tell, so it isn’t scored.');
  });
});

// Roadmap D41: answers given the day they were logged, said beside the rating.
describe('CalibrationView same-day answers', () => {
  const view = (sameDayCount: number, total: number) =>
    fine(render(
      <CalibrationView
        userStat={userStat({ total_resolved: total, rating_is_provisional: total < 20 })}
        calibration={{ rating: 87, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        sameDayCount={sameDayCount}
      />,
    ));

  it('says how many, before the rating unlocks too', () => {
    expect(view(3, 161).getByTestId('stats-same-day')).toHaveTextContent(
      '3 answers came the day they were logged, so they aren’t scored.',
    );
    expect(view(2, 4).getByTestId('stats-same-day')).toBeTruthy();
    expect(view(0, 161).queryByTestId('stats-same-day')).toBeNull();
  });

  it('words one', () => {
    expect(sameDayLine(1)).toBe('1 answer came the day it was logged, so it isn’t scored.');
  });
});

// Roadmap D45: counted deletions, said beside the rating. Since review round 7
// an open one is counted on any day after the day it was logged, not only
// within a day of its due day, so the line names each case the store counts.
describe('CalibrationView deleted predictions', () => {
  const view = (deletedCount: number, total: number) =>
    fine(render(
      <CalibrationView
        userStat={userStat({ total_resolved: total, rating_is_provisional: total < 20 })}
        calibration={{ rating: 87, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        deletedCount={deletedCount}
      />,
    ));

  it('says how many, and that only this phone keeps the count, before the rating unlocks too', () => {
    expect(view(2, 161).getByTestId('stats-deleted')).toHaveTextContent(
      '2 predictions were deleted after they were answered, after the day they were logged, or once they were due. Only this phone keeps this count.',
    );
    expect(view(1, 4).getByTestId('stats-deleted')).toBeTruthy();
    expect(view(0, 161).queryByTestId('stats-deleted')).toBeNull();
  });

  it('words one', () => {
    expect(deletedLine(1)).toBe(
      '1 prediction was deleted after it was answered, after the day it was logged, or once it was due. Only this phone keeps this count.',
    );
  });

  // The old rule's words are gone: a call deleted days before its due day is
  // counted too (round 7), so "within a day of its due day" was untrue of it.
  it('no longer limits the count to the days around the due day', () => {
    for (const n of [1, 3]) {
      expect(deletedLine(n)).not.toMatch(/within a day of/);
      expect(deletedLine(n)).toMatch(/Only this phone keeps this count\.$/);
    }
    expect(deletedLine(3)).toMatch(/^3 predictions were deleted /);
  });
});

// Roadmap D4: each range as dots, with the expected count marked.
describe('CalibrationView counts', () => {
  it('shows each range as dots with the expected count beside the outcome', () => {
    const range = {
      low: 60,
      high: 80,
      total_resolved: 12,
      resolved_yes: 10,
      stated_confidence_mean: 70,
      actual_rate: 10 / 12,
      bucket_error: 0.13,
      direction: 'underconfident' as const,
      chance_low: 0.58,
      chance_high: 0.75,
      expected_yes: 8.4,
    };
    const { getByTestId, getByText } = early(render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 87, buckets: [range] }}
        categoryStats={[]}
        nextBadges={{}}
      />,
    ));
    fireEvent.press(getByTestId('chart-table-toggle'));
    expect(getByText('Hide the counts')).toBeTruthy();
    // One phrasing for an expected count, the chart title's (D57): 8.4 is "8 or 9".
    expect(getByTestId('bucket-60-expected')).toHaveTextContent(
      '10 of 12 happened; your numbers expected 8 or 9.',
    );
    fireEvent(getByTestId('counts-measure'), 'layout', { nativeEvent: { layout: { width: 370 } } });
    expect(getByTestId('bucket-60-dots', { includeHiddenElements: true })).toBeTruthy();
  });
});

// Roadmap D37: the pattern named plainly, and the change since last week.
describe('CalibrationView pattern lines', () => {
  it('names the area furthest off and the change since last week', () => {
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false })}
        calibration={{ rating: 87, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={{ giveOrTake: 3, low: 84, high: 90 }}
        furthestOff={{
          kind: 'pooled',
          category: 'finance',
          resolved: 21,
          happened: 9,
          mean_stated: 85,
          actual_rate: 9 / 21,
          direction: 'overconfident',
        }}
        weekChange={{ before: 83, now: 87, answered: 6 }}
      />,
    );
    // D76: the page keeps what was said and what happened, and the news, a
    // change beyond the give-or-take of 3 (record audit 2026-11-23).
    expect(getByTestId('stats-furthest-off')).toHaveTextContent(
      'Furthest off: Finance. On average you said about 85%, and 9 of 21 happened.',
    );
    expect(getByTestId('stats-week-change')).toHaveTextContent('Up 4 since last week.');
  });

  // D76: what would have matched unfolds in place under the line, as "More
  // about your record" does, and folds again.
  it('keeps what would have matched behind a tap on the furthest-off line', () => {
    const { getByTestId, queryByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false })}
        calibration={{ rating: 87, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        furthestOff={{
          kind: 'pooled',
          category: 'finance',
          resolved: 21,
          happened: 9,
          mean_stated: 85,
          actual_rate: 9 / 21,
          direction: 'overconfident',
        }}
      />,
    );
    const toggle = getByTestId('stats-furthest-off-toggle');
    expect(toggle.props.accessibilityRole).toBe('button');
    expect(toggle.props.accessibilityState).toEqual({ expanded: false });
    expect(queryByTestId('stats-furthest-off-detail')).toBeNull();
    expect(toggle.props.accessibilityLabel).toMatch(/^Furthest off: Finance\./);
    expect(toggle.props.accessibilityLabel).not.toMatch(/would have matched/);

    fireEvent.press(toggle);
    expect(getByTestId('stats-furthest-off-toggle').props.accessibilityState).toEqual({ expanded: true });
    // The open row keeps its first line as its name, and the expanded state
    // says it is open; the detail is read once, on its own (code review
    // 2026-11-23: it was in the label and its own Text, so read twice).
    expect(getByTestId('stats-furthest-off-toggle').props.accessibilityLabel).toBe(
      'Furthest off: Finance. On average you said about 85%, and 9 of 21 happened.',
    );
    expect(getByTestId('stats-furthest-off-detail')).toHaveTextContent('About 45% would have matched.');
    // In the app's fold body, which fades it in (D97; the fade is its test).
    expect(foldBodyOver(getByTestId('stats-furthest-off-detail'))?.props.expanded).toBe(true);
    // Not inside the button, and not hidden: a screen reader reaches it.
    expect(getByTestId('stats-furthest-off-detail').props.accessibilityElementsHidden).toBeUndefined();
    expect(
      getByTestId('stats-furthest-off-toggle').findAll(
        (n: { props: { testID?: string } }) => n.props.testID === 'stats-furthest-off-detail',
      ),
    ).toHaveLength(0);

    fireEvent.press(getByTestId('stats-furthest-off-toggle'));
    expect(queryByTestId('stats-furthest-off-detail')).toBeNull();
  });

  // D89 (1.3.0): a range's line names its category inside the sentence
  // (ruling S-3), its range held whole where it is drawn (DESIGN_SYSTEM §7.9),
  // and read plainly by VoiceOver.
  it('draws a range line with the range held whole, and reads it plainly', () => {
    const range = {
      low: 80,
      high: 100,
      total_resolved: 16,
      resolved_yes: 9,
      stated_confidence_mean: 90,
      actual_rate: 9 / 16,
      bucket_error: 0.3375,
      direction: 'overconfident' as const,
      chance_low: 0.75,
      chance_high: 1,
      expected_yes: 14.4,
    };
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false })}
        calibration={{ rating: 87, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        furthestOff={{ kind: 'range', category: 'finance', resolved: 26, range, direction: 'overconfident' }}
      />,
    );
    const line = 'Furthest off: Finance. Of 16 finance calls at 80–100%, 9 happened.';
    expect(getByTestId('stats-furthest-off').props.children).toBe(holdRanges(line));
    expect(getByTestId('stats-furthest-off-toggle').props.accessibilityLabel).toBe(line);
    fireEvent.press(getByTestId('stats-furthest-off-toggle'));
    expect(getByTestId('stats-furthest-off-detail')).toHaveTextContent('About 55% would have matched.');
  });

  // Blind playtest 2026-11-12d, run 2: a rename left the old name here until
  // something else redrew Insights.
  it('shows a new name for the furthest-off category at once', () => {
    const before = useCategoryStore.getState().defs;
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 145, rating_is_provisional: false })}
        calibration={{ rating: 87, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        furthestOff={{
          kind: 'pooled',
          category: 'finance',
          resolved: 21,
          happened: 9,
          mean_stated: 85,
          actual_rate: 9 / 21,
          direction: 'overconfident',
        }}
      />,
    );
    act(() => {
      useCategoryStore.setState({
        defs: [
          {
            id: 'finance',
            user_id: 'u1',
            name: 'Markets',
            icon: null,
            hidden: false,
            position: 0,
            created_at: '2026-11-01T00:00:00.000Z',
          },
        ],
      });
    });
    expect(getByTestId('stats-furthest-off')).toHaveTextContent(/^Furthest off: Markets\./);
    act(() => useCategoryStore.setState({ defs: before }));
  });
});


// Step 173: Insights' additions.
describe('CalibrationView step 173', () => {
  const cat = (category: Category, resolved: number, over: Partial<CategoryStat> = {}): CategoryStat => ({
    user_id: 'u1',
    category,
    predictions_made: resolved,
    predictions_resolved: resolved,
    calibration_score: 80,
    score_is_provisional: resolved < MIN_N_CATEGORY,
    badge_level: resolved >= 20 ? 'forecaster' : 'guesser',
    ...over,
  });
  const unlocked = userStat({ total_resolved: 73, rating_is_provisional: false, calibration_rating: 86 });

  // D76: in fewer words; the full line is in How scoring works.
  it('says what the rating means in points', () => {
    const { getByTestId } = render(
      <CalibrationView userStat={unlocked} calibration={{ rating: 86, buckets: [] }} categoryStats={[]} nextBadges={{}} />,
    );
    expect(getByTestId('stats-rating-meaning')).toHaveTextContent('On average you’re about 14 points off.');
  });

  it('says why there is no badge when the answers are spread thin', () => {
    const spread = (['work', 'health', 'finance', 'social', 'personal'] as Category[]).map((c) => cat(c, c === 'work' ? 33 - 19 : 14 + (c === 'health' ? 1 : 0)));
    const total = spread.reduce((n, c) => n + c.predictions_resolved, 0);
    const { getByTestId, queryByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: total, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={{ rating: 86, buckets: [] }}
        categoryStats={spread}
        nextBadges={{}}
      />,
    );
    expect(getByTestId('badges-spread')).toHaveTextContent(
      `Badges need 20 scored answers in one category. Your ${total} are spread over 5, so none is there yet.`,
    );
    expect(queryByTestId('badges-first')).toBeNull();
  });

  // A category change from the eve is counted on the same line (D69 (e)).
  it('counts late due-date moves on this phone', () => {
    expect(postponedLine(1)).toBe(
      '1 prediction had its due date moved later, its words changed, or its category changed, within a day of its due day. Only this phone keeps this count.',
    );
    expect(postponedLine(2)).toBe(
      '2 predictions had their due dates moved later, their words changed, or their categories changed, within a day of their due day. Only this phone keeps this count.',
    );
    const view = fine(render(
      <CalibrationView userStat={unlocked} calibration={{ rating: 86, buckets: [] }} categoryStats={[]} nextBadges={{}} postponedCount={2} />,
    ));
    expect(view.getByTestId('stats-postponed')).toHaveTextContent(postponedLine(2));
    expect(view.getByTestId('stats-postponed')).toHaveTextContent(/^2 predictions had their due dates moved later/);
    view.rerender(
      <CalibrationView userStat={unlocked} calibration={{ rating: 86, buckets: [] }} categoryStats={[]} nextBadges={{}} />,
    );
    expect(view.queryByTestId('stats-postponed')).toBeNull();
  });

  // Step 184 (D65). Review round 6: a move before the answer is counted on
  // the same line (answered in another category than the one it had at its
  // first move after the day it was made), so the line says before or after.
  it('counts scored answers moved to another category on this phone', () => {
    expect(refiledLine(1)).toBe(
      '1 scored answer was moved to another category, before or after it was answered. Only this phone keeps this count.',
    );
    expect(refiledLine(2)).toBe(
      '2 scored answers were moved to another category, before or after they were answered. Only this phone keeps this count.',
    );
    // Not "after it was answered" alone, which a move before the answer belied.
    expect(refiledLine(1)).not.toMatch(/category after it was answered/);
    const view = fine(render(
      <CalibrationView userStat={unlocked} calibration={{ rating: 86, buckets: [] }} categoryStats={[]} nextBadges={{}} refiledCount={3} />,
    ));
    expect(view.getByTestId('stats-refiled')).toHaveTextContent(
      '3 scored answers were moved to another category, before or after they were answered. Only this phone keeps this count.',
    );
    view.rerender(
      <CalibrationView userStat={unlocked} calibration={{ rating: 86, buckets: [] }} categoryStats={[]} nextBadges={{}} />,
    );
    expect(view.queryByTestId('stats-refiled')).toBeNull();
  });

  // Behind the tap since D76.
  it('ties the furthest-off line to that category’s badge', () => {
    const { getByTestId } = render(
      <CalibrationView
        userStat={unlocked}
        calibration={{ rating: 86, buckets: [] }}
        categoryStats={[cat('health', 22, { calibration_score: 80.4 })]}
        nextBadges={{}}
        categoryRanges={{ health: { giveOrTake: 6, low: 74, high: 86 } }}
        furthestOff={{ kind: 'pooled', category: 'health', resolved: 22, happened: 15, mean_stated: 88, actual_rate: 15 / 22, direction: 'overconfident' }}
      />,
    );
    expect(getByTestId('stats-furthest-off')).not.toHaveTextContent(/That gap/);
    fireEvent.press(getByTestId('stats-furthest-off-toggle'));
    expect(getByTestId('stats-furthest-off-detail')).toHaveTextContent(
      "About 70% would have matched. That gap is already in its score, 80, which still clears Silver’s 70 at its low end.",
    );
  });
});

// D62 (blind playtest 2026-11-13d, findings 1 and 4). Since D76 the full
// line is in How scoring works; the page keeps one short line, and only
// where the full one said the score can't be told apart from perfect.
describe('CalibrationView, what luck alone gives', () => {
  /** A range of 12 at 80–100% that leans too sure (by the engine's rule). */
  const leaning = {
    low: 80,
    high: 100,
    total_resolved: 12,
    resolved_yes: 7,
    stated_confidence_mean: 88,
    actual_rate: 7 / 12,
    bucket_error: 0.3,
    direction: 'overconfident' as const,
    chance_low: 0.7,
    chance_high: 1,
    expected_yes: 10.6,
  };
  const view = (rating: number, buckets: (typeof leaning)[] = []) =>
    render(
      <CalibrationView
        userStat={userStat({ total_resolved: 20, rating_is_provisional: false, calibration_rating: rating })}
        calibration={{ rating, buckets }}
        categoryStats={[]}
        nextBadges={{}}
        perfect={{ typical: 86, low: 80, high: 91 }}
      />,
    );

  it('says it is about as good as anyone can tell, where it can’t be told apart', () => {
    view(85);
    expect(screen.getByTestId('stats-perfect')).toHaveTextContent(
      'With 20 answers, that’s about as good as anyone can tell.',
    );
    expect(screen.queryByText(/Even perfectly calibrated/)).toBeNull();
  });

  it('says nothing on the page in the other three cases', () => {
    // Above the range.
    view(95);
    expect(screen.queryByTestId('stats-perfect')).toBeNull();
    screen.unmount();
    // Within luck, while the chart names a lean.
    view(85, [leaning]);
    expect(screen.getByTestId('chart-takeaway').props.children).toMatch(/overconfident/);
    expect(screen.queryByTestId('stats-perfect')).toBeNull();
    screen.unmount();
    // Further off than luck, with a lean; and below it with none.
    view(72, [leaning]);
    expect(screen.queryByTestId('stats-perfect')).toBeNull();
    screen.unmount();
    view(72);
    expect(screen.queryByTestId('stats-perfect')).toBeNull();
    expect(screen.queryByText(/Even perfectly calibrated/)).toBeNull();
  });

  it('gives a first look in plain counts from 10 scored answers', () => {
    const { getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        overallCounts={{ resolved: 12, happened: 6, mean_stated: 75 }}
      />,
    );
    expect(getByTestId('rating-provisional-first-look')).toHaveTextContent(
      'First look: you said about 75%, and 6 of your 12 scored predictions happened. Too early to rate.',
    );
  });
});

// "Hide the words" is gone (2026-11-25, the owner): Insights' rows name a
// category as the person named it.
describe('CalibrationView names every category', () => {
  it('shows a name the person gave on its badge row', () => {
    useCategoryStore.setState({
      defs: [
        {
          id: 'c-divorce' as Category,
          user_id: 'u1',
          name: 'Divorce',
          icon: null,
          hidden: false,
          position: 0,
          created_at: '2026-11-01T00:00:00.000Z',
        },
      ],
    });
    try {
      const view = early(render(
        <CalibrationView
          userStat={userStat({ total_resolved: 3 })}
          calibration={ONE_SCORED}
          categoryStats={[
            {
              user_id: 'u1',
              category: 'c-divorce' as Category,
              predictions_made: 3,
              predictions_resolved: 3,
              calibration_score: 80,
              score_is_provisional: true,
              badge_level: 'guesser',
            },
          ]}
          nextBadges={{}}
        />,
      ));
      expect(view.getAllByText(/Divorce/).length).toBeGreaterThan(0);
      expect(view.queryByText(/Your own category/)).toBeNull();
    } finally {
      useCategoryStore.setState({ defs: [] });
    }
  });
});

/// D68 (Insights A): the six equal lines under the rating, "a wall" in five
// playtest rounds, became three groups, 12 apart and 4 within, with what the
// number means as their lead. D76 (the owner's voice pass, 2026-11-23) took
// the explanations off the page: one short line, "What does this mean?", the
// week's news and the count; the rest is on top of How scoring works. D95
// (owner's note #76): the short line is itself the link, and the count and
// the fine print close the record, so the chart sits under the rating.
describe('CalibrationView, the lines under the rating in groups (D68, D76, D95)', () => {
  type Shown = { range?: boolean; week?: boolean; perfect?: boolean; rating?: number };
  const unlocked = (rating: number) =>
    userStat({
      total_resolved: 153,
      rating_is_provisional: false,
      calibration_rating: rating,
      current_streak: 9,
    });
  // At 86 the rating sits inside perfect calibration's middle 80% and the
  // chart names no lean, so the short perfect line shows.
  const show = ({ range = true, week = true, perfect = true, rating = 86 }: Shown = {}) =>
    render(
      <CalibrationView
        userStat={unlocked(rating)}
        calibration={{ rating, buckets: [] }}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={range ? { giveOrTake: 3, low: rating - 3, high: rating + 3 } : null}
        weekChange={week ? { before: 84, now: 86, answered: 6 } : null}
        perfect={perfect ? { typical: 88, low: 84, high: 91 } : null}
        answeredCount={160}
        onExplain={() => {}}
      />,
    );
  const style = (id: string): TextStyle => StyleSheet.flatten(screen.getByTestId(id).props.style);
  // The count has no testID of its own: found by its words.
  const countStyle = (): TextStyle =>
    StyleSheet.flatten(screen.getByText(/^153 scored/).props.style);
  const quiet = (s: TextStyle) => {
    expect(s.fontSize).toBe(type.footnote.fontSize);
    expect(s.lineHeight).toBe(type.footnote.lineHeight);
    expect(s.fontWeight).toBe(type.footnote.fontWeight);
    expect(s.color).toEqual(colors.textSecondary);
  };

  /** Every line under the rating, and the rows around them, in render order. */
  function renderOrder(): string[] {
    const watched = new Set([
      'stats-rating-group',
      'stats-score-bar',
      'stats-rating-meaning',
      'stats-perfect',
      'stats-rating-range',
      'stats-week-change',
      'stats-fine-toggle',
      'stats-explain',
      'chart-takeaway',
    ]);
    type Node = { type?: string; props?: { testID?: string }; children?: Node[] | null } | string;
    const textOf = (n: Node): string =>
      typeof n === 'string' ? n : (n.children ?? []).map(textOf).join('');
    const out: string[] = [];
    const walk = (n: Node | Node[] | null): void => {
      if (n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      const id = n.props?.testID;
      if (id && watched.has(id)) out.push(id);
      else if (!id && n.type === 'Text' && /^153 scored/.test(textOf(n))) out.push('count');
      (n.children ?? []).forEach(walk);
    };
    walk(screen.toJSON() as Node | Node[] | null);
    return out;
  }

  it('says the short lines, and no longer the long ones', () => {
    show();
    expect(screen.getByTestId('stats-rating-meaning')).toHaveTextContent(
      'On average you’re about 14 points off.',
    );
    expect(screen.getByTestId('stats-perfect')).toHaveTextContent(
      'With 153 answers, that’s about as good as anyone can tell.',
    );
    // 84 to 86 is within the give-or-take of 3 (record audit 2026-11-23).
    expect(screen.getByTestId('stats-week-change')).toHaveTextContent('About the same as last week.');
    // The lead is the link (D95), and "What does this mean?" is gone.
    expect(screen.getByTestId('stats-explain')).toHaveTextContent('On average you’re about 14 points off.');
    expect(screen.queryByText(/What does this mean/)).toBeNull();
    // The count, still said, now at the record's end.
    expect(screen.getByText(/^153 scored/)).toBeTruthy();
    // Each in full on top of How scoring works (ratingDetailLines), not here.
    for (const gone of [
      /Range by range/,
      /Even perfectly calibrated/,
      /can’t be told apart/,
      /Give or take 3 points/,
      /answers given since then/,
      /give⁠-⁠or⁠-⁠take/,
    ]) {
      expect(screen.queryByText(gone)).toBeNull();
    }
    expect(screen.queryByTestId('stats-rating-range')).toBeNull();
  });

  it('leads with what the number means, a step up and in ink', () => {
    show();
    const lead = style('stats-rating-meaning');
    expect(lead.fontSize).toBe(type.subhead.fontSize);
    expect(lead.lineHeight).toBe(type.subhead.lineHeight);
    expect(lead.fontWeight).toBe(type.subhead.fontWeight);
    expect(lead.fontFamily).toBe(type.subhead.fontFamily);
    expect(lead.color).toEqual(colors.textPrimary);
    // Scales with Dynamic Type as its neighbours do: no cap of its own.
    expect(screen.getByTestId('stats-rating-meaning').props.maxFontSizeMultiplier).toBeUndefined();
    expect(screen.getByTestId('stats-perfect').props.maxFontSizeMultiplier).toBeUndefined();
  });

  it('keeps the other lines quiet', () => {
    show();
    quiet(style('stats-perfect'));
    quiet(style('stats-week-change'));
    quiet(countStyle());
  });

  it('sets 12 before each group and 4 within, with every line shown', () => {
    show();
    // What the number means: the lead, its own link since D95, 12 below the
    // bar (on the row, not the words as well), then the short perfect line.
    // (space.sm of margin and the row's own space.xs of padding make the 12.)
    expect(style('stats-explain').marginTop).toBe(space.sm);
    expect(style('stats-rating-meaning').marginTop).toBeUndefined();
    expect(style('stats-perfect').marginTop).toBe(space.xs);
    // The week's news.
    expect(style('stats-week-change').marginTop).toBe(space.md);
    // The count opens the record's last group, after the badges (D95).
    expect(countStyle().marginTop).toBe(space.xl);
    expect([space.sm, space.md, space.xs, space.xl]).toEqual([8, 12, 4, 20]);
  });

  it('closes up when there is no week change', () => {
    show({ week: false });
    expect(screen.queryByTestId('stats-week-change')).toBeNull();
    expect(countStyle().marginTop).toBe(space.xl);
  });

  it('keeps the week’s news 12 under the lead without the perfect line', () => {
    show({ perfect: false });
    expect(screen.queryByTestId('stats-perfect')).toBeNull();
    expect(style('stats-explain').marginTop).toBe(space.sm);
    expect(style('stats-week-change').marginTop).toBe(space.md);
  });

  it('shows the week change as news without a give-or-take', () => {
    show({ range: false });
    expect(screen.getByTestId('stats-week-change')).toHaveTextContent('Up 2 since last week.');
    expect(style('stats-week-change').marginTop).toBe(space.md);
    expect(countStyle().marginTop).toBe(space.xl);
  });

  // D95 (owner's note #76): the lead is the link, the summary ends with the
  // news, the chart's title follows, and the count and the fine print come
  // last. The lead's words sit inside their link.
  it('puts the link in the lead, the chart after the news, and the count and fold last', () => {
    show();
    expect(renderOrder()).toEqual([
      'stats-rating-group',
      'stats-score-bar',
      'stats-explain',
      'stats-rating-meaning',
      'stats-perfect',
      'stats-week-change',
      'chart-takeaway',
      'count',
      'stats-fine-toggle',
    ]);
  });

  it('styles the other wording at 100 the same way', () => {
    show({ rating: 100 });
    expect(screen.getByTestId('stats-rating-meaning')).toHaveTextContent(
      'Your numbers match what happened.',
    );
    expect(screen.getByTestId('stats-explain')).toHaveTextContent('Your numbers match what happened.');
    expect(style('stats-rating-meaning').fontSize).toBe(type.subhead.fontSize);
    expect(style('stats-rating-meaning').color).toEqual(colors.textPrimary);
    expect(style('stats-explain').marginTop).toBe(space.sm);
  });

  it('spaces the count the same with the streak hidden in You', () => {
    // The streak beside the count is the live one (record audit, 2026-11-18):
    // nine days logged in a row, ending today, as the stored 9 says.
    usePredictionStore.setState({ pending: loggedDaily(9), resolved: [] });
    useSettingsStore.setState({ streakShown: false });
    try {
      show();
      expect(screen.getByText(/^153 scored$/)).toBeTruthy();
      quiet(countStyle());
      expect(countStyle().marginTop).toBe(space.xl);
    } finally {
      act(() => useSettingsStore.setState({ streakShown: true }));
    }
    try {
      expect(screen.getByText(/^153 scored/)).toHaveTextContent('153 scored, 9-day streak');
      expect(countStyle().marginTop).toBe(space.xl);
    } finally {
      usePredictionStore.setState({ pending: [], resolved: [] });
    }
  });


  // Record audit, 2026-11-18 (R11): the count line read the stored streak,
  // which waits for a write, so it outlived a streak Today showed as ended.
  describe('the streak beside the count, as Today reads it', () => {
    afterEach(() => {
      usePredictionStore.setState({ pending: [], resolved: [] });
      act(() => useSettingsStore.setState({ streakShown: true }));
    });

    it('shows no streak once it has ended, whatever the stored one says', () => {
      // Five days in a row, the last ten days ago: no rest day saved, so it
      // ended nine days ago. The stored figure still says 5.
      usePredictionStore.setState({ pending: loggedDaily(5, 10), resolved: [] });
      render(
        <CalibrationView
          userStat={userStat({
            total_resolved: 153,
            rating_is_provisional: false,
            calibration_rating: 86,
            current_streak: 5,
          })}
          calibration={{ rating: 86, buckets: [] }}
          categoryStats={[]}
          nextBadges={{}}
        />,
      );
      expect(screen.getByText(/^153 scored/)).toHaveTextContent(/^153 scored$/);
      expect(screen.queryByText(/day streak/)).toBeNull();
    });

    it('shows the running one, though the stored one lags behind', () => {
      usePredictionStore.setState({ pending: loggedDaily(9), resolved: [] });
      render(
        <CalibrationView
          userStat={userStat({
            total_resolved: 153,
            rating_is_provisional: false,
            calibration_rating: 86,
            current_streak: 0,
          })}
          calibration={{ rating: 86, buckets: [] }}
          categoryStats={[]}
          nextBadges={{}}
        />,
      );
      expect(screen.getByText(/^153 scored/)).toHaveTextContent('153 scored, 9-day streak');
    });

    it('still hides it while the streak is off in You', () => {
      usePredictionStore.setState({ pending: loggedDaily(9), resolved: [] });
      useSettingsStore.setState({ streakShown: false });
      render(
        <CalibrationView
          userStat={userStat({
            total_resolved: 153,
            rating_is_provisional: false,
            calibration_rating: 86,
            current_streak: 9,
          })}
          calibration={{ rating: 86, buckets: [] }}
          categoryStats={[]}
          nextBadges={{}}
        />,
      );
      expect(screen.getByText(/^153 scored/)).toHaveTextContent(/^153 scored$/);
    });

    it('lets it go when the days pass with nothing written, as Today does', () => {
      const start = new Date(2026, 10, 18, 15, 0, 0);
      jest.useFakeTimers({ now: start });
      try {
        usePredictionStore.setState({ pending: loggedDaily(5, 0, start), resolved: [] });
        render(
          <CalibrationView
            userStat={userStat({
              total_resolved: 153,
              rating_is_provisional: false,
              calibration_rating: 86,
              current_streak: 5,
            })}
            calibration={{ rating: 86, buckets: [] }}
            categoryStats={[]}
            nextBadges={{}}
          />,
        );
        expect(screen.getByText(/^153 scored/)).toHaveTextContent('153 scored, 5-day streak');

        // The next day stands on yesterday; the one after, it has ended.
        act(() => {
          jest.advanceTimersByTime(24 * 60 * 60 * 1000);
        });
        expect(screen.getByText(/^153 scored/)).toHaveTextContent('153 scored, 5-day streak');
        act(() => {
          jest.advanceTimersByTime(24 * 60 * 60 * 1000);
        });
        expect(screen.getByText(/^153 scored/)).toHaveTextContent(/^153 scored$/);
      } finally {
        jest.useRealTimers();
      }
    });
  });

  it('leaves the calibrating state as it was, with the link under the progress', () => {
    render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12, calibration_rating: 80 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={{ giveOrTake: 3, low: 77, high: 83 }}
        weekChange={{ before: 78, now: 80, answered: 4 }}
        perfect={{ typical: 86, low: 80, high: 91 }}
        onExplain={() => {}}
      />,
    );
    expect(screen.getByTestId('rating-provisional')).toBeTruthy();
    // No number, and no line about one, before the rating unlocks.
    for (const id of ['stats-rating-meaning', 'stats-perfect', 'stats-rating-range', 'stats-week-change']) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    expect(screen.queryByText(/points off|as good as anyone can tell|since last week/)).toBeNull();
    expect(screen.queryByText(/^12 scored/)).toBeNull();
    expect(screen.getByTestId('stats-explain')).toHaveTextContent('What does this mean?');
  });
});

// Owner, 2026-11-23: explanations live one tap away, not beside the score.
describe('CalibrationView — the rating block', () => {
  const unlocked = () => (
    <CalibrationView
      userStat={userStat({ total_resolved: 40, rating_is_provisional: false })}
      calibration={EMPTY_CAL}
      categoryStats={[]}
      nextBadges={{}}
      onExplain={jest.fn()}
      answeredCount={3}
    />
  );

  // Record audit 2026-11-23: with no caption, playtesters read the 70 / 85 /
  // 90 marks as tiers for the overall rating. Drawn as Today's bar is, with
  // its give-or-take band.
  it('draws the bar without badge marks, their numbers or a caption', () => {
    const { queryByTestId, queryByText, queryByLabelText, getByTestId } = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        ratingRange={{ giveOrTake: 3, low: 83, high: 89 }}
        onExplain={jest.fn()}
        answeredCount={3}
      />,
    );
    const hidden = { includeHiddenElements: true } as const;
    for (const t of ['70', '85', '90']) {
      expect(queryByTestId(`score-bar-label-${t}`, hidden)).toBeNull();
    }
    expect(queryByTestId('stats-score-bar-caption', hidden)).toBeNull();
    expect(queryByText(/badge bars/, hidden)).toBeNull();
    expect(queryByLabelText(/badge bars/)).toBeNull();
    expect(getByTestId('stats-score-bar-range', hidden)).toBeTruthy();
  });

  // Code review 2026-11-23: at large text the words wrap before their chevron
  // is pushed off the row. The lead's words in their link too (D95), with no
  // `flex` (a basis of 0 squashed text on the iPhone, app-profile §18).
  it('lets the words of each chevron row shrink before the chevron', () => {
    const { getByText, getByTestId, unmount } = render(unlocked());
    const lead = StyleSheet.flatten(getByTestId('stats-rating-meaning').props.style);
    expect(lead.flexShrink).toBe(1);
    expect(lead.flex).toBeUndefined();
    expect(lead.flexBasis).toBeUndefined();
    expect(lead.flexGrow).toBeUndefined();
    // The row is sized by its words and chevron.
    const row = StyleSheet.flatten(getByTestId('stats-explain').props.style);
    expect(row.alignSelf).toBe('flex-start');
    expect(row.flexDirection).toBe('row');
    expect(row.flex).toBeUndefined();
    expect(StyleSheet.flatten(getByText('More about your record').props.style).flexShrink).toBe(1);
    expect(getByTestId('stats-fine-toggle')).toBeTruthy();
    unmount();
    // "What does this mean?", while the rating calibrates.
    const calibrating = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 8 })}
        calibration={EMPTY_CAL}
        categoryStats={[]}
        nextBadges={{}}
        onExplain={jest.fn()}
      />,
    );
    expect(StyleSheet.flatten(calibrating.getByText('What does this mean?').props.style).flexShrink).toBe(1);
  });

  it('shows the lead as a link with a chevron, and the fold with its own', () => {
    const { getByTestId } = render(unlocked());
    const link = getByTestId('stats-explain');
    expect(link.props.accessibilityRole).toBe('button');
    expect(link).toHaveTextContent('On average you’re about 100 points off.');
    expect(link.findAll((n: { props: { name?: { ios?: string } } }) => n.props.name?.ios === 'chevron.right').length).toBeGreaterThan(0);
    const fold = getByTestId('stats-fine-toggle');
    expect(fold.findAll((n: { props: { name?: { ios?: string } } }) => n.props.name?.ios === 'chevron.down').length).toBeGreaterThan(0);
    fireEvent.press(fold);
    expect(getByTestId('stats-fine-toggle').findByType(FoldChevron).props.expanded).toBe(true);
  });
});

// Owner's note #2 ("Insights as a card is too much for a new user"): while
// the rating calibrates, the summary stays and everything under it waits
// behind one line and, from the first scored answer, a fold.
describe('CalibrationView while the rating calibrates (owner’s note #2)', () => {
  const LATER = 'Your chart and badges show up here once your rating unlocks.';
  const health: CategoryStat = {
    user_id: 'u1',
    category: 'health',
    predictions_made: 3,
    predictions_resolved: 1,
    calibration_score: 70,
    score_is_provisional: true,
    badge_level: 'guesser',
  };
  /**
   * Everything below the summary, as today's Insights draws it; "How badges
   * work" in the intro's place since D94.
   */
  const SECTION_IDS = [
    'chart-takeaway',
    'range-rows',
    'coverage-note',
    'chart-table-toggle',
    'badges-explain',
    'category-health',
  ];
  const toBadges = () => {};
  const sectionsShown = (view: ReturnType<typeof render>) =>
    SECTION_IDS.filter((id) => view.queryByTestId(id, { includeHiddenElements: true }) !== null);
  const chevron = (node: ReturnType<ReturnType<typeof render>['getByTestId']>, ios: string) =>
    node.findAll((n: { props: { name?: { ios?: string } } }) => n.props.name?.ios === ios).length > 0;

  it('shows the line alone with no scored answer: no fold, no chart, no badges', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 0 })}
        calibration={EMPTY_CAL}
        categoryStats={[health]}
        nextBadges={{}}
        onExplain={() => {}}
        onExplainBadges={toBadges}
      />,
    );
    expect(view.getByTestId('insights-later')).toHaveTextContent(LATER);
    expect(view.queryByTestId('insights-early-toggle')).toBeNull();
    expect(sectionsShown(view)).toEqual([]);
    expect(view.queryByText('Category badges')).toBeNull();
    expect(view.queryByText(/your first dot lands here/)).toBeNull();
    // The summary is as it was.
    expect(view.getByTestId('rating-provisional')).toBeTruthy();
    expect(view.getByTestId('stats-explain')).toBeTruthy();
  });

  it('sets the line in the page’s secondary text style', () => {
    const view = render(
      <CalibrationView userStat={userStat()} calibration={EMPTY_CAL} categoryStats={[]} nextBadges={{}} />,
    );
    const s: TextStyle = StyleSheet.flatten(view.getByTestId('insights-later').props.style);
    expect(s.fontSize).toBe(type.subhead.fontSize);
    expect(s.lineHeight).toBe(type.subhead.lineHeight);
    expect(s.color).toEqual(colors.textSecondary);
  });

  it('offers a closed fold from the first scored answer, which opens today’s sections and closes again', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 1 })}
        calibration={ONE_SCORED}
        categoryStats={[health]}
        nextBadges={{}}
        onExplain={() => {}}
        onExplainBadges={toBadges}
      />,
    );
    const closed = view.getByTestId('insights-early-toggle');
    expect(closed).toHaveTextContent('See what’s here so far');
    expect(closed.props.accessibilityRole).toBe('button');
    // aria-expanded is set too, as on "More about your record"; the host
    // carries it as accessibilityState.
    expect(closed.props.accessibilityState).toEqual({ expanded: false });
    expect(closed.props.hitSlop).toBe(8);
    expect(chevron(closed, 'chevron.down')).toBe(true);
    expect(sectionsShown(view)).toEqual([]);
    expect(view.getByTestId('insights-later')).toHaveTextContent(LATER);

    fireEvent.press(closed);
    const open = view.getByTestId('insights-early-toggle');
    // Its own undo, not a second "Show less" under the fine print's (the
    // review of 1.2.0).
    expect(open).toHaveTextContent('Hide what’s here so far');
    expect(open.props.accessibilityRole).toBe('button');
    expect(open.props.accessibilityState).toEqual({ expanded: true });
    expect(open.findByType(FoldChevron).props.expanded).toBe(true);
    expect(sectionsShown(view)).toEqual(SECTION_IDS);
    expect(view.getByText('Category badges')).toBeTruthy();
    // The line stays, over the fold.
    expect(view.getByTestId('insights-later')).toBeTruthy();

    fireEvent.press(view.getByTestId('insights-early-toggle'));
    expect(view.getByTestId('insights-early-toggle')).toHaveTextContent('See what’s here so far');
    expect(sectionsShown(view)).toEqual([]);
  });

  it('dresses the fold as "More about your record" is dressed', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 1 })}
        calibration={ONE_SCORED}
        categoryStats={[]}
        nextBadges={{}}
        answeredCount={1}
      />,
    );
    const fold = view.getByTestId('insights-early-toggle');
    const more = view.getByTestId('stats-fine-toggle');
    const flat = (n: typeof fold) => StyleSheet.flatten(n.props.style) as Record<string, unknown>;
    for (const key of ['alignItems', 'alignSelf', 'flexDirection', 'gap', 'marginTop', 'paddingVertical']) {
      expect(flat(fold)[key]).toEqual(flat(more)[key]);
    }
    expect(fold.props.hitSlop).toEqual(more.props.hitSlop);
    const words = (n: typeof fold) =>
      StyleSheet.flatten(n.findAll((c: { type: unknown }) => c.type === 'Text')[0].props.style);
    expect(words(fold)).toEqual(words(more));
  });

  // The review of 1.2.0: both open, two identical "Show less" links stacked.
  it('names each fold’s undo apart when both are open', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 1 })}
        calibration={ONE_SCORED}
        categoryStats={[]}
        nextBadges={{}}
        answeredCount={1}
      />,
    );
    fireEvent.press(view.getByTestId('stats-fine-toggle'));
    fireEvent.press(view.getByTestId('insights-early-toggle'));
    expect(view.getByTestId('stats-fine-toggle')).toHaveTextContent('Show less');
    expect(view.getByTestId('insights-early-toggle')).toHaveTextContent('Hide what’s here so far');
    expect(view.getAllByText('Show less')).toHaveLength(1);
  });

  // D97: it turned its chevron and its content stood there at once.
  it('fades what it opens in where it stands, as every fold does, and closes at once', () => {
    jest.useFakeTimers();
    try {
      const view = early(
        render(
          <CalibrationView
            userStat={userStat({ total_resolved: 1 })}
            calibration={ONE_SCORED}
            categoryStats={[health]}
            nextBadges={{}}
            onExplainBadges={toBadges}
          />,
        ),
      );
      const over = (node: Node): Node => {
        let up = node.parent!;
        while (typeof up.type !== 'string') up = up.parent!;
        return up;
      };
      /** The one view round everything the fold holds. */
      const body = () => over(view.getByTestId('chart-takeaway'));
      const opacity = () => getAnimatedStyle(body()).opacity;
      // All laid out from the first frame, and only then seen.
      expect(sectionsShown(view)).toEqual(SECTION_IDS);
      expect(opacity()).toBe(0);
      act(() => jest.advanceTimersByTime(FOLD_FADE_MS / 2));
      expect(opacity()).toBeGreaterThan(0);
      expect(opacity()).toBeLessThan(1);
      act(() => jest.advanceTimersByTime(FOLD_FADE_MS / 2 + 34));
      expect(opacity()).toBe(1);
      // It fades and lays nothing out: straight in the page's column, whose
      // children it holds, with no gap, height or flex of its own.
      expect(Object.keys(StyleSheet.flatten(body().props.style))).toEqual(['opacity']);
      expect(over(body())).toBe(over(view.getByTestId('insights-early-toggle')));

      fireEvent.press(view.getByTestId('insights-early-toggle'));
      expect(sectionsShown(view)).toEqual([]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('comes after the summary and its fine print', () => {
    render(
      <CalibrationView
        userStat={userStat({ total_resolved: 1 })}
        calibration={ONE_SCORED}
        categoryStats={[]}
        nextBadges={{}}
        answeredCount={1}
        onExplain={() => {}}
      />,
    );
    // Walked, not stringified: this tree holds a circular prop.
    type Node = { props?: { testID?: string }; children?: (Node | string)[] | null } | string;
    const ids: string[] = [];
    const walk = (n: Node | Node[] | null): void => {
      if (n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if (n.props?.testID) ids.push(n.props.testID);
      (n.children ?? []).forEach(walk);
    };
    walk(screen.toJSON() as Node | Node[] | null);
    const at = (id: string) => ids.indexOf(id);
    expect(at('rating-provisional')).toBeGreaterThan(-1);
    expect(at('stats-explain')).toBeGreaterThan(at('rating-provisional'));
    expect(at('stats-fine-toggle')).toBeGreaterThan(at('stats-explain'));
    expect(at('insights-later')).toBeGreaterThan(at('stats-fine-toggle'));
    expect(at('insights-early-toggle')).toBeGreaterThan(at('insights-later'));
  });

  it('starts closed again on a new visit', () => {
    const props = {
      userStat: userStat({ total_resolved: 1 }),
      calibration: ONE_SCORED,
      categoryStats: [],
      nextBadges: {},
    };
    const first = early(render(<CalibrationView {...props} />));
    expect(first.getByTestId('chart-takeaway')).toBeTruthy();
    first.unmount();
    const second = render(<CalibrationView {...props} />);
    expect(second.queryByTestId('chart-takeaway')).toBeNull();
  });

  // D85, the review of 1.2.0: the tab stays mounted, so the fold stayed open
  // after a trip to another tab and back.
  it('closes when Insights is left, so it is closed on coming back', () => {
    const props = {
      userStat: userStat({ total_resolved: 1 }),
      calibration: ONE_SCORED,
      categoryStats: [health],
      nextBadges: {},
      onExplainBadges: toBadges,
    };
    const view = early(render(<CalibrationView {...props} focused />));
    expect(view.getByTestId('insights-early-toggle')).toHaveTextContent('Hide what’s here so far');
    expect(view.getByTestId('chart-takeaway')).toBeTruthy();

    view.rerender(<CalibrationView {...props} focused={false} />);
    view.rerender(<CalibrationView {...props} focused />);
    const toggle = view.getByTestId('insights-early-toggle');
    expect(toggle).toHaveTextContent('See what’s here so far');
    expect(toggle.props.accessibilityState).toEqual({ expanded: false });
    expect(sectionsShown(view)).toEqual([]);

    // Still a fold that opens.
    fireEvent.press(view.getByTestId('insights-early-toggle'));
    expect(sectionsShown(view)).toEqual(SECTION_IDS);
  });

  it('stays open while Insights stays in view', () => {
    const props = {
      userStat: userStat({ total_resolved: 1 }),
      calibration: ONE_SCORED,
      categoryStats: [health],
      nextBadges: {},
      onExplainBadges: toBadges,
    };
    const view = early(render(<CalibrationView {...props} focused />));
    view.rerender(<CalibrationView {...props} focused pendingCount={2} />);
    expect(view.getByTestId('insights-early-toggle')).toHaveTextContent('Hide what’s here so far');
    expect(sectionsShown(view)).toEqual(SECTION_IDS);
  });

  it('shows the line alone before stats are read, whatever the chart holds', () => {
    const view = render(
      <CalibrationView userStat={null} calibration={ONE_SCORED} categoryStats={[health]} nextBadges={{}} />,
    );
    expect(view.getByTestId('insights-later')).toHaveTextContent(LATER);
    expect(view.queryByTestId('insights-early-toggle')).toBeNull();
    expect(sectionsShown(view)).toEqual([]);
  });

  it('changes nothing once the rating is unlocked: no line, no fold, every section', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={ONE_SCORED}
        categoryStats={[health]}
        nextBadges={{}}
        onExplainBadges={toBadges}
      />,
    );
    expect(view.queryByTestId('insights-later')).toBeNull();
    expect(view.queryByTestId('insights-early-toggle')).toBeNull();
    expect(view.queryByText(LATER)).toBeNull();
    expect(sectionsShown(view)).toEqual(SECTION_IDS);
  });

  it('never fades the unlocked record in when the stats are read', () => {
    const props = { calibration: ONE_SCORED, categoryStats: [health], nextBadges: {}, onExplainBadges: toBadges };
    const view = render(<CalibrationView {...props} userStat={null} />);
    expect(sectionsShown(view)).toEqual([]);
    view.rerender(
      <CalibrationView
        {...props}
        userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 86 })}
      />,
    );
    expect(sectionsShown(view)).toEqual(SECTION_IDS);
    // Nothing from the title up to the page carries an opacity.
    for (let n: Node | null = view.getByTestId('chart-takeaway'); n; n = n.parent) {
      if (typeof n.type === 'string') expect(StyleSheet.flatten(n.props.style)?.opacity).toBeUndefined();
    }
  });
});

// D94 (the owner, 2026-12-13: "the Insights tab has WAY too much text"): the
// chart's "Each row is one range…" line opens its key, and each badge row's
// next-badge line is folded. Nothing else in the chart block moves.
describe('CalibrationView, folded text (D94)', () => {
  const GLANCE = holdRanges(
    'Each row is one range, like 60–80%. The line marks what you said on average; the dot, how often it happened.',
  );
  const health: CategoryStat = {
    user_id: 'u1',
    category: 'health',
    predictions_made: 30,
    predictions_resolved: 30,
    calibration_score: 92,
    score_is_provisional: false,
    badge_level: 'forecaster',
  };
  const work: CategoryStat = { ...health, category: 'work', predictions_resolved: 120, badge_level: 'oracle' };
  const NEXT = { health: { badge: 'sharp' as const, needResolved: 50, needScore: 85 }, work: null };
  type Node = { props?: { testID?: string }; children?: (Node | string)[] | null } | string;
  const order = (view: ReturnType<typeof render>): string[] => {
    const ids: string[] = [];
    const walk = (n: Node | Node[] | null): void => {
      if (n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if (n.props?.testID) ids.push(n.props.testID);
      (n.children ?? []).forEach(walk);
    };
    walk(view.toJSON() as Node | Node[] | null);
    return ids;
  };

  it.each([
    ['unlocked', userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 86 }), false],
    ['in the "so far" fold', userStat({ total_resolved: 1 }), true],
  ])('%s: keeps the caption in "How to read this chart", as its first line', (_case, stat, calibrating) => {
    const rendered = render(
      <CalibrationView userStat={stat} calibration={ONE_SCORED} categoryStats={[]} nextBadges={{}} />,
    );
    const view = calibrating ? early(rendered) : rendered;
    expect(view.queryByTestId('chart-glance')).toBeNull();
    expect(view.queryByText(GLANCE)).toBeNull();
    // The rest of the chart block is where it was.
    for (const id of ['chart-takeaway', 'range-rows', 'chart-key-toggle', 'coverage-note', 'chart-table-toggle']) {
      expect(view.getByTestId(id, { includeHiddenElements: true })).toBeTruthy();
    }

    fireEvent.press(view.getByTestId('chart-key-toggle'));
    expect(view.getByTestId('chart-glance')).toHaveTextContent(GLANCE);
    const ids = order(view);
    expect(ids.indexOf('chart-glance')).toBeGreaterThan(ids.indexOf('chart-key-toggle'));
    expect(ids.indexOf('chart-caption')).toBeGreaterThan(ids.indexOf('chart-glance'));

    fireEvent.press(view.getByTestId('chart-key-toggle'));
    expect(view.queryByTestId('chart-glance')).toBeNull();
  });

  it('folds a badge row’s next-badge line, keeps the top badge’s, and lines up their chips', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 150, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={EMPTY_CAL}
        categoryStats={[health, work]}
        nextBadges={NEXT}
      />,
    );
    expect(view.getByTestId('category-health').props.accessibilityRole).toBe('button');
    expect(view.getByTestId('category-health').props.accessibilityState).toEqual({ expanded: false });
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(view.getByTestId('category-health').props.accessibilityLabel).toMatch(
      /20 more scored answers to reach Gold\.$/,
    );
    // The top badge's row: as it was, its chip ending where the other's chevron does.
    expect(view.getByTestId('category-work').props.accessibilityRole).toBe('text');
    expect(view.getByTestId('category-work-hint')).toHaveTextContent('120 scored, top badge reached');
    expect(view.getByTestId('category-work-chevron-slot')).toBeTruthy();

    fireEvent.press(view.getByTestId('category-health'));
    expect(view.getByTestId('category-health-hint')).toHaveTextContent('20 more scored answers to reach Gold');
  });

  it('lets several rows be open at once, and closes them all when Insights is left', () => {
    const props = {
      userStat: userStat({ total_resolved: 150, rating_is_provisional: false, calibration_rating: 86 }),
      calibration: EMPTY_CAL,
      categoryStats: [health, { ...health, category: 'finance' as Category }],
      nextBadges: { health: NEXT.health, finance: NEXT.health },
    };
    const view = render(<CalibrationView {...props} focused />);
    fireEvent.press(view.getByTestId('category-health'));
    fireEvent.press(view.getByTestId('category-finance'));
    expect(view.getByTestId('category-health-hint')).toBeTruthy();
    expect(view.getByTestId('category-finance-hint')).toBeTruthy();
    // No slot where every row has its chevron.
    expect(view.queryByTestId('category-health-chevron-slot')).toBeNull();

    view.rerender(<CalibrationView {...props} focused={false} />);
    view.rerender(<CalibrationView {...props} focused />);
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(view.queryByTestId('category-finance-hint')).toBeNull();
  });

  // Record audit of D94 (R2): before 20 scored, the count to go is the row's
  // progress in a score's place, so it stays in view; its chip keeps the
  // chevron's room beside a row that folds, as the top badge's does.
  it('keeps a row under 20 in view beside one that folds, their chips lined up', () => {
    const early: CategoryStat = {
      ...health,
      category: 'finance',
      predictions_resolved: 12,
      calibration_score: 91,
      score_is_provisional: true,
      badge_level: 'guesser',
    };
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 150, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={EMPTY_CAL}
        categoryStats={[health, early]}
        nextBadges={{ health: NEXT.health, finance: { badge: 'tracker', needResolved: 20, needScore: null } }}
      />,
    );
    const row = view.getByTestId('category-finance');
    expect(row.props.accessibilityRole).toBe('text');
    expect(row.props.accessibilityState).toBeUndefined();
    expect(view.getByTestId('category-finance-hint')).toHaveTextContent('8 more scored answers to reach Bronze');
    expect(row).not.toHaveTextContent(/91/);
    expect(view.getByTestId('category-finance-chevron-slot')).toBeTruthy();
    // The unlocked row beside it still folds.
    expect(view.getByTestId('category-health').props.accessibilityRole).toBe('button');
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(view.queryByTestId('category-health-chevron-slot')).toBeNull();
  });

  it('gives no row the chevron’s room when no row folds', () => {
    const early = (category: Category): CategoryStat => ({
      ...health,
      category,
      predictions_resolved: 5,
      score_is_provisional: true,
      badge_level: 'guesser',
    });
    const toBronze = { badge: 'tracker' as const, needResolved: 20, needScore: null };
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 150, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={EMPTY_CAL}
        categoryStats={[early('health'), early('finance')]}
        nextBadges={{ health: toBronze, finance: toBronze }}
      />,
    );
    for (const id of ['category-health', 'category-finance']) {
      expect(view.getByTestId(id).props.accessibilityRole).toBe('text');
    }
    expect(view.queryByTestId('category-health-chevron-slot')).toBeNull();
    expect(view.queryByTestId('category-finance-chevron-slot')).toBeNull();
    expect(view.getByTestId('category-health-hint')).toHaveTextContent('15 more scored answers to reach Bronze');
  });
});

// The review of D94: touch targets on the badges' part of Insights.
describe('CalibrationView, the badges’ links (review of D94)', () => {
  const props = {
    userStat: userStat({ total_resolved: 145, rating_is_provisional: false, calibration_rating: 86 }),
    calibration: EMPTY_CAL,
    categoryStats: [] as CategoryStat[],
    nextBadges: {},
    onExplainBadges: () => {},
    furthestOff: {
      kind: 'pooled' as const,
      category: 'finance' as Category,
      resolved: 21,
      happened: 9,
      mean_stated: 85,
      actual_rate: 9 / 21,
      direction: 'overconfident' as const,
    },
  };

  // Its slop reached 8 pt into Furthest off (or a badge row, a button since
  // D94), and on iOS the later sibling takes the touch there.
  it('gives "How badges work" a 44 pt target of its own, clear of the row under it', () => {
    const view = render(<CalibrationView {...props} />);
    const link = view.getByTestId('badges-explain');
    const s = StyleSheet.flatten(link.props.style);
    const slop = link.props.hitSlop as number;
    expect(slop).toBe(space.sm);
    // The slop below ends where the next row starts.
    expect(s.marginBottom).toBe(space.sm);
    expect(s.marginBottom).toBeGreaterThanOrEqual(slop);
    // Above: its own margin and the header's leave the slop clear of it.
    expect(s.marginTop).toBe(space.sm);
    // 28 at the least (a 20 pt line and 4 above and below at the default
    // size), so 44 with the slop at every text size.
    expect((s.minHeight as number) + 2 * slop).toBeGreaterThanOrEqual(44);
    expect((s.paddingVertical as number) * 2 + type.subhead.lineHeight).toBe(28);
    // Furthest off has no slop to reach back into it.
    expect(view.getByTestId('stats-furthest-off-toggle').props.hitSlop).toBeUndefined();
  });

  it('keeps "What does this mean?" dressed as it was, under the progress', () => {
    const view = render(
      <CalibrationView {...props} userStat={userStat({ total_resolved: 12 })} onExplain={() => {}} />,
    );
    expect(view.getByTestId('stats-explain')).toHaveTextContent('What does this mean?');
    const s = StyleSheet.flatten(view.getByTestId('stats-explain').props.style);
    expect(s.marginTop).toBe(space.sm);
    expect(s.marginBottom).toBeUndefined();
    expect(s.paddingVertical).toBe(space.xs);
  });

  // Playtest of D94, at 402 pt: 12 apart, their two slops of 8 met 4 over, and
  // on iOS the later sibling takes the touch there.
  it('keeps it and the fold under it apart by both their slops', () => {
    const view = render(
      <CalibrationView
        {...props}
        userStat={userStat({ total_resolved: 12 })}
        onExplain={() => {}}
        answeredCount={12}
      />,
    );
    const link = view.getByTestId('stats-explain');
    const fold = view.getByTestId('stats-fine-toggle');
    const below = StyleSheet.flatten(link.props.style).marginBottom as number;
    const above = StyleSheet.flatten(fold.props.style).marginTop as number;
    expect(below + above).toBeGreaterThanOrEqual((link.props.hitSlop as number) + (fold.props.hitSlop as number));
    // Each still a full target with its own.
    for (const target of [link, fold]) {
      const { minHeight } = StyleSheet.flatten(target.props.style);
      expect((minHeight as number) + 2 * (target.props.hitSlop as number)).toBeGreaterThanOrEqual(44);
    }
  });

  // D95: the lead as the link is dressed as "What does this mean?" was, a 44
  // pt target with its slop, at the lead's own 12 below the bar. Its slop
  // reaches only the bar's gap above and quiet lines below: no button.
  it('gives the lead’s link a 44 pt target, 12 under the bar, with no button in its slop', () => {
    const view = render(
      <CalibrationView
        {...props}
        onExplain={() => {}}
        perfect={{ typical: 86, low: 80, high: 91 }}
        weekChange={{ before: 83, now: 86, answered: 6 }}
      />,
    );
    const link = view.getByTestId('stats-explain');
    const s = StyleSheet.flatten(link.props.style);
    const slop = link.props.hitSlop as number;
    expect(slop).toBe(space.sm);
    expect(s.marginTop).toBe(space.sm);
    expect(s.marginTop).toBeGreaterThanOrEqual(slop);
    expect(s.marginBottom).toBeUndefined();
    expect(s.paddingVertical).toBe(space.xs);
    expect((s.minHeight as number) + 2 * slop).toBeGreaterThanOrEqual(44);
    // Its neighbours: the bar above (no button, hidden from VoiceOver), and
    // the quiet lines under it, none of them a button.
    const bar = view.getByTestId('stats-score-bar', { includeHiddenElements: true });
    expect(bar.props.onPress).toBeUndefined();
    for (const id of ['stats-perfect', 'stats-week-change']) {
      const line = view.getByTestId(id);
      expect(line.props.accessibilityRole).toBeUndefined();
      expect(line.props.onPress).toBeUndefined();
    }
  });

  it('draws Furthest off’s chevron as every other fold’s', () => {
    // "More about your record" shows too (a Can't tell count), to compare.
    render(<CalibrationView {...props} answeredCount={1} />);
    const chevronIn = (id: string) =>
      screen
        .getByTestId(id)
        .findAll((n: { props: { name?: { ios?: string } } }) => !!n.props.name?.ios?.startsWith('chevron'))[0];
    const chevron = chevronIn('stats-furthest-off-toggle');
    const fineChevron = chevronIn('stats-fine-toggle');
    expect(chevron.props.name.ios).toBe('chevron.down');
    expect(chevron.props.size).toBe(14);
    expect(chevron.props.tintColor).toEqual(colors.textSecondary);
    expect(chevron.props.size).toBe(fineChevron.props.size);
    expect(chevron.props.tintColor).toEqual(fineChevron.props.tintColor);
    fireEvent.press(screen.getByTestId('stats-furthest-off-toggle'));
    // The one down chevron, turned (D97; the turn is FoldChevron's test).
    expect(chevronIn('stats-furthest-off-toggle').props.name.ios).toBe('chevron.down');
    expect(screen.getByTestId('stats-furthest-off-toggle').findByType(FoldChevron).props.expanded).toBe(true);
  });
});

// 1.3.0, on a simulator: far down a long page, iOS drew three of a
// paragraph's four lines, its frame a hair under them (lastLineSlack.ts).
// Every text on this page but the hero numeral, one line at its top, carries
// the slack. Jest draws nothing: that the last lines show is seen on a device.
describe('CalibrationView, last lines', () => {
  it('gives every text but the numeral the last-line slack', () => {
    const buckets = computeCalibrationPoints(
      Array.from({ length: 40 }, (_, i) => ({ confidence: 75, yes: i < 28 })),
    ).buckets;
    const health: CategoryStat = {
      user_id: 'u1',
      category: 'health',
      predictions_made: 40,
      predictions_resolved: 40,
      calibration_score: 88,
      score_is_provisional: false,
      badge_level: 'forecaster',
    };
    const view = fine(
      render(
        <CalibrationView
          userStat={userStat({ total_resolved: 40, rating_is_provisional: false, calibration_rating: 88 })}
          calibration={{ rating: 88, buckets }}
          categoryStats={[health]}
          nextBadges={{}}
          onExplain={() => {}}
          onExplainBadges={() => {}}
          skippedCount={1}
          deletedCount={2}
          furthestOff={{
            kind: 'pooled',
            category: 'health',
            resolved: 40,
            happened: 28,
            mean_stated: 75,
            actual_rate: 0.7,
            direction: 'overconfident',
          }}
        />,
      ),
    );
    // Every fold open: the key, the counts, Furthest off's detail.
    fireEvent.press(view.getByTestId('chart-key-toggle'));
    fireEvent.press(view.getByTestId('chart-table-toggle'));
    fireEvent.press(view.getByTestId('stats-furthest-off-toggle'));
    type Instance = ReturnType<typeof screen.getByTestId>;
    // The icon stand-ins (jest/vectorIconMock.js) are unstyled Texts.
    const texts = view.root.findAll(
      (n: Instance) => n.type === 'Text' && n.props.style != null && n.props.testID !== 'rating-value',
    );
    expect(texts.length).toBeGreaterThan(20);
    for (const id of ['stats-rating-meaning', 'chart-takeaway', 'chart-caption', 'stats-furthest-off-detail']) {
      expect(texts).toContain(view.getByTestId(id));
    }
    const without = texts
      .filter((t: Instance) => StyleSheet.flatten(t.props.style).paddingBottom !== LAST_LINE_SLACK)
      .map((t: Instance) => t.props.testID ?? t.props.children);
    expect(without).toEqual([]);
  });
});

// D95 (owner's note #76, 2026-12-18): "the graph can lie directly under the
// numbers, so the natural opening of the page has as little word clutter as
// possible". Once the rating unlocks: the lead is the link to How scoring
// works, the chart follows the news, its subtitle sits under it, and the
// count and "More about your record" close the record. While it calibrates,
// the summary is as it was. No word changes anywhere.
describe('CalibrationView, the chart under the rating (D95)', () => {
  type Node = { type?: string; props?: { testID?: string }; children?: (Node | string)[] | null } | string;
  const textOf = (n: Node): string =>
    typeof n === 'string' ? n : (n.children ?? []).map(textOf).join('');
  /** Watched ids in render order; the count line (no testID) as `count`. */
  const order = (view: ReturnType<typeof render>, countPattern = /^\d+ scored/): string[] => {
    const ids: string[] = [];
    const walk = (n: Node | Node[] | null): void => {
      if (n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      const id = n.props?.testID;
      if (id) ids.push(id);
      else if (n.type === 'Text' && countPattern.test(textOf(n))) ids.push('count');
      (n.children ?? []).forEach(walk);
    };
    walk(view.toJSON() as Node | Node[] | null);
    return ids;
  };
  /**
   * The node holding `id` as a direct child, in one snapshot of the rendered
   * tree (`toJSON` builds a new one each call, so compare within one).
   */
  const parentOf = (tree: Node | Node[] | null, id: string): Node | null => {
    let found: Node | null = null;
    const walk = (n: Node | Node[] | null): void => {
      if (found || n === null || typeof n === 'string') return;
      if (Array.isArray(n)) return n.forEach(walk);
      if ((n.children ?? []).some((c) => typeof c !== 'string' && c.props?.testID === id)) {
        found = n;
        return;
      }
      (n.children ?? []).forEach(walk);
    };
    walk(tree);
    return found;
  };
  const snapshot = (view: ReturnType<typeof render>) => view.toJSON() as Node | Node[] | null;
  const holds = (n: Node | null, id: string): boolean =>
    n !== null &&
    typeof n !== 'string' &&
    (n.props?.testID === id || (n.children ?? []).some((c) => holds(c as Node, id)));

  /** A range of 12 at 80–100% that leans too sure, so the chart has a subtitle. */
  const leaning = {
    low: 80,
    high: 100,
    total_resolved: 12,
    resolved_yes: 7,
    stated_confidence_mean: 88,
    actual_rate: 7 / 12,
    bucket_error: 0.3,
    direction: 'overconfident' as const,
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
  };
  const SUBTITLE = holdRanges(
    'You called 12 things 80–100% likely. 7 happened. You said about 88%; about 60% would have matched.',
  );
  const badge = (category: Category, over: Partial<CategoryStat> = {}): CategoryStat => ({
    user_id: 'u1',
    category,
    predictions_made: 30,
    predictions_resolved: 30,
    calibration_score: 92,
    score_is_provisional: false,
    badge_level: 'forecaster',
    ...over,
  });
  const NEXT = {
    health: { badge: 'sharp' as const, needResolved: 50, needScore: 85 },
    work: { badge: 'sharp' as const, needResolved: 50, needScore: 85 },
  };
  const unlockedView = (extra: Partial<Parameters<typeof CalibrationView>[0]> = {}) =>
    render(
      <CalibrationView
        userStat={userStat({ total_resolved: 153, rating_is_provisional: false, calibration_rating: 86 })}
        calibration={{ rating: 86, buckets: [leaning] }}
        categoryStats={[badge('health'), badge('work')]}
        nextBadges={NEXT}
        onExplain={() => {}}
        onExplainBadges={() => {}}
        weekChange={{ before: 83, now: 86, answered: 6 }}
        answeredCount={160}
        skippedCount={2}
        {...extra}
      />,
    );

  it('sets the chart straight under its title, and the subtitle under the chart, before the lines about its ranges', () => {
    const view = unlockedView({ onSelectRange: () => {} });
    expect(view.getByTestId('chart-subtitle')).toHaveTextContent(SUBTITLE);
    const ids = order(view);
    const at = (id: string) => ids.indexOf(id);
    expect(at('chart-takeaway')).toBeGreaterThan(at('stats-week-change'));
    expect(at('range-rows')).toBeGreaterThan(at('chart-takeaway'));
    expect(at('chart-subtitle')).toBeGreaterThan(at('range-row-80'));
    // After the chart's own key toggle too: it is the chart's.
    expect(at('chart-subtitle')).toBeGreaterThan(at('chart-key-toggle'));
    // Then what a tap does, what isn't covered, and the counts (D96).
    expect(ids.slice(at('chart-subtitle') + 1, at('chart-table-toggle') + 1)).toEqual([
      'coverage-tap-hint',
      'coverage-note',
      'chart-table-toggle',
    ]);
    for (const id of ['coverage-tap-hint', 'coverage-note']) {
      const line = StyleSheet.flatten(view.getByTestId(id).props.style);
      expect(line.fontSize).toBe(type.footnote.fontSize);
      expect(line.color).toEqual(colors.textSecondary);
      expect(line.marginTop).toBe(space.sm);
    }
    // Nothing of the page's own between the title and the chart.
    expect(ids.slice(at('chart-takeaway') + 1, at('range-rows'))).toEqual([]);
    // Spaced as `empty` is: 12 below the chart.
    const sub = StyleSheet.flatten(view.getByTestId('chart-subtitle').props.style);
    expect(sub.marginTop).toBe(space.md);
    expect(sub.marginBottom).toBeUndefined();
    expect(sub.paddingBottom).toBe(LAST_LINE_SLACK);
    expect(sub.color).toEqual(colors.textSecondary);
    expect(sub.fontSize).toBe(type.subhead.fontSize);
    // The title's own 4 is all that parts it from the chart.
    expect(StyleSheet.flatten(view.getByTestId('chart-takeaway').props.style).marginBottom).toBe(space.xs);
  });

  it('sets the chart the same way in "See what’s here so far"', () => {
    const view = early(
      render(
        <CalibrationView
          userStat={userStat({ total_resolved: 12 })}
          calibration={{ rating: 70, buckets: [leaning] }}
          categoryStats={[]}
          nextBadges={{}}
        />,
      ),
    );
    const ids = order(view);
    const at = (id: string) => ids.indexOf(id);
    expect(at('range-rows')).toBeGreaterThan(at('chart-takeaway'));
    expect(at('chart-subtitle')).toBeGreaterThan(at('chart-key-toggle'));
    expect(at('coverage-note')).toBeGreaterThan(at('chart-subtitle'));
    expect(at('chart-table-toggle')).toBeGreaterThan(at('coverage-note'));
  });

  it('keeps the empty chart’s line under the chart, with no subtitle', () => {
    const view = unlockedView({ calibration: EMPTY_CAL });
    expect(view.queryByTestId('chart-subtitle')).toBeNull();
    // Five dashed rows, and nothing to open or to note yet (D96).
    for (const low of [0, 20, 40, 60, 80]) {
      expect(view.getByTestId(`range-row-${low}-count`)).toHaveTextContent('none');
    }
    expect(view.queryByTestId('coverage-tap-hint')).toBeNull();
    expect(view.queryByTestId('coverage-note')).toBeNull();
    expect(view.queryByTestId('chart-table-toggle')).toBeNull();
    expect(view.getByText('Answer a prediction and your first dot lands here.')).toBeTruthy();
  });

  it('ends the summary with the news, and closes the record with the count and the fold after the last badge row', () => {
    const view = fine(unlockedView());
    const ids = order(view);
    const at = (id: string) => ids.indexOf(id);
    // The summary: rating, bar, the lead as the link, the news; then the chart.
    const summaryIds = new Set([
      'stats-rating-group',
      'stats-score-bar',
      'stats-explain',
      'stats-rating-meaning',
      'stats-perfect',
      'stats-week-change',
      'count',
      'stats-fine-toggle',
      'chart-takeaway',
    ]);
    expect(ids.filter((id) => summaryIds.has(id)).slice(0, 6)).toEqual([
      'stats-rating-group',
      'stats-score-bar',
      'stats-explain',
      'stats-rating-meaning',
      'stats-week-change',
      'chart-takeaway',
    ]);
    const lastRow = at('category-work');
    expect(lastRow).toBeGreaterThan(at('category-health'));
    expect(at('count')).toBeGreaterThan(lastRow);
    expect(at('stats-fine-toggle')).toBeGreaterThan(at('count'));
    expect(at('stats-skipped')).toBeGreaterThan(at('stats-fine-toggle'));
    // The last of the record: nothing of its own after the fine print.
    expect(ids[ids.length - 1]).toBe('stats-skipped');
    // Every line still said, in the words it had.
    expect(view.getByText(/^153 scored/)).toBeTruthy();
    expect(view.getByTestId('stats-fine-toggle')).toHaveTextContent('Show less');
    expect(view.getByTestId('stats-skipped')).toHaveTextContent('2 answers are Can’t tell, so they aren’t scored.');
    // In the record's own column, not the summary's. (Booleans: a failing
    // `toBe` on two trees prints them whole.)
    const tree = snapshot(view);
    const wrap = parentOf(tree, 'chart-takeaway');
    expect(wrap).not.toBeNull();
    expect(parentOf(tree, 'stats-fine-toggle') === wrap).toBe(true);
    expect(parentOf(tree, 'stats-rating-group') === wrap).toBe(false);
    expect(holds(parentOf(tree, 'stats-rating-group'), 'stats-fine-toggle')).toBe(false);
  });

  // Where two targets overlap, iOS gives the touch to the later sibling.
  it('keeps the moved fold’s 44 pt target clear of the last badge row and of Share', () => {
    const view = unlockedView();
    const count = StyleSheet.flatten(view.getByText(/^153 scored/).props.style);
    const toggle = view.getByTestId('stats-fine-toggle');
    const t = StyleSheet.flatten(toggle.props.style);
    const slop = toggle.props.hitSlop as number;
    expect(slop).toBe(space.sm);
    // The count, 20 under the last badge row (a button: it folds), then the
    // fold 12 under the count: the slop reaches neither row nor count.
    expect(view.getByTestId('category-work').props.accessibilityRole).toBe('button');
    expect(view.getByTestId('category-work').props.hitSlop).toBeUndefined();
    expect(count.marginTop).toBe(space.xl);
    expect(t.marginTop).toBe(space.md);
    expect(t.marginTop).toBeGreaterThan(slop);
    // Below it the page's 16 before Share (insights.tsx): more than its slop.
    expect(t.marginBottom).toBeUndefined();
    expect(StyleSheet.flatten(view.getByTestId('stats-fine-toggle').props.style).minHeight as number).toBeGreaterThanOrEqual(
      44 - 2 * slop,
    );
  });

  it('leaves the calibrating summary as it was: the link under the progress, then the fold', () => {
    const view = render(
      <CalibrationView
        userStat={userStat({ total_resolved: 12 })}
        calibration={{ rating: 70, buckets: [leaning] }}
        categoryStats={[badge('health', { predictions_resolved: 12, score_is_provisional: true, badge_level: 'guesser' })]}
        nextBadges={{}}
        onExplain={() => {}}
        answeredCount={12}
      />,
    );
    expect(view.getByTestId('stats-explain')).toHaveTextContent('What does this mean?');
    expect(view.queryByText(/^12 scored/)).toBeNull();
    // Both in the summary, with the progress, before the calibrating line.
    const tree = snapshot(view);
    const summary = parentOf(tree, 'rating-provisional');
    expect(summary).not.toBeNull();
    expect(parentOf(tree, 'stats-explain') === summary).toBe(true);
    expect(parentOf(tree, 'stats-fine-toggle') === summary).toBe(true);
    expect(holds(summary, 'insights-later')).toBe(false);
    const ids = order(view);
    const at = (id: string) => ids.indexOf(id);
    expect(at('stats-explain')).toBeGreaterThan(at('rating-provisional'));
    expect(at('stats-fine-toggle')).toBeGreaterThan(at('stats-explain'));
    expect(at('insights-later')).toBeGreaterThan(at('stats-fine-toggle'));
    expect(StyleSheet.flatten(view.getByTestId('stats-explain').props.style).marginTop).toBe(space.sm);
    expect(StyleSheet.flatten(view.getByTestId('stats-fine-toggle').props.style).marginTop).toBe(space.md);
    // With the fold open, the fine print is still in the summary, and the
    // badges come after it.
    early(view);
    const open = order(view);
    expect(open.indexOf('stats-fine-toggle')).toBeLessThan(open.indexOf('chart-takeaway'));
    expect(open.indexOf('category-health')).toBeGreaterThan(open.indexOf('stats-fine-toggle'));
    const openTree = snapshot(view);
    expect(parentOf(openTree, 'stats-fine-toggle') === parentOf(openTree, 'rating-provisional')).toBe(true);
  });
});
