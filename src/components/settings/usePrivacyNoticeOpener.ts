import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

import { LAUNCH_HOLD_MS, LAUNCH_OUT_MS } from '@/components/launch/LaunchScreen';
import { privacyNoticeFor } from '@/components/settings/privacyNoticeCopy';
import { useLockStore } from '@/store/lockStore';
import { selectPrivacyNoticeDue, useSettingsStore } from '@/store/settingsStore';

/** The notice's sheet (app/privacy-notice.tsx). */
export const PRIVACY_NOTICE_PATH = '/privacy-notice';

/**
 * How long Today has to stand, nothing over it, before the notice comes up:
 * past the launch page's hold and fade (LaunchScreen), so the sheet rises
 * over Today rather than under the page, and past a sheet's closing slide
 * when one was open, so two never move at once.
 */
export const PRIVACY_NOTICE_DELAY_MS = LAUNCH_HOLD_MS + LAUNCH_OUT_MS + 200;

/**
 * Opens the privacy-change notice (1.3.0, A4) once in a run, when it is due
 * (`selectPrivacyNoticeDue`: never before the settings are read, never on a
 * fresh install or after an Erase) and the person is on Today with nothing
 * over it:
 *
 *   - after the launch is decided (`launched`: the first-run redirect to the
 *     Warm-up is made before it), so never over the Warm-up; someone in the
 *     Warm-up sees it on reaching Today;
 *   - after the app lock: not while locked, nor under the lock's cover;
 *   - not over another sheet: Today's address is "/" only while nothing is
 *     presented on it (Resolve, Log, Share and the rest have their own), and
 *     another tab has its own.
 *
 * Any change in those while it waits starts the wait again. Called by the
 * root layout, the one place that knows the launch is decided. The same for
 * everyone, guests and local-only phones included: it reads nothing else.
 */
export function usePrivacyNoticeOpener(launched: boolean, delayMs: number = PRIVACY_NOTICE_DELAY_MS): void {
  const router = useRouter();
  const pathname = usePathname();
  const due = useSettingsStore(selectPrivacyNoticeDue);
  const locked = useLockStore((s) => s.locked);
  const covered = useLockStore((s) => s.covered);
  const opened = useRef(false);
  const ready = launched && due && !locked && !covered && pathname === '/' && privacyNoticeFor() !== null;

  useEffect(() => {
    if (!ready || opened.current) return undefined;
    const timer = setTimeout(() => {
      opened.current = true;
      router.push(PRIVACY_NOTICE_PATH as never);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [ready, delayMs, router]);
}
