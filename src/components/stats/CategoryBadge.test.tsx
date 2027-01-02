import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { CategoryBadge, spokenHint } from '@/components/stats/CategoryBadge';
import { FoldChevron } from '@/components/ui/FoldChevron';
import { LensEmblem } from '@/components/ui/LensEmblem';
import { palettes } from '@/constants/theme';
import type { CategoryStat, NextBadgeTarget } from '@/types';

/** Opens a row's next-badge line, folded since D94: one press on the row. */
function opened<T extends ReturnType<typeof render>>(view: T, category = 'health'): T {
  fireEvent.press(view.getByTestId(`category-${category}`));
  return view;
}

function stat(overrides: Partial<CategoryStat> = {}): CategoryStat {
  return {
    user_id: 'u1',
    category: 'health',
    predictions_made: 10,
    predictions_resolved: 8,
    calibration_score: 60,
    score_is_provisional: true,
    badge_level: 'guesser',
    ...overrides,
  };
}

describe('CategoryBadge', () => {
  it('renders the current badge label for the level', () => {
    const view = render(
      <CategoryBadge stat={stat({ badge_level: 'forecaster' })} next={null} />,
    );
    expect(view.getByText('Silver')).toBeTruthy();
  });

  // Roadmap D80: Platinum's chip is ink, and its emblem's face is ink too, so
  // on that chip the emblem takes the other appearance's tones. Light here.
  it("draws Platinum's emblem in tones that show on its ink chip", () => {
    const view = render(<CategoryBadge stat={stat({ badge_level: 'oracle' })} next={null} />);
    expect(view.getByText('Platinum')).toBeTruthy();
    expect(view.UNSAFE_getByType(LensEmblem).props.palette).toBe(palettes.dark);
    view.rerender(<CategoryBadge stat={stat({ badge_level: 'sharp' })} next={null} />);
    expect(view.getByText('Gold')).toBeTruthy();
    expect(view.UNSAFE_getByType(LensEmblem).props.palette).toBeUndefined();
  });

  // Roadmap D53 (blind playtest 2026-11-09b, finding 2).
  it('says the plain counts before the score unlocks, and not after', () => {
    const counts = { resolved: 9, happened: 7, mean_stated: 90 };
    const view = render(<CategoryBadge stat={stat({ predictions_resolved: 9 })} next={null} counts={counts} />);
    expect(view.getByTestId('category-health-counts')).toHaveTextContent(
      'You said about 90%, and 7 of 9 scored predictions happened. Too early to read.',
    );
    expect(view.getByTestId('category-health').props.accessibilityLabel).toMatch(/7 of 9 scored predictions happened\./);
    view.rerender(
      <CategoryBadge
        stat={stat({ predictions_resolved: 30, score_is_provisional: false, calibration_score: 80 })}
        next={null}
        counts={{ resolved: 30, happened: 20, mean_stated: 80 }}
      />,
    );
    expect(view.queryByTestId('category-health-counts')).toBeNull();
  });

  it('shows remaining resolutions when the next badge gates on count', () => {
    const next: NextBadgeTarget = {
      badge: 'tracker',
      needResolved: 20,
      needScore: null,
    };
    // Before the score: the count to go in view, no tap (R2; record audit of D94).
    const view = render(
      <CategoryBadge stat={stat({ predictions_resolved: 8 })} next={next} />,
    );
    expect(view.getByText('12 more scored answers to reach Bronze')).toBeTruthy();
  });

  // Web check, blind playtest 2026-11-10: "1 more scored answers".
  it('counts the last answer in the singular', () => {
    const next: NextBadgeTarget = { badge: 'tracker', needResolved: 20, needScore: null };
    const view = render(
      <CategoryBadge stat={stat({ predictions_resolved: 19 })} next={next} />,
    );
    expect(view.getByText('1 more scored answer to reach Bronze')).toBeTruthy();
  });

  it('shows the score target when the next badge gates on score', () => {
    const next: NextBadgeTarget = {
      badge: 'forecaster',
      needResolved: null,
      needScore: 70,
    };
    const view = opened(render(
      <CategoryBadge
        stat={stat({ predictions_resolved: 25, calibration_score: 55, score_is_provisional: false })}
        next={next}
      />,
    ));
    expect(view.getByText('Score above 70 at its low end to reach Silver')).toBeTruthy();
  });

  // Roadmap step 47: a Silver at 30 answered with a score of 80 needs
  // both for Gold; the count alone promised a badge resolving can't earn.
  it('names the score as well when both requirements are short', () => {
    const next: NextBadgeTarget = { badge: 'sharp', needResolved: 50, needScore: 85 };
    const view = opened(render(
      <CategoryBadge
        stat={stat({
          badge_level: 'forecaster',
          predictions_resolved: 30,
          calibration_score: 80,
          score_is_provisional: false,
        })}
        next={next}
      />,
    ));
    expect(view.getByText('20 more scored answers and a score above 85 at its low end to reach Gold')).toBeTruthy();
    expect(view.getByTestId('category-health').props.accessibilityLabel).toBe(
      'Health: Silver, score 80 from 30 scored. 20 more scored answers and a score above 85 at its low end to reach Gold.',
    );
  });

  // Roadmap D28: a category's own score, once it's past MIN_N_CATEGORY.
  it("shows the category's score once it's unlocked", () => {
    const view = render(
      <CategoryBadge
        stat={stat({ predictions_resolved: 52, calibration_score: 87.4, score_is_provisional: false, badge_level: 'sharp' })}
        next={{ badge: 'oracle', needResolved: 100, needScore: 90 }}
      />,
    );
    expect(view.getByTestId('category-health-score')).toHaveTextContent('Score 87, 52 scored');
  });

  // Nowhere seen or heard: the whole row in view, its count to go showing,
  // and every spoken label on it. Fails if the 91 surfaces in any of them.
  it('shows no score while it is provisional', () => {
    const view = render(
      <CategoryBadge
        stat={stat({ predictions_resolved: 12, calibration_score: 91 })}
        next={{ badge: 'tracker', needResolved: 20, needScore: null }}
      />,
    );
    const row = view.getByTestId('category-health');
    // The row as it shows, with its next-badge line in view.
    expect(view.getByTestId('category-health-hint')).toHaveTextContent('8 more scored answers to reach Bronze');
    expect(row).toHaveTextContent(/Health/);
    expect(row).not.toHaveTextContent(/91/);
    expect(view.queryByTestId('category-health-score')).toBeNull();
    expect(view.queryByText(/91/, { includeHiddenElements: true })).toBeNull();
    // As VoiceOver hears it: the row's one sentence, and any label inside.
    expect(row.props.accessibilityLabel).toBe('Health: Getting started. 8 more scored answers to reach Bronze.');
    expect(row.props.accessibilityLabel).not.toMatch(/91/);
    const spoken = view.UNSAFE_root.findAll(
      (n: { props: { accessibilityLabel?: unknown } }) =>
        typeof n.props.accessibilityLabel === 'string' && /91/.test(n.props.accessibilityLabel),
    );
    expect(spoken).toHaveLength(0);
  });

  it('names only the count once the score already qualifies', () => {
    const next: NextBadgeTarget = { badge: 'sharp', needResolved: 50, needScore: 85 };
    const view = opened(render(
      <CategoryBadge
        stat={stat({ badge_level: 'forecaster', predictions_resolved: 30, calibration_score: 92, score_is_provisional: false })}
        next={next}
      />,
    ));
    expect(view.getByText('20 more scored answers to reach Gold')).toBeTruthy();
  });

  it('celebrates when there is no next badge (top of the ladder)', () => {
    const view = render(
      <CategoryBadge
        stat={stat({ badge_level: 'oracle', predictions_resolved: 120, score_is_provisional: false })}
        next={null}
      />,
    );
    expect(view.getByText('120 scored, top badge reached')).toBeTruthy();
  });
});

