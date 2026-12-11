import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Svg from 'react-native-svg';

import { holdRanges } from '@/components/ui/holdRanges';
import { CARD_THEMES, DEFAULT_THEME } from '@/constants/cardThemes';
import { CARD_MAX_SCALE } from '@/constants/theme';
import { computeCalibrationPoints, type CalibrationPoint } from '@/engine/calibration';
import type { ShareCard } from '@/types';

import { contentFit, FIT_ROUNDING_ROOM, FIT_WRAP_SLACK, fitScale, scaleSizes } from './cardFit';
import { IdentityCard } from './IdentityCard';

const CARD: ShareCard = {
  rating: 92,
  total_resolved: 146,
  categories: [
    { category: 'health', badge_level: 'sharp' },
    { category: 'finance', badge_level: 'guesser' },
  ],
};

// The owner's demo card on his iPhone 17 (1.1.3): Gold in health, Bronze in
// finance, five category chips, 87 from 154.
const FIVE_CHIPS: ShareCard = {
  rating: 87,
  total_resolved: 154,
  categories: [
    { category: 'health', badge_level: 'sharp' },
    { category: 'finance', badge_level: 'tracker' },
    { category: 'work', badge_level: 'tracker' },
    { category: 'social', badge_level: 'guesser' },
    { category: 'personal', badge_level: 'guesser' },
  ],
};

type Instance = ReturnType<typeof screen.getByTestId>;

const hidden = { includeHiddenElements: true } as const;
const layout = (height: number, width = 312) => ({
  nativeEvent: { layout: { height, width, x: 0, y: 0 } },
});
const flat = (node: Instance) => StyleSheet.flatten(node.props.style) ?? {};

/** Every transform set on anything inside the card. */
function transformsIn(root: Instance): unknown[] {
  return root
    .findAll((n: Instance) => n.props.style !== undefined)
    .map((n: Instance) => flat(n).transform)
    .filter((t: unknown) => t !== undefined);
}

/** The measuring copy, laid out at `natural`, and the room the body gives it. */
function measure(natural: number, room: number) {
  fireEvent(screen.getByTestId('card-measure', hidden), 'layout', layout(natural));
  fireEvent(screen.getByTestId('card-body'), 'layout', layout(room));
}

// Roadmap step 53: the card overflowed its 3:4 box on 375pt phones.
describe('fitScale', () => {
  it('leaves content that fits alone', () => {
    expect(fitScale(400, 380)).toBe(1);
    expect(fitScale(400, 400)).toBe(1);
  });

  it('shrinks taller content to the room it has', () => {
    expect(fitScale(400, 500)).toBeCloseTo(0.8);
  });

  it('waits for a measured room', () => {
    expect(fitScale(0, 500)).toBe(1);
  });
});

describe('contentFit', () => {
  it('leaves content that fits at its full size', () => {
    expect(contentFit(400, 380)).toBe(1);
    expect(contentFit(400, 400)).toBe(1);
    expect(contentFit(0, 500)).toBe(1);
  });

  it('shrinks taller content to the room, keeping a little for rounding', () => {
    expect(contentFit(360, 450)).toBeCloseTo((360 - FIT_ROUNDING_ROOM) / 450);
    for (const natural of [365, 430, 520, 700]) {
      expect(natural * contentFit(364, natural)).toBeLessThanOrEqual(364 - FIT_ROUNDING_ROOM + 1e-9);
    }
  });
});

describe('scaleSizes', () => {
  it('scales every size and nothing else', () => {
    const base = {
      text: { color: 'red', fontSize: 20, fontWeight: '700' as const, lineHeight: 26 },
      box: { borderWidth: 1, flex: 1, gap: 8, paddingHorizontal: 10 },
    };
    expect(scaleSizes(base, 0.5)).toEqual({
      text: { color: 'red', fontSize: 10, fontWeight: '700', lineHeight: 13 },
      box: { borderWidth: 0.5, flex: 1, gap: 4, paddingHorizontal: 5 },
    });
    expect(scaleSizes(base, 1)).toBe(base);
  });
});

