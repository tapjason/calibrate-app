import { fireEvent, render, screen } from '@testing-library/react-native';

import { UnlockProgress } from './UnlockProgress';

const SO_FAR = 'So far: 6 scored, 4 happened. You expected about 5. Early days.';

// 1.3.0 B1: on Today the slot above the bar holds what has landed. As a row
// it can't sit inside the `accessible` progress bar, which would swallow it
// on iOS (the web build wouldn't show that): the block becomes three stops.
describe('UnlockProgress with Today’s own line', () => {
  it('is three stops in drawn order: the header, the line as a button, the progress bar', () => {
    const onPress = jest.fn();
    render(
      <UnlockProgress
        resolved={6}
        pending={2}
        total={20}
        nextDue="A first look comes at 10."
        own={{ text: SO_FAR, onPress, hint: 'Shows your chart and categories so far' }}
        testID="progress"
      />,
    );
    const block = screen.getByTestId('progress');
    expect(block.props.accessible).toBeFalsy();
    expect(block.props.accessibilityRole).toBeUndefined();
    expect(screen.getByTestId('progress-title').props.accessibilityRole).toBe('header');
    const row = screen.getByTestId('progress-own');
    expect(row).toHaveTextContent(SO_FAR);
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityLabel).toBe(SO_FAR);
    expect(row.props.accessibilityHint).toBe('Shows your chart and categories so far');
    const bar = screen.getByTestId('progress-progress');
    expect(bar.props.accessible).toBe(true);
    expect(bar.props.accessibilityRole).toBe('progressbar');
    expect(bar.props.accessibilityLabel).toBe(
      '14 more scored answers unlock your rating, 2 on the way. A first look comes at 10.',
    );
    expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 20, now: 6 });
    // Neither the button nor the header is inside the progress bar.
    expect(bar.findAll((n: { props: { testID?: string } }) => n.props.testID === 'progress-own')).toHaveLength(0);
    expect(screen.getByTestId('progress-line')).toHaveTextContent(
      '14 more scored answers unlock your rating. A first look comes at 10.',
    );
    // In reading order: header, line, bar.
    const stops = ['progress-title', 'progress-own', 'progress-progress'];
    const drawn = block
      .findAll(
        (n: { type: unknown; props: { testID?: string } }) =>
          typeof n.type === 'string' && stops.includes(n.props.testID ?? ''),
      )
      .map((n: { props: { testID?: string } }) => n.props.testID);
    expect(drawn).toEqual(stops);
    fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('wraps the line by word rather than cutting it off', () => {
    render(
      <UnlockProgress
        resolved={6}
        pending={0}
        total={20}
        own={{ text: SO_FAR, onPress: () => {} }}
        testID="progress"
      />,
    );
    expect(screen.getByTestId('progress-own-text').props.numberOfLines).toBeUndefined();
    expect(screen.getByTestId('progress-own-text').props.adjustsFontSizeToFit).toBeUndefined();
  });

  it('with nothing to open, keeps the line inside the one stop, spoken after "Calibrating"', () => {
    render(
      <UnlockProgress
        resolved={6}
        pending={0}
        total={20}
        nextDue="A first look comes at 10."
        own={{ text: SO_FAR, onPress: null }}
        testID="progress"
      />,
    );
    expect(screen.queryByTestId('progress-own')).toBeNull();
    expect(screen.getByTestId('progress-own-text')).toHaveTextContent(SO_FAR);
    const block = screen.getByTestId('progress');
    expect(block.props.accessibilityRole).toBe('progressbar');
    expect(block.props.accessibilityLabel).toBe(
      `Calibrating. ${SO_FAR} 14 more scored answers unlock your rating. A first look comes at 10.`,
    );
  });

  it('without one, on Insights and You, stays one stop as before', () => {
    render(<UnlockProgress resolved={6} pending={0} total={20} testID="progress" />);
    expect(screen.getByTestId('progress').props.accessible).toBe(true);
    expect(screen.queryByTestId('progress-own')).toBeNull();
    expect(screen.queryByTestId('progress-own-text')).toBeNull();
    expect(screen.getByTestId('progress-title').props.accessibilityRole).toBeUndefined();
  });
});