// Roadmap step 43: one sentence, not three stops with an arrow read aloud.
describe('CategoryBadge — screen readers', () => {
  it('reads the row as one sentence', () => {
    const next: NextBadgeTarget = { badge: 'tracker', needResolved: 20, needScore: null };
    const view = render(<CategoryBadge stat={stat({ predictions_resolved: 17 })} next={next} />);
    expect(view.getByTestId('category-health').props.accessibilityLabel).toBe(
      'Health: Getting started. 3 more scored answers to reach Bronze.',
    );
  });

  // Roadmap D33: the hint is written in words, so it is spoken as written.
  it('speaks the hint as written', () => {
    expect(spokenHint('Score above 70 at its low end to reach Silver')).toBe('Score above 70 at its low end to reach Silver');
    expect(spokenHint('120 scored, top badge reached')).toBe('120 scored, top badge reached');
  });
});

// Roadmap D35: a category's score shows its give-or-take, and when only the
// give-or-take keeps it from the next tier, the hint says so.
describe('CategoryBadge with a give-or-take', () => {
  it('says the give-or-take beside an unlocked score', () => {
    const view = render(
      <CategoryBadge
        stat={stat({ predictions_resolved: 22, calibration_score: 93.4, score_is_provisional: false, badge_level: 'tracker' })}
        next={{ badge: 'sharp', needResolved: 50, needScore: 85 }}
        giveOrTake={6}
      />,
    );
    expect(view.getByTestId('category-health-score')).toHaveTextContent(
      'Score 93, give or take 6, from 22 scored',
    );
    expect(view.getByTestId('category-health').props.accessibilityLabel).toMatch(
      /score 93 give or take 6 from 22 scored/,
    );
  });

  it('asks for the score at its low end when only the give-or-take is short', () => {
    const view = opened(render(
      <CategoryBadge
        stat={stat({
          predictions_resolved: 60,
          calibration_score: 87,
          score_is_provisional: false,
          badge_level: 'forecaster',
        })}
        next={{ badge: 'sharp', needResolved: 50, needScore: 85 }}
        giveOrTake={4}
      />,
    ));
    expect(view.getByTestId('category-health-hint')).toHaveTextContent(
      /^Score above 85 at its low end to.reach.Gold$/,
    );
  });
});

