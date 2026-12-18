import { fireEvent, render } from '@testing-library/react-native';

import { CalibrationChart, xTickLabel } from '@/components/stats/CalibrationChart';
import { haptics } from '@/components/ui/haptics';
import { holdRanges } from '@/components/ui/holdRanges';
import { palettes, svgFontFamily, type Palette } from '@/constants/theme';
import { classifyDirection } from '@/engine/direction';
import type { BucketStat } from '@/types';

/**
 * A colour as react-native-svg hands it to the host: a brush holding the
 * DynamicColorIOS pair as ARGB numbers. Read back as the light and dark hex.
 */
function brushHex(brush: { payload: { dynamic: { light: number; dark: number } } }) {
  const hex = (n: number) => `#${(n & 0xffffff).toString(16).padStart(6, '0').toUpperCase()}`;
  return { light: hex(brush.payload.dynamic.light), dark: hex(brush.payload.dynamic.dark) };
}
const token = (key: keyof Palette) => ({ light: palettes.light[key], dark: palettes.dark[key] });

function bucket(partial: Partial<BucketStat> & Pick<BucketStat, 'low'>): BucketStat {
  return {
    high: partial.low + 20,
    total_resolved: 10,
    resolved_yes: 5,
    stated_confidence_mean: partial.low + 10,
    actual_rate: 0.5,
    bucket_error: 0,
    direction: 'calibrated',
    chance_low: 0,
    chance_high: 1,
    expected_yes: 0,
    ...partial,
  };
}

// onLayout never fires under RNTL (there's no layout engine), so the SVG body
// is gated behind width > 0. Drive it manually to exercise the drawing path.
function layout(node: ReturnType<typeof render>) {
  fireEvent(node.getByTestId('calibration-chart'), 'layout', {
    nativeEvent: { layout: { width: 300, height: 300, x: 0, y: 0 } },
  });
}

// The fold chevron's SymbolView carries its Ionicons fallback as an element,
// which loops back on its owner: left out when a whole tree is printed.
const dropFallback = (key: string, value: unknown) => (key === 'fallback' ? undefined : value);

describe('CalibrationChart', () => {
  it('renders one point per bucket after layout', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 0 }),
          bucket({ low: 40 }),
          bucket({ low: 80, high: 100 }),
        ]}
      />,
    );
    layout(view);

    expect(view.getByTestId('point-0')).toBeTruthy();
    expect(view.getByTestId('point-40')).toBeTruthy();
    expect(view.getByTestId('point-80')).toBeTruthy();
  });

  it('renders the container even before layout (width 0, no SVG body)', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 0 })]} />);
    expect(view.getByTestId('calibration-chart')).toBeTruthy();
    expect(view.queryByTestId('point-0')).toBeNull();
  });
});