describe('UnlockProgress', () => {
  // Roadmap D30: before the first answer, the nearest thing comes first. D76
  // (the voice pass, 2026-11-23): one line where there were three.
  it('leads with when the first answer comes, in one line, and says it to a screen reader', () => {
    render(
      <UnlockProgress
        resolved={0}
        pending={1}
        total={20}
        lead="Your first answer lands tomorrow evening."
        testID="progress"
      />,
    );
    // "Scored" (record audit 2026-11-23): a same-day answer isn't one.
    expect(screen.getByTestId('progress-lead')).toHaveTextContent(
      'Your first answer lands tomorrow evening. 20 scored answers unlock your rating.',
    );
    expect(screen.queryByTestId('progress-line')).toBeNull();
    expect(screen.queryByText(/of 20 scored|on its way|on the way/)).toBeNull();
    // The dashed segment is named aloud only (code review 2026-11-23).
    expect(screen.getByTestId('progress').props.accessibilityLabel).toBe(
      'Calibrating. Your first answer lands tomorrow evening. 20 scored answers unlock your rating, 1 on the way.',
    );
  });

  it('says "scored" in every variant of the first-answer lead', () => {
    for (const lead of [
      'Your first answer lands Friday evening.',
      'Your first answer lands on Fri, Dec 4.',
      'Your first answer is ready.',
    ]) {
      const view = render(
        <UnlockProgress resolved={0} pending={1} total={20} lead={lead} testID="progress" />,
      );
      expect(screen.getByTestId('progress-lead')).toHaveTextContent(
        `${lead} 20 scored answers unlock your rating.`,
      );
      view.unmount();
    }
  });

  // Roadmap D53 (blind playtest 2026-11-09b, finding 2).
  it('says when it could unlock at the recent pace, on screen and aloud', () => {
    const line = 'At your recent pace, about 3 weeks (around Nov 30).';
    render(<UnlockProgress resolved={7} pending={2} total={20} estimate={line} testID="progress" />);
    expect(screen.getByTestId('progress-estimate')).toHaveTextContent(line);
    expect(screen.getByTestId('progress').props.accessibilityLabel).toMatch(/about 3 weeks/);
  });

  it('once answers have come in, says how many scored answers are to go, with when the next comes due', () => {
    render(
      <UnlockProgress
        resolved={4}
        pending={2}
        total={20}
        nextDue="The next one comes due Thu, Nov 26."
        testID="progress"
      />,
    );
    expect(screen.queryByTestId('progress-lead')).toBeNull();
    expect(screen.getByTestId('progress-line')).toHaveTextContent(
      '16 more scored answers unlock your rating. The next one comes due Thu, Nov 26.',
    );
    expect(screen.queryByText(/on the way|on its way/)).toBeNull();
    expect(screen.getByTestId('progress').props.accessibilityLabel).toBe(
      'Calibrating. 16 more scored answers unlock your rating, 2 on the way. The next one comes due Thu, Nov 26.',
    );
    expect(screen.getByTestId('progress').props.accessibilityValue).toEqual({ min: 0, max: 20, now: 4 });
  });

  it('counts the last one in the singular, and says nothing on the way when none is', () => {
    render(<UnlockProgress resolved={19} pending={0} total={20} testID="progress" />);
    expect(screen.getByTestId('progress-line')).toHaveTextContent(
      '1 more scored answer unlocks your rating.',
    );
    expect(screen.getByTestId('progress').props.accessibilityLabel).toBe(
      'Calibrating. 1 more scored answer unlocks your rating.',
    );
  });

  it('speaks only as many on the way as the bar draws', () => {
    // 18 scored and 5 open: the bar has room for 2 dashed segments.
    render(<UnlockProgress resolved={18} pending={5} total={20} testID="progress" />);
    expect(screen.getByTestId('progress').props.accessibilityLabel).toBe(
      'Calibrating. 2 more scored answers unlock your rating, 2 on the way.',
    );
  });
});

// Owner's note #43 (the simulator passes of 2026-11-22 and 11-25): at the
// largest text size "Calibrating" was wider than Today's line and broke inside
// the word, "Calibratin / g". It keeps to one line, which iOS shrinks only
// when it would overflow; at the default size it fits with room to spare, so
// nothing there changes. The line under it still wraps between words.
describe('UnlockProgress at the largest text size', () => {
  it('keeps "Calibrating" whole on one line, shrunk to fit, and lets the lead wrap by word', () => {
    render(
      <UnlockProgress
        resolved={0}
        pending={1}
        total={20}
        lead="Your first answer lands tomorrow evening."
        testID="progress"
      />,
    );
    const title = screen.getByTestId('progress-title');
    expect(title).toHaveTextContent('Calibrating');
    expect(title.props.numberOfLines).toBe(1);
    expect(title.props.adjustsFontSizeToFit).toBe(true);
    // No cap: it keeps its place above the lead, which scales freely.
    expect(title.props.maxFontSizeMultiplier).toBeUndefined();
    expect(screen.getByTestId('progress-lead').props.numberOfLines).toBeUndefined();
  });
});
