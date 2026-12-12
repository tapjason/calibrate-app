// 1.3.0 C2: every text share ends on the App Store link with its own
// campaign, `ct` from `shareCampaign(surface, 'text')` over the closed
// SHARE_SURFACES list (audit rulings, "C2, counted links"). The share events
// fire as they always did; no new event or property.

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SHARE_SURFACES } from '@/analytics/events';
import { track } from '@/analytics/track';
import { __setShareDepsForTests, type ShareDeps } from '@/share/export';
import { appStoreLink, shareCampaign, type ShareForm } from '@/share/link';
import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import { useWarmupStore } from '@/store/warmupStore';
import type { CategoryStat, Prediction, UserStat, WarmupResult } from '@/types';

import { ShareCardPanel } from './ShareCardPanel';
import { warmupCardCopy, warmupShareText } from './warmupCardCopy';
import { __resetRevealedWeeksForTests, WrappedPanel } from './WrappedPanel';

jest.mock('@/analytics/track', () => ({ track: jest.fn(async () => {}) }));
jest.mock('@/components/ui/haptics', () => ({
  haptics: {
    commit: jest.fn(),
    detent: jest.fn(),
    resolve: jest.fn(),
    reveal: jest.fn(),
    unlock: jest.fn(),
  },
}));

const FORMS: readonly ShareForm[] = ['text', 'image'];

const USER_STAT: UserStat = {
  user_id: 'u1',
  calibration_rating: 88.4,
  total_predictions: 60,
  total_resolved: 55,
  current_streak: 3,
  rating_is_provisional: false,
};

const stat = (category: CategoryStat['category'], n: number, badge: CategoryStat['badge_level']): CategoryStat => ({
  user_id: 'u1',
  category,
  predictions_made: n,
  predictions_resolved: n,
  calibration_score: 80,
  score_is_provisional: n < 20,
  badge_level: badge,
});

const WARMUP: WarmupResult = {
  answered: 10,
  mean_confidence: 77,
  accuracy: 0.5,
  mini_score: 70,
  direction: 'overconfident',
  buckets: [],
};

let seq = 0;
/** Logged the day before and answered now, so it is scored and in the week. */
function answered(over: Partial<Prediction> = {}): Prediction {
  seq += 1;
  const now = new Date().toISOString();
  return {
    id: `p${seq}`,
    user_id: 'u1',
    title: `Prediction ${seq}`,
    category: 'work',
    confidence: 80,
    created_at: new Date(Date.now() - 86_400_000).toISOString(),
    due_date: now,
    status: 'resolved_yes',
    resolved_at: now,
    reflection: null,
    integrity_bonus: false,
    ...over,
  };
}

let sent: jest.Mock<Promise<void>, [string]>;

function deps(): ShareDeps {
  return {
    capture: jest.fn(async () => 'file:///tmp/card.png'),
    isAvailable: jest.fn(async () => true),
    share: jest.fn(async () => undefined),
    shareText: sent,
  };
}

/** The one text the share sheet was given. */
async function sentText(): Promise<string> {
  await waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
  return sent.mock.calls[0][0];
}

function lastLine(text: string): string {
  const lines = text.split('\n');
  return lines[lines.length - 1];
}

type Instance = ReturnType<typeof screen.getByTestId>;

/** Each line of text the recap card draws, as a reader sees it. */
function cardTexts(): string[] {
  const card = screen.getByTestId('wrapped-card');
  return card
    .findAll((n: Instance) => n.type === 'Text')
    .map((n: Instance) =>
      ([] as unknown[]).concat(n.props.children).join('').replace(/\u2060/g, ''),
    );
}

let warn: jest.SpyInstance;

beforeEach(() => {
  seq = 0;
  sent = jest.fn(async (_message: string) => undefined);
  jest.mocked(track).mockClear();
  __setShareDepsForTests(deps());
  __resetRevealedWeeksForTests();
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  useWarmupStore.setState({ result: null });
  useSettingsStore.setState({ cardFormat: 'post', cardHiddenCategories: [] });
  useStatsStore.setState({
    userStat: null,
    categoryStats: [],
    nextBadges: {},
    calibration: { rating: 0, buckets: [] },
    ratingRange: null,
  });
  usePredictionStore.setState({ pending: [], resolved: [] });
});

afterEach(() => {
  __setShareDepsForTests(null);
  warn.mockRestore();
  useSettingsStore.setState({ cardHiddenCategories: [] });
});

describe('the campaigns (audit ruling C2)', () => {
  it('names one per surface and form, from the closed list, within 30 characters', () => {
    const all = SHARE_SURFACES.flatMap((surface) => FORMS.map((form) => shareCampaign(surface, form)));
    expect(new Set(all).size).toBe(SHARE_SURFACES.length * FORMS.length);
    for (const surface of SHARE_SURFACES) {
      for (const form of FORMS) {
        const ct = shareCampaign(surface, form);
        expect(ct).toBe(`share-${surface}-${form}`);
        // App Store Connect's limit for a campaign token.
        expect(ct.length).toBeLessThanOrEqual(30);
        // Never a date, a count, an id or a category: letters and the two dashes.
        expect(ct).toMatch(/^share-[a-z]+-(text|image)$/);
      }
    }
  });
});

