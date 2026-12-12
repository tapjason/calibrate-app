// One share at a time per panel, image or text (code review of 1.3.0, round
// 2): on iOS a second share sheet is never presented and its promise never
// settles, so two shares started together left "Preparing…" up for good. Each
// panel keeps one guard, checked and set before anything else in both
// handlers and cleared however the sheet ends; and nothing is set on a panel
// that has gone while its sheet was up.

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { track } from '@/analytics/track';
import { __setShareDepsForTests, type ShareDeps } from '@/share/export';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useStatsStore } from '@/store/statsStore';
import { useWarmupStore } from '@/store/warmupStore';
import type { CategoryStat, Prediction, UserStat } from '@/types';

import { ShareCardPanel } from './ShareCardPanel';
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

const USER_STAT: UserStat = {
  user_id: 'u1',
  calibration_rating: 88.4,
  total_predictions: 60,
  total_resolved: 55,
  current_streak: 3,
  rating_is_provisional: false,
};

const HEALTH: CategoryStat = {
  user_id: 'u1',
  category: 'health',
  predictions_made: 30,
  predictions_resolved: 30,
  calibration_score: 80,
  score_is_provisional: false,
  badge_level: 'sharp',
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

/** A share sheet that stays up until the test closes it or fails it. */
interface Sheet {
  resolve: () => void;
  reject: (e: Error) => void;
}

let imageSheets: Sheet[];
let textSheets: Sheet[];
let d: {
  capture: jest.Mock;
  isAvailable: jest.Mock;
  share: jest.Mock;
  shareText: jest.Mock;
  release: jest.Mock;
};

function heldSheets(): ShareDeps {
  d = {
    capture: jest.fn(async () => 'file:///tmp/card.png'),
    isAvailable: jest.fn(async () => true),
    share: jest.fn(
      (_uri: string) => new Promise<void>((resolve, reject) => imageSheets.push({ resolve, reject })),
    ),
    shareText: jest.fn(
      (_text: string) => new Promise<void>((resolve, reject) => textSheets.push({ resolve, reject })),
    ),
    release: jest.fn(async () => {}),
  };
  return d;
}

const PANELS = [
  [
    'the card',
    () => {
      useStatsStore.setState({ userStat: USER_STAT, categoryStats: [HEALTH] });
      return render(<ShareCardPanel />);
    },
    'share-button',
    'share-text-button',
  ],
  [
    'the recap',
    () => {
      usePredictionStore.setState({
        pending: [],
        resolved: [answered(), answered({ status: 'resolved_no' })],
      });
      return render(<WrappedPanel span="week" />);
    },
    'wrapped-share-button',
    'wrapped-share-text-button',
  ],
] as const;

/**
 * Every state set made, by any component the test renders, once `gone()` has
 * been called. React 19 says nothing about a set on an unmounted component,
 * so the calls are watched at React's own `useState`: each setter is wrapped
 * once (kept the same between renders) and passes the value on.
 */
function watchLateSets() {
  const ReactModule = jest.requireActual<typeof import('react')>('react');
  const realUseState = ReactModule.useState;
  const wrapped = new WeakMap<object, (next: unknown) => void>();
  const late: unknown[] = [];
  let after = false;
  const spy = jest.spyOn(ReactModule, 'useState').mockImplementation(((initial: unknown) => {
    const [value, set] = realUseState(initial);
    let watched = wrapped.get(set);
    if (!watched) {
      watched = (next: unknown) => {
        if (after) late.push(next);
        set(next);
      };
      wrapped.set(set, watched);
    }
    return [value, watched];
  }) as never);
  return {
    gone: () => {
      after = true;
    },
    late: () => late,
    restore: () => spy.mockRestore(),
  };
}

let warn: jest.SpyInstance;

beforeEach(() => {
  seq = 0;
  imageSheets = [];
  textSheets = [];
  jest.mocked(track).mockClear();
  __setShareDepsForTests(heldSheets());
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
});

describe('one share at a time, image or text', () => {
  it.each(PANELS)(
    '%s: the image then the text in the same tick ask for one share',
    async (_name, mount, imageButton, textButton) => {
      mount();
      // In one act, so the second tap lands on a button not yet drawn disabled.
      act(() => {
        fireEvent.press(screen.getByTestId(imageButton));
        fireEvent.press(screen.getByTestId(textButton));
      });
      await waitFor(() => expect(d.share).toHaveBeenCalledTimes(1));
      expect(d.shareText).not.toHaveBeenCalled();
      expect(screen.getByTestId(imageButton)).toHaveTextContent('Preparing…');

      await act(async () => imageSheets[0]!.resolve());
      await waitFor(() => expect(screen.getByTestId(textButton)).toBeEnabled());
      expect(screen.getByTestId(imageButton)).not.toHaveTextContent('Preparing…');
      expect(d.share).toHaveBeenCalledTimes(1);
      expect(d.shareText).not.toHaveBeenCalled();
    },
  );

  it.each(PANELS)(
    '%s: the text then the image in the same tick ask for one share',
    async (_name, mount, imageButton, textButton) => {
      mount();
      act(() => {
        fireEvent.press(screen.getByTestId(textButton));
        fireEvent.press(screen.getByTestId(imageButton));
      });
      expect(d.shareText).toHaveBeenCalledTimes(1);
      // The image share never began: not even the check for a share sheet.
      expect(d.isAvailable).not.toHaveBeenCalled();
      expect(screen.getByTestId(imageButton)).not.toHaveTextContent('Preparing…');

      await act(async () => textSheets[0]!.resolve());
      await waitFor(() => expect(screen.getByTestId(imageButton)).toBeEnabled());
      expect(d.shareText).toHaveBeenCalledTimes(1);
      expect(d.capture).not.toHaveBeenCalled();
      expect(d.share).not.toHaveBeenCalled();
    },
  );

  it.each(PANELS)(
    '%s: the guard clears when a sheet closes and when it fails, image and text alike',
    async (_name, mount, imageButton, textButton) => {
      mount();
      const press = async (button: string) => {
        await waitFor(() => expect(screen.getByTestId(button)).toBeEnabled());
        fireEvent.press(screen.getByTestId(button));
      };

      // The image's sheet closes: the text share starts.
      await press(imageButton);
      await waitFor(() => expect(d.share).toHaveBeenCalledTimes(1));
      await act(async () => imageSheets[0]!.resolve());
      await press(textButton);
      await waitFor(() => expect(d.shareText).toHaveBeenCalledTimes(1));

      // The text's sheet fails: the image share starts.
      await act(async () => textSheets[0]!.reject(new Error('dismissed')));
      await press(imageButton);
      await waitFor(() => expect(d.share).toHaveBeenCalledTimes(2));

      // The image's sheet fails: the text share starts.
      await act(async () => imageSheets[1]!.reject(new Error('dismissed')));
      await press(textButton);
      await waitFor(() => expect(d.shareText).toHaveBeenCalledTimes(2));

      // The text's sheet closes: the image share starts.
      await act(async () => textSheets[1]!.resolve());
      await press(imageButton);
      await waitFor(() => expect(d.share).toHaveBeenCalledTimes(3));
      await act(async () => imageSheets[2]!.resolve());
      await waitFor(() => expect(screen.getByTestId(textButton)).toBeEnabled());
    },
  );
});

describe('a panel gone while its sheet is up', () => {
  let watch: ReturnType<typeof watchLateSets>;

  beforeEach(() => {
    watch = watchLateSets();
  });

  afterEach(() => {
    watch.restore();
  });

  // The watch itself: a set made after the unmount is seen.
  it('sees a set made after an unmount', () => {
    const { useState } = jest.requireActual<typeof import('react')>('react');
    let setLater: ((n: number) => void) | null = null;
    function Late() {
      const [, setN] = useState(0);
      setLater = setN;
      return null;
    }
    const view = render(<Late />);
    view.unmount();
    watch.gone();
    act(() => setLater!(1));
    expect(watch.late()).toEqual([1]);
  });

  it.each(PANELS)('%s: an image share that fails afterwards sets nothing', async (_name, mount, imageButton) => {
    const view = mount();
    fireEvent.press(screen.getByTestId(imageButton));
    await waitFor(() => expect(d.share).toHaveBeenCalledTimes(1));

    view.unmount();
    watch.gone();
    await act(async () => imageSheets[0]!.reject(new Error('dismissed')));
    // Its file is still deleted.
    await waitFor(() => expect(d.release).toHaveBeenCalledWith('file:///tmp/card.png'));
    expect(watch.late()).toEqual([]);
    expect(track).not.toHaveBeenCalledWith('share_completed', expect.anything());
  });

  it.each(PANELS)(
    '%s: a text share that goes through afterwards sets nothing, and still counts',
    async (_name, mount, _imageButton, textButton) => {
      const view = mount();
      fireEvent.press(screen.getByTestId(textButton));
      expect(d.shareText).toHaveBeenCalledTimes(1);

      view.unmount();
      watch.gone();
      await act(async () => textSheets[0]!.resolve());
      await waitFor(() =>
        expect(track).toHaveBeenCalledWith('share_completed', expect.objectContaining({ surface: expect.any(String) })),
      );
      expect(watch.late()).toEqual([]);
    },
  );
});
