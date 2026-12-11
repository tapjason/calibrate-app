import { useAgeStore } from '@/store/ageStore';
import { useAuthStore, type AuthStatus } from '@/store/authStore';
import { useEntitlementStore } from '@/store/entitlementStore';
import { useSettingsStore } from '@/store/settingsStore';

/**
 * Where the Coach stands on this phone, in the order the Coach panel checks:
 * - `local-only`: the under-13 rule (D70); no Coach, no request possible.
 * - `free`: no Plus.
 * - `needs-sign-in`: Plus on a guest; the server answers 401 without a session.
 * - `off`: the Coach's switch, on the Plus page, is off.
 * - `ready`: the panel offers "Get feedback"; the only state in which the
 *   Coach can send anything.
 *
 * One rule for the panel and for You, Privacy, What leaves this phone, so the
 * page never describes a Coach the panel won't run (web playtest of 1.3.0: a
 * guest with Plus and the switch on read the Coach's sentence).
 */
export type CoachGate = 'local-only' | 'free' | 'needs-sign-in' | 'off' | 'ready';

export interface CoachGateInputs {
  localOnly: boolean;
  isPlus: boolean;
  authStatus: AuthStatus;
  coachEnabled: boolean;
}

export function coachGate({ localOnly, isPlus, authStatus, coachEnabled }: CoachGateInputs): CoachGate {
  if (localOnly) return 'local-only';
  if (!isPlus) return 'free';
  if (authStatus === 'guest') return 'needs-sign-in';
  if (!coachEnabled) return 'off';
  return 'ready';
}

/** `coachGate` over the stores as they are now. */
export function useCoachGate(): CoachGate {
  const localOnly = useAgeStore((s) => s.localOnly);
  const isPlus = useEntitlementStore((s) => s.isPlus);
  const authStatus = useAuthStore((s) => s.status);
  const coachEnabled = useSettingsStore((s) => s.coachEnabled);
  return coachGate({ localOnly, isPlus, authStatus, coachEnabled });
}