describe('every text share ends on its counted link', () => {
  it('the category card', async () => {
    useStatsStore.setState({
      userStat: USER_STAT,
      categoryStats: [stat('health', 30, 'sharp'), stat('finance', 25, 'tracker')],
    });
    render(<ShareCardPanel />);
    fireEvent.press(screen.getByTestId('share-text-button'));
    const text = await sentText();
    expect(lastLine(text)).toBe(appStoreLink(shareCampaign('card', 'text')));
    expect(new URL(lastLine(text)).searchParams.get('ct')).toBe('share-card-text');
    await waitFor(() => expect(track).toHaveBeenCalledWith('share_completed', { surface: 'card' }));
  });

  it('the Warm-up card, on Day 0', async () => {
    useWarmupStore.setState({ result: WARMUP });
    render(<ShareCardPanel />);
    expect(screen.getByTestId('warmup-card')).toBeTruthy();
    fireEvent.press(screen.getByTestId('share-text-button'));
    const text = await sentText();
    expect(text).toBe(
      [
        'My calibration warm-up · Fairly Sure',
        '5 of 10 right',
        'I was 77% sure. How sure are you?',
        '10 questions. Real predictions next.',
        'https://apps.apple.com/app/apple-store/id6831917395?pt=129758335&ct=share-warmup-text&mt=8',
      ].join('\n'),
    );
    expect(lastLine(text)).toBe(appStoreLink(shareCampaign('warmup', 'text')));
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('share_completed', { surface: 'warmup' }),
    );
  });

  it('the Warm-up card behind the category card says what it shows there', async () => {
    useStatsStore.setState({
      userStat: USER_STAT,
      categoryStats: [stat('health', 30, 'sharp')],
    });
    useWarmupStore.setState({ result: WARMUP });
    render(<ShareCardPanel />);
    fireEvent.press(screen.getByTestId('share-switch-card'));
    expect(screen.getByTestId('warmup-card')).toBeTruthy();
    fireEvent.press(screen.getByTestId('share-text-button'));
    const text = await sentText();
    expect(text).toBe(
      warmupShareText(warmupCardCopy(WARMUP, true)!, appStoreLink(shareCampaign('warmup', 'text'))),
    );
    expect(text).toContain('\n10 questions.\n');
    expect(text).not.toMatch(/Gold|health|rating/);
  });

  it.each([
    ['week', 'weekly', 'Your week in predictions · Fairly Sure'],
    ['year', 'yearly', 'Your year in predictions · Fairly Sure'],
  ] as const)('the %s recap', async (span, surface, first) => {
    usePredictionStore.setState({
      pending: [],
      resolved: [
        answered(),
        answered(),
        answered(),
        answered({ status: 'resolved_no' }),
        answered({ category: 'health', confidence: 90, status: 'resolved_no' }),
      ],
    });
    render(<WrappedPanel span={span} />);
    fireEvent.press(screen.getByTestId('wrapped-share-text-button'));
    const text = await sentText();
    const lines = text.split('\n');
    expect(lines[0]).toBe(first);
    expect(lastLine(text)).toBe(appStoreLink(shareCampaign(surface, 'text')));
    expect(new URL(lastLine(text)).searchParams.get('ct')).toBe(`share-${surface}-text`);
    await waitFor(() => expect(track).toHaveBeenCalledWith('share_completed', { surface }));

    // Only what the card draws: its title first, then its lines.
    const drawn = cardTexts();
    expect(lines[0]).toBe(`${drawn[0]} · Fairly Sure`);
    const chips = /^[^,;]+, \d+ scored(; [^,;]+, \d+ scored)*$/;
    for (const line of lines.slice(1, -1)) {
      if (chips.test(line)) {
        for (const chip of line.split('; ')) {
          const [name, count] = chip.split(', ');
          expect(drawn).toContain(name);
          expect(drawn).toContain(count);
        }
      } else {
        expect(drawn).toContain(line);
      }
    }
  });
});

