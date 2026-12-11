import { Stack } from 'expo-router';

import { LEAVES_PHONE_TITLE } from '@/components/settings/leavesPhoneCopy';
import { pageHeaderRight } from '@/components/settings/pageHeader';
import { YouHeader } from '@/components/settings/YouHeader';
import { PLUS_NAME } from '@/constants/app';
import { colors } from '@/constants/theme';

// A deep link to one of You's pages lands with You under it, so Back has
// somewhere to go (the platform check, 2026-12-04).
export const unstable_settings = { anchor: 'index' };

/**
 * You (roadmap D3; 1.2.0's redesign, docs/design/YOU_REDESIGN.md): a stack
 * inside the tab, so its pages push with the tab bar still showing, swipe
 * back, and a tap on the You tab returns to the top. Every page draws the
 * app's own header (`YouHeader`), the one the other tabs show, never iOS 26's
 * native glass one; the tab hides its own header for it
 * (`app/(tabs)/_layout.tsx`). A page sets its bar's right side (Categories'
 * Edit, New category's Add) and, on a category's page, its title, through
 * its own options (`pageHeaderOptions`). Share, the paywall, Sign in, Delete
 * account and How scoring works stay sheets on the root stack.
 */
export default function YouLayout() {
  return (
    <Stack
      screenOptions={{
        header: ({ options, back }) => (
          <YouHeader
            title={options.title ?? ''}
            backTitle={back?.title}
            right={pageHeaderRight(options)}
          />
        ),
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'You' }} />
      <Stack.Screen name="categories/index" options={{ title: 'Categories' }} />
      {/* The name is the page's big field; the bar shows it once the field
          has scrolled under it (CategoryPage). Back reads "Categories". */}
      <Stack.Screen name="categories/[id]" options={{ title: '' }} />
      <Stack.Screen name="categories/new" options={{ title: 'New category' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="appearance" options={{ title: 'Appearance' }} />
      <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
      {/* 1.3.0, C4: under Privacy, so Back reads "Privacy". */}
      <Stack.Screen name="what-leaves" options={{ title: LEAVES_PHONE_TITLE }} />
      <Stack.Screen name="help" options={{ title: 'Help' }} />
      <Stack.Screen name="advanced" options={{ title: 'Advanced' }} />
      <Stack.Screen name="plus" options={{ title: PLUS_NAME }} />
    </Stack>
  );
}
