import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { LAST_LINE_SLACK } from '@/components/ui/lastLineSlack';
import { scoreWarmup } from '@/engine/warmup';
import { useWarmupStore } from '@/store/warmupStore';
import type { WarmupAnswer, WarmupQuestion } from '@/types';

import { warmupVerdict } from './verdictCopy';
import { WarmupVerdictScreen } from './WarmupVerdict';

const QUESTIONS: readonly WarmupQuestion[] = [
  {
    id: 'q1',
    prompt: 'Which is longer?',
    options: ['A blue whale', 'A Boeing 737'],
    correctIndex: 1,
    fact: 'A 737 is about 40m.',
  },
  {
    id: 'q2',
    prompt: 'Which is deeper?',
    options: ['Atlantic', 'Pacific'],
    correctIndex: 1,
    fact: 'The Mariana Trench is in the Pacific.',
  },
];

/** Confident and wrong half the time — the overconfident case. */
const ANSWERS: WarmupAnswer[] = [
  { confidence: 90, correct: true },
  { confidence: 90, correct: false },
];

function seed(answers: WarmupAnswer[]): void {
  useWarmupStore.setState({
    questions: QUESTIONS,
    index: answers.length,
    answers,
    result: scoreWarmup(answers),
    completedAt: '2026-08-29T12:00:00.000Z',
    hydrated: true,
  });
}