// Geometry. At a faked 300-wide layout the plot math is fully determined, so
// we can pin actual pixel positions rather than just "a circle exists". The
// plot is 300 - 40 = 260 tall, as it was when the drawing was square; over it
// a band for the y axis's title (owner's note #3), under it room for a
// full-size dot at 0% over the x ticks (the review of 1.2.0) and the x axis's
// title. Padding (from the component): left 34, right 12, top 12 + 22 = 34,
// bottom 33 + 16 = 49, so the drawing is 260 + 34 + 49 = 343 tall →
//   innerW = 300 - 34 - 12 = 254, innerH = 260 (as before)
//   xOf(conf) = 34 + (conf/100) * 254      (confidence → px, left→right)
//   yOf(rate) = 34 + (1 - rate) * 260      (rate → px, flipped: 1 is at top)
describe('CalibrationChart geometry', () => {
  const PAD_LEFT = 34;
  const PAD_TOP = 34;
  const INNER_W = 254;
  const INNER_H = 260;
  const xOf = (conf: number) => PAD_LEFT + (conf / 100) * INNER_W;
  const yOf = (rate: number) => PAD_TOP + (1 - rate) * INNER_H;

  it('flips the y-axis: rate 1 sits at the top, rate 0 at the bottom', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 0, stated_confidence_mean: 0, actual_rate: 1 }),
          bucket({ low: 80, high: 100, stated_confidence_mean: 100, actual_rate: 0 }),
        ]}
      />,
    );
    layout(view);

    const topLeft = view.getByTestId('point-0').props;
    expect(topLeft.cx).toBeCloseTo(xOf(0), 1); // 34 — far left
    expect(topLeft.cy).toBeCloseTo(yOf(1), 1); // 34 — top edge

    const bottomRight = view.getByTestId('point-80').props;
    expect(bottomRight.cx).toBeCloseTo(xOf(100), 1); // 288 — far right
    expect(bottomRight.cy).toBeCloseTo(yOf(0), 1); // 294 — bottom edge
  });

  it('keeps boundary points inside the plot (no clipping at rate 0/1)', () => {
    const view = render(
      <CalibrationChart
        buckets={[bucket({ low: 80, high: 100, stated_confidence_mean: 90, actual_rate: 1 })]}
      />,
    );
    layout(view);
    const { cy } = view.getByTestId('point-80').props;
    expect(cy).toBeGreaterThanOrEqual(PAD_TOP);
    expect(cy).toBeLessThanOrEqual(PAD_TOP + INNER_H);
  });

  it('places an overconfident bucket below the perfect-calibration diagonal', () => {
    // Stated 90% but only 30% came true → overconfident → should plot below
    // the diagonal, i.e. at a larger y than the diagonal at that x.
    const view = render(
      <CalibrationChart
        buckets={[bucket({ low: 80, high: 100, stated_confidence_mean: 90, actual_rate: 0.3 })]}
      />,
    );
    layout(view);
    const { cy } = view.getByTestId('point-80').props;
    const diagonalYAtStated = yOf(0.9); // where a perfectly-calibrated point would be
    expect(cy).toBeGreaterThan(diagonalYAtStated);
  });

  it('scales marker radius with bucket sample size', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 0, total_resolved: 10 }), // max n → largest radius
          bucket({ low: 80, high: 100, total_resolved: 2 }), // smaller n
        ]}
      />,
    );
    layout(view);
    const big = view.getByTestId('point-0').props.r;
    const small = view.getByTestId('point-80').props.r;
    expect(big).toBeGreaterThan(small);
    expect(big).toBeCloseTo(10, 1); // 4 + (10/10)*6
    expect(small).toBeCloseTo(5.2, 1); // 4 + (2/10)*6
  });

  it('draws a connecting line only when there is more than one bucket', () => {
    const single = render(<CalibrationChart buckets={[bucket({ low: 0 })]} />);
    layout(single);
    expect(single.queryByTestId('calibration-curve-line')).toBeNull();

    const multi = render(
      <CalibrationChart buckets={[bucket({ low: 0 }), bucket({ low: 80, high: 100 })]} />,
    );
    layout(multi);
    expect(multi.queryByTestId('calibration-curve-line')).toBeTruthy();
  });
});

