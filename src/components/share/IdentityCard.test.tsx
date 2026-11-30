import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import Svg from 'react-native-svg';

import type { BucketStat, ShareCard } from '@/types';

import { STRIP_KEY } from './cardCopy';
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

const strip = (low: number, direction: BucketStat['direction'], n = 12): BucketStat => ({
  low,
  high: low + 20,
  total_resolved: n,
  resolved_yes: Math.round(n / 2),
  stated_confidence_mean: low + 10,
  actual_rate: 0.5,
  bucket_error: 0,
  direction,
  chance_low: 0,
  chance_high: 1,
  expected_yes: 0,
});

// Roadmap D47 (playtest 2026-11-08 finding 16, 2026-11-10 finding 8): the
// five-dot row had no label, and under tritanopia "on the line" and "too
// cautious" were one colour. Now its ends say what it runs over, and each
// mark's shape says which way its range went.
describe('IdentityCard strip, labelled and not colour-only (roadmap D47)', () => {
  const buckets = [
    strip(40, 'calibrated'),
    strip(60, 'underconfident'),
    strip(80, 'overconfident', 30),
  ];

  it('marks each range by shape, an empty one by a dash, between 0% and 100%', () => {
    render(<IdentityCard card={CARD} format="post" buckets={buckets} />);
    for (const id of [
      'card-strip-0-empty',
      'card-strip-20-empty',
      'card-strip-40-calibrated',
      'card-strip-60-underconfident',
      'card-strip-80-overconfident',
    ]) {
      expect(screen.getByTestId(id, { includeHiddenElements: true })).toBeTruthy();
    }
    const row = within(screen.getByTestId('card-strip', hidden));
    expect(row.getByText('0%', hidden)).toBeTruthy();
    expect(row.getByText('100%', hidden)).toBeTruthy();
  });

  // 1.1.3, the owner's iPhone: left to wrap, the key's first line ended on a
  // separator and its second opened on the under-10 dot.
  it('sets its key as two lines, the leans over the rest, in both shapes', () => {
    for (const format of ['post', 'story'] as const) {
      const { unmount } = render(<IdentityCard card={CARD} format={format} buckets={buckets} />);
      const key = screen.getByTestId('card-strip-key', hidden);
      expect(key.props.children).toBe(STRIP_KEY);
      expect(String(key.props.children).split('\n')).toHaveLength(2);
      unmount();
    }
  });

  it('says the strip in words to VoiceOver, inside the card’s one label', () => {
    render(<IdentityCard card={CARD} format="post" buckets={buckets} />);
    const label = screen.getByRole('image').props.accessibilityLabel as string;
    expect(label).toContain(
      'By range, low to high: 40 to 60%, no clear lean; 60 to 80%, too cautious; 80 to 100%, too sure.',
    );
  });

  // Roadmap D58: under 10 answers a range has no lean mark, only a grey dot,
  // and its words agree.
  it('marks a range under 10 answers neutrally, not by its lean', () => {
    render(
      <IdentityCard
        card={CARD}
        format="post"
        buckets={[strip(60, 'underconfident', 9), strip(80, 'overconfident', 30)]}
      />,
    );
    expect(screen.getByTestId('card-strip-60-thin', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('card-strip-60-underconfident', { includeHiddenElements: true })).toBeNull();
    const label = screen.getByRole('image').props.accessibilityLabel as string;
    expect(label).toContain('60 to 80%, too few to read yet; 80 to 100%, too sure.');
  });

  it('marks a range by its lean from exactly 10 answers, as the text share does', () => {
    render(<IdentityCard card={CARD} format="post" buckets={[strip(80, 'overconfident', 10)]} />);
    expect(screen.getByTestId('card-strip-80-overconfident', { includeHiddenElements: true })).toBeTruthy();
  });

  // Roadmap D58 (owner, 2026-11-10): not an all-grey strip.
  it('draws no strip, and says none, while every range is under 10', () => {
    render(
      <IdentityCard
        card={CARD}
        format="post"
        buckets={[strip(60, 'underconfident', 9), strip(80, 'overconfident', 8)]}
      />,
    );
    expect(screen.queryByTestId('card-strip', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole('image').props.accessibilityLabel).not.toContain('By range');
  });

  it('draws no strip, and says none, without a rating', () => {
    render(<IdentityCard card={{ ...CARD, rating: null }} format="post" buckets={buckets} />);
    expect(screen.queryByTestId('card-strip', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByRole('image').props.accessibilityLabel).not.toContain('By range');
  });
});