// "Hide the words" (D61, D62) was removed on 2026-11-25: a badge row names
// the category as the person named it, with the icon they chose.
describe('CategoryBadge names every category (2026-11-25)', () => {
  /* eslint-disable @typescript-eslint/no-var-requires */
  const { useCategoryStore } = require('@/store/categoryStore') as typeof import('@/store/categoryStore');
  /* eslint-enable @typescript-eslint/no-var-requires */
  afterEach(() => {
    useCategoryStore.setState({ defs: [] });
  });

  it('shows a name the person gave, with their icon', () => {
    useCategoryStore.setState({
      defs: [
        {
          id: 'health',
          user_id: 'u1',
          name: 'Divorce',
          icon: { kind: 'emoji', emoji: '🏃' },
          hidden: false,
          position: 0,
          created_at: '2026-11-01T00:00:00.000Z',
        },
      ],
    });
    const view = render(<CategoryBadge stat={stat()} next={null} />);
    expect(view.getByText('Divorce')).toBeTruthy();
    expect(view.queryByText('Your own category')).toBeNull();
    expect(view.getByTestId('category-icon-emoji', { includeHiddenElements: true })).toBeTruthy();
  });
});

// D94 (the owner, 2026-12-13: Insights had far too much text): a row's
// next-badge line is folded. The whole row is one button that opens it in
// place; VoiceOver hears the line open or closed.
describe('CategoryBadge — the next-badge line folds (D94)', () => {
  const next: NextBadgeTarget = { badge: 'sharp', needResolved: 50, needScore: 85 };
  const silver = () =>
    stat({ badge_level: 'forecaster', predictions_resolved: 30, calibration_score: 80, score_is_provisional: false });
  const HINT = '20 more scored answers and a score above 85 at its low end to reach Gold';
  const chevrons = (view: ReturnType<typeof render>, ios?: string) =>
    view
      .getByTestId('category-health')
      .findAll((n: { props: { name?: { ios?: string } } }) =>
        ios ? n.props.name?.ios === ios : !!n.props.name?.ios?.startsWith('chevron'),
      ).length;

  it('starts closed: the name, the chip and the first line, with the chevron after the chip', () => {
    const view = render(<CategoryBadge stat={silver()} next={next} giveOrTake={6} />);
    expect(view.getByText('Health')).toBeTruthy();
    expect(view.getByText('Silver')).toBeTruthy();
    expect(view.getByTestId('category-health-score')).toHaveTextContent('Score 80, give or take 6, from 30 scored');
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(view.queryByText(HINT)).toBeNull();
    const row = view.getByTestId('category-health');
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityState).toEqual({ expanded: false });
    expect(chevrons(view, 'chevron.down')).toBeGreaterThan(0);
    // After the chip, in one piece with it.
    const trailing = view.getByTestId('category-health-trailing');
    const parts = trailing.findAll(
      (n: { props: { testID?: string; name?: { ios?: string } } }) =>
        n.props.testID === 'badge-health' || n.props.name?.ios === 'chevron.down',
    );
    expect(parts[0].props.testID).toBe('badge-health');
    expect(parts[parts.length - 1].props.name?.ios).toBe('chevron.down');
  });

  it('opens in place with one press on the row, and closes with a second', () => {
    const view = render(<CategoryBadge stat={silver()} next={next} />);
    fireEvent.press(view.getByTestId('category-health'));
    expect(view.getByTestId('category-health-hint')).toHaveTextContent(HINT);
    expect(view.getByTestId('category-health').props.accessibilityState).toEqual({ expanded: true });
    // The one down chevron, turned (D97; the turn is FoldChevron's test).
    expect(view.getByTestId('category-health').findByType(FoldChevron).props.expanded).toBe(true);
    // Under the first line, inside the row.
    expect(
      view
        .getByTestId('category-health-words')
        .findAll((n: { props: { testID?: string } }) => n.props.testID === 'category-health-hint'),
    ).not.toHaveLength(0);

    fireEvent.press(view.getByTestId('category-health'));
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(view.getByTestId('category-health').props.accessibilityState).toEqual({ expanded: false });
  });

  it('says the next-badge line to VoiceOver whether or not it is open', () => {
    const view = render(<CategoryBadge stat={silver()} next={next} />);
    const spoken =
      'Health: Silver, score 80 from 30 scored. 20 more scored answers and a score above 85 at its low end to reach Gold.';
    expect(view.getByTestId('category-health').props.accessibilityLabel).toBe(spoken);
    fireEvent.press(view.getByTestId('category-health'));
    expect(view.getByTestId('category-health').props.accessibilityLabel).toBe(spoken);

    // Before 20: the counts line, then the next-badge line, both in view
    // (record audit of D94: progress shows in a score's place, R2).
    const early = render(
      <CategoryBadge
        stat={stat({ category: 'work', predictions_resolved: 9 })}
        next={{ badge: 'tracker', needResolved: 20, needScore: null }}
        counts={{ resolved: 9, happened: 7, mean_stated: 90 }}
      />,
    );
    expect(early.getByTestId('category-work-hint')).toHaveTextContent('11 more scored answers to reach Bronze');
    expect(early.getByTestId('category-work').props.accessibilityLabel).toBe(
      'Work: Getting started. You said about 90%, and 7 of 9 scored predictions happened. Too early to read. 11 more scored answers to reach Bronze.',
    );
  });

  it('leaves a row at the top badge as it was: not a button, no chevron, its line in view', () => {
    const view = render(<CategoryBadge stat={stat({ badge_level: 'oracle', predictions_resolved: 120, score_is_provisional: false })} next={null} />);
    const row = view.getByTestId('category-health');
    expect(row.props.accessibilityRole).toBe('text');
    expect(row.props.accessibilityState).toBeUndefined();
    expect(view.queryAllByRole('button')).toHaveLength(0);
    expect(chevrons(view)).toBe(0);
    expect(view.getByTestId('category-health-hint')).toHaveTextContent('120 scored, top badge reached');
  });

  // Record audit of D94 (R2: before the gate, progress shows in a score's
  // place): folded, a Getting started row showed no count to go, and one with
  // only open predictions no figure at all.
  it('leaves a row under 20 scored as it was: not a button, no chevron, its count to go in view', () => {
    for (const resolved of [0, 8, 19]) {
      const view = render(
        <CategoryBadge
          stat={stat({ predictions_made: resolved + 3, predictions_resolved: resolved })}
          next={{ badge: 'tracker', needResolved: 20, needScore: null }}
        />,
      );
      const row = view.getByTestId('category-health');
      expect(row.props.accessibilityRole).toBe('text');
      expect(row.props.accessibilityState).toBeUndefined();
      expect(view.queryAllByRole('button')).toHaveLength(0);
      expect(chevrons(view)).toBe(0);
      const toGo = 20 - resolved;
      const line = `${toGo} more scored ${toGo === 1 ? 'answer' : 'answers'} to reach Bronze`;
      // No tap.
      expect(view.getByTestId('category-health-hint')).toHaveTextContent(line);
      expect(row.props.accessibilityLabel).toBe(`Health: Getting started. ${line}.`);
      view.unmount();
    }
  });

  it('keeps the chevron’s room on a row under 20 when the list has chevrons', () => {
    const early = stat({ predictions_resolved: 12 });
    const toBronze: NextBadgeTarget = { badge: 'tracker', needResolved: 20, needScore: null };
    const kept = render(<CategoryBadge stat={early} next={toBronze} chevronSlot />);
    expect(kept.getByTestId('category-health-chevron-slot')).toBeTruthy();
    expect(chevrons(kept)).toBe(0);
    kept.unmount();
    const alone = render(<CategoryBadge stat={early} next={toBronze} />);
    expect(alone.queryByTestId('category-health-chevron-slot')).toBeNull();
  });

  it('still folds an unlocked row below the top badge', () => {
    // Bronze at 22 scored, its score out, Silver still to reach.
    const bronze = stat({ badge_level: 'tracker', predictions_resolved: 22, calibration_score: 74, score_is_provisional: false });
    const view = render(
      <CategoryBadge stat={bronze} next={{ badge: 'forecaster', needResolved: null, needScore: 70 }} giveOrTake={8} />,
    );
    const row = view.getByTestId('category-health');
    expect(view.getByTestId('category-health-score')).toHaveTextContent('Score 74, give or take 8, from 22 scored');
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityState).toEqual({ expanded: false });
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(chevrons(view, 'chevron.down')).toBeGreaterThan(0);
    fireEvent.press(row);
    expect(view.getByTestId('category-health-hint')).toHaveTextContent('Score above 70 at its low end to reach Silver');
  });

  it('keeps the chevron’s room on such a row only when the list has chevrons', () => {
    const top = stat({ badge_level: 'oracle', predictions_resolved: 120, score_is_provisional: false });
    const kept = render(<CategoryBadge stat={top} next={null} chevronSlot />);
    expect(StyleSheet.flatten(kept.getByTestId('category-health-chevron-slot').props.style)).toMatchObject({
      width: 14,
      height: 14,
    });
    kept.unmount();
    const alone = render(<CategoryBadge stat={top} next={null} />);
    expect(alone.queryByTestId('category-health-chevron-slot')).toBeNull();
    // A row with a chevron has no slot besides it.
    alone.unmount();
    const folding = render(<CategoryBadge stat={silver()} next={next} chevronSlot />);
    expect(folding.queryByTestId('category-health-chevron-slot')).toBeNull();
  });

  it('closes when Insights is left, and stays open while it is in view', () => {
    const view = render(<CategoryBadge stat={silver()} next={next} focused />);
    fireEvent.press(view.getByTestId('category-health'));
    view.rerender(<CategoryBadge stat={silver()} next={next} focused />);
    expect(view.getByTestId('category-health-hint')).toBeTruthy();
    view.rerender(<CategoryBadge stat={silver()} next={next} focused={false} />);
    view.rerender(<CategoryBadge stat={silver()} next={next} focused />);
    expect(view.queryByTestId('category-health-hint')).toBeNull();
    expect(view.getByTestId('category-health').props.accessibilityState).toEqual({ expanded: false });
  });

  // On the iPhone a width comes from longhands (app-profile §18): the words
  // take what's left and wrap, the chip and chevron keep theirs, and the row
  // wraps them under the words when both don't fit, at 320 pt or large text.
  it('lets the words give way and keeps the chip and chevron whole', () => {
    const view = render(<CategoryBadge stat={silver()} next={next} />);
    const flat = (id: string) => StyleSheet.flatten(view.getByTestId(id).props.style);
    expect(flat('category-health')).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' });
    expect(flat('category-health-words')).toMatchObject({ flexBasis: 160, flexGrow: 1, flexShrink: 1, minWidth: 0 });
    expect(flat('category-health-trailing')).toMatchObject({ flexDirection: 'row', flexGrow: 0, flexShrink: 0 });
    expect(flat('badge-health')).toMatchObject({ flexShrink: 0 });
    for (const id of ['category-health', 'category-health-words', 'category-health-trailing', 'badge-health']) {
      expect(flat(id).flex).toBeUndefined();
    }
  });
});
