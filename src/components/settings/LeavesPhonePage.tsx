import { StyleSheet, Text, View } from 'react-native';

import {
  LEAVES_PHONE_POLICY_LINK,
  leavesPhoneSections,
} from '@/components/settings/leavesPhoneCopy';
import { openPrivacyPolicy } from '@/components/settings/openPrivacyPolicy';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { useCoachGate } from '@/components/stats/coachGate';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { colors, space, type } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { selectUsageStatsOn, useSettingsStore } from '@/store/settingsStore';

/**
 * You, then Privacy, then What leaves this phone (1.3.0, C4): plain
 * statements of what stays and what is sent, chosen from this phone's state
 * as it is now (the age range, who is signed in, Plus, whether the Coach can
 * send, usage counts), read from the stores and worded in leavesPhoneCopy.ts.
 * The Coach's line follows the Coach panel's own rule (`useCoachGate`): only
 * where the panel offers "Get feedback", never for the switch alone. Built
 * as How scoring works is: a heading over its paragraphs, each statement one
 * paragraph; the route scrolls it, so every line is reachable at the largest
 * text. Under the headings, the policy, as Help opens it.
 *
 * Nothing while the sign-in state is still loading: a guest's lines would be
 * untrue of an account.
 */
export function LeavesPhonePage() {
  const localOnly = useAgeStore((s) => s.localOnly);
  const status = useAuthStore((s) => s.status);
  const plus = useEntitlementStore((s) => s.isPlus);
  const coachSends = useCoachGate() === 'ready';
  const usageCountsOn = useSettingsStore(selectUsageStatsOn);
  const sections =
    status === 'loading'
      ? []
      : leavesPhoneSections({
          localOnly,
          signedIn: status === 'authenticated',
          plus,
          coachSends,
          usageCountsOn,
        });

  return (
    <View style={styles.wrap} testID="leaves-phone">
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {section.title}
          </Text>
          {section.lines.map((line) => (
            <Text key={line} style={styles.line} testID="leaves-phone-line">
              {line}
            </Text>
          ))}
        </View>
      ))}
      <SettingsGroup>
        <SettingsRow label={LEAVES_PHONE_POLICY_LINK} onPress={openPrivacyPolicy} testID="leaves-phone-policy" />
      </SettingsGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  // You's pages' margins (PrivacyPage), How scoring works' rhythm.
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  section: { gap: space.md },
  // `lastLineSlack`: a long page, where iOS could leave a paragraph's last
  // line undrawn (How scoring works, 1.3.0).
  heading: { ...type.headline, ...lastLineSlack, color: colors.textPrimary },
  line: { ...type.body, ...lastLineSlack, color: colors.textSecondary },
});
