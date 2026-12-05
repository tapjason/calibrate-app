import { useScrollToTop } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { ScrollView } from 'react-native';

import type { LockInfo } from '@/components/settings/useLockInfo';
import { YouView, type YouTarget } from '@/components/settings/YouView';
import { lockMethod, lockSupport, passcodeSettingsPage } from '@/lock/appLock';

/**
 * Where each row goes. Share, the paywall, Sign in and Delete account are
 * sheets on the root stack, as before; the paywall's `from=settings` keeps
 * its old name so the analytics series stays continuous. The rest, Categories
 * included since 1.2.0, are You's own pages, pushed in this tab.
 */
const YOU_HREFS: Readonly<Record<YouTarget, string>> = {
  share: '/share',
  paywall: '/paywall?from=settings',
  plus: '/you/plus',
  account: '/account',
  delete: '/account/delete',
  categories: '/you/categories',
  notifications: '/you/notifications',
  appearance: '/you/appearance',
  privacy: '/you/privacy',
  help: '/you/help',
  advanced: '/you/advanced',
};

/** What the phone has for the app lock, for the Privacy row's value. */
async function readLock(): Promise<LockInfo> {
  const [support, method, page] = await Promise.all([
    lockSupport(),
    lockMethod(),
    passcodeSettingsPage(),
  ]);
  return { support, method, page };
}

/** You's top page (1.2.0): the profile, then a row per page, then the account. */
export default function YouScreen() {
  const router = useRouter();
  const scroll = useRef<ScrollView>(null);
  // A second tap on the tab scrolls back to the top, as iOS tabs do
  // (playtest 2026-11-08b, finding 13); from a pushed page, the tab's stack
  // returns here first.
  useScrollToTop(scroll);
  return (
    <ScrollView ref={scroll} testID="you-scroll">
      <YouView onOpen={(target) => router.push(YOU_HREFS[target] as never)} readLock={readLock} />
    </ScrollView>
  );
}
