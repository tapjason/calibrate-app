import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';

import { AdvancedPage } from '@/components/settings/AdvancedPage';

/** You, then Advanced (1.2.0): usage stats, Export, and in development the test data. */
export default function AdvancedScreen() {
  const router = useRouter();
  return (
    <ScrollView testID="you-advanced-scroll">
      <AdvancedPage
        // Development builds only: the way to /dev/seed's demo data and
        // playtest profiles on the iPhone, which has no address bar.
        onOpenDevTools={__DEV__ ? () => router.push('/dev/seed' as never) : undefined}
      />
    </ScrollView>
  );
}
