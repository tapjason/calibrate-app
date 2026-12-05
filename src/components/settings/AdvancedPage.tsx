import { StyleSheet, View } from 'react-native';

import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { useCsvExport } from '@/components/settings/useCsvExport';
import { UsageStatsSwitch } from '@/components/settings/UsageStatsSwitch';
import {
  DEV_TOOLS_LABEL,
  EXPORT_FOOTER,
  USAGE_LINE_GUEST,
  USAGE_LINE_SIGNED_IN,
} from '@/components/settings/youCopy';
import { Button } from '@/components/ui/Button';
import { space } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';

interface AdvancedPageProps {
  /** Development builds only: the demo data and playtest profiles (/dev/seed). */
  onOpenDevTools?: () => void;
}

/**
 * You, then Advanced (1.2.0, inventory rows 56–62; Advanced stays, the
 * owner's call of 2026-11-25, confirmed 2026-12-04).
 *
 *   - Usage stats, the same setting as the Warm-up's and the sign-in screen's
 *     switch, through the one `UsageStatsSwitch` (its rule: off by default on
 *     a phone in Canada until chosen, D72 (b); a choice holds whatever the
 *     region). Its line by sign-in state (row 57). Gone under the under-13
 *     rule (D70), where nothing is counted; the stored choice is left alone.
 *   - Export predictions (CSV), free (roadmap D31): a row that acts in place,
 *     the export symbol at its end; a failure takes the footer's place.
 *   - In a development build, the way to the test data, at the foot (row 3).
 */
export function AdvancedPage({ onOpenDevTools }: AdvancedPageProps) {
  const localOnly = useAgeStore((s) => s.localOnly);
  const signedIn = useAuthStore((s) => s.status === 'authenticated');
  const { exporting, message, run } = useCsvExport();
  return (
    <View style={styles.wrap}>
      {!localOnly && (
        <SettingsGroup>
          <UsageStatsSwitch
            noteOn={signedIn ? USAGE_LINE_SIGNED_IN : USAGE_LINE_GUEST}
            titled
            rowStyle={styles.usageRow}
            testID="toggle-analytics"
          />
        </SettingsGroup>
      )}

      <SettingsGroup footer={message ?? EXPORT_FOOTER}>
        <SettingsRow
          label={exporting ? 'Preparing…' : 'Export predictions (CSV)'}
          onPress={() => void run()}
          chevron={false}
          trailingIcon={{ sf: 'square.and.arrow.up', ion: 'share-outline' }}
          tone="action"
          disabled={exporting}
          testID="settings-export"
        />
      </SettingsGroup>

      {onOpenDevTools && (
        <Button label={DEV_TOOLS_LABEL} variant="secondary" onPress={onOpenDevTools} testID="you-dev-seed" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  // A switch row's padding and height (§7.21), for the shared switch.
  usageRow: { minHeight: 48, paddingHorizontal: space.lg, paddingVertical: space.md },
});
