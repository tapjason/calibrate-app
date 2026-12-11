// Whether this phone's database shows the app was used before (1.3.0, plan
// A4). The settings store asks once, at a launch that finds no settings
// record, to tell a fresh install (which records the current privacy notice
// version without showing it) from an earlier build that never wrote a
// settings record (which is shown the notice).
//
// Layer rule: L2. Pure SQL; reads whether a row exists, never what it holds.

import type { HasEarlierUseOnDevice } from '@/types';

import { getDb } from './client';

/**
 * Where any earlier use leaves a row: the Warm-up finished (`warmup_results`)
 * or begun (`warmup_progress`, from the first pick), a prediction under any
 * account, a deletion's tombstone (a record emptied by deleting it all), and
 * a trivia answer. Not the usage-count queue (`analytics_events`), the age
 * band or the entitlement mirror: a fresh install can write those during its
 * own first launch, before the settings are read.
 */
export const EARLIER_USE_TABLES = [
  'warmup_results',
  'warmup_progress',
  'predictions',
  'prediction_deletions',
  'practice_answers',
] as const;

export const hasEarlierUseOnDevice: HasEarlierUseOnDevice = async () => {
  const db = getDb();
  for (const table of EARLIER_USE_TABLES) {
    const row = await db.get<{ one: number }>(`SELECT 1 AS one FROM ${table} LIMIT 1`);
    if (row) return true;
  }
  return false;
};