// Roadmap D80 (the owner, 2026-11-25): the card's hook in his words, and the
// word "sharp" gone ("What are you sharp at?" until then).
describe('IdentityCard hook', () => {
  it('ends on "Learn when to trust your gut", with the medal named', () => {
    render(<IdentityCard card={CARD} />);
    expect(screen.getByText('Learn when to trust your gut')).toBeTruthy();
    expect(screen.getByText('Gold in health')).toBeTruthy();
    expect(screen.queryByText(/sharp/i)).toBeNull();
  });
});

// 1.1.3, the owner's iPhone 17: the Post card's text and emblem were soft and
// Story's crisp. Post's content was shrunk to fit by a transform, which iOS
// fills by resampling each text's and emblem's drawn bitmap; Story's fits
// unshrunk. Now the content is laid out at its shrunk size.
describe('IdentityCard on its canvas', () => {
  it('shrinks the content by laying it out smaller, never under a transform', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="post" />);
    measure(450, 360);
    const fit = (360 - FIT_ROUNDING_ROOM) / 450;
    expect(transformsIn(screen.getByTestId('identity-card'))).toEqual([]);
    const identity = flat(screen.getByTestId('card-identity'));
    expect(identity.fontSize).toBeCloseTo(34 * fit);
    expect(identity.lineHeight).toBeCloseTo(40 * fit);
    // Its width shrinks too, so it keeps its full-size line breaks.
    const content = flat(screen.getByTestId('card-content'));
    expect(content.width).toBeCloseTo(312 * fit + FIT_WRAP_SLACK);
    expect(content.gap).toBeCloseTo(8 * fit);
    // The emblems are drawn at their own size and shown at the fitted one.
    const hero = within(screen.getByTestId('card-hero-emblem', hidden)).UNSAFE_getByType(Svg);
    expect(hero.props.width).toBeCloseTo(88 * fit);
    expect(hero.props.viewBox).toBe('0 0 88 88');
  });

  // Every size by one factor, so the full-size height comes inside the room
  // with all five chips still on the card (a browser lays it out: see the
  // 1.1.3 web shots; Jest has no layout).
  it('fits the Post card with five chips by one factor for every size', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="post" />);
    measure(430, 364);
    const fit = contentFit(364, 430);
    expect(430 * fit).toBeLessThanOrEqual(364);
    const badges = screen.getAllByTestId(/^card-badge-/);
    expect(badges).toHaveLength(5);
    for (const badge of badges) {
      const chip = flat(badge);
      expect(chip.paddingHorizontal).toBeCloseTo(10 * fit);
      expect(chip.paddingVertical).toBeCloseTo(5 * fit);
      expect(chip.gap).toBeCloseTo(6 * fit);
      expect(within(badge).UNSAFE_getByType(Svg).props.width).toBeCloseTo(18 * fit);
    }
    expect(flat(screen.getByText('My calibration')).fontSize).toBeCloseTo(13 * fit);
  });

  it('measures the content at full size, in a copy no one sees', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="post" />);
    measure(450, 360);
    expect(screen.queryByTestId('card-measure')).toBeNull();
    const copy = screen.getByTestId('card-measure', hidden);
    expect(copy.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(flat(copy).opacity).toBe(0);
    expect(flat(copy).position).toBe('absolute');
    expect(flat(within(copy).getByText('Gold in health', hidden)).fontSize).toBe(34);
    // No test ids inside it, so tests and tools find the one card shown.
    expect(within(copy).queryAllByTestId(/^card-(?!measure$)/, hidden)).toHaveLength(0);
    expect(screen.getAllByText('Gold in health')).toHaveLength(1);
  });

  it('leaves content that fits at its designed sizes, as Story always has', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="story" />);
    measure(454, 460);
    expect(transformsIn(screen.getByTestId('identity-card'))).toEqual([]);
    expect(flat(screen.getByTestId('card-identity')).fontSize).toBe(34);
    expect(flat(screen.getByTestId('card-content')).width).toBeUndefined();
    const hero = within(screen.getByTestId('card-hero-emblem', hidden)).UNSAFE_getByType(Svg);
    expect(hero.props.width).toBe(112);
    expect(hero.props.viewBox).toBeUndefined();
  });

  it('grows back to full size once the content fits again', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="post" />);
    measure(450, 360);
    expect(flat(screen.getByTestId('card-identity')).fontSize).toBeLessThan(34);
    // A category left off: the full-size copy measures shorter.
    fireEvent(screen.getByTestId('card-measure', hidden), 'layout', layout(340));
    expect(flat(screen.getByTestId('card-identity')).fontSize).toBe(34);
    expect(flat(screen.getByTestId('card-content')).width).toBeUndefined();
  });
});

