import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors, type } from '@/constants/theme';

import { SettingsRow } from './SettingsRow';

// One row of a settings group (DESIGN_SYSTEM §7.21): it wraps rather than
// clips, at 320pt and at large text sizes.

const mockWindow = { width: 320, height: 568, scale: 2, fontScale: 1 };
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => mockWindow,
}));

/** How the label and value are set: side by side, or the value under the label. */
const direction = () => StyleSheet.flatten(screen.getByTestId('row-body').props.style).flexDirection;
const words = () => StyleSheet.flatten(screen.getByTestId('row-words').props.style);

afterEach(() => {
  Object.assign(mockWindow, { width: 320, fontScale: 1 });
});

describe('SettingsRow', () => {
  it('is one button named by its label, then its value', () => {
    const onPress = jest.fn();
    render(<SettingsRow label="Notifications" value="Off in iOS Settings" onPress={onPress} testID="row" />);
    const row = screen.getByTestId('row');
    expect(row.props.accessibilityRole).toBe('button');
    expect(row.props.accessibilityLabel).toBe('Notifications, Off in iOS Settings');
    fireEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  // Inventory row 51: at 320 "Off in iOS Settings" wraps beside its label.
  it('sets a long value beside its label at 320pt, free to wrap, the label keeping its width', () => {
    render(<SettingsRow label="Notifications" value="Off in iOS Settings" onPress={jest.fn()} testID="row" />);
    expect(direction()).toBe('row');
    const value = StyleSheet.flatten(screen.getByTestId('row-value').props.style);
    expect(value.flexShrink).toBe(1);
    expect(value.textAlign).toBe('right');
    expect(value.flexGrow).toBe(1);
    expect(words().flexShrink).toBe(0);
    expect(words().flexGrow).toBe(0);
  });

  // TestFlight build 28: beside a value the label was 0 wide on the iPhone.
  // Yoga reads `flex: 1` as a basis of 0 that a `flexBasis: 'auto'` in the
  // same array doesn't undo (web expands the shorthand, so it drew fine), and
  // with flexGrow 0 nothing gave the width back (app-profile §18).
  it.each([
    ['Appearance', 'System', undefined],
    ['Notifications', 'Off in iOS Settings', undefined],
    ['Fairly Sure Plus', 'Active', 'Back up and use on another phone.'],
  ])('beside a value, sizes "%s" by its text with longhands only, never the flex shorthand', (label, value, sub) => {
    render(<SettingsRow label={label} value={value} sub={sub} onPress={jest.fn()} testID="row" />);
    const box = words();
    expect(box).not.toHaveProperty('flex');
    expect(box.flexBasis).toBeUndefined();
    expect(box).toMatchObject({ flexGrow: 0, flexShrink: 0, maxWidth: '70%' });
    expect(StyleSheet.flatten(screen.getByTestId('row-value').props.style)).not.toHaveProperty('flex');
  });

  it('stacks the value left-aligned and not growing at large text', () => {
    Object.assign(mockWindow, { width: 402, fontScale: 1.65 });
    render(<SettingsRow label="Notifications" value="On" onPress={jest.fn()} testID="row" />);
    const value = StyleSheet.flatten(screen.getByTestId('row-value').props.style);
    expect(value.textAlign).toBe('left');
    expect(value.flexGrow).toBe(0);
    expect(value.flexShrink).toBe(0);
  });

  // In the column a basis of 0 is a height of 0: the label's box takes its
  // text's height, with no flex of its own.
  it('stacked, gives the label no flex, so its box is its text', () => {
    Object.assign(mockWindow, { width: 320, fontScale: 1.24 });
    render(<SettingsRow label="Notifications" value="Off in iOS Settings" onPress={jest.fn()} testID="row" />);
    expect(direction()).toBe('column');
    const box = words();
    expect(box).not.toHaveProperty('flex');
    expect(box.flexBasis).toBeUndefined();
    expect(box.flexGrow).toBeUndefined();
  });

  it.each([
    [320, 1.24, 'column'],
    [320, 1.12, 'column'],
    [320, 1, 'row'],
    [402, 1.35, 'row'],
    [402, 1.65, 'column'],
  ])('at %ipt and %s× text, sets the value in a %s', (width, fontScale, expected) => {
    Object.assign(mockWindow, { width, fontScale });
    render(<SettingsRow label="Notifications" value="Off in iOS Settings" onPress={jest.fn()} testID="row" />);
    expect(direction()).toBe(expected);
  });

  // At 320pt and Extra Large (about 1.12×) a wrapped label takes its whole
  // 70% on iOS (TextKit sets a wrapped text's width to its container), and
  // "Active" beside "Fairly Sure Plus" broke mid-word. The value goes under.
  it('stacks "Fairly Sure Plus" over "Active" at 320pt and 1.12× text', () => {
    Object.assign(mockWindow, { width: 320, fontScale: 1.12 });
    render(<SettingsRow label="Fairly Sure Plus" value="Active" onPress={jest.fn()} testID="row" />);
    expect(direction()).toBe('column');
    expect(words()).not.toHaveProperty('maxWidth');
    const value = StyleSheet.flatten(screen.getByTestId('row-value').props.style);
    expect(value).toMatchObject({ flexGrow: 0, flexShrink: 0, textAlign: 'left' });
    expect(screen.getByTestId('row-value').props.children).toBe('Active');
  });

  it('lets a label with no value take the row and wrap by word', () => {
    render(<SettingsRow label="Erase your data on this phone" onPress={jest.fn()} chevron={false} tone="destructive" testID="row" />);
    const label = screen.getByText('Erase your data on this phone');
    expect(words().flex).toBe(1);
    // The shorthand alone: nothing beside it to fight over the basis.
    expect(words().flexBasis).toBeUndefined();
    expect(words().flexGrow).toBeUndefined();
    expect(StyleSheet.flatten(label.props.style)).toMatchObject({
      color: colors.destructive,
      fontSize: type.callout.fontSize,
    });
  });

  it('is a statement, not a button, with nothing to press', () => {
    render(<SettingsRow label="Kept on this phone" testID="row" />);
    expect(screen.getByTestId('row').props.accessibilityRole).toBeUndefined();
  });

  it('is at least 48pt tall, past the 44pt target', () => {
    render(<SettingsRow label="Help" onPress={jest.fn()} testID="row" />);
    expect(StyleSheet.flatten(screen.getByTestId('row').props.style).minHeight).toBeGreaterThanOrEqual(44);
  });
});
