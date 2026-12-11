import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert, Linking } from 'react-native';

import { __resetAgeStoreForTests, useAgeStore } from '@/store/ageStore';

import { HelpPage } from './HelpPage';
import { writeReviewUrl } from './writeReviewUrl';

// You, then Help (inventory rows 63–66, and 1.3.0 C3): How scoring works,
// Help and support, Rate Fairly Sure, Privacy policy, Terms of use, in that
// order.

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));
// The system rating prompt's module: the Rate row must never reach it.
jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn(async () => true),
  requestReview: jest.fn(async () => undefined),
}));

type Drawn = { type: unknown; props: Record<string, unknown> };

const REVIEW_URL = 'https://apps.apple.com/app/id6831917395?action=write-review';

// Spies restored one by one: restoreAllMocks would also wipe the module
// mocks' implementations above (Jest 29).
const spies: jest.SpyInstance[] = [];

afterEach(() => {
  act(() => __resetAgeStoreForTests());
  while (spies.length > 0) spies.pop()?.mockRestore();
});

describe('Help', () => {
  it('lists the five rows in the spec’s order, each a whole-row button with a chevron', () => {
    render(<HelpPage onOpenScoring={jest.fn()} />);
    const ids = [
      'settings-scoring',
      'settings-support-link',
      'settings-rate-app',
      'settings-privacy-link',
      'settings-terms-link',
    ];
    const drawn = screen.UNSAFE_root
      .findAll((n: Drawn) => typeof n.type === 'string' && ids.includes(n.props.testID as string))
      .map((n: Drawn) => n.props.testID as string);
    expect([...new Set(drawn)]).toEqual(ids);
    expect(ids.map((id) => screen.getByTestId(id).props.accessibilityLabel)).toEqual([
      'How scoring works',
      'Help and support',
      'Rate Fairly Sure',
      'Privacy policy',
      'Terms of use',
    ]);
    for (const id of ids) {
      expect(screen.getByTestId(id).props.accessibilityRole).toBe('button');
      // No hint on any of them, the Rate row included.
      expect(screen.getByTestId(id).props.accessibilityHint).toBeUndefined();
    }
  });

  it('opens How scoring works', () => {
    const onOpenScoring = jest.fn();
    render(<HelpPage onOpenScoring={onOpenScoring} />);
    fireEvent.press(screen.getByTestId('settings-scoring'));
    expect(onOpenScoring).toHaveBeenCalledTimes(1);
  });

  // Guideline 1.5: a way to reach the developer from inside the app.
  it('opens the support page', () => {
    const { openBrowserAsync } = jest.requireMock('expo-web-browser');
    render(<HelpPage onOpenScoring={jest.fn()} />);
    fireEvent.press(screen.getByTestId('settings-support-link'));
    expect(openBrowserAsync).toHaveBeenLastCalledWith('https://tapjason.github.io/calibrate-app/support/');
  });

  // Guideline 5.1.1(i): both legal links, and Privacy opens the hosted policy.
  it('links the hosted privacy policy and the terms', () => {
    const { openBrowserAsync } = jest.requireMock('expo-web-browser');
    render(<HelpPage onOpenScoring={jest.fn()} />);
    fireEvent.press(screen.getByTestId('settings-privacy-link'));
    expect(openBrowserAsync).toHaveBeenLastCalledWith('https://tapjason.github.io/calibrate-app/privacy/');
    fireEvent.press(screen.getByTestId('settings-terms-link'));
    expect(openBrowserAsync).toHaveBeenLastCalledWith(
      'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    );
  });
});

// 1.3.0 C3: a way to leave a rating from inside the app, by the policy
// audit's rules (design-1.3.0-audit-rulings-2026-12.md).
describe('Rate Fairly Sure', () => {
  it('shows on a 13+ phone with an App Store id, with no line under it', () => {
    render(<HelpPage onOpenScoring={jest.fn()} />);
    expect(screen.getByText('Rate Fairly Sure')).toBeTruthy();
    expect(screen.queryByTestId('settings-rate-app-sub')).toBeNull();
  });

  it('opens the store’s write-a-review page, never the system prompt', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    spies.push(openURL);
    const StoreReview = jest.requireMock('expo-store-review');
    const { openBrowserAsync } = jest.requireMock('expo-web-browser');
    openBrowserAsync.mockClear();
    render(<HelpPage onOpenScoring={jest.fn()} />);
    await act(async () => {
      fireEvent.press(screen.getByTestId('settings-rate-app'));
    });
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith(REVIEW_URL);
    // No campaign or provider token: nothing about a rating is counted.
    expect(openURL.mock.calls[0][0]).not.toMatch(/[?&](ct|pt|mt)=/);
    expect(StoreReview.requestReview).not.toHaveBeenCalled();
    expect(StoreReview.isAvailableAsync).not.toHaveBeenCalled();
    expect(openBrowserAsync).not.toHaveBeenCalled();
  });

  it('does nothing a person sees when the page won’t open', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no App Store'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    spies.push(openURL, alert);
    render(<HelpPage onOpenScoring={jest.fn()} />);
    await act(async () => {
      fireEvent.press(screen.getByTestId('settings-rate-app'));
    });
    expect(openURL).toHaveBeenCalledWith(REVIEW_URL);
    expect(alert).not.toHaveBeenCalled();
    expect(screen.getByTestId('settings-rate-app')).toBeTruthy();
  });

  // The under-13 rule (roadmap D70): the policy promises such a phone is
  // never asked for a rating.
  it('is not there on a local-only phone', () => {
    act(() => useAgeStore.setState({ localOnly: true }));
    render(<HelpPage onOpenScoring={jest.fn()} />);
    expect(screen.queryByTestId('settings-rate-app')).toBeNull();
    expect(screen.queryByText('Rate Fairly Sure')).toBeNull();
    // The rest of Help stays.
    for (const id of ['settings-scoring', 'settings-support-link', 'settings-privacy-link', 'settings-terms-link']) {
      expect(screen.getByTestId(id)).toBeTruthy();
    }
  });

  // The system prompt's own test (`uploadsMayStart()`): while this launch
  // waits for Apple's age answer, the rule may yet apply.
  it('waits for Apple’s age answer, then shows', () => {
    act(() => useAgeStore.setState({ settled: false }));
    render(<HelpPage onOpenScoring={jest.fn()} />);
    expect(screen.queryByTestId('settings-rate-app')).toBeNull();
    act(() => useAgeStore.setState({ settled: true }));
    expect(screen.getByTestId('settings-rate-app')).toBeTruthy();
  });
});

describe('writeReviewUrl', () => {
  it('is the product page with write-review, from the app’s id', () => {
    expect(writeReviewUrl()).toBe(REVIEW_URL);
    expect(writeReviewUrl('123')).toBe('https://apps.apple.com/app/id123?action=write-review');
  });

  it('is null with no App Store id', () => {
    expect(writeReviewUrl(null)).toBeNull();
    expect(writeReviewUrl('')).toBeNull();
  });
});
