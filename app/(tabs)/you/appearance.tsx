import { ScrollView } from 'react-native';

import { AppearancePage } from '@/components/settings/AppearancePage';

/** You, then Appearance (1.2.0, D84). */
export default function AppearanceScreen() {
  return (
    <ScrollView testID="you-appearance-scroll">
      <AppearancePage />
    </ScrollView>
  );
}
