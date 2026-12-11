import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrivacyNoticeSheet } from '@/components/settings/PrivacyNoticeSheet';
import { colors } from '@/constants/theme';

/**
 * The privacy-change notice (1.3.0, A4), a sheet over Today, opened once by
 * the root layout (`usePrivacyNoticeOpener`). OK, a swipe down or the policy
 * link marks it seen.
 */
export default function PrivacyNoticeScreen() {
  const router = useRouter();
  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/' as never);
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <PrivacyNoticeSheet onClose={close} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.canvas, flex: 1 },
});
