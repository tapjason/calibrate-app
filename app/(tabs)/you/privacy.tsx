import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';

import { PrivacyPage } from '@/components/settings/PrivacyPage';
import type { LockInfo } from '@/components/settings/useLockInfo';
import { lockMethod, lockSupport, passcodeSettingsPage } from '@/lock/appLock';

/** What the phone has for the app lock: src/lock/appLock.ts is the one door to it. */
async function readLock(): Promise<LockInfo> {
  const [support, method, page] = await Promise.all([
    lockSupport(),
    lockMethod(),
    passcodeSettingsPage(),
  ]);
  return { support, method, page };
}

/**
 * You, then Privacy (1.2.0): the app lock and Lock after, then What leaves
 * this phone (1.3.0, C4), pushed in the tab. On a phone or build that can't
 * lock, that row alone.
 */
export default function PrivacyScreen() {
  const router = useRouter();
  return (
    <ScrollView testID="you-privacy-scroll">
      <PrivacyPage
        readLock={readLock}
        onOpenLeavesPhone={() => router.push('/you/what-leaves' as never)}
      />
    </ScrollView>
  );
}
