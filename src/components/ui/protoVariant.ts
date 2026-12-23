/**
 * PROTOTYPE ONLY (the chart A/B test of 2026-12-22): which design a screenshot
 * run asked for. Development web builds only; removed once a design is chosen.
 */
export type ProtoKey = 'chart' | 'counts' | 'chips' | 'fold';

export function protoVariant(key: ProtoKey): string | null {
  if (__DEV__ !== true) return null;
  try {
    const store = (globalThis as { localStorage?: { getItem(k: string): string | null } }).localStorage;
    return store?.getItem(`proto.${key}`) ?? null;
  } catch {
    return null;
  }
}