describe('WarmupVerdictScreen', () => {
  // The score rolls up on requestAnimationFrame; fake timers keep that inside
  // the test instead of updating after it has finished.
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  // Roadmap D19 (2026-10-09): ten answers can't carry a 0–100 number.
  it('shows no warm-up score', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.queryByTestId('warmup-score')).toBeNull();
    expect(screen.queryByText(/out of 100/)).toBeNull();
  });

  // Step 173 (blind playtest 2026-11-12f, finding 2): the expected-and-got
  // line straight under the verdict, before the buttons, where a screen reader
  // reaches it first too.
  it('says what it expected and got before the buttons', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    const ids = screen
      .UNSAFE_root.findAll((n: { props: { testID?: unknown } }) => typeof n.props.testID === 'string')
      .map((n: { props: { testID?: unknown } }) => n.props.testID as string);
    const expected = ids.indexOf('warmup-expected');
    expect(expected).toBeGreaterThan(-1);
    expect(expected).toBeLessThan(ids.indexOf('warmup-continue'));
    expect(screen.getByTestId('warmup-expected')).toHaveTextContent(
      'You expected about 2 and got 1. Too close to call on 2 questions.',
    );
  });

  // Release-gate playtest 2026-11-20: VoiceOver can jump by headings (DESIGN_SYSTEM §8).
  it('marks the verdict title and the answer key title as headings', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.getByRole('header', { name: 'On these 2, no clear lean' })).toBeTruthy();
    expect(screen.getByRole('header', { name: 'The answers' })).toBeTruthy();
  });

  // Roadmap D36: the line that answers 'so was I good?' is on the result.
  it('says it is not about being right', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.getByTestId('warmup-not-right')).toHaveTextContent(
      'It isn’t about being right. If you say 60%, about 4 in 10 should miss.',
    );
  });

  it('headlines the counts, the read of these answers and the chart', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);

    // Two answers are far too few for a lean.
    expect(screen.getByText('On these 2, no clear lean')).toBeTruthy();
    expect(
      screen.getByText('You said 90% on average. 1\u00A0of\u00A02\u00A0were\u00A0right.'),
    ).toBeTruthy();
    expect(screen.getByTestId('calibration-chart')).toBeTruthy();
  });

  // The chart keeps its own caption (the grey-dot rule) and no longer adds
  // "The read above takes all ten together…" (voice pass, 2026-11-23).
  it("keeps the chart's own caption, without the cut note", () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.queryByTestId('chart-caption')).toBeNull();
    fireEvent.press(screen.getByTestId('chart-key-toggle'));
    expect(screen.getByTestId('chart-caption')).toHaveTextContent(
      /A grey dot has fewer than 10 answers, too few to read yet\./,
    );
    expect(screen.getByTestId('chart-caption')).not.toHaveTextContent(/The read above/);
  });

  // D94 moved Insights' "Each dot is one range…" into its key; the Warm-up's
  // stays under the chart, in view without a tap.
  it('says what a dot is under the chart, without a tap', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.getByTestId('chart-glance')).toHaveTextContent(
      /^Each dot is one range, like 60.*80%\. On the dashed line, things happened as often as you said\.$/,
    );
    expect(screen.queryByTestId('chart-caption')).toBeNull();
  });

  // Roadmap D18 (3), in the voice pass's words (2026-11-23); the study's
  // figures moved to How scoring works.
  it('bridges to the person\'s own plans', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.getByTestId('warmup-bridge')).toHaveTextContent(
      'That was the warm-up. The real thing is your own plans, where people are most overconfident. Start with one about tomorrow.',
    );
    expect(screen.getByTestId('warmup-bridge')).not.toHaveTextContent(/34 days/);
    expect(screen.getByTestId('warmup-continue')).toHaveTextContent('Make a real prediction');
  });

  // Cut outright in the voice pass (2026-11-23): Today says the 20, and the
  // one-number note went with the text load.
  it('drops the warm-up disclaimer and the one-number note', () => {
    const tapThrough: WarmupAnswer[] = Array.from({ length: 10 }, (_, i) => ({
      confidence: 75,
      correct: i < 5,
    }));
    seed(tapThrough);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.queryByText(/not your calibration rating/)).toBeNull();
    expect(screen.queryByText(/of your own predictions/)).toBeNull();
    expect(screen.queryByText(/One number for every question/)).toBeNull();
    expect(screen.queryByTestId('warmup-same-number')).toBeNull();
    // The headline still says the shared number.
    expect(screen.getByText(/^You said 75% on all 10\./)).toBeTruthy();
  });

  it('shows the answer key with the fact behind each question', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);

    expect(screen.getByTestId('warmup-key-q1')).toBeTruthy();
    expect(screen.getByText('A 737 is about 40m.')).toBeTruthy();
    expect(screen.getByText('The Mariana Trench is in the Pacific.')).toBeTruthy();
  });

  // Roadmap step 71: "✗ Which is longer? A Boeing 737" read as though the
  // 737 had been the wrong pick. The right answer and the pick are words now.
  it('says the right answer and, for a miss, what was picked', () => {
    seed(ANSWERS);
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);

    expect(screen.getByTestId('warmup-key-q1-answer')).toHaveTextContent('A Boeing 737. You got it');
    expect(screen.getByTestId('warmup-key-q2-answer')).toHaveTextContent(
      'Pacific. You picked \u201CAtlantic\u201D',
    );
    expect(screen.getByTestId('warmup-key-q2').props.accessibilityLabel).toBe(
      'Which is deeper? Pacific. You picked \u201CAtlantic\u201D, 90% sure. The Mariana Trench is in the Pacific.',
    );
    expect(screen.queryByText('✗')).toBeNull();
  });

  it('hands control back on continue', () => {
    seed(ANSWERS);
    const onContinue = jest.fn();
    render(<WarmupVerdictScreen onContinue={onContinue} />);

    fireEvent.press(screen.getByTestId('warmup-continue'));
    expect(onContinue).toHaveBeenCalled();
  });

  // Blind playtest 2026-11-12e, finding 14: after the ten answers, the way on
  // was a long scroll back up. The same button ends the result too.
  it('offers the way on again after the answer key', () => {
    seed(ANSWERS);
    const onContinue = jest.fn();
    render(<WarmupVerdictScreen onContinue={onContinue} />);

    expect(screen.getAllByText('Make a real prediction')).toHaveLength(2);
    const end = screen.getByTestId('warmup-continue-end');
    expect(end).toHaveTextContent('Make a real prediction');
    // It comes after the last row of the key, and the first one stays on top.
    const ids: string[] = [];
    const walk = (node: ReturnType<typeof screen.getByTestId> | string) => {
      if (typeof node === 'string') return;
      if (typeof node.props.testID === 'string') ids.push(node.props.testID);
      node.children.forEach(walk);
    };
    walk(screen.root);
    expect(ids).toEqual(
      expect.arrayContaining(['warmup-continue', 'warmup-key-q2', 'warmup-continue-end']),
    );
    expect(ids.indexOf('warmup-continue')).toBeLessThan(ids.indexOf('warmup-key-q1'));
    expect(ids.indexOf('warmup-key-q2')).toBeLessThan(ids.indexOf('warmup-continue-end'));
    fireEvent.press(end);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  // The Warmup produces the first shareable card (CLAUDE.md, Warmup module).
  it('offers to share the result when a share route is given', () => {
    seed(ANSWERS);
    const onShare = jest.fn();
    render(<WarmupVerdictScreen onContinue={jest.fn()} onShare={onShare} />);

    fireEvent.press(screen.getByTestId('warmup-share'));
    expect(onShare).toHaveBeenCalled();
  });

  it('renders nothing when the quiz has not been scored', () => {
    useWarmupStore.setState({
      questions: QUESTIONS,
      index: 0,
      answers: [],
      result: null,
      completedAt: null,
      hydrated: true,
    });
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    expect(screen.queryByTestId('warmup-verdict')).toBeNull();
  });
});

