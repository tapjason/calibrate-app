import { ScrollView } from 'react-native';

import { LeavesPhonePage } from '@/components/settings/LeavesPhonePage';

/**
 * You, then Privacy, then What leaves this phone (1.3.0, C4). It scrolls, so
 * every statement is reachable at the largest text.
 */
export default function WhatLeavesScreen() {
  return (
    <ScrollView testID="you-what-leaves-scroll">
      <LeavesPhonePage />
    </ScrollView>
  );
}
