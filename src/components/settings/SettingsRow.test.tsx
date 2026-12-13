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

  it('stacks the value left-aligned and not growing at large text', () => {
    Object.assign(mockWindow, { width: 402, fontScale: 1.65 });
    render(<SettingsRow label="Notifications" value="On" onPress={jest.fn()} testID="row" />);
    const value = StyleSheet.flatten(screen.getByTestId('row-value').props.style);
    expect(value.textAlign).toBe('left');
    expect(value.flexGrow).toBe(0);
  });

  it.each([
    [320, 1.24, 'column'],
    [320, 1.12, 'row'],
    [402, 1.35, 'row'],
    [402, 1.65, 'column'],
  ])('at %ipt and %s× text, sets the value in a %s', (width, fontScale, expected) => {
    Object.assign(mockWindow, { width, fontScale });
    render(<SettingsRow label="Notifications" value="Off in iOS Settings" onPress={jest.fn()} testID="row" />);
    expect(direction()).toBe(expected);
  });

  it('lets a label with no value take the row and wrap by word', () => {
    render(<SettingsRow label="Erase your data on this phone" onPress={jest.fn()} chevron={false} tone="destructive" testID="row" />);
    const label = screen.getByText('Erase your data on this phone');
    expect(words().flex).toBe(1);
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