/** `n` answers at `confidence`, the first `yes` of them happened. */
const calls = (confidence: number, n: number, yes: number): CalibrationPoint[] =>
  Array.from({ length: n }, (_, i) => ({ confidence, yes: i < yes }));
// Through the engine, so the luck rule (D35) decides what leans.
const bucketsOf = (...groups: CalibrationPoint[][]) =>
  computeCalibrationPoints(groups.flat()).buckets;

/** The longest line the card can say: a range on each side. */
const BOTH = bucketsOf(calls(88, 40, 20), calls(65, 40, 39));
const BOTH_LINE = 'I’m too sure at 80–100% and too cautious at 60–80%.';

// The owner's note #61: the strip under the receipt ("0% • • ○ ○ ▼ 100%")
// and its two-line key read as ambiguous. The card says the chart's read in
// one sentence instead, in the receipt's type, as its second half.
describe('IdentityCard lean line (the owner’s note #61)', () => {
  it('says the chart’s read under the receipt, in the receipt’s type, with no strip or key', () => {
    render(<IdentityCard card={CARD} format="post" buckets={BOTH} />);
    const line = screen.getByTestId('card-lean');
    // Ranges held whole, so no line ends on "80–".
    expect(line.props.children).toBe(holdRanges(BOTH_LINE));
    expect(line.props.maxFontSizeMultiplier).toBe(CARD_MAX_SCALE);
    expect(flat(line)).toEqual(flat(screen.getByTestId('card-receipt')));
    expect(flat(line).color).toBe(DEFAULT_THEME.foreground);
    // Straight after the receipt, before the badges.
    const order = within(screen.getByTestId('card-content'))
      .getAllByText(/./)
      .map((n) => String(n.props.children));
    expect(order.indexOf(holdRanges(BOTH_LINE))).toBe(
      order.findIndex((t) => t.startsWith('Calibration rating 92/100')) + 1,
    );
    // Nothing of the strip is left: its marks, its ends or its key.
    expect(screen.queryAllByTestId(/^card-strip/, hidden)).toHaveLength(0);
    for (const gone of ['0%', '100%', /[▲▼○•]/, /under 10 answers/]) {
      expect(screen.queryAllByText(gone, hidden)).toHaveLength(0);
    }
  });

  it('reads in the theme’s own ink on every theme, light and dark', () => {
    for (const theme of CARD_THEMES) {
      const { unmount } = render(
        <IdentityCard card={CARD} format="post" theme={theme} buckets={BOTH} />,
      );
      expect(flat(screen.getByTestId('card-lean')).color).toBe(theme.foreground);
      expect(flat(screen.getByTestId('card-receipt')).color).toBe(theme.foreground);
      unmount();
    }
  });

  it('shows on both shapes and on the compact card', () => {
    for (const format of ['post', 'story', undefined] as const) {
      const { unmount } = render(<IdentityCard card={CARD} format={format} buckets={BOTH} />);
      expect(screen.getByTestId('card-lean').props.children).toBe(holdRanges(BOTH_LINE));
      unmount();
    }
  });

  it('names one range’s lean, and says "no clear lean" with no subject', () => {
    const { unmount } = render(
      <IdentityCard card={CARD} format="post" buckets={bucketsOf(calls(88, 60, 45))} />,
    );
    expect(screen.getByTestId('card-lean').props.children).toBe(
      holdRanges('I’m overconfident at 80–100%.'),
    );
    unmount();
    render(<IdentityCard card={CARD} format="post" buckets={bucketsOf(calls(66, 21, 12))} />);
    expect(screen.getByTestId('card-lean').props.children).toBe(
      holdRanges('No clear lean at 60–80%.'),
    );
  });

  it('says the same sentence to VoiceOver, inside the card’s one label', () => {
    render(<IdentityCard card={CARD} format="post" buckets={BOTH} />);
    const label = screen.getByRole('image').props.accessibilityLabel as string;
    expect(label).toContain(`scored answers. ${BOTH_LINE} By category:`);
    expect(label).not.toMatch(/By range|too few to read yet/);
  });

  // Roadmap D58, the strip's own gate: not until some range has 10 answers.
  it('says nothing, on the card or aloud, while every range is under 10', () => {
    render(
      <IdentityCard
        card={CARD}
        format="post"
        buckets={bucketsOf(calls(66, 9, 5), calls(88, 8, 4))}
      />,
    );
    expect(screen.queryByTestId('card-lean')).toBeNull();
    expect(screen.getByRole('image').props.accessibilityLabel).not.toMatch(/I’m|lean/);
  });

  it('says nothing without a rating, or without answers', () => {
    const { unmount } = render(
      <IdentityCard card={{ ...CARD, rating: null }} format="post" buckets={BOTH} />,
    );
    expect(screen.queryByTestId('card-lean')).toBeNull();
    expect(screen.getByRole('image').props.accessibilityLabel).not.toMatch(/I’m|lean/);
    unmount();
    render(<IdentityCard card={CARD} format="post" />);
    expect(screen.queryByTestId('card-lean')).toBeNull();
  });
});

