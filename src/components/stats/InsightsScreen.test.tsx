// The Insights screen (app/(tabs)/insights.tsx). It lives here because a test
// file under app/ would be a route to Expo Router. What it checks is the
// screen's own part: the one Share button above the Plus card (owner's notes
// #9 and #10) and the Plus card waiting for an unlocked rating (owner's note
// #2). CalibrationView and the Plus panels stand in as markers.
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useEntitlementStore } from '@/store/entitlementStore';
import { useStatsStore } from '@/store/statsStore';
import type { UserStat } from '@/types';

import InsightsScreen from '../../../app/(tabs)/insights';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-navigation/native', () => ({ useScrollToTop: jest.fn() }));
jest.mock('@/components/stats/CalibrationView', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { CalibrationView: () => <Text testID="calibration-view">record</Text> };
});
jest.mock('@/components/stats/PlusTeaser', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { PlusTeaser: () => <Text testID="plus-teaser">plus</Text> };
});
jest.mock('@/components/stats/CoachPanel', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { CoachPanel: () => <Text testID="coach-panel">coach</Text> };
});
jest.mock('@/components/stats/TrendsPanel', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return { TrendsPanel: () => <Text testID="trends-panel">trends</Text> };
});

const stat = (overrides: Partial<UserStat> = {}): UserStat => ({
  user_id: 'u1',
  calibration_rating: 86,
  total_predictions: 40,
  total_resolved: 40,
  current_streak: 0,
  rating_is_provisional: false,
  ...overrides,
});
const calibrating = stat({ total_resolved: 8, rating_is_provisional: true });

function show(userStat: UserStat | null, isPlus = false) {
  useStatsStore.setState({ userStat });
  useEntitlementStore.setState({ isPlus });
  return render(<InsightsScreen />);
}

/** Where each watched testID first appears in the rendered tree. */
function order(ids: string[]): number[] {
  const tree = JSON.stringify(screen.toJSON());
  return ids.map((id) => tree.indexOf(`"testID":"${id}"`));
}

afterEach(() => {
  mockPush.mockClear();
  useStatsStore.setState({ userStat: null });
  useEntitlementStore.setState({ isPlus: false });
});

describe('Insights: one Share button (owner’s notes #9, #10)', () => {
  it('shows one filled Share button that opens the Share sheet, and no week button', () => {
    show(stat());
    const share = screen.getByTestId('stats-share');
    expect(share).toHaveTextContent('Share');
    expect(screen.queryByTestId('stats-week')).toBeNull();
    expect(screen.queryByText('See your week')).toBeNull();
    expect(screen.queryByText('Share my card')).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Share/ })).toHaveLength(1);
    fireEvent.press(share);
    expect(mockPush).toHaveBeenCalledWith('/share');
  });

  it('sits straight after the record and above the Plus card', () => {
    show(stat());
    const [record, share, plus, coach] = order([
      'calibration-view',
      'stats-share',
      'plus-teaser',
      'coach-panel',
    ]);
    expect(record).toBeGreaterThan(-1);
    expect(share).toBeGreaterThan(record);
    expect(plus).toBeGreaterThan(share);
    expect(coach).toBeGreaterThan(plus);
  });

  it('shows in every state, calibrating and before stats are read included', () => {
    for (const userStat of [calibrating, null]) {
      const view = show(userStat);
      expect(view.getByTestId('stats-share')).toBeTruthy();
      view.unmount();
    }
  });
});

describe('Insights: the Plus card waits for an unlocked rating (owner’s note #2)', () => {
  it('shows a free user the Plus card once the rating is unlocked', () => {
    show(stat());
    expect(screen.getByTestId('plus-teaser')).toBeTruthy();
  });

  it('holds it back while the rating calibrates, or before stats are read', () => {
    for (const userStat of [calibrating, null]) {
      const view = show(userStat);
      expect(view.queryByTestId('plus-teaser')).toBeNull();
      view.unmount();
    }
  });

  it('never shows it to a Plus subscriber', () => {
    show(stat(), true);
    expect(screen.queryByTestId('plus-teaser')).toBeNull();
  });

  it('leaves the Coach and Trends panels where they were', () => {
    for (const userStat of [calibrating, stat()]) {
      const view = show(userStat);
      expect(view.getByTestId('coach-panel')).toBeTruthy();
      expect(view.getByTestId('trends-panel')).toBeTruthy();
      view.unmount();
    }
  });
});
