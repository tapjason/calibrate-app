import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { __setDeviceLocaleForTests } from '@/constants/locale';
import { shareTextFile } from '@/export/file';
import { useAuthStore } from '@/store/authStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';

import { AdvancedPage } from './AdvancedPage';
import { DEV_TOOLS_LABEL, EXPORT_FOOTER, USAGE_LINE_GUEST, USAGE_LINE_SIGNED_IN } from './youCopy';

// You, then Advanced (inventory rows 56–62).

jest.mock('@/export/file', () => ({ shareTextFile: jest.fn(async () => 'shared') }));
jest.mock('@/analytics/track', () => ({ track: jest.fn(async () => {}) }));

const share = shareTextFile as jest.Mock;

beforeEach(() => {
  share.mockClear();
  share.mockResolvedValue('shared');
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useAuthStore.setState({ accountsAvailable: true, status: 'guest', email: null });
});

afterEach(() => {
  __setPersistenceForTests(null);
  __setDeviceLocaleForTests(null);
});

describe('Advanced: usage stats', () => {
  // Row 57: by sign-in state, the same line on and off.
  it('gives a guest the line on ids before sign-in, as one named switch', async () => {
    render(<AdvancedPage />);
    const row = screen.getByTestId('toggle-analytics-row');
    expect(row.props.accessibilityRole).toBe('switch');
    expect(row.props.accessibilityLabel).toBe('Usage stats');
    expect(row.props.accessibilityHint).toBe(USAGE_LINE_GUEST);
    expect(screen.getByText('Usage stats')).toBeTruthy();
    fireEvent.press(row);
    await waitFor(() => expect(useSettingsStore.getState().analyticsEnabled).toBe(false));
    expect(screen.getByTestId('toggle-analytics-row').props.accessibilityHint).toBe(USAGE_LINE_GUEST);
  });

  it('tells a signed-in account its counts go with it', () => {
    useAuthStore.setState({ status: 'authenticated', email: 'a@b.co' });
    render(<AdvancedPage />);
    expect(screen.getByTestId('toggle-analytics-row').props.accessibilityHint).toBe(USAGE_LINE_SIGNED_IN);
  });

  // D72 (b): on a phone in Canada they start off until the person turns them on.
  describe('on a phone in Canada', () => {
    beforeEach(() => {
      act(() => useSettingsStore.setState({ analyticsEnabled: true, analyticsChosen: false }));
    });

    it('shows the switch off before any choice, with the same line', () => {
      __setDeviceLocaleForTests('en-CA');
      render(<AdvancedPage />);
      const row = screen.getByTestId('toggle-analytics-row');
      expect(row.props.accessibilityState).toMatchObject({ checked: false });
      expect(row.props.accessibilityHint).toBe(USAGE_LINE_GUEST);
    });

    it('turns them on: stored as the person’s choice, and on whatever the region', async () => {
      __setDeviceLocaleForTests('en-CA');
      render(<AdvancedPage />);
      const row = screen.getByTestId('toggle-analytics-row');
      fireEvent.press(row);
      await waitFor(() => expect(useSettingsStore.getState().analyticsChosen).toBe(true));
      expect(useSettingsStore.getState().analyticsEnabled).toBe(true);
      expect(screen.getByTestId('toggle-analytics-row').props.accessibilityState).toMatchObject({
        checked: true,
      });
    });

    it('elsewhere, shows the switch on before any choice', () => {
      __setDeviceLocaleForTests('en-US');
      render(<AdvancedPage />);
      expect(screen.getByTestId('toggle-analytics-row').props.accessibilityState).toMatchObject({
        checked: true,
      });
    });
  });
});

// Roadmap D31: your own predictions, free.
describe('Advanced: export', () => {
  it('offers a CSV export as a row that acts in place, with its footer', () => {
    render(<AdvancedPage />);
    const row = screen.getByTestId('settings-export');
    expect(row).toHaveTextContent('Export predictions (CSV)');
    expect(row.props.accessibilityRole).toBe('button');
    expect(screen.getByTestId('settings-export-icon', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(EXPORT_FOOTER)).toBeTruthy();
  });

  it('exports, and puts a failure in the footer’s place', async () => {
    share.mockResolvedValueOnce('failed');
    render(<AdvancedPage />);
    await act(async () => {
      fireEvent.press(screen.getByTestId('settings-export'));
    });
    expect(share).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Couldn’t build the file. Try again?")).toBeTruthy();
    expect(screen.queryByText(EXPORT_FOOTER)).toBeNull();
  });
});

// Row 3: development builds only, at the foot.
describe('Advanced: the development row', () => {
  it('opens the test data when the route offers it', () => {
    const onOpenDevTools = jest.fn();
    render(<AdvancedPage onOpenDevTools={onOpenDevTools} />);
    expect(screen.getByText(DEV_TOOLS_LABEL)).toBeTruthy();
    fireEvent.press(screen.getByTestId('you-dev-seed'));
    expect(onOpenDevTools).toHaveBeenCalledTimes(1);
  });

  it('is not there otherwise', () => {
    render(<AdvancedPage />);
    expect(screen.queryByTestId('you-dev-seed')).toBeNull();
  });
});