// DESIGN_SYSTEM §7.2: position + tint + words, never colour alone.
describe('CalibrationChart honesty', () => {
  it('draws the labelled regions and diagonal even with no data (ghost chart)', () => {
    const view = render(<CalibrationChart buckets={[]} />);
    layout(view);
    expect(view.getByTestId('region-over')).toBeTruthy();
    expect(view.getByTestId('region-under')).toBeTruthy();
    expect(view.queryByTestId('calibration-curve-line')).toBeNull();
  });

  it('colours each dot by the side the engine put it on', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 80, high: 100, direction: 'overconfident' }),
          bucket({ low: 20, direction: 'underconfident' }),
          bucket({ low: 40, direction: 'calibrated' }),
        ]}
      />,
    );
    layout(view);
    const fills = ['point-80', 'point-20', 'point-40'].map(
      (id) => view.getByTestId(id).props.fill,
    );
    expect(new Set(fills).size).toBe(3);
  });

  // Roadmap D58: no lean mark under 10 answers, as no lean word.
  it('greys a dot under 10 answers, whichever side the engine put it on', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 80, high: 100, direction: 'overconfident', total_resolved: 9 }),
          bucket({ low: 20, direction: 'underconfident', total_resolved: 4 }),
          bucket({ low: 40, direction: 'calibrated', total_resolved: 3 }),
          bucket({ low: 60, direction: 'overconfident', total_resolved: 10 }),
          bucket({ low: 0, direction: 'calibrated', total_resolved: 12 }),
        ]}
      />,
    );
    layout(view);
    const fill = (id: string) => view.getByTestId(id).props.fill;
    expect(fill('point-20')).toEqual(fill('point-80'));
    expect(fill('point-40')).toEqual(fill('point-80'));
    // Not a lean colour: exactly 10 keeps its own, and a thin "calibrated"
    // range isn't green ("on the line") either.
    expect(fill('point-60')).not.toEqual(fill('point-80'));
    expect(fill('point-0')).not.toEqual(fill('point-40'));
  });

  // Roadmap D58 (owner, 2026-11-10): said only when a grey dot is drawn.
  it('says what a grey dot is, only when one is drawn', () => {
    const thin = render(<CalibrationChart buckets={[bucket({ low: 60, total_resolved: 9 })]} />);
    fireEvent.press(thin.getByTestId('chart-key-toggle'));
    expect(thin.getByTestId('chart-caption')).toHaveTextContent(
      /A grey dot has fewer than 10 answers, too few to read yet\./,
    );
    thin.unmount();
    const solid = render(<CalibrationChart buckets={[bucket({ low: 60, total_resolved: 10 })]} />);
    fireEvent.press(solid.getByTestId('chart-key-toggle'));
    expect(solid.getByTestId('chart-caption')).not.toHaveTextContent(/grey dot/);
  });

  // Owner's note #4: the "n=…" labels made the dots hard to read at a
  // glance. A dot's size and the key carry the count now; "Show the counts"
  // and the spoken description give each n.
  it('prints no "n=" beside the dots, nor a halo for one', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 20, total_resolved: 3 }),
          bucket({ low: 60, total_resolved: 7 }),
          bucket({ low: 80, high: 100, total_resolved: 40 }),
        ]}
      />,
    );
    layout(view);
    const opts = { includeHiddenElements: true };
    for (const low of [20, 60, 80]) {
      expect(view.getByTestId(`point-${low}`, opts)).toBeTruthy();
      expect(view.queryByTestId(`point-${low}-n`, opts)).toBeNull();
      expect(view.queryByTestId(`point-${low}-n-halo`, opts)).toBeNull();
    }
    expect(JSON.stringify(view.toJSON(), dropFallback)).not.toMatch(/n=\d/);
  });
});

