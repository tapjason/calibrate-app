import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { FOLD_HIT_SLOP, FoldToggle } from '@/components/ui/FoldToggle';
import { space, type } from '@/constants/theme';

// The review of D94: the fold's target is 44 pt at every text size, and its
// slop is one number its callers can space by.
describe('FoldToggle', () => {
  it('has a 44 pt target at every text size, and no look of its own changed at the default one', () => {
    render(<FoldToggle label="More about your record" expanded={false} onPress={() => {}} testID="fold" />);
    const toggle = screen.getByTestId('fold');
    const row = StyleSheet.flatten(toggle.props.style);
    expect(toggle.props.hitSlop).toBe(FOLD_HIT_SLOP);
    expect(FOLD_HIT_SLOP).toBe(space.sm);
    // Its least height and the slop above and below.
    expect((row.minHeight as number) + 2 * FOLD_HIT_SLOP).toBe(44);
    // At the default size the row was already that tall: a 20 pt line and 4 each way.
    expect(type.subhead.lineHeight + 2 * (row.paddingVertical as number)).toBe(row.minHeight);
  });

  it('takes its margins from the caller, and keeps its least height', () => {
    render(
      <FoldToggle
        label="Range you use"
        expanded
        onPress={() => {}}
        style={{ marginTop: space.md }}
        testID="fold"
      />,
    );
    const row = StyleSheet.flatten(screen.getByTestId('fold').props.style);
    expect(row.marginTop).toBe(space.md);
    expect(row.minHeight).toBe(44 - 2 * FOLD_HIT_SLOP);
  });

  // D97: the chevron's turn is decoration; the state is said by the button.
  it('says expanded or collapsed, and names its undo, the moment it changes', () => {
    const toggle = (expanded: boolean) => (
      <FoldToggle
        label="More about your record"
        openLabel="Show less"
        expanded={expanded}
        onPress={() => {}}
        testID="fold"
      />
    );
    const view = render(toggle(false));
    expect(screen.getByTestId('fold').props.accessibilityState).toEqual({ expanded: false });
    expect(screen.getByTestId('fold')).toHaveTextContent('More about your record');
    view.rerender(toggle(true));
    expect(screen.getByTestId('fold').props.accessibilityState).toEqual({ expanded: true });
    expect(screen.getByTestId('fold')).toHaveTextContent('Show less');
  });
});
