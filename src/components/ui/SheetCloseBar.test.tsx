import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';

import { SHEET_CLOSE_TOP, sheetTitleInset } from './CloseButton';
import { SheetCloseBar } from './SheetCloseBar';

// Blind playtest 2026-11-12, finding 21: content scrolled up to the floating ×
// with nothing behind it.
describe('SheetCloseBar', () => {
  it('closes from the round ×', () => {
    const onPress = jest.fn();
    render(<SheetCloseBar onPress={onPress} testID="x" />);
    fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('sits on an opaque canvas strip, drawn over the content', () => {
    render(<SheetCloseBar onPress={jest.fn()} testID="x" />);
    const bar = StyleSheet.flatten(screen.getByTestId('x-bar').props.style);
    expect(bar.backgroundColor).toBe(colors.canvas);
    expect(bar.zIndex).toBeGreaterThan(0);
  });

  // The review of 1.2.0: 12 here, 16 on Log, Share, the paywall and Sign in.
  it('puts the × at the one top inset every sheet uses', () => {
    render(<SheetCloseBar onPress={jest.fn()} testID="x" />);
    const bar = StyleSheet.flatten(screen.getByTestId('x-bar').props.style);
    expect(bar.paddingTop).toBe(SHEET_CLOSE_TOP);
    expect(SHEET_CLOSE_TOP).toBe(16);
  });

  // A title beside the × starts lower by half what the × has over its line,
  // so its first line is centred on the ×; none once the line is as tall.
  it('centres a title’s first line on the ×, at every text size until the line outgrows it', () => {
    expect(sheetTitleInset(28, 1)).toBe(8); // title2, Log and Share
    expect(sheetTitleInset(41, 1)).toBe(1.5); // titleXL, the paywall
    expect(sheetTitleInset(28, 1.25)).toBe(4.5);
    expect(sheetTitleInset(28, 1.6)).toBe(0);
    expect(sheetTitleInset(28, 3)).toBe(0);
  });

  it('shows its hairline only once the content has scrolled', () => {
    const { rerender } = render(<SheetCloseBar onPress={jest.fn()} testID="x" />);
    const rest = StyleSheet.flatten(screen.getByTestId('x-bar').props.style);
    expect(rest.borderBottomColor).not.toBe(colors.hairline);
    rerender(<SheetCloseBar onPress={jest.fn()} testID="x" scrolled />);
    const scrolled = StyleSheet.flatten(screen.getByTestId('x-bar').props.style);
    expect(scrolled.borderBottomColor).toBe(colors.hairline);
    // The same width either way, so nothing moves when it shows.
    expect(scrolled.borderBottomWidth).toBe(rest.borderBottomWidth);
  });
});
