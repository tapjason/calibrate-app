import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { LockMethodName, LockSupportState } from '@/components/settings/lockCopy';

/** What the phone has for the app lock: what it can do, how it unlocks, and its passcode page's name. */
export interface LockInfo {
  support: LockSupportState;
  method: LockMethodName;
  /** The passcode page's name in iOS Settings ("Face ID & Passcode"). */
  page: string;
}

/**
 * Reads what the phone has for the lock. Passed in by the route, which
 * composes it from src/lock/appLock.ts (the only module that talks to
 * expo-local-authentication), so the pages read no service themselves.
 * Never rejects.
 */
export type ReadLock = () => Promise<LockInfo>;

/**
 * What the phone has for the lock, read on mount and again each time the
 * app comes back to the front (a passcode is set or removed in iOS
 * Settings). Null until the first read, and while there is no reader, which
 * reads as a build that can't lock. `setSupport` takes what a tap on the
 * switch found ("no passcode" since the page was drawn).
 */
export function useLockInfo(read: ReadLock | undefined): {
  info: LockInfo | null;
  setSupport: (support: LockSupportState) => void;
} {
  const [info, setInfo] = useState<LockInfo | null>(null);

  useEffect(() => {
    if (!read) return undefined;
    let live = true;
    const refresh = async () => {
      const next = await read();
      if (live) setInfo(next);
    };
    void refresh();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refresh();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [read]);

  const setSupport = useCallback(
    (support: LockSupportState) => setInfo((prev) => (prev ? { ...prev, support } : prev)),
    [],
  );
  return { info, setSupport };
}
