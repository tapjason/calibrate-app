import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { LAST_LINE_SLACK } from '@/components/ui/lastLineSlack';
import { holdRanges } from '@/components/ui/holdRanges';
import { contrastRatio } from '@/constants/contrast';
import { colors, DISPLAY_MAX_SCALE, palettes, type Palette } from '@/constants/theme';
import { MIN_N_BAND, type BucketStat } from '@/types';

import { describeCalibrationCurve } from './chartDescription';
import { rangeMarkColor } from './rangeLean';
import { RangeRows, rowLayout, scaleLabels } from './RangeRows';

const opts = { includeHiddenElements: true };
const RANGES = [0, 20, 40, 60, 80];

function bucket(partial: Partial<BucketStat> & Pick<BucketStat, 'low'>): BucketStat {
  return {
    high: partial.low + 20,
    total_resolved: 10,
    resolved_yes: 5,
    stated_confidence_mean: partial.low + 10,
    actual_rate: 0.5,
    bucket_error: 0,
    direction: 'calibrated',
    chance_low: 0.4,
    chance_high: 0.7,
    expected_yes: 0,
    ...partial,
  };
}

/** Over at 80–100%, under at 60–80%, green at 40–60%, and 20–40% under 10. */
const MIXED: BucketStat[] = [
  bucket({ low: 20, total_resolved: 9, resolved_yes: 6, actual_rate: 6 / 9, direction: 'underconfident' }),
  bucket({ low: 40, total_resolved: 14, resolved_yes: 7, stated_confidence_mean: 51 }),
  bucket({ low: 60, total_resolved: 30, resolved_yes: 27, actual_rate: 0.9, stated_confidence_mean: 70, direction: 'underconfident' }),
  bucket({
    low: 80,
    total_resolved: 61,
    resolved_yes: 40,
    actual_rate: 40 / 61,
    stated_confidence_mean: 87.2,
    direction: 'overconfident',
  }),
];