describe('what a recap’s text leaves out', () => {
  it('a category left off the card (D42), and every prediction’s words', async () => {
    useStatsStore.setState({
      categoryStats: [stat('work', 2, 'guesser'), stat('finance', 1, 'guesser')],
      nextBadges: {
        work: { badge: 'tracker', needResolved: 20, needScore: null },
        finance: { badge: 'tracker', needResolved: 20, needScore: null },
      },
    });
    useSettingsStore.setState({ cardHiddenCategories: ['finance'] });
    usePredictionStore.setState({
      pending: [],
      resolved: [
        answered({ confidence: 70, title: 'Ship the beta' }),
        answered({ confidence: 60 }),
        answered({ category: 'finance', confidence: 95, status: 'resolved_no', title: 'Cancel subscriptions' }),
      ],
    });
    render(<WrappedPanel span="week" />);
    // Titles on the image don't reach the text.
    fireEvent.press(screen.getByTestId('wrapped-titles-toggle'));
    expect(screen.getByText(/Ship the beta/)).toBeTruthy();
    fireEvent.press(screen.getByTestId('wrapped-share-text-button'));
    const text = await sentText();
    expect(text).not.toMatch(/finance|Finance/);
    expect(text).toContain('1 category not shown (still counted)');
    expect(text).toContain('To reach Bronze or higher in work: 18 more scored answers');
    expect(text).not.toMatch(/Ship the beta|Cancel subscriptions|Prediction \d/);
  });

  it('sends nothing for a recap with nothing scored', () => {
    render(<WrappedPanel span="week" />);
    fireEvent.press(screen.getByTestId('wrapped-share-text-button'));
    expect(sent).not.toHaveBeenCalled();
  });
});

// Code review of 1.3.0: a double tap on "Share as text" asked for two share
// sheets; on iOS the second can't be presented and its promise may never
// settle. The buttons wait for the sheet as they wait for the image.
describe('a text share in flight', () => {
  /** A share sheet that stays up until the test closes it, or fails it. */
  function heldSheet(): () => { resolve: () => void; reject: (e: Error) => void } {
    let sheet: { resolve: () => void; reject: (e: Error) => void } | null = null;
    sent = jest.fn(
      (_message: string) =>
        new Promise<void>((resolve, reject) => {
          sheet = { resolve, reject };
        }),
    );
    __setShareDepsForTests(deps());
    return () => sheet!;
  }

  const PANELS = [
    [
      'the card',
      () => {
        useStatsStore.setState({ userStat: USER_STAT, categoryStats: [stat('health', 30, 'sharp')] });
        render(<ShareCardPanel />);
      },
      'share-text-button',
      'share-button',
    ],
    [
      'the recap',
      () => {
        usePredictionStore.setState({ pending: [], resolved: [answered(), answered({ status: 'resolved_no' })] });
        render(<WrappedPanel span="week" />);
      },
      'wrapped-share-text-button',
      'wrapped-share-button',
    ],
  ] as const;

  it.each(PANELS)(
    '%s: a second tap while the sheet is up asks for nothing; the buttons come back when it closes or fails',
    async (_name, mount, textButton, imageButton) => {
      const sheet = heldSheet();
      mount();
      fireEvent.press(screen.getByTestId(textButton));
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
      expect(screen.getByTestId(textButton)).toBeDisabled();
      expect(screen.getByTestId(imageButton)).toBeDisabled();
      // The image button keeps its own words: nothing is being prepared.
      expect(screen.getByTestId(imageButton)).not.toHaveTextContent('Preparing…');
      fireEvent.press(screen.getByTestId(textButton));
      expect(sent).toHaveBeenCalledTimes(1);

      // Closed: both back.
      await act(async () => sheet().resolve());
      await waitFor(() => expect(screen.getByTestId(textButton)).toBeEnabled());
      expect(screen.getByTestId(imageButton)).toBeEnabled();

      // Failed: back too.
      fireEvent.press(screen.getByTestId(textButton));
      await waitFor(() => expect(sent).toHaveBeenCalledTimes(2));
      expect(screen.getByTestId(textButton)).toBeDisabled();
      await act(async () => sheet().reject(new Error('dismissed')));
      await waitFor(() => expect(screen.getByTestId(textButton)).toBeEnabled());
      expect(screen.getByTestId(imageButton)).toBeEnabled();
    },
  );

  it.each(PANELS)('%s: two taps before the buttons redraw ask once', async (_name, mount, textButton) => {
    const sheet = heldSheet();
    mount();
    // In one act, so the second tap lands on a button not yet drawn disabled.
    act(() => {
      fireEvent.press(screen.getByTestId(textButton));
      fireEvent.press(screen.getByTestId(textButton));
    });
    await waitFor(() => expect(sent).toHaveBeenCalledTimes(1));
    await act(async () => sheet().resolve());
    await waitFor(() => expect(screen.getByTestId(textButton)).toBeEnabled());
    expect(sent).toHaveBeenCalledTimes(1);
  });
});

// D70: nothing leaves the phone but what the person sends, so an under-13
// phone shares text as it shares the image.
describe('under the under-13 rule', () => {
  afterEach(() => act(() => __resetAgeStoreForTests()));

  it('still offers each text share', async () => {
    useAgeStore.setState({ localOnly: true });
    useWarmupStore.setState({ result: WARMUP });
    render(<ShareCardPanel />);
    fireEvent.press(screen.getByTestId('share-text-button'));
    expect(lastLine(await sentText())).toBe(appStoreLink(shareCampaign('warmup', 'text')));
  });
});
