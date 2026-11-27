// The sign-in route (app/account/index.tsx) and the keyboard. Tested from
// here: a test file under app/ would be a route.
import { fireEvent, render, screen } from '@testing-library/react-native';

import { useAuthStore } from '@/store/authStore';

import AccountScreen from '../../../app/account/index';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), replace: jest.fn(), push: jest.fn(), canGoBack: () => true }),
}));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));
// The real button loads a native module.
jest.mock('./AppleSignInButton', () => ({ AppleSignInButton: () => null }));

// The reveal stands in for itself: its own behaviour is
// useKeyboardReveal.test.ts's; what matters here is that the route and the
// form are wired to it.
const mockReveal = {
  scrollRef: { current: null },
  onScroll: jest.fn(),
  onContainerLayout: jest.fn(),
  onTargetLayout: jest.fn(),
  onFieldFocus: jest.fn(),
  onFieldBlur: jest.fn(),
};
jest.mock('@/components/ui/useKeyboardReveal', () => ({
  useKeyboardReveal: () => mockReveal,
}));

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({ pending: false });
});

describe('the sign-in route and the keyboard (1.1.2)', () => {
  // The owner, 2026-11-27: with the keyboard up he couldn't see what he
  // typed in Email or Password. The pattern Log, Edit and Resolve use: the
  // inset makes room under the form and brings the focused field above the
  // keyboard; a drag down puts the keyboard away; a tap on a button still
  // lands while it's up.
  it('moves the form clear of the keyboard, as Log and Edit do', () => {
    render(<AccountScreen />);
    const scroll = screen.getByTestId('account-scroll');
    expect(scroll.props.automaticallyAdjustKeyboardInsets).toBe(true);
    expect(scroll.props.keyboardShouldPersistTaps).toBe('handled');
    expect(scroll.props.keyboardDismissMode).toBe('interactive');
    expect(scroll.props.onScroll).toBe(mockReveal.onScroll);
  });

  it('tells the reveal which field has focus, and where the form is', () => {
    render(<AccountScreen />);
    for (const id of ['account-email', 'account-password']) {
      fireEvent(screen.getByTestId(id), 'focus');
      fireEvent(screen.getByTestId(id), 'blur');
    }
    expect(mockReveal.onFieldFocus).toHaveBeenCalledTimes(2);
    expect(mockReveal.onFieldBlur).toHaveBeenCalledTimes(2);

    // The block it keeps above the keyboard holds both fields and the
    // Sign in button.
    type Instance = ReturnType<typeof screen.getByTestId>;
    let node: Instance | null = screen.getByTestId('account-email');
    while (node && node.props.onLayout !== mockReveal.onTargetLayout) node = node.parent;
    expect(node).toBeTruthy();
    const block = node as Instance;
    const holds = (id: string) => block.findAll((n: Instance) => n.props.testID === id).length > 0;
    expect(holds('account-email')).toBe(true);
    expect(holds('account-password')).toBe(true);
    expect(holds('account-submit')).toBe(true);
    fireEvent(block, 'layout', { nativeEvent: { layout: { x: 0, y: 300, width: 354, height: 250 } } });
    expect(mockReveal.onTargetLayout).toHaveBeenCalled();
  });
});
