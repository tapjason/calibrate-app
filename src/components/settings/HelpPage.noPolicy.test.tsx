import { render, screen } from '@testing-library/react-native';

import { HelpPage } from './HelpPage';

// Roadmap step 36: the Privacy policy row only once PRIVACY_POLICY_URL is
// set, the one constant that lights up the paywall's link too.

jest.mock('@/constants/app', () => ({
  ...jest.requireActual('@/constants/app'),
  PRIVACY_POLICY_URL: null,
}));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

describe('Help with no hosted privacy policy', () => {
  it('has no Privacy policy row, and keeps the other three', () => {
    render(<HelpPage onOpenScoring={jest.fn()} />);
    expect(screen.queryByTestId('settings-privacy-link')).toBeNull();
    expect(screen.queryByText('Privacy policy')).toBeNull();
    for (const id of ['settings-scoring', 'settings-support-link', 'settings-terms-link']) {
      expect(screen.getByTestId(id)).toBeTruthy();
    }
  });
});