// Code review of step 181: the Warm-up's ten answers never fill a range, so
// the chart's own rule would never name the zones; its verdict decides.
describe('WarmupVerdictScreen: the chart names its zones by the verdict', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const ten = (confidence: number, right: number): WarmupAnswer[] =>
    Array.from({ length: 10 }, (_, i) => ({ confidence, correct: i < right }));
  const layout = () =>
    fireEvent(screen.getByTestId('calibration-chart'), 'layout', {
      nativeEvent: { layout: { width: 300, height: 300, x: 0, y: 0 } },
    });

  it('names them under a verdict that names a lean', () => {
    seed(ten(95, 3));
    expect(useWarmupStore.getState().result?.direction).toBe('overconfident');
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    layout();
    expect(screen.getByTestId('region-label-over')).toBeTruthy();
    expect(screen.getByTestId('region-label-under')).toBeTruthy();
  });

  it('leaves them off under "no clear lean"', () => {
    seed(ten(70, 7));
    expect(useWarmupStore.getState().result?.direction).toBe('calibrated');
    render(<WarmupVerdictScreen onContinue={jest.fn()} />);
    layout();
    expect(screen.queryByTestId('region-label-over')).toBeNull();
    expect(screen.queryByTestId('region-label-under')).toBeNull();
  });
});

// 1.3.0, on a simulator: far down a long page iOS drew three of a paragraph's
// four lines, its frame a hair under them (lastLineSlack.ts). With the chart
// and the answer key this page runs long. Every block of text on it carries
// the slack; a run inside another text (the pick in an answer line) is laid
// out by that text and carries none. No card is drawn here: the Day-0 card is
// the Share sheet's, captured as an image, and is left as it was. Jest draws
// nothing: that the last lines show is seen on a device.
describe('WarmupVerdictScreen, last lines', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  type Instance = ReturnType<typeof screen.getByTestId>;
  const insideText = (node: Instance) => {
    for (let up = node.parent; up; up = up.parent) if (up.type === 'Text') return true;
    return false;
  };

  it('gives every text the last-line slack, each line whole', () => {
    // One right and one missed, so the key has both kinds of row.
    const answers: WarmupAnswer[] = [
      { confidence: 95, correct: true },
      { confidence: 95, correct: false },
    ];
    seed(answers);
    render(<WarmupVerdictScreen onContinue={jest.fn()} onShare={jest.fn()} />);
    fireEvent(screen.getByTestId('calibration-chart'), 'layout', {
      nativeEvent: { layout: { width: 300, height: 300, x: 0, y: 0 } },
    });
    // The chart's key open, so its caption is drawn.
    fireEvent.press(screen.getByTestId('chart-key-toggle'));

    // The icon stand-ins (jest/vectorIconMock.js) are unstyled Texts.
    const styled = screen.root.findAll((n: Instance) => n.type === 'Text' && n.props.style != null);
    const blocks = styled.filter((t: Instance) => !insideText(t));
    const runs = styled.filter(insideText);
    expect(blocks.length).toBeGreaterThan(15);
    for (const id of [
      'warmup-expected',
      'warmup-bridge',
      'warmup-not-right',
      'chart-glance',
      'chart-caption',
      'warmup-key-q1-answer',
      'warmup-key-q2-answer',
    ]) {
      expect(blocks).toContain(screen.getByTestId(id));
    }
    const without = blocks
      .filter((t: Instance) => StyleSheet.flatten(t.props.style).paddingBottom !== LAST_LINE_SLACK)
      .map((t: Instance) => t.props.testID ?? t.props.children);
    expect(without).toEqual([]);
    // The runs: each row's pick, inside its answer line.
    expect(runs.map((t: Instance) => t.props.children)).toEqual([
      'You got it',
      'You picked “Atlantic”',
    ]);
    for (const run of runs) {
      expect(StyleSheet.flatten(run.props.style).paddingBottom).toBeUndefined();
    }

    // Whole, word for word: the verdict, its read and advice, the lines under
    // it, and each question and its fact.
    const verdict = warmupVerdict(useWarmupStore.getState().result, answers)!;
    const words = blocks.map((t: Instance) => t.props.children);
    expect(words).toEqual(
      expect.arrayContaining([
        'Your warm-up',
        verdict.title,
        verdict.detail,
        verdict.advice,
        'The answers',
        ...QUESTIONS.flatMap((q) => [q.prompt, q.fact]),
      ]),
    );
    // Each row's stated percent.
    for (const percent of screen.getAllByText('95%')) expect(blocks).toContain(percent);
    expect(screen.getAllByText('95%')).toHaveLength(2);
    expect(screen.getByTestId('warmup-bridge')).toHaveTextContent(
      'That was the warm-up. The real thing is your own plans, where people are most overconfident. Start with one about tomorrow.',
    );
    expect(screen.getByTestId('warmup-not-right').props.children).toBe(
      'It isn’t about being right. If you say 60%, about 4 in 10 should miss.',
    );
    // The buttons' labels are among them.
    for (const id of ['warmup-continue', 'warmup-share', 'warmup-continue-end']) {
      const label = screen.getByTestId(id).findAll((n: Instance) => n.type === 'Text')[0];
      expect(blocks).toContain(label);
    }
  });
});
