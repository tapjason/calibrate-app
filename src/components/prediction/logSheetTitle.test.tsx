// Log's title at the largest text sizes (the simulator reports behind owner's
// note #43): at AX5 "New prediction" broke inside its second word, "New /
// predicti / on". The real app/log.tsx, with the form reduced to its header:
// two lines at most, which iOS fills by shrinking only when a word alone
// overflows its line. Web has no Dynamic Type, so it is checked here, as
// props. Tested from here: a test file under app/ would be a route.

import { render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { CLOSE_BUTTON_SIZE } from '@/components/ui/CloseButton';
import { type } from '@/constants/theme';
import { usePredictionStore } from '@/store/predictionStore';
import type { Prediction } from '@/types';

import LogScreen from '../../../app/log';

const mockParams: { again?: string; renumber?: string } = {};
const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  setParams: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => mockRouter,
}));
// The form itself is LogPredictionForm.test's: here only the title row it carries.
jest.mock('@/components/prediction/LogPredictionForm', () => ({
  LogPredictionForm: ({ header }: { header: ReactNode }) => header,
}));
jest.mock('@/components/prediction/useLogDraftGuard', () => ({
  useLogDraftGuard: () => ({ markLeaving: jest.fn() }),
}));
// "Use another number" on the day it was made (D62), and not counted.
jest.mock('@/store/predictionStore', () => ({
  ...jest.requireActual('@/store/predictionStore'),
  canRenumber: () => true,
  deleteIsCounted: () => false,
}));

const OPEN: Prediction = {
  id: 'p1',
  user_id: 'local',
  title: 'Finish the draft by Friday',
  category: 'work',
  confidence: 70,
  created_at: new Date().toISOString(),
  due_date: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  status: 'pending',
  resolved_at: null,
  reflection: null,
  integrity_bonus: false,
};

afterEach(() => {
  delete mockParams.again;
  delete mockParams.renumber;
});

describe('Log’s title at the largest text sizes', () => {
  it('keeps "New prediction" to two lines, shrunk to fit only when a word would break', () => {
    render(<LogScreen />);
    const title = screen.getByTestId('log-sheet-title');
    expect(title).toHaveTextContent('New prediction');
    expect(title.props.numberOfLines).toBe(2);
    expect(title.props.adjustsFontSizeToFit).toBe(true);
    // No cap: it scales with the text like the rest of the sheet.
    expect(title.props.maxFontSizeMultiplier).toBeUndefined();
    // The size and weight it had: at the default size nothing changes.
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({
      fontSize: type.title2.fontSize,
      lineHeight: type.title2.lineHeight,
      fontWeight: type.title2.fontWeight,
    });
    expect(title.props.accessibilityRole).toBe('header');
  });

  it('does the same for "Another number"', async () => {
    mockParams.renumber = OPEN.id;
    usePredictionStore.setState({ getById: async () => OPEN });
    render(<LogScreen />);
    await waitFor(() => expect(screen.getByTestId('log-sheet-title')).toHaveTextContent('Another number'));
    const title = screen.getByTestId('log-sheet-title');
    expect(title.props.numberOfLines).toBe(2);
    expect(title.props.adjustsFontSizeToFit).toBe(true);
    expect(title.props.maxFontSizeMultiplier).toBeUndefined();
    // The note under it still wraps freely.
    expect(screen.getByTestId('log-renumber-note').props.numberOfLines).toBeUndefined();
  });
});

// The review of 1.2.0: the title's line sat 8 above the ×'s centre.
describe('Log’s title beside the ×', () => {
  it('starts the title 8 down at the default size, so its first line is centred on the ×', () => {
    const dims = jest
      .spyOn(require('react-native/Libraries/Utilities/useWindowDimensions'), 'default')
      .mockReturnValue({ width: 402, height: 874, scale: 3, fontScale: 1 });
    try {
      render(<LogScreen />);
      const block = StyleSheet.flatten(screen.getByTestId('log-sheet-title-block').props.style);
      // (44 − 28) / 2: the ×'s centre at 22, the title's line 8 to 36.
      expect(block.paddingTop).toBe((CLOSE_BUTTON_SIZE - type.title2.lineHeight) / 2);
      expect(block.paddingTop).toBe(8);
    } finally {
      dims.mockRestore();
    }
  });
});

// Why two lines hold a two-word title whole: a word too wide for its own line
// breaks into two, which with the other word makes three, so iOS shrinks the
// title instead of breaking the word. A third word would end the guarantee
// ("a b / ccc / c" fits in three), so a longer title needs another look.
