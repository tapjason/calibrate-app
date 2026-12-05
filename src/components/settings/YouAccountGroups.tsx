import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';

import {
  LOCAL_ONLY_FROZEN_FOOTER,
  LOCAL_ONLY_GUEST_FOOTER,
  LOCAL_ONLY_GUEST_ROW,
  LOCAL_ONLY_GUEST_WHERE,
} from '@/components/age/localOnlyCopy';
import { SettingsGroup } from '@/components/settings/SettingsGroup';
import { SettingsRow } from '@/components/settings/SettingsRow';
import {
  BACKED_UP_FOOTER,
  SIGN_IN_SUB,
  SIGN_OUT_ANYWAY_TITLE,
  unsyncedSignOutLine,
} from '@/components/settings/youCopy';
import { appLocked } from '@/components/ui/appLocked';
import { askToConfirm } from '@/components/ui/askToConfirm';
import { colors, space, type } from '@/constants/theme';
import { useAgeStore } from '@/store/ageStore';
import { useAuthStore } from '@/store/authStore';

interface YouAccountGroupsProps {
  /** Sign in (the account sheet). */
  onOpenAccount: () => void;
  /** Delete account, or a guest's Erase (the confirmation screen). */
  onOpenDelete: () => void;
}

/**
 * The account, at the foot of You (1.2.0, inventory rows 4–18 and 68–70).
 * Who is signed in is said once, in the summary's account line (row 12).
 *
 *   - A guest: "Sign in" with "Back up and use on another phone.", hidden on
 *     a build with no Supabase config, where accounts can't exist.
 *   - Signed in: "Sign out", over what signing out does (D69 (a)): the
 *     account's predictions leave this phone after one more sync, and come
 *     back with a sign-in. It asks first only when signing out would lose
 *     something for good, in a system alert, with the counts.
 *   - Then the way out, alone in red: Erase (a guest) or Delete account, one
 *     tap from You (Guideline 5.1.1(v)); hidden while the sign-in state loads.
 *
 * Under the under-13 rule (roadmap D70): a guest gets one static row, "Kept
 * on this phone", with the two-paragraph explanation word for word (shown on
 * any build, accounts or not); an account signed in before is frozen, Sign
 * out kept with the frozen footer. Never a way to sign in.
 */
export function YouAccountGroups({ onOpenAccount, onOpenDelete }: YouAccountGroupsProps) {
  const accountsAvailable = useAuthStore((s) => s.accountsAvailable);
  const status = useAuthStore((s) => s.status);
  const pending = useAuthStore((s) => s.pending);
  const signOut = useAuthStore((s) => s.signOut);
  const localOnly = useAgeStore((s) => s.localOnly);
  // Sign-out can wait about 15 seconds with no connection (the server's
  // turn, then this phone's own), so the row says it's working, and a
  // failure is said rather than dropped.
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const onSignOut = async (discardUnsynced = false) => {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      const outcome = await (discardUnsynced ? signOut({ discardUnsynced: true }) : signOut());
      // Ended on this phone, whether or not the server heard (`localOnly`):
      // nothing to say, the page moves to signed out by itself.
      if (outcome.ok) return;
      if ('unsynced' in outcome) {
        // Nothing changed yet: still signed in. Asked in a system alert,
        // whose destructive button does nothing while the app is locked (the
        // alert sits above the lock screen; security review, 2026-11-18).
        // Confirming goes again, discarding what it named; if more is at
        // stake by then, the store asks again with the new counts and so does
        // this, each time (round 6, N2).
        askToConfirm(SIGN_OUT_ANYWAY_TITLE, unsyncedSignOutLine(outcome), 'Sign out', () => {
          if (appLocked()) return;
          void onSignOut(true);
        });
        return;
      }
      // Still signed in, in the store's own words, shown and said alike.
      setSignOutError(outcome.error);
      AccessibilityInfo.announceForAccessibility(outcome.error);
    } finally {
      setSigningOut(false);
    }
  };

  let account = null;
  if (localOnly && status !== 'authenticated') {
    account = (
      <SettingsGroup footer={[LOCAL_ONLY_GUEST_FOOTER, LOCAL_ONLY_GUEST_WHERE]}>
        <SettingsRow label={LOCAL_ONLY_GUEST_ROW} testID="settings-local-only" />
      </SettingsGroup>
    );
  } else if (status === 'authenticated' && accountsAvailable) {
    account = (
      <View>
        {/* Frozen (D70, call 3): backup is off, in the spec's words. */}
        <SettingsGroup footer={localOnly ? LOCAL_ONLY_FROZEN_FOOTER : BACKED_UP_FOOTER}>
          <SettingsRow
            label={signingOut ? 'Signing out…' : 'Sign out'}
            onPress={() => void onSignOut()}
            chevron={false}
            tone="action"
            disabled={pending || signingOut}
            testID="settings-sign-out"
          />
        </SettingsGroup>
        {signOutError && (
          <Text style={styles.error} testID="settings-sign-out-error">
            {signOutError}
          </Text>
        )}
      </View>
    );
  } else if (accountsAvailable) {
    account = (
      <SettingsGroup>
        <SettingsRow label="Sign in" sub={SIGN_IN_SUB} onPress={onOpenAccount} testID="settings-sign-in" />
      </SettingsGroup>
    );
  }

  return (
    <>
      {account && <View testID="settings-account">{account}</View>}
      {status !== 'loading' && (
        <SettingsGroup>
          <SettingsRow
            label={status === 'authenticated' ? 'Delete account' : 'Erase your data on this phone'}
            onPress={onOpenDelete}
            chevron={false}
            tone="destructive"
            testID="settings-delete"
          />
        </SettingsGroup>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // The app's error style (Sign in, Delete account), under its group and
  // inset as the group's footer is. 5.2:1 on canvas in light.
  error: {
    ...type.subhead,
    color: colors.destructive,
    marginTop: space.sm,
    paddingHorizontal: space.lg,
  },
});
