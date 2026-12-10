import { fireEvent, render, screen } from '@testing-library/react-native';

import { HelpPage } from './HelpPage';

// You, then Help (inventory rows 63–66): How scoring works, Help and
// support, Privacy policy, Terms of use, in that order.

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

type Drawn = { type: unknown; props: Record<string, unknown> };

describe('Help', () => {
  it('lists the four rows in the spec’s order, each a whole-row button with a chevron', () => {
    render(<HelpPage onOpenScoring={jest.fn()} />);
    const ids = ['settings-scoring', 'settings-support-link', 'settings-privacy-link', 'settings-terms-link'];
    const drawn = screen.UNSAFE_root
      .findAll((n: Drawn) => typeof n.type === 'string' && ids.includes(n.props.testID as string))
      .map((n: Drawn) => n.props.testID as string);
    expect([...new Set(drawn)]).toEqual(ids);
    expect(ids.map((id) => screen.getByTestId(id).props.accessibilityLabel)).toEqual([
      'How scoring works',
      'Help and support',
      'Privacy policy',
      'Terms of use',
    ]);
    for (const id of ids) expect(screen.getByTestId(id).props.accessibilityRole).toBe('button');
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