// The fit with the strip's rows gone: one factor for every size, the lean
// line's included, and nothing held at a floor (the floor was the strip
// key's, code review 2026-12-01).
describe('IdentityCard lean line on its canvas', () => {
  it('is in the unseen full-size copy, so the fit makes room for it', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="post" buckets={BOTH} />);
    const copy = screen.getByTestId('card-measure', hidden);
    const measured = within(copy).getByText(holdRanges(BOTH_LINE), hidden);
    expect(flat(measured).fontSize).toBe(15);
    expect(measured.props.testID).toBeUndefined();
  });

  it('shrinks with everything else on a crowded Post card, and the whole comes inside the room', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="post" buckets={BOTH} />);
    measure(400, 364);
    const fit = contentFit(364, 400);
    expect(fit).toBeLessThan(1);
    expect(400 * fit).toBeLessThanOrEqual(364 - FIT_ROUNDING_ROOM + 1e-9);
    const line = flat(screen.getByTestId('card-lean'));
    expect(line.fontSize).toBeCloseTo(15 * fit);
    expect(line.lineHeight).toBeCloseTo(21 * fit);
    expect(flat(screen.getByTestId('card-receipt')).fontSize).toBeCloseTo(15 * fit);
    expect(flat(screen.getByTestId('card-identity')).fontSize).toBeCloseTo(34 * fit);
    expect(flat(screen.getByTestId('card-content')).width).toBeCloseTo(312 * fit + FIT_WRAP_SLACK);
    expect(screen.getAllByTestId(/^card-badge-/)).toHaveLength(5);
  });

  it('leaves Story as designed', () => {
    render(<IdentityCard card={FIVE_CHIPS} format="story" buckets={BOTH} />);
    measure(420, 460);
    expect(flat(screen.getByTestId('card-lean'))).toMatchObject({ fontSize: 15, lineHeight: 21 });
    expect(flat(screen.getByTestId('card-identity')).fontSize).toBe(34);
    expect(flat(screen.getByTestId('card-content')).width).toBeUndefined();
    expect(transformsIn(screen.getByTestId('identity-card'))).toEqual([]);
  });
});
