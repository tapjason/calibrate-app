import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { ensureBillingStarted } from '@/billing/init';
import { PlusPage } from '@/components/settings/PlusPage';
import { useAgeStore } from '@/store/ageStore';

/**
 * You, then Fairly Sure Plus (1.2.0), for a subscriber. As the paywall route
 * does, RevenueCat is started (or known unavailable) before Restore can ask
 * the store: on a launch still waiting for Apple's age answer it waits at
 * most 5 s. Never under the under-13 rule (D70), where nothing reaches it.
 */
export default function PlusScreen() {
  const router = useRouter();
  const localOnly = useAgeStore((s) => s.localOnly);
  const [billingReady, setBillingReady] = useState(false);

  useEffect(() => {
    if (localOnly) return undefined;
    let live = true;
    // Never rejects; false (no SDK or key) still lets Restore say why.
    void ensureBillingStarted().then(() => {
      if (live) setBillingReady(true);
    });
    return () => {
      live = false;
    };
  }, [localOnly]);

  return (
    <ScrollView testID="you-plus-scroll">
      <PlusPage billingReady={billingReady} onSignIn={() => router.push('/account' as never)} />
    </ScrollView>
  );
}
