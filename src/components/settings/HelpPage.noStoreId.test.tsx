import { render, screen } from '@testing-library/react-native';

import { HelpPage } from './HelpPage';

// 1.3.0 C3: with no App Store id there is no page to rate on, so Help has no
// Rate Fairly Sure row.

jest.mock('@/constants/app', () => ({
  ...jest.requireActual('@/constants/app'),
  APP_STORE_ID: null,
}));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

describe('Help with no App Store id', () => {
  it('has no Rate Fairly Sure row, and keeps the others', () => {
    render(<HelpPage onOpenScoring={jest.fn()} />);
    expect(screen.queryByTestId('settings-rate-app')).toBeNull();
    expect(screen.queryByText('Rate Fairly Sure')).toBeNull();
    for (const id of ['settings-scoring', 'settings-support-link', 'settings-privacy-link', 'settings-terms-link']) {
      expect(screen.getByTestId(id)).toBeTruthy();
    }
  });
});