/** A colour as react-native-svg hands it to the host, as its light and dark hex. */
function brushHex(brush: { payload: { dynamic: { light: number; dark: number } } }) {
  const hex = (n: number) => `#${(n & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
  return { light: hex(brush.payload.dynamic.light), dark: hex(brush.payload.dynamic.dark) };
}
const token = (key: keyof Palette) => ({ light: palettes.light[key], dark: palettes.dark[key] });
/** The palette key a colour token came from. */
const keyOf = (color: string) =>
  (Object.keys(colors) as (keyof Palette)[]).find((k) => colors[k] === color) as keyof Palette;

let fontScale = 1;
let windowWidth = 402;
beforeEach(() => {
  fontScale = 1;
  windowWidth = 402;
  jest
    .spyOn(require('react-native/Libraries/Utilities/useWindowDimensions'), 'default')
    .mockImplementation(() => ({ width: windowWidth, height: 874, scale: 3, fontScale }));
});
afterEach(() => jest.restoreAllMocks());

/** Jest has no layout engine: the width is given, 370 being an iPhone 17's. */
function show(
  buckets: BucketStat[],
  { width = 370, ...rest }: { width?: number; onSelectRange?: (low: number) => void; leanWords?: boolean } = {},
) {
  render(<RangeRows buckets={buckets} {...rest} />);
  fireEvent(screen.getByTestId('range-rows'), 'layout', { nativeEvent: { layout: { width, height: 300, x: 0, y: 0 } } });
}
/** An SVG text's words: react-native-svg hands them to a span's `content`. */
const svgText = (id: string) =>
  screen
    .getByTestId(id, opts)
    .findAll((n: { type: unknown; props: { content?: unknown } }) => typeof n.type === 'string' && typeof n.props.content === 'string')
    .map((n: { props: { content: string } }) => n.props.content)
    .join('');
const props = (id: string) => screen.getByTestId(id, opts).props;
/** Every testID in the order it is painted. */
const paintOrder = (): string[] =>
  screen.root
    .findAll((n: { type: unknown; props: { testID?: string } }) => typeof n.type === 'string' && !!n.props.testID)
    .map((n: { props: { testID: string } }) => n.props.testID);

describe('RangeRows, the five ranges', () => {
  it.each([
    ['no answers', []],
    ['one range answered', [bucket({ low: 80 })]],
    ['four ranges answered', MIXED],
  ])('shows all five, 0–20%% first, with %s', (_case, buckets) => {
    show(buckets);
    expect(screen.getAllByTestId(/^range-row-\d+$/).map((r) => r.props.testID)).toEqual(
      RANGES.map((low) => `range-row-${low}`),
    );
    for (const low of RANGES) {
      expect(screen.getByTestId(`range-row-${low}-label`)).toHaveTextContent(`${low}–${low + 20}%`);
    }
  });

  // The review of 2026-12-24: its width started at 0, so each mount drew a
  // frame with no tracks, and at large text the rows then grew.
  describe('before its first layout', () => {
    const layout = (width: number) =>
      fireEvent(screen.getByTestId('range-rows'), 'layout', { nativeEvent: { layout: { width } } });
    /** Where every named piece is, in the order it is painted. */
    const drawing = () =>
      paintOrder().map((id) => {
        const { cx, cy, x, y, width, height, style } = props(id);
        return { id, cx, cy, x, y, width, height, style: StyleSheet.flatten(style) };
      });
    /** The count under its range, in the label's own column, not after the track. */
    const stacked = (low: number) => {
      const ids = paintOrder();
      return ids.indexOf(`range-row-${low}-count`) === ids.indexOf(`range-row-${low}-label`) + 1;
    };
    /** A three-figure count, "104 of 131". */
    const LONG = [bucket({ low: 80, total_resolved: 131, resolved_yes: 104, actual_rate: 104 / 131 })];

    it.each([
      ['an iPhone 17', 402, 1, MIXED, false],
      ['a 375 pt phone at 1.6× text with a three-figure count', 375, 1.6, LONG, true],
      ['a 320 pt phone at the largest text', 320, 3.1, MIXED, true],
    ] as const)('draws every track in the row layout it keeps on %s', (_name, screenWidth, size, buckets, under) => {
      windowWidth = screenWidth;
      fontScale = size;
      render(<RangeRows buckets={[...buckets]} onSelectRange={() => {}} />);
      for (const low of RANGES) {
        const drawn = buckets.some((b) => b.low === low) ? 'happened' : 'empty';
        expect(screen.getByTestId(`range-row-${low}-${drawn}`, opts)).toBeTruthy();
      }
      expect(screen.getByTestId('range-rows-grid', opts)).toBeTruthy();
      expect(stacked(80)).toBe(under);
      // The layout then says what it already drew.
      const before = drawing();
      layout(screenWidth - 32);
      expect(drawing()).toEqual(before);
    });

    it('starts no wider than the chart’s own 480 pt', () => {
      windowWidth = 1024;
      render(<RangeRows buckets={MIXED} />);
      const before = drawing();
      layout(480);
      expect(drawing()).toEqual(before);
    });

    it('takes the width the layout gives over the window’s', () => {
      render(<RangeRows buckets={MIXED} />);
      const at = () => Number(props('range-row-80-happened').cx);
      const before = at();
      layout(300);
      expect(at()).toBeLessThan(before);
    });

    // As the counts list beside it reads one (CalibrationView).
    it('keeps the window’s width through a layout 0 wide', () => {
      render(<RangeRows buckets={MIXED} />);
      const before = drawing();
      layout(0);
      expect(drawing()).toEqual(before);
      expect(screen.getByTestId('range-row-80-happened', opts)).toBeTruthy();
      // And falls back to it after a real one.
      layout(300);
      expect(drawing()).not.toEqual(before);
      layout(0);
      expect(drawing()).toEqual(before);
    });
  });

  it('prints each count, grouped, and "none" for a range with no answers', () => {
    show([bucket({ low: 60, total_resolved: 1310, resolved_yes: 1204 }), ...MIXED.slice(3)]);
    expect(screen.getByTestId('range-row-80-count')).toHaveTextContent('40 of 61');
    expect(screen.getByTestId('range-row-60-count')).toHaveTextContent('1,204 of 1,310');
    expect(screen.getByTestId('range-row-0-count')).toHaveTextContent('none');
  });

  // The range and the count sit on the track's own line in every row, and the
  // track the same way down it, whether or not a word sits under the track.
  it.each([0.82, 1, 1.35, 1.6])('sets each row’s track, range and count on one line at %s× text', (size) => {
    fontScale = size;
    show(MIXED);
    // The band never goes under 20, though the words can.
    const band = Math.ceil(20 * Math.max(size, 1));
    const top = (low: number) => StyleSheet.flatten(props(`range-row-${low}`).style).paddingTop;
    /** The nearest box around a text that centres it. */
    const centring = (id: string) => {
      let node = screen.getByTestId(id).parent!;
      while (StyleSheet.flatten(node.props.style)?.justifyContent !== 'center') node = node.parent!;
      return StyleSheet.flatten(node.props.style);
    };
    for (const low of RANGES) {
      expect(top(low)).toBe(top(0));
      expect(centring(`range-row-${low}-label`).minHeight).toBe(band);
      expect(centring(`range-row-${low}-count`).minHeight).toBe(band);
    }
    for (const b of MIXED) expect(Number(props(`range-row-${b.low}-happened`).cy)).toBe(band / 2);
  });

  it('is 44 pt tall at least, answered or not', () => {
    show(MIXED, { onSelectRange: () => {} });
    for (const low of RANGES) {
      expect(StyleSheet.flatten(props(`range-row-${low}`).style).minHeight).toBeGreaterThanOrEqual(44);
    }
  });
});

describe('RangeRows, what a row draws', () => {
  it('takes each dot and its bar from rangeMarkColor: over, under, on the line, and grey under 10', () => {
    show(MIXED);
    const expected = { 20: 'textSecondary', 40: 'calibratedMark', 60: 'underMark', 80: 'overMark' } as const;
    for (const b of MIXED) {
      const key = expected[b.low as keyof typeof expected];
      expect(keyOf(rangeMarkColor(b))).toBe(key);
      expect(brushHex(props(`range-row-${b.low}-happened`).fill)).toEqual(token(key));
      expect(brushHex(props(`range-row-${b.low}-gap`).stroke)).toEqual(token(key));
    }
  });

  // Roadmap D58: no lean mark or word under 10 answers.
  it('says which way under a leaning range from 10 answers, and nothing under 10 or on the line', () => {
    show([
      bucket({ low: 0, direction: 'overconfident', total_resolved: MIN_N_BAND - 1 }),
      bucket({ low: 20, direction: 'underconfident', total_resolved: MIN_N_BAND - 1 }),
      bucket({ low: 40, direction: 'calibrated', total_resolved: 40 }),
      bucket({ low: 60, direction: 'underconfident', total_resolved: MIN_N_BAND }),
      bucket({ low: 80, direction: 'overconfident', total_resolved: MIN_N_BAND }),
    ]);
    expect(svgText('range-row-80-lean')).toBe('too sure');
    expect(brushHex(props('range-row-80-lean').fill)).toEqual(token('overText'));
    expect(svgText('range-row-60-lean')).toBe('too cautious');
    expect(brushHex(props('range-row-60-lean').fill)).toEqual(token('underText'));
    for (const low of [0, 20, 40]) expect(screen.queryByTestId(`range-row-${low}-lean`, opts)).toBeNull();
  });

  // The chart test of 2026-12-22: the ring for what was said vanished under
  // the dot when the two matched (5 of 9 testers).
  it('draws what was said over the dot, upright, when the two match', () => {
    show([bucket({ low: 60, stated_confidence_mean: 70, actual_rate: 0.7 })]);
    const said = props('range-row-60-said');
    const edge = props('range-row-60-said-edge');
    const dot = props('range-row-60-happened');
    // The same place…
    expect(Number(said.x) + Number(said.width) / 2).toBeCloseTo(Number(dot.cx));
    // …a 2 × 18 mark, taller than the dot, in ink, with the page a point
    // either side of it.
    expect([Number(said.width), Number(said.height)]).toEqual([2, 18]);
    expect(Number(said.height)).toBeGreaterThan(2 * Number(dot.r));
    expect(brushHex(said.fill)).toEqual(token('textPrimary'));
    expect(brushHex(edge.fill)).toEqual(token('canvas'));
    expect(Number(edge.x)).toBeCloseTo(Number(said.x) - 1);
    expect(Number(edge.width)).toBeCloseTo(Number(said.width) + 2);
    expect(Number(edge.width)).toBeLessThan(2 * Number(dot.r));
    // Painted after the dot, so over it.
    const ids = paintOrder();
    const at = (id: string) => ids.indexOf(id);
    expect(at('range-row-60-happened')).toBeGreaterThan(at('range-row-60-luck'));
    expect(at('range-row-60-said-edge')).toBeGreaterThan(at('range-row-60-happened'));
    expect(at('range-row-60-said')).toBeGreaterThan(at('range-row-60-said-edge'));
  });

  it('sets said, happened and the grey bar on one scale, 0 on the left', () => {
    // 370 wide: a 66 label, a 51 count and two gaps of 8 leave a 237 track,
    // its 0% and 100% 7 in from either end.
    const x = (percent: number) => 7 + (percent / 100) * (237 - 14);
    show([bucket({ low: 80, stated_confidence_mean: 90, actual_rate: 0.5, chance_low: 0.8, chance_high: 1 })]);
    expect(Number(props('range-row-80-happened').cx)).toBeCloseTo(x(50));
    expect(Number(props('range-row-80-said').x) + 1).toBeCloseTo(x(90));
    expect(Number(props('range-row-80-luck').x)).toBeCloseTo(x(80));
    expect(Number(props('range-row-80-luck').width)).toBeCloseTo(x(100) - x(80));
  });

  it('keeps the marks and the lean word inside the track at either end', () => {
    show([
      bucket({ low: 0, stated_confidence_mean: 0, actual_rate: 0, chance_low: 0, chance_high: 0, direction: 'underconfident' }),
      bucket({ low: 80, stated_confidence_mean: 100, actual_rate: 1, chance_low: 1, chance_high: 1, direction: 'overconfident' }),
    ]);
    const track = 237;
    for (const low of [0, 80]) {
      const dot = props(`range-row-${low}-happened`);
      expect(Number(dot.cx) - Number(dot.r)).toBeGreaterThanOrEqual(0);
      expect(Number(dot.cx) + Number(dot.r)).toBeLessThanOrEqual(track);
      const luck = props(`range-row-${low}-luck`);
      expect(Number(luck.x)).toBeGreaterThanOrEqual(0);
      expect(Number(luck.x) + Number(luck.width)).toBeLessThanOrEqual(track);
    }
    // Half of "too cautious" and of "too sure" at 12 pt semibold.
    expect(Number(props('range-row-0-lean').x)).toBeGreaterThanOrEqual(35);
    expect(Number(props('range-row-80-lean').x)).toBeLessThanOrEqual(track - 23);
  });

  it('draws a range with no answers as a dashed track, with no marks', () => {
    show([bucket({ low: 80 })]);
    expect(props('range-row-0-empty').strokeDasharray).toBeTruthy();
    expect(brushHex(props('range-row-0-empty').stroke)).toEqual(token('textTertiary'));
    for (const part of ['said', 'happened', 'luck', 'gap', 'lean']) {
      expect(screen.queryByTestId(`range-row-0-${part}`, opts)).toBeNull();
    }
    expect(screen.queryByTestId('range-row-80-empty', opts)).toBeNull();
  });
});

describe('RangeRows, opening a range (roadmap step 51)', () => {
  it('opens an answered range by its lower edge, and leaves an empty one inert', () => {
    const onSelectRange = jest.fn();
    show(MIXED, { onSelectRange });
    for (const b of MIXED) {
      expect(props(`range-row-${b.low}`).accessibilityRole).toBe('button');
      fireEvent.press(screen.getByTestId(`range-row-${b.low}`));
    }
    expect(onSelectRange.mock.calls).toEqual([[20], [40], [60], [80]]);
    const empty = screen.getByTestId('range-row-0');
    expect(empty.props.accessibilityRole).toBe('text');
    fireEvent.press(empty);
    expect(onSelectRange).toHaveBeenCalledTimes(4);
  });

  it('has no buttons without a way to open them', () => {
    show(MIXED);
    for (const low of RANGES) expect(props(`range-row-${low}`).accessibilityRole).toBe('text');
  });

  it('speaks each row whole: a read only from 10 answers, "Show them." only when it opens', () => {
    show(MIXED, { onSelectRange: () => {} });
    const spoken = (low: number) => props(`range-row-${low}`).accessibilityLabel;
    expect(spoken(80)).toBe('80–100%: you said about 87%, 40 of 61 happened, too sure. Show them.');
    expect(spoken(60)).toBe('60–80%: you said about 70%, 27 of 30 happened, too cautious. Show them.');
    expect(spoken(40)).toBe('40–60%: you said about 51%, 7 of 14 happened, no clear lean. Show them.');
    // The engine leans this one, and nothing says so under 10.
    expect(spoken(20)).toBe('20–40%: you said about 30%, 6 of 9 happened. Show them.');
    expect(spoken(0)).toBe('0–20%: none');
    screen.unmount();
    show(MIXED);
    expect(spoken(80)).toBe('80–100%: you said about 87%, 40 of 61 happened, too sure.');
  });
});

// The fill it had (`surfaceSunken`) put the marks on a colour a lean never
// sits on (DESIGN_SYSTEM §2.3).
describe('RangeRows, a row held down', () => {
  const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id, opts).props.style);
  const touch = { persist: () => {}, nativeEvent: { pageX: 0, pageY: 0, touches: [] } };
  /** Everything a row draws round and over its marks, up to the row itself. */
  const overMarks = (low: number) => {
    const styles = [];
    let node = screen.getByTestId(`range-row-${low}-happened`, opts);
    while (node.props.testID !== 'range-rows') {
      if (typeof node.type === 'string') styles.push(StyleSheet.flatten(node.props.style) ?? {});
      node = node.parent!;
    }
    return styles;
  };

  it('fades its range, and leaves the marks, the count and what is behind them as they were', async () => {
    show(MIXED, { onSelectRange: () => {} });
    const [label, count] = [style('range-row-40-label'), style('range-row-40-count')];
    const marks = overMarks(40);
    fireEvent(screen.getByTestId('range-row-40'), 'responderGrant', touch);

    expect(style('range-row-40-label')).toEqual({ ...label, opacity: 0.6 });
    expect(style('range-row-40-count')).toEqual(count);
    expect(overMarks(40)).toEqual(marks);
    for (const s of marks) {
      // "transparent" is react-native-svg's own box.
      expect(s.backgroundColor ?? 'transparent').toBe('transparent');
      expect(s.opacity ?? 1).toBe(1);
    }
    // The other rows are not pressed.
    expect(style('range-row-80-label').opacity).toBeUndefined();

    // React Native holds a press for 130 ms at least.
    fireEvent(screen.getByTestId('range-row-40'), 'responderTerminate', touch);
    await waitFor(() => expect(style('range-row-40-label')).toEqual(label));
  });

  it.each(['light', 'dark'] as const)('keeps the faded range at text contrast in %s', (appearance) => {
    const { textPrimary, canvas } = palettes[appearance];
    const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
    const faded = `#${[1, 3, 5]
      .map((i) => Math.round(part(textPrimary, i) * 0.6 + part(canvas, i) * 0.4).toString(16).padStart(2, '0'))
      .join('')}`;
    expect(contrastRatio(faded, canvas)).toBeGreaterThanOrEqual(4.5);
  });
});

// Inside "See what’s here so far" the title withholds a lean ("Your chart so
// far"), so the rows say no more than it.
describe('RangeRows with its lean words held back', () => {
  const trackHeight = (low: number) => {
    let node = screen.getByTestId(`range-row-${low}-happened`, opts);
    while (node.props.height === undefined) node = node.parent!;
    return Number(node.props.height);
  };

  it('prints none, leaves no room for one, and keeps every dot’s colour', () => {
    show(MIXED);
    expect(svgText('range-row-80-lean')).toBe('too sure');
    expect(trackHeight(80)).toBeGreaterThan(trackHeight(40));
    screen.unmount();

    show(MIXED, { leanWords: false });
    for (const low of [20, 40, 60, 80]) expect(screen.queryByTestId(`range-row-${low}-lean`, opts)).toBeNull();
    expect(trackHeight(80)).toBe(trackHeight(40));
    for (const b of MIXED) {
      expect(brushHex(props(`range-row-${b.low}-happened`).fill)).toEqual(token(keyOf(rangeMarkColor(b))));
    }
  });

  it('speaks each row’s numbers and no read, "no clear lean" included', () => {
    show(MIXED, { leanWords: false, onSelectRange: () => {} });
    const spoken = (low: number) => props(`range-row-${low}`).accessibilityLabel;
    expect(spoken(80)).toBe('80–100%: you said about 87%, 40 of 61 happened. Show them.');
    expect(spoken(60)).toBe('60–80%: you said about 70%, 27 of 30 happened. Show them.');
    expect(spoken(40)).toBe('40–60%: you said about 51%, 7 of 14 happened. Show them.');
    expect(spoken(0)).toBe('0–20%: none');
  });
});

describe('RangeRows, the legend', () => {
  const swatch = (id: string) => StyleSheet.flatten(screen.getByTestId(id, opts).props.style);

  /** One bucket whose dot is of each kind; the engine leans the grey one too. */
  const KIND = {
    calibrated: bucket({ low: 40 }),
    overconfident: bucket({ low: 80, direction: 'overconfident' }),
    underconfident: bucket({ low: 60, direction: 'underconfident' }),
    few: bucket({ low: 20, direction: 'overconfident', total_resolved: MIN_N_BAND - 1 }),
  };
  type Kind = keyof typeof KIND;
  /** The entries under "What happened:", in order: each dot's colour, then its words. */
  const entries = () =>
    screen.queryAllByTestId(/^range-rows-legend-mark-/, opts).map((e) => {
      const [dot, words] = e.props.children;
      return [StyleSheet.flatten(dot.props.style).backgroundColor, words.props.children];
    });
  const ENTRY: Record<Kind, [string, string]> = {
    calibrated: [colors.calibratedMark, 'no clear lean'],
    overconfident: [colors.overMark, 'too sure'],
    underconfident: [colors.underMark, 'too cautious'],
    few: [colors.textSecondary, 'under 10 answers'],
  };
  const ORDER: Kind[] = ['calibrated', 'overconfident', 'underconfident', 'few'];
  /** Every combination of the four kinds, but none of them. */
  const COMBINATIONS = Array.from({ length: 15 }, (_, i) => ORDER.filter((_kind, bit) => (i + 1) & (1 << bit)));

  it('names the upright mark and the grey bar, each drawn as in the rows', () => {
    show(MIXED);
    expect(screen.getByTestId('range-rows-legend')).toHaveTextContent(/^what you saidwithin luckWhat happened:/);
    expect(swatch('range-rows-legend-said')).toMatchObject({ backgroundColor: colors.textPrimary, width: 2 });
    expect(screen.getByTestId('range-rows-legend-luck', opts)).toBeTruthy();
  });

  // D99, the second test of 2026-12-23: only a key in words said what a green
  // or grey dot means, and an entry for a colour not on the chart was noise.
  it.each(COMBINATIONS.map((kinds) => [kinds.join(', '), kinds] as const))(
    'names the dots’ colours in the rows and no other: %s',
    (_name, kinds) => {
      // Given low to high, whatever the legend's order.
      show(kinds.map((k) => KIND[k]).sort((a, b) => a.low - b.low));
      expect(entries()).toEqual(kinds.map((k) => ENTRY[k]));
      // The dot in the row is the dot in the legend.
      for (const k of kinds) {
        expect(brushHex(props(`range-row-${KIND[k].low}-happened`).fill)).toEqual(token(keyOf(ENTRY[k][0])));
      }
      // No second grey dot, "what happened" beside "under 10 answers" (8 of 9 testers).
      expect(screen.queryByTestId('range-rows-legend-happened', opts)).toBeNull();
    },
  );

  it('names a colour once, however many ranges draw it', () => {
    show([0, 20, 40, 60, 80].map((low) => bucket({ low })));
    expect(entries()).toEqual([ENTRY.calibrated]);
  });

  it('keeps each dot with its words, wrapping between them', () => {
    show(MIXED);
    expect(swatch('range-rows-legend-marks').flexWrap).toBe('wrap');
    for (const kind of ORDER) {
      expect(swatch(`range-rows-legend-mark-${kind}`)).toMatchObject({ flexDirection: 'row', maxWidth: '100%' });
      expect(swatch(`range-rows-legend-mark-${kind}`).flexWrap).toBeUndefined();
    }
  });

  it.each([
    ['while the rating calibrates', MIXED, false, 'what you saidwhat happenedwithin luck'],
    ['with no answers', [], true, 'what you saidwhat happened'],
    ['with no answers while it calibrates', [], false, 'what you saidwhat happened'],
  ] as const)('names a plain dot and no colour %s', (_case, buckets, leanWords, words) => {
    show([...buckets], { leanWords });
    const legend = screen.getByTestId('range-rows-legend');
    expect(legend).toHaveTextContent(words);
    expect(screen.queryByTestId('range-rows-legend-marks', opts)).toBeNull();
    expect(entries()).toEqual([]);
    // No lean's colour, and not the black that matched no dot (3 of 9 testers).
    expect(swatch('range-rows-legend-happened')).toMatchObject({
      backgroundColor: colors.textSecondary,
      height: 10,
      width: 10,
    });
    // The grey bar only where one is drawn.
    expect(screen.queryByTestId('range-rows-legend-luck', opts) !== null).toBe(buckets.length > 0);
  });

  it('carries the chart’s whole description, which the rows’ box can’t', () => {
    show(MIXED);
    const legend = props('range-rows-legend');
    expect(legend.accessible).toBe(true);
    expect(legend.accessibilityRole).toBe('image');
    expect(legend.accessibilityLabel).toBe(describeCalibrationCurve(MIXED));
    // Accessible itself, the box would swallow the rows.
    expect(props('range-rows').accessible).toBeUndefined();
  });
});

describe('RangeRows, the scale', () => {
  const labelled = () =>
    screen.getAllByTestId(/^range-rows-scale-\d+$/, opts).map((l) => l.props.children as string);
  const gridLines = () => screen.getByTestId('range-rows-grid', opts).props.children.length;

  it('labels every grid line where there’s room', () => {
    show(MIXED);
    expect(labelled()).toEqual(['0%', '20%', '40%', '60%', '80%', '100%']);
    expect(gridLines()).toBe(6);
  });

  it('labels 0, 50 and 100% on a narrow phone, and keeps the six lines', () => {
    show(MIXED, { width: 288 }); // 320 pt less the page's 16 either side
    expect(labelled()).toEqual(['0%', '50%', '100%']);
    expect(gridLines()).toBe(6);
  });

  it('thins the labels as the text grows', () => {
    fontScale = 1.6;
    show(MIXED);
    expect(labelled()).toEqual(['0%', '50%', '100%']);
  });

  it('is hidden from a screen reader, which hears each row’s numbers', () => {
    show(MIXED);
    expect(screen.queryByTestId('range-rows-scale-50')).toBeNull();
    expect(screen.queryByTestId('range-rows-scale-0')).toBeNull();
    expect(screen.getByTestId('range-rows-scale-0', opts)).toBeTruthy();
  });

  // The figures' own widths at 12 pt medium, tabular: 7.2 each, "%" the same.
  const inked = (l: { percent: number; left: number; width: number }, scale: number) => {
    const w = `${l.percent}%`.length * 7.2 * scale;
    const from = l.left + (l.width - w) / 2;
    return { from, to: from + w };
  };

  it('never lets two labels touch, or one leave the chart, at any width and text size', () => {
    for (let track = 120; track <= 408; track += 1) {
      for (const scale of [1, 1.2, 1.35, DISPLAY_MAX_SCALE]) {
        for (const after of [0, 59]) {
          const labels = scaleLabels(track, scale, after).map((l) => inked(l, scale));
          expect([2, 3, 6]).toContain(labels.length);
          // The ends alone only where the text is at its largest.
          if (labels.length === 2) expect(scale).toBeGreaterThan(1.35);
          labels.slice(1).forEach((l, i) => expect(l.from - labels[i].to).toBeGreaterThanOrEqual(3.9));
          expect(labels[labels.length - 1].to).toBeLessThanOrEqual(track + after);
        }
      }
    }
  });
});

// DESIGN_SYSTEM §8: the largest text. The columns grow with it, and the track
// keeps 120 pt.
describe('RangeRows at large text', () => {
  it('keeps the count beside the track at the default size, from 320 pt up', () => {
    for (const width of [288, 343, 370, 408]) {
      const l = rowLayout(width, 1, 51);
      expect(l.stacked).toBe(false);
      expect(l.lead + l.track + 8 + l.after).toBe(width);
      expect(l.track).toBeGreaterThanOrEqual(120);
    }
  });

  it('puts the count under the range before the track is under 120', () => {
    const l = rowLayout(288, DISPLAY_MAX_SCALE, Math.ceil(51 * DISPLAY_MAX_SCALE));
    expect(l).toEqual({ stacked: true, lead: 106, track: 174, after: 0 });
  });

  it('never leaves the track under 120, whatever the count and the text', () => {
    for (let width = 288; width <= 480; width += 8) {
      for (const scale of [1, 1.2, DISPLAY_MAX_SCALE]) {
        for (const count of [51, 67, 99, 131]) {
          const l = rowLayout(width, scale, Math.ceil(count * scale));
          expect(l.track).toBeGreaterThanOrEqual(120);
          expect(l.lead).toBeGreaterThanOrEqual(66 * scale);
          expect(l.lead + l.track + 8 + l.after).toBe(width);
        }
      }
    }
  });

  it('moves the count under its range, whole, and still opens and speaks the same', () => {
    fontScale = 3.1;
    const onSelectRange = jest.fn();
    show(MIXED, { width: 288, onSelectRange });
    // After its label and before the track, so in the label's own column.
    const ids = paintOrder();
    expect(ids.indexOf('range-row-80-count')).toBe(ids.indexOf('range-row-80-label') + 1);
    expect(ids.indexOf('range-row-80-luck')).toBeGreaterThan(ids.indexOf('range-row-80-count'));
    expect(screen.getByTestId('range-row-80-count')).toHaveTextContent('40 of 61');
    expect(StyleSheet.flatten(props('range-row-80-count').style).textAlign).toBeUndefined();
    // One line cut short would lose the count; it may wrap.
    expect(props('range-row-80-count').numberOfLines).toBeUndefined();
    expect(props('range-row-80').accessibilityLabel).toBe(
      '80–100%: you said about 87%, 40 of 61 happened, too sure. Show them.',
    );
    fireEvent.press(screen.getByTestId('range-row-80'));
    expect(onSelectRange).toHaveBeenCalledWith(80);
  });

  it('stops every piece at the same size, the drawn word with the set ones', () => {
    fontScale = 3.1;
    show(MIXED);
    for (const id of ['range-row-80-label', 'range-row-80-count', 'range-rows-scale-0']) {
      expect(props(id).maxFontSizeMultiplier).toBe(DISPLAY_MAX_SCALE);
    }
    expect(Number(props('range-row-80-lean').font.fontSize)).toBeCloseTo(12 * DISPLAY_MAX_SCALE);
  });
});

describe('RangeRows, its key', () => {
  it('folds "How to read this chart" under the rows, closed to start', () => {
    show(MIXED);
    const toggle = () => screen.getByTestId('chart-key-toggle');
    expect(toggle()).toHaveTextContent('How to read this chart');
    expect(toggle().props.accessibilityState).toEqual({ expanded: false });
    expect(screen.queryByTestId('chart-glance')).toBeNull();
    expect(screen.queryByTestId('chart-caption')).toBeNull();

    fireEvent.press(toggle());
    expect(toggle()).toHaveTextContent('Hide the key');
    expect(toggle().props.accessibilityState).toEqual({ expanded: true });
    // Its range held whole at a line's end (DESIGN_SYSTEM §7.9).
    expect(props('chart-glance').children).toBe(
      holdRanges(
        'Each row is one range, like 60–80%. The line marks what you said on average; the dot, how often it happened.',
      ),
    );
    expect(screen.getByTestId('chart-caption')).toHaveTextContent(
      /^Grey bars: .* Orange, left of your line: too sure\. .* A grey dot has fewer than 10 answers, too few to read yet\.$/,
    );
  });

  it('names in the key the dots its legend names, in the same order', () => {
    show([MIXED[1], MIXED[3]]); // green and orange
    expect(screen.getByTestId('range-rows-legend-marks')).toHaveTextContent('What happened:no clear leantoo sure');
    fireEvent.press(screen.getByTestId('chart-key-toggle'));
    expect(screen.getByTestId('chart-caption')).toHaveTextContent(
      /perfect calibration\. Green: no clear lean, within luck or no more than 5 points off\. Orange, left of your line: too sure\.$/,
    );
  });

  it('names no dot’s colour while the lean words are held back, as the legend', () => {
    show(MIXED, { leanWords: false });
    fireEvent.press(screen.getByTestId('chart-key-toggle'));
    expect(screen.getByTestId('chart-glance')).toBeTruthy();
    expect(screen.getByTestId('chart-caption')).toHaveTextContent(
      'Grey bars: where a perfectly calibrated dot lands at least 8 times in 10 with that many predictions. A dot inside its bar can’t be told apart from perfect calibration.',
    );
  });

  it('names only the marks on an empty record', () => {
    show([]);
    fireEvent.press(screen.getByTestId('chart-key-toggle'));
    expect(screen.getByTestId('chart-glance')).toBeTruthy();
    expect(screen.queryByTestId('chart-caption')).toBeNull();
  });
});

// Insights is long: iOS could leave a text's last line undrawn (lastLineSlack).
it('gives every text a colour token and the last-line slack', () => {
  show(MIXED);
  fireEvent.press(screen.getByTestId('chart-key-toggle'));
  const texts = screen.root.findAll(
    (n: { type: unknown; props: { style?: unknown } }) => n.type === 'Text' && n.props.style != null,
  );
  expect(texts.length).toBeGreaterThanOrEqual(5 + 5 + 3 + 6 + 3);
  for (const t of texts) {
    const style = StyleSheet.flatten(t.props.style);
    expect([t.props.testID ?? t.props.children, style.paddingBottom]).toEqual([
      t.props.testID ?? t.props.children,
      LAST_LINE_SLACK,
    ]);
    expect(Object.values(colors)).toContain(style.color);
  }
});