// Owner's note #3: titles on the axes instead of the key's "Across… Up…".
describe('CalibrationChart axis titles', () => {
  const opts = { includeHiddenElements: true };
  type SvgNode = {
    type: unknown;
    props: { content?: unknown };
    findAll: (match: (n: SvgNode) => boolean) => SvgNode[];
  };
  /** An SVG text's words: react-native-svg hands them to a span's `content`. */
  const svgText = (node: SvgNode) =>
    node
      .findAll((n) => typeof n.type === 'string' && typeof n.props.content === 'string')
      .map((n) => n.props.content)
      .join('');
  const PAD_TOP = 34;
  const BOTTOM = 294; // 34 + 260, at 300 wide
  const HEIGHT = 343;
  const TITLE_FONT = 13;
  const TICK_FONT = 12;
  /** The x ticks' baseline under the plot, clear of a full-size dot at 0%. */
  const X_TICK_BASELINE = 22;

  it('names the y axis over its top left and the x axis under its ticks', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    layout(view);
    const y = view.getByTestId('axis-title-y', opts);
    const x = view.getByTestId('axis-title-x', opts);
    expect(svgText(y as unknown as SvgNode)).toBe('What happened');
    expect(svgText(x as unknown as SvgNode)).toBe('What you said');
    // Level, not turned on its side.
    expect(y.props.rotation ?? 0).toBe(0);
    expect(y.props.transform ?? null).toBeNull();
    // Over the plot, clear of a 100% dot (radius up to 10) and its descenders.
    expect(Number(y.props.y) + TITLE_FONT * 0.25).toBeLessThan(PAD_TOP - 10);
    expect(Number(y.props.y) - TITLE_FONT).toBeGreaterThanOrEqual(0);
    // Starting at the left of the tick numbers, not inside the plot.
    expect(Number(y.props.x)).toBeGreaterThanOrEqual(0);
    expect(Number(y.props.x)).toBeLessThan(34 - 5 - TICK_FONT);
    // Under the x ticks, inside the drawing.
    expect(Number(x.props.y) - TITLE_FONT * 0.75).toBeGreaterThan(BOTTOM + X_TICK_BASELINE + 3);
    expect(Number(x.props.y) + TITLE_FONT * 0.25).toBeLessThanOrEqual(HEIGHT);
    // Centred under the plot.
    expect(Number(x.props.x)).toBeCloseTo((34 + 288) / 2);
  });

  // The review of 1.2.0: a dot at 0% happened was drawn over the "80%" under
  // it. The full-size dot (radius 10, a 1.5 outline) at either edge: its
  // bottom clears the x ticks' tops at 0%, its top stays inside the drawing
  // and under the y axis's title at 100%. The dots keep their places.
  it('keeps a full-size dot at 0% or 100% off the labels and inside the drawing', () => {
    const view = render(
      <CalibrationChart
        buckets={[
          bucket({ low: 80, high: 100, stated_confidence_mean: 85, actual_rate: 0, total_resolved: 40 }),
          bucket({ low: 20, high: 40, stated_confidence_mean: 25, actual_rate: 1, total_resolved: 40 }),
        ]}
      />,
    );
    layout(view);
    const low = view.getByTestId('point-80', opts).props;
    const high = view.getByTestId('point-20', opts).props;
    const reach = (p: { r: unknown; strokeWidth: unknown }) => Number(p.r) + Number(p.strokeWidth) / 2;
    expect(reach(low)).toBeCloseTo(10.75);
    // Where they always were.
    expect(Number(low.cy)).toBeCloseTo(BOTTOM);
    expect(Number(high.cy)).toBeCloseTo(PAD_TOP);
    for (const t of [0, 20, 40, 60, 80, 100]) {
      const tick = view.getByTestId(`x-tick-${t}`, opts);
      expect(Number(tick.props.y)).toBe(BOTTOM + X_TICK_BASELINE);
      // The figures' tops, about three quarters of the size up.
      expect(Number(tick.props.y) - TICK_FONT * 0.75).toBeGreaterThanOrEqual(Number(low.cy) + reach(low) + 2);
    }
    const yTitle = view.getByTestId('axis-title-y', opts);
    expect(Number(high.cy) - reach(high)).toBeGreaterThan(Number(yTitle.props.y) + TITLE_FONT * 0.25);
    expect(Number(high.cy) - reach(high)).toBeGreaterThanOrEqual(0);
  });

  it('sets them in the ticks’ family, a point larger, in textSecondary', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    layout(view);
    for (const id of ['axis-title-y', 'axis-title-x']) {
      const title = view.getByTestId(id, opts);
      expect(brushHex(title.props.fill)).toEqual(token('textSecondary'));
      expect(title.props.font.fontFamily).toBe(svgFontFamily);
      expect(Number(title.props.font.fontSize)).toBe(TITLE_FONT);
      expect(TITLE_FONT).toBe(TICK_FONT + 1);
    }
  });

  it('draws them on the empty chart too', () => {
    const view = render(<CalibrationChart buckets={[]} />);
    layout(view);
    const at = (id: string) => svgText(view.getByTestId(id, opts) as unknown as SvgNode);
    expect(at('axis-title-y')).toBe('What happened');
    expect(at('axis-title-x')).toBe('What you said');
  });
});

