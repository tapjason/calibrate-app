// The History screen (app/(tabs)/history.tsx). It lives here because a test
// file under app/ would be a route to Expo Router.
import { fireEvent, render, screen } from '@testing-library/react-native';

import { usePredictionStore } from '@/store/predictionStore';
import type { Prediction } from '@/types';

import HistoryScreen from '../../../app/(tabs)/history';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useNavigation: () => ({ setParams: jest.fn(), addListener: () => () => {} }),
  useLocalSearchParams: () => ({}),
}));
jest.mock('@react-navigation/native', () => ({
  useRoute: () => ({ key: 'history' }),
  useScrollToTop: jest.fn(),
}));

const answered = (id: string, over: Partial<Prediction> = {}): Prediction => ({
  id,
  user_id: 'u1',
  title: `Prediction ${id}`,
  category: 'work',
  confidence: 70,
  created_at: new Date(2026, 8, 1, 9).toISOString(),
  due_date: new Date(2026, 8, 8, 12).toISOString(),
  status: 'resolved_yes',
  resolved_at: new Date(2026, 8, 8, 21).toISOString(),
  reflection: null,
  integrity_bonus: false,
  ...over,
});
/** Answered the day it was logged (D41). */
const sameDay = { created_at: new Date(2026, 8, 8, 9).toISOString() };
/** The filter chip: above the rows, which name their category too. */
const chip = (name: string) => screen.getAllByRole('button', { name })[0]!;

beforeEach(() => usePredictionStore.setState({ pending: [], resolved: [] }));

// Owner, 2026-12-30: the line said "1 answered, 0 happened, 1 not scored"
// over a row marked "Happened, not scored".
describe('History, the counts over the list', () => {
  it('says nothing of what happened when nothing in the list is scored', () => {
    usePredictionStore.setState({ resolved: [answered('a', sameDay)] });
    render(<HistoryScreen />);
    const line = screen.getByTestId('history-summary');
    expect(line).toHaveTextContent('1 answered, 1 not scored');
    // Read out as it is written: no label of its own to fall out of step.
    expect(line.props.accessibilityLabel).toBeUndefined();
    expect(screen.getByTestId('prediction-card-a').props.accessibilityLabel).toContain(
      'Happened, not scored.',
    );
  });

  it('goes by the filtered list, not the whole of it', () => {
    usePredictionStore.setState({
      resolved: [
        answered('a', { ...sameDay, category: 'health' }),
        answered('b', { status: 'resolved_no' }),
      ],
    });
    render(<HistoryScreen />);
    expect(screen.getByTestId('history-summary')).toHaveTextContent(
      '2 answered, 0 happened, 1 not scored',
    );
    fireEvent.press(chip('Health'));
    expect(screen.getByTestId('history-summary')).toHaveTextContent('1 answered, 1 not scored');
    fireEvent.press(chip('Work'));
    expect(screen.getByTestId('history-summary')).toHaveTextContent('1 answered, 0 happened');
  });
});
