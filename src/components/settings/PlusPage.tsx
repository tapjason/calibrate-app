import { useEffect, useLayoutEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';

import { LOCAL_ONLY_PAYWALL_BODY, LOCAL_ONLY_PAYWALL_MANAGE } from '@/components/age/localOnlyCopy';
import { noticeText } from '@/components/paywall/paywallCopy';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import { SettingsToggleRow } from '@/components/settings/SettingsToggleRow';
import { COACH_DISCLOSURE, COACH_SIGN_IN_FOOTER, plusLead } from '@/components/settings/youCopy';
import { colors, space, type } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { usePaywallStore } from '@/store/paywallStore';
import { useSettingsStore } from '@/store/settingsStore';

interface PlusPageProps {
  /** RevenueCat has started, or is known unavailable: Restore can ask the store. */
  billingReady: boolean;
  /** Sign in (the account sheet), for a subscriber who isn't signed in. */
  onSignIn: () => void;
}

/**
 * You, then Fairly Sure Plus, for a subscriber (1.2.0, inventory rows 21, 23,
 * 53, 53a, 53b, 77): You's Plus row opens it for any source the store
 * reports; a free user's opens the paywall.
 *
 *   - The top line by source: the trial's, or "Coach and Trends are unlocked."
 *   - Coach (AI), its third-party AI disclosure in full in every state
 *     (Guideline 5.1.2(i)); the switch is the permission and starts off. A
 *     subscriber who isn't signed in gets "Sign in", since Coach runs on the
 *     server, which needs to know who is asking.
 *   - Manage subscription, Apple's sheet or page (never for Lifetime: nothing
 *     renews), and Restore purchases, which stays reachable (Guideline 3.1.1),
 *     with the store's answer said under it, as on the paywall.
 *
 * A free user who reaches it (a lapse while it's open) keeps only Restore.
 * Under the under-13 rule (D70), only the paywall's words for it: nothing
 * here can reach the store.
 */
export function PlusPage({ billingReady, onSignIn }: PlusPageProps) {
  const isPlus = useEntitlementStore((s) => s.isPlus);
  const source = useEntitlementStore((s) => s.entitlement.source);
  const localOnly = useAgeStore((s) => s.localOnly);
  const status = useAuthStore((s) => s.status);
  const accountsAvailable = useAuthStore((s) => s.accountsAvailable);
  const coachEnabled = useSettingsStore((s) => s.coachEnabled);
  const setCoachEnabled = useSettingsStore((s) => s.setCoachEnabled);
  const restoring = usePaywallStore((s) => s.restoring);
  const notice = usePaywallStore((s) => s.notice);
  const restore = usePaywallStore((s) => s.restore);
  const manageSubscription = usePaywallStore((s) => s.manageSubscription);
  const clearNotice = usePaywallStore((s) => s.clearNotice);

  // A notice is the outcome of something done on this visit: one still in
  // the store (the paywall's, earlier) goes before the first paint.
  useLayoutEffect(() => {
    clearNotice();
  }, [clearNotice]);
  // Said aloud when it appears, once per change (as the paywall does).
  const spoken = useRef(notice);
  useEffect(() => {
    if (notice === spoken.current) return;
    spoken.current = notice;
    const words = noticeText(notice);
    if (words) AccessibilityInfo.announceForAccessibility(words);
  }, [notice]);

  if (localOnly) {
    return (
      <View style={styles.wrap} testID="plus-local-only">
        <Text style={styles.lead}>{LOCAL_ONLY_PAYWALL_BODY}</Text>
        <Text style={styles.lead}>{LOCAL_ONLY_PAYWALL_MANAGE}</Text>
      </View>
    );
  }

  const guest = status === 'guest' && accountsAvailable;
  const words = noticeText(notice);

  return (
    <View style={styles.wrap}>
      {isPlus && (
        <Text style={styles.lead} testID="plus-lead">
          {plusLead(source)}
        </Text>
      )}

      {isPlus && (
        <SettingsGroup footer={guest ? COACH_SIGN_IN_FOOTER : null}>
          <SettingsToggleRow
            label="Coach (AI)"
            description={COACH_DISCLOSURE}
            value={coachEnabled}
            onValueChange={(v) => void setCoachEnabled(v)}
            testID="toggle-coach"
          />
          {guest && <SettingsRow label="Sign in" onPress={onSignIn} testID="plus-coach-sign-in" />}
        </SettingsGroup>
      )}

      <View>
        <SettingsGroup>
          {isPlus && source !== 'lifetime' && (
            <SettingsRow
              label="Manage subscription"
              onPress={() => void manageSubscription()}
              testID="plus-manage"
            />
          )}
          <SettingsRow
            label={restoring ? 'Restoring…' : 'Restore purchases'}
            onPress={() => void restore()}
            chevron={false}
            tone="action"
            disabled={restoring || !billingReady}
            testID="plus-restore"
          />
        </SettingsGroup>
        {words && (
          <Text style={styles.notice} testID="plus-notice">
            {words}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  // The page's lead, inset as a group's footer is.
  lead: { ...type.subhead, color: colors.textSecondary, paddingHorizontal: space.lg },
  notice: {
    ...type.footnote,
    color: colors.textSecondary,
    marginTop: space.sm,
    paddingHorizontal: space.lg,
  },
});