// Owner's note #4: what a dot is, in view without opening the key.
describe('CalibrationChart glance line', () => {
  const GLANCE =
    'Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said.';

  it('says what a dot is under the chart once one is drawn, the range held whole', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    const line = view.getByTestId('chart-glance');
    expect(line).toHaveTextContent(holdRanges(GLANCE));
    expect(line.props.children).toBe(holdRanges(GLANCE));
    // Outside the chart's one image element, so a screen reader reaches it,
    // and above the key's toggle.
    expect(
      view.getByTestId('calibration-chart').findAll(
        (n: { props: { testID?: string } }) => n.props.testID === 'chart-glance',
      ),
    ).toHaveLength(0);
    const tree = JSON.stringify(view.toJSON(), dropFallback);
    const at = (id: string) => tree.indexOf(`"testID":"${id}"`);
    expect(at('chart-glance')).toBeGreaterThan(at('calibration-chart'));
    expect(at('chart-key-toggle')).toBeGreaterThan(at('chart-glance'));
  });

  it('stays out on the empty chart', () => {
    const view = render(<CalibrationChart buckets={[]} />);
    expect(view.queryByTestId('chart-glance')).toBeNull();
  });

  // D94: Insights puts it in the key, its first line; the Warm-up and trivia
  // keep it under the chart (the default).
  it('opens the key instead when asked, its first line, the words unchanged', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} glanceInKey />);
    expect(view.queryByTestId('chart-glance')).toBeNull();
    fireEvent.press(view.getByTestId('chart-key-toggle'));
    const line = view.getByTestId('chart-glance');
    expect(line.props.children).toBe(holdRanges(GLANCE));
    const tree = JSON.stringify(view.toJSON(), dropFallback);
    const at = (id: string) => tree.indexOf(`"testID":"${id}"`);
    expect(at('chart-glance')).toBeGreaterThan(at('chart-key-toggle'));
    expect(at('chart-caption')).toBeGreaterThan(at('chart-glance'));
    // Still outside the chart's one image element.
    expect(
      view.getByTestId('calibration-chart').findAll(
        (n: { props: { testID?: string } }) => n.props.testID === 'chart-glance',
      ),
    ).toHaveLength(0);
    fireEvent.press(view.getByTestId('chart-key-toggle'));
    expect(view.queryByTestId('chart-glance')).toBeNull();
    view.unmount();

    // In the key, it still waits for a dot.
    const empty = render(<CalibrationChart buckets={[]} glanceInKey />);
    fireEvent.press(empty.getByTestId('chart-key-toggle'));
    expect(empty.queryByTestId('chart-glance')).toBeNull();
  });
});

describe('CalibrationChart reveal', () => {
  it('still renders every dot and the line when animating in', () => {
    const view = render(
      <CalibrationChart
        animateIn
        buckets={[bucket({ low: 20 }), bucket({ low: 80, high: 100 })]}
      />,
    );
    layout(view);
    expect(view.getByTestId('calibration-curve-line')).toBeTruthy();
    expect(view.getByTestId('point-20')).toBeTruthy();
    expect(view.getByTestId('point-80')).toBeTruthy();
  });
});

describe('CalibrationChart reveal haptic', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const buckets = [bucket({ low: 20 }), bucket({ low: 60 }), bucket({ low: 80, high: 100 })];

  it('taps once as the last dot lands, not before', () => {
    const reveal = jest.spyOn(haptics, 'reveal').mockImplementation(() => {});
    const view = render(<CalibrationChart buckets={buckets} animateIn />);
    layout(view);

    // Line 400 ms, then dots 60 ms apart, each fading for 200 ms: 720 ms.
    jest.advanceTimersByTime(719);
    expect(reveal).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(reveal).toHaveBeenCalledTimes(1);
  });

  it('stays silent on an ordinary visit to Stats', () => {
    const reveal = jest.spyOn(haptics, 'reveal').mockImplementation(() => {});
    const view = render(<CalibrationChart buckets={buckets} />);
    layout(view);
    jest.advanceTimersByTime(2000);
    expect(reveal).not.toHaveBeenCalled();
  });
});

