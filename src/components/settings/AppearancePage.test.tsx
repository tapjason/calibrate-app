import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import {
  __setColorSchemeApplierForTests,
  __setPersistenceForTests,
  useSettingsStore,
  type ColorSchemeOverride,
} from '@/store/settingsStore';

import { AppearancePage } from './AppearancePage';
import { STREAK_LINE } from './youCopy';

// You, then Appearance (roadmap D84, the owner, 2026-12-04): System, Light,
// Dark, System first and the default; the store applies and keeps the choice.

let applied: ColorSchemeOverride[];

beforeEach(() => {
  applied = [];
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  __setColorSchemeApplierForTests((scheme) => void applied.push(scheme));
});

afterEach(() => {
  __setColorSchemeApplierForTests(null);
  __setPersistenceForTests(null);
});

const chosen = (id: string) => screen.getByTestId(id).props.accessibilityState.selected;

describe('Appearance', () => {
  it('offers System, Light and Dark in that order, as one named choice, System chosen to start', () => {
    render(<AppearancePage />);
    const group = screen.getByTestId('appearance-choices-card');
    expect(group.props.accessibilityRole).toBe('radiogroup');
    expect(group.props.accessibilityLabel).toBe('Appearance');
    const options = within(group).getAllByRole('radio');
    expect(options.map((o) => o.props.accessibilityLabel)).toEqual(['System', 'Light', 'Dark']);
    expect(chosen('appearance-system')).toBe(true);
    expect(chosen('appearance-light')).toBe(false);
    expect(chosen('appearance-dark')).toBe(false);
    // The check carries the choice as well as the weight (rule 0.5).
    // Hidden from VoiceOver, which hears "selected" instead.
    const hidden = { includeHiddenElements: true };
    expect(screen.getByTestId('appearance-system-check', hidden)).toBeTruthy();
    expect(screen.queryByTestId('appearance-dark-check', hidden)).toBeNull();
  });

  it('says share cards keep their own colours, and holds only the streak switch besides', () => {
    render(<AppearancePage />);
    expect(screen.getByText('Share cards keep their own colours.')).toBeTruthy();
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    expect(screen.getByTestId('toggle-streak-row')).toBeTruthy();
  });

  it.each([
    ['light', 'light'],
    ['dark', 'dark'],
  ] as const)('chooses %s: stored, applied, and checked', async (choice, scheme) => {
    const saved: unknown[] = [];
    __setPersistenceForTests({ load: async () => null, save: async (s) => void saved.push(s) });
    __setColorSchemeApplierForTests((s) => void applied.push(s));
    render(<AppearancePage />);
    await act(async () => {
      fireEvent.press(screen.getByTestId(`appearance-${choice}`));
    });
    await waitFor(() => expect(useSettingsStore.getState().appearance).toBe(choice));
    expect(applied).toEqual([scheme]);
    expect(saved).toContainEqual(expect.objectContaining({ appearance: choice }));
    expect(chosen(`appearance-${choice}`)).toBe(true);
    expect(chosen('appearance-system')).toBe(false);
  });

  it('goes back to the phone’s appearance with System', async () => {
    useSettingsStore.setState({ appearance: 'dark' });
    render(<AppearancePage />);
    expect(chosen('appearance-dark')).toBe(true);
    await act(async () => {
      fireEvent.press(screen.getByTestId('appearance-system'));
    });
    await waitFor(() => expect(useSettingsStore.getState().appearance).toBe('system'));
    expect(applied).toEqual(['unspecified']);
    expect(chosen('appearance-system')).toBe(true);
  });

  it('does nothing when the chosen one is pressed again', async () => {
    const setAppearance = jest.fn(async () => {});
    const real = useSettingsStore.getState().setAppearance;
    useSettingsStore.setState({ appearance: 'light', setAppearance });
    try {
      render(<AppearancePage />);
      fireEvent.press(screen.getByTestId('appearance-light'));
      expect(setAppearance).not.toHaveBeenCalled();
      fireEvent.press(screen.getByTestId('appearance-dark'));
      expect(setAppearance).toHaveBeenCalledWith('dark');
    } finally {
      useSettingsStore.setState({ setAppearance: real });
    }
  });
});

describe('Appearance: the streak and daily goal', () => {
  it('has a "Today" header above the streak switch', () => {
    render(<AppearancePage />);
    const header = screen.getByRole('header');
    expect(header.props.accessibilityLabel).toBe('Today');
    expect(within(header).getByText('Today')).toBeTruthy();
    // The header and the switch share one wrapper, the header first: climb
    // from the header to the first ancestor that holds the switch.
    let wrapper = header.parent!;
    while (!within(wrapper).queryByTestId('toggle-streak-row')) wrapper = wrapper.parent!;
    const order = within(wrapper).getAllByTestId(/^(appearance-today-header|toggle-streak-row)$/);
    expect(order.map((n) => n.props.testID)).toEqual(['appearance-today-header', 'toggle-streak-row']);
  });

  it('has its own switch under the choices, with its one line', async () => {
    render(<AppearancePage />);
    const row = screen.getByTestId('toggle-streak-row');
    expect(row.props.accessibilityLabel).toBe('Streak and daily goal');
    expect(row.props.accessibilityHint).toBe(STREAK_LINE);
    expect(row.props.accessibilityState.checked).toBe(true);
    fireEvent.press(row);
    await waitFor(() => expect(useSettingsStore.getState().streakShown).toBe(false));
    expect(screen.getByTestId('toggle-streak-row').props.accessibilityState.checked).toBe(false);
  });
});
