import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { type as typeScale } from '@/constants/theme';
import { useCategoryStore } from '@/store/categoryStore';
import { MIN_N_CATEGORY, type BadgeLevel, type Category, type CategoryStat, type UserStat } from '@/types';

import { homeIdentity, IdentityLine } from './IdentityLine';

// The text size, as iOS hands it to React Native: 1 at the default size.
const mockWindow = { width: 402, height: 874, scale: 3, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

afterEach(() => {
  mockWindow.fontScale = 1;
});

const USER: UserStat = {
  user_id: 'u1',
  calibration_rating: 88,
  total_predictions: 120,
  total_resolved: 110,
  current_streak: 3,
  rating_is_provisional: false,
};

function cat(category: Category, badge: BadgeLevel, resolved = 30, score = 80): CategoryStat {
  return {
    user_id: 'u1',
    category,
    predictions_made: resolved,
    predictions_resolved: resolved,
    calibration_score: score,
    score_is_provisional: resolved < MIN_N_CATEGORY,
    badge_level: badge,
  };
}

describe('homeIdentity (roadmap step 28)', () => {
  it('leads with the best category and keeps the weakest as the contrast', () => {
    expect(
      homeIdentity(USER, [cat('finance', 'tracker', 24, 62), cat('health', 'sharp', 60, 96)]),
    ).toEqual({ identity: 'Gold in health', contrast: 'Bronze in finance', badge: 'sharp' });
    // Roadmap D27: a Guesser (fewer than 20 answered) is never the contrast.
    expect(
      homeIdentity(USER, [cat('finance', 'guesser', 17, 62), cat('health', 'sharp', 60, 96)]),
    ).toEqual({ identity: 'Gold in health', contrast: null, badge: 'sharp' });
  });

  it('has no contrast with a single category', () => {
    expect(homeIdentity(USER, [cat('work', 'tracker', 22, 60)])).toEqual({
      identity: 'Bronze in work',
      contrast: null,
      badge: 'tracker',
    });
  });

  it('says nothing while every category is a Guesser, or with no stats', () => {
    expect(homeIdentity(USER, [cat('work', 'guesser', 8), cat('health', 'guesser', 5)])).toBeNull();
    expect(homeIdentity(null, [])).toBeNull();
  });
});

describe('IdentityLine', () => {
  // Playtest 2026-11-08b, finding 3: the line kept the old name until
  // something else re-rendered Today.
  it('follows a rename', () => {
    render(<IdentityLine userStat={USER} categoryStats={[cat('health', 'sharp', 60, 96)]} onPress={jest.fn()} />);
    expect(screen.getByText('Gold in health')).toBeTruthy();
    act(() => {
      useCategoryStore.setState({
        defs: [
          {
            id: 'health',
            user_id: 'u1',
            name: 'Running',
            icon: null,
            hidden: false,
            position: 0,
            created_at: '2026-11-01T00:00:00.000Z',
          },
        ],
      });
    });
    expect(screen.getByText('Gold in Running')).toBeTruthy();
    act(() => useCategoryStore.setState({ defs: [] }));
  });

  it('explains the badges when tapped, and reads as one sentence', () => {
    const onPress = jest.fn();
    render(
      <IdentityLine
        userStat={USER}
        categoryStats={[cat('finance', 'tracker', 24, 62), cat('health', 'sharp', 60, 96)]}
        onPress={onPress}
      />,
    );
    const line = screen.getByTestId('home-identity');
    expect(line.props.accessibilityLabel).toBe('Gold in health. Bronze in finance.');
    expect(line.props.accessibilityHint).toBe('Explains the badges');
    fireEvent.press(line);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders nothing for an all-Guesser user', () => {
    render(<IdentityLine userStat={USER} categoryStats={[cat('work', 'guesser')]} onPress={jest.fn()} />);
    expect(screen.queryByTestId('home-identity')).toBeNull();
  });
});

// Owner's note #43 (the simulator passes of 2026-11-22 and 11-25): at the
// largest text sizes a tier word such as "Platinum", and most category names,
// grew wider than the line at title size and broke inside the word. From the
// accessibility sizes the words go one a line, held to that many lines, so
// iOS shrinks the line evenly until the longest word fits. Web has no Dynamic
// Type, so it is checked here, as props.
describe('IdentityLine at the largest text sizes', () => {
  // RN's multipliers: XXXL, the largest standard size, then AX1 and AX5.
  const XXXL = 1.353;
  const AX1 = 1.786;
  const AX5 = 3.571;
  const PLATINUM = [cat('health', 'oracle', 120, 97)];
  const text = () => screen.getByTestId('home-identity-text');

  it('wraps as it always has up to the largest standard size', () => {
    for (const fontScale of [1, XXXL]) {
      mockWindow.fontScale = fontScale;
      const view = render(<IdentityLine userStat={USER} categoryStats={PLATINUM} onPress={jest.fn()} />);
      expect(text()).toHaveTextContent('Platinum in health');
      expect(text().props.numberOfLines).toBeUndefined();
      expect(text().props.adjustsFontSizeToFit).toBeUndefined();
      view.unmount();
    }
  });

  it.each([
    ['AX1', AX1],
    ['AX5', AX5],
  ])('sets each word on its own line at %s, shrunk evenly to keep the longest whole', (_size, fontScale) => {
    mockWindow.fontScale = fontScale;
    render(<IdentityLine userStat={USER} categoryStats={PLATINUM} onPress={jest.fn()} />);
    expect(text().props.children).toBe('Platinum\nin\nhealth');
    expect(text().props.numberOfLines).toBe(3);
    expect(text().props.adjustsFontSizeToFit).toBe(true);
    // No cap (DESIGN_SYSTEM §3 caps only the display numbers), and Title 1 as before.
    expect(text().props.maxFontSizeMultiplier).toBeUndefined();
    expect(StyleSheet.flatten(text().props.style)).toMatchObject({
      fontSize: typeScale.title1.fontSize,
      fontWeight: typeScale.title1.fontWeight,
      letterSpacing: -0.4,
    });
  });

  it('holds a line of several names to one line a word', () => {
    mockWindow.fontScale = AX5;
    render(
      <IdentityLine
        userStat={USER}
        categoryStats={[cat('health', 'forecaster', 30, 90), cat('finance', 'forecaster', 30, 88)]}
        onPress={jest.fn()}
      />,
    );
    const words = (text().props.children as string).split('\n');
    expect(words.join(' ')).toMatch(/^Silver in \w+ and \w+$/);
    expect(text().props.numberOfLines).toBe(words.length);
  });

  it('says the same to VoiceOver at any size, and leaves the contrast to wrap', () => {
    mockWindow.fontScale = AX5;
    render(
      <IdentityLine
        userStat={USER}
        categoryStats={[cat('finance', 'tracker', 24, 62), cat('health', 'oracle', 120, 97)]}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByTestId('home-identity').props.accessibilityLabel).toBe(
      'Platinum in health. Bronze in finance.',
    );
    expect(screen.getByText('Bronze in finance').props.numberOfLines).toBeUndefined();
  });

  // Such a name breaks between characters by design: shrunk to fit one line,
  // a long one would be tiny.
  it('leaves a name written without spaces to wrap as it always has', () => {
    mockWindow.fontScale = AX5;
    act(() => {
      useCategoryStore.setState({
        defs: [
          {
            id: 'health',
            user_id: 'u1',
            name: '健康と運動の記録',
            icon: null,
            hidden: false,
            position: 0,
            created_at: '2026-11-01T00:00:00.000Z',
          },
        ],
      });
    });
    render(<IdentityLine userStat={USER} categoryStats={PLATINUM} onPress={jest.fn()} />);
    expect(text()).toHaveTextContent('Platinum in 健康と運動の記録');
    expect(text().props.numberOfLines).toBeUndefined();
    act(() => useCategoryStore.setState({ defs: [] }));
  });
});