// Roadmap D4: the grey capsule behind each dot, from the engine's range.
describe('CalibrationChart chance capsules', () => {
  it('draws one per bucket, spanning the chance range, centred on the stated mean', () => {
    const b = bucket({ low: 60, stated_confidence_mean: 70, chance_low: 0.6, chance_high: 0.8 });
    const view = render(<CalibrationChart buckets={[b]} />);
    fireEvent(view.getByTestId('calibration-chart'), 'layout', {
      nativeEvent: { layout: { width: 346, height: 346 } },
    });
    const capsule = view.getByTestId('chance-60', { includeHiddenElements: true });
    const dot = view.getByTestId('point-60', { includeHiddenElements: true });
    const { x, y, width, height } = capsule.props;
    // Centred on the dot's x.
    expect(Number(x) + Number(width) / 2).toBeCloseTo(Number(dot.props.cx));
    // 20 points of rate on a 306px-tall plot (346 + 22 + 16 − 34 − 44).
    expect(Number(height)).toBeCloseTo(0.2 * 306);
    expect(Number(y)).toBeLessThan(Number(dot.props.cy));
    // Roadmap D47: an outline at 3:1 or better, the faint fill alone was ~1.2:1.
    // (Its colour is textTertiary; its contrast is checked in theme.test.)
    expect(capsule.props.stroke).toBeTruthy();
    expect(Number(capsule.props.strokeWidth)).toBeGreaterThanOrEqual(1);
  });

  // Blind playtest 2026-11-13c, finding 23: a bar at 60–80% ran through
  // "Overconfident". The labels paint after the bars, the dots after both.
  it('paint under the region labels, and the dots over everything', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    fireEvent(view.getByTestId('calibration-chart'), 'layout', {
      nativeEvent: { layout: { width: 346, height: 346 } },
    });
    const tree = JSON.stringify(view.toJSON(), dropFallback);
    const at = (id: string) => tree.indexOf(`"testID":"${id}"`);
    expect(at('chance-60')).toBeGreaterThan(-1);
    expect(at('region-label-over')).toBeGreaterThan(at('chance-60'));
    expect(at('region-label-under')).toBeGreaterThan(at('chance-60'));
    expect(at('point-60')).toBeGreaterThan(at('region-label-over'));
  });

  // Step 195: over the over tint, a grid line or a luck bar, overText read
  // 4.27:1 in light, under the 4.5:1 text needs. Each word sits on a canvas
  // halo, where overText is 4.62:1 (theme.test.ts).
  it('sets each zone word on a canvas halo, drawn just before it', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    layout(view);
    const opts = { includeHiddenElements: true };
    for (const [side, ink] of [
      ['over', 'overText'],
      ['under', 'underText'],
    ] as const) {
      const halo = view.getByTestId(`region-label-${side}-halo`, opts);
      const word = view.getByTestId(`region-label-${side}`, opts);
      expect(brushHex(halo.props.fill)).toEqual(token('canvas'));
      expect(brushHex(halo.props.stroke)).toEqual(token('canvas'));
      expect(Number(halo.props.strokeWidth)).toBeGreaterThanOrEqual(3);
      expect(brushHex(word.props.fill)).toEqual(token(ink));
      expect([halo.props.x, halo.props.y]).toEqual([word.props.x, word.props.y]);
    }
    const tree = JSON.stringify(view.toJSON(), dropFallback);
    const at = (id: string) => tree.indexOf(`"testID":"${id}"`);
    expect(at('region-label-over-halo')).toBeGreaterThan(at('chance-60'));
    expect(at('region-label-over')).toBeGreaterThan(at('region-label-over-halo'));
    expect(at('region-label-under')).toBeGreaterThan(at('region-label-under-halo'));
  });

  // Step 181 (blind playtest 2026-11-14, finding 11): "Overconfident" over
  // one late bus read as a verdict. The words wait for a range with 10, as
  // the dots' colours do (D58); the empty chart keeps them, as its frame.
  it('names the zones only once a range has 10 answers, or on the empty chart', () => {
    const thin = render(
      <CalibrationChart buckets={[bucket({ low: 80, high: 100, total_resolved: 2 })]} />,
    );
    layout(thin);
    expect(thin.queryByTestId('region-label-over')).toBeNull();
    expect(thin.queryByTestId('region-label-under')).toBeNull();
    thin.unmount();

    const solid = render(
      <CalibrationChart
        buckets={[bucket({ low: 60, total_resolved: 3 }), bucket({ low: 80, high: 100 })]}
      />,
    );
    layout(solid);
    expect(solid.getByTestId('region-label-over')).toBeTruthy();
    expect(solid.getByTestId('region-label-under')).toBeTruthy();
    solid.unmount();

    const empty = render(<CalibrationChart buckets={[]} />);
    layout(empty);
    expect(empty.getByTestId('region-label-over')).toBeTruthy();
  });

  // Roadmap step 68: the key names only what's drawn.
  it('are explained in the key only when there are some', () => {
    const empty = render(<CalibrationChart buckets={[]} />);
    fireEvent.press(empty.getByTestId('chart-key-toggle'));
    expect(empty.getByTestId('chart-caption')).not.toHaveTextContent(/Grey bars/);
    empty.unmount();
    const drawn = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    fireEvent.press(drawn.getByTestId('chart-key-toggle'));
    expect(drawn.getByTestId('chart-caption')).toHaveTextContent(/Grey bars: where a perfectly calibrated dot lands/);
    // Inside the bar is "can’t be told apart", not "as close as luck allows"
    // (blind playtest 2026-11-05, run 3). The curly apostrophe, as the rest of
    // the page (code review 2026-11-23, round 2).
    expect(drawn.getByTestId('chart-caption')).toHaveTextContent(/can’t be told apart from perfect calibration\. /);
    expect(drawn.getByTestId('chart-caption')).not.toHaveTextContent(/'/);
    // What the colours mean, once a dot has 10 (D62). "No more than 5": the
    // lean rule calls a gap of exactly 5 points calibrated (the review of 1.2.0).
    expect(drawn.getByTestId('chart-caption')).toHaveTextContent(
      /Orange, below the line: too sure\. Blue, above it: too cautious\. Green: no clear lean, within luck or no more than 5 points off\./,
    );
    expect(drawn.getByTestId('chart-caption')).not.toHaveTextContent(/under 5 points/);
  });

  // The review of 1.2.0: the key's boundary is the engine's. A range exactly
  // 5 points off, outside its luck range, is green, so "no more than 5" holds.
  it('draws a range exactly 5 points off as green, as its key says', () => {
    const atFive = classifyDirection(75, 0.7, 2000);
    expect(atFive).toBe('calibrated');
    expect(classifyDirection(76, 0.7, 2000)).toBe('overconfident');
  });
});

