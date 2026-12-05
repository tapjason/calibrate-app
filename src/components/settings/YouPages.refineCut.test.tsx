import { render, screen } from '@testing-library/react-native';

import { REFINE_ENABLED } from '@/constants/app';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { __setPersistenceForTests, useSettingsStore } from '@/store/settingsStore';

import { AdvancedPage } from './AdvancedPage';
import { AppearancePage } from './AppearancePage';
import { NotificationsPage } from './NotificationsPage';
import { PlusPage } from './PlusPage';
import { YouView } from './YouView';

// No mock of '@/constants/app' here on purpose: this asserts what a released
// build shows. AI Refine is cut from the release (`REFINE_ENABLED = false`),
// and its dormant switch has no home on 1.2.0's You (inventory row 52): no
// page draws it, and the stored choice is left alone, so the cut stays
// reversible.

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({ type: 'opened' })),
}));

beforeEach(() => {
  __setPersistenceForTests({ load: async () => null, save: async () => {} });
  useEntitlementStore.setState({
    entitlement: { is_plus: true, source: 'annual', expires_at: null },
    isPlus: true,
    hydrated: true,
  });
  useAuthStore.setState({ accountsAvailable: true, status: 'authenticated', email: 'a@b.co' });
  useSettingsStore.setState({ aiRefineEnabled: true });
});

afterEach(() => {
  __setPersistenceForTests(null);
});

const pages = [
  ['You', () => <YouView onOpen={jest.fn()} />],
  ['Notifications', () => <NotificationsPage onAskPermission={jest.fn(async () => 'granted')} />],
  ['Appearance', () => <AppearancePage />],
  ['Advanced', () => <AdvancedPage />],
  ['Plus', () => <PlusPage billingReady onSignIn={jest.fn()} />],
] as const;

describe('You’s pages with refine cut from the release', () => {
  it.each(pages)('%s draws no AI Refine switch, even with the stored preference on', (_name, Page) => {
    expect(REFINE_ENABLED).toBe(false);
    render(<Page />);
    expect(screen.queryByTestId('toggle-ai-refine-row')).toBeNull();
    expect(screen.queryByText(/AI Refine|Refine button/)).toBeNull();
  });

  it('leaves the stored preference untouched, so the cut is reversible', () => {
    for (const [, Page] of pages) render(<Page />);
    expect(useSettingsStore.getState().aiRefineEnabled).toBe(true);
  });

  it('still draws the switches that are part of the release', () => {
    render(<NotificationsPage onAskPermission={jest.fn(async () => 'granted')} />);
    expect(screen.getByTestId('toggle-notifications-row')).toBeTruthy();
    screen.unmount();
    render(<PlusPage billingReady onSignIn={jest.fn()} />);
    expect(screen.getByTestId('toggle-coach-row')).toBeTruthy();
  });
});
