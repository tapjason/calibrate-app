import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';

import { HelpPage } from '@/components/settings/HelpPage';

/** You, then Help (1.2.0). How scoring works stays a sheet on the root stack. */
export default function HelpScreen() {
  const router = useRouter();
  return (
    <ScrollView testID="you-help-scroll">
      <HelpPage onOpenScoring={() => router.push('/scoring' as never)} />
    </ScrollView>
  );
}