// 2026-10-09 dry run: "80%100%" ran together at 320pt.
describe('xTickLabel', () => {
  it('keeps the percent sign where the ticks have room, and drops it where they do not', () => {
    expect(xTickLabel(80, 58)).toBe('80%');
    expect(xTickLabel(80, 47)).toBe('80');
  });

  // Owner, 2026-11-23: the 85-word key is folded behind a toggle.
  it('folds the key behind "How to read this chart"', () => {
    const view = render(<CalibrationChart buckets={[bucket({ low: 60 })]} />);
    const toggle = view.getByTestId('chart-key-toggle');
    expect(view.queryByTestId('chart-caption')).toBeNull();
    expect(toggle.props.accessibilityRole).toBe('button');
    expect(toggle.props.accessibilityState).toEqual({ expanded: false });
    expect(view.getByText('How to read this chart')).toBeTruthy();
    // A fold like the app's others: its chevron, down closed and up open.
    const chev = (id: string) =>
      view
        .getByTestId(id)
        .findAll((n: { props: { name?: { ios?: string } } }) => !!n.props.name?.ios?.startsWith('chevron'))
        .map((n: { props: { name: { ios: string } } }) => n.props.name.ios);
    expect(chev('chart-key-toggle')).toContain('chevron.down');
    fireEvent.press(toggle);
    expect(chev('chart-key-toggle')).toContain('chevron.up');
    expect(view.getByTestId('chart-caption')).toHaveTextContent(/Dashed line: perfectly calibrated/);
    expect(view.getByTestId('chart-key-toggle').props.accessibilityState).toEqual({ expanded: true });
    // Named for what it hides (code review 2026-11-23: "Hide" alone).
    expect(view.getByText('Hide the key')).toBeTruthy();
    expect(view.queryByText('Hide')).toBeNull();
    fireEvent.press(view.getByTestId('chart-key-toggle'));
    expect(view.queryByTestId('chart-caption')).toBeNull();
  });
});

// Owner's notes #3 and #4: the axes say what across and up are, and a dot's
// size is said in the key now that the n labels are gone.
describe('CalibrationChart key wording', () => {
  const key = (buckets: BucketStat[]) => {
    const view = render(<CalibrationChart buckets={buckets} />);
    fireEvent.press(view.getByTestId('chart-key-toggle'));
    return view;
  };

  it('opens on the dashed line, without the across-and-up sentence', () => {
    for (const buckets of [[], [bucket({ low: 60 })]]) {
      const view = key(buckets);
      const caption = view.getByTestId('chart-caption');
      expect(caption).toHaveTextContent(/^Dashed line: perfectly calibrated\./);
      expect(caption).not.toHaveTextContent(/Across|Up: how often/);
      view.unmount();
    }
  });

  it('says bigger dots hold more answers straight after it, once a dot is drawn', () => {
    const drawn = key([bucket({ low: 60, total_resolved: 9 })]);
    expect(drawn.getByTestId('chart-caption')).toHaveTextContent(
      /^Dashed line: perfectly calibrated\. Bigger dots hold more answers\. Grey bars: /,
    );
    drawn.unmount();
    const empty = key([]);
    expect(empty.getByTestId('chart-caption')).toHaveTextContent(/^Dashed line: perfectly calibrated\.$/);
    expect(empty.getByTestId('chart-caption')).not.toHaveTextContent(/Bigger dots/);
  });
});
