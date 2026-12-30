// An expected count in words, shared by Wrapped, practice, the chart's
// headline (roadmap D57) and the weekly digest (1.3.0 B2). Pure, and no
// component file behind it, so a component (L6) and a service (L5,
// src/notifications) can both read it: moved here from
// src/components/stats/expectedPhrase.ts, which re-exports it.

import { localCount } from './localCount';

/**
 * An expected count for reading: "about 2", "2 or 3", "about 14", "less than
 * 1". Below 10 a count near a half says both neighbours, as the confidence
 * readout does ("8 or 9 times in 10"): 2.45 read as "about 2" to one blind
 * tester, and "about 1.5" puzzled another (2026-10-09). From 10, whole numbers,
 * grouped as every count is: "about 1,179".
 * No-break spaces keep the number with its words.
 */
export function expectedPhrase(expected: number): string {
  const half = Math.round(expected * 2) / 2;
  if (expected === 0) return 'none';
  if (half < 1) return 'less than 1';
  if (expected < 10 && half % 1 !== 0) {
    const lo = Math.floor(half);
    return `${lo} or ${lo + 1}`;
  }
  return `about ${localCount(Math.round(expected))}`;
}
