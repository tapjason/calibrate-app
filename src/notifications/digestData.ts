// What a weekly digest carries, read by the digest's planner (./digest.ts)
// and by the scheduler's tap routing and lock-screen clean-up (./scheduler.ts).
// Its own module so neither of those two imports the other.
//
// 1.3.0 B2 (D91 as the audit rulings revised it, round 3 ruling 5): the digest
// is four dated one-shot requests, the next digest moment and the three after
// it. The next one keeps the identifier the repeating digest of 1.2.x had, so
// the first plan of 1.3.0 replaces that request in place; the other three are
// new (docs/app-profile.md §8: notification identifiers are never changed,
// only added to).

/** The next digest: the one identifier 1.2.x's repeating digest used. */
export const DIGEST_NOTIFICATION_ID = 'calibrate-weekly-digest';

/** How many dated digests are planned ahead: they stop four weeks after the app was last opened (D91). */
export const DIGEST_WEEKS_AHEAD = 4;

/** The digests' identifiers, the next first: `calibrate-weekly-digest`, then `-2`, `-3`, `-4`. */
export const DIGEST_NOTIFICATION_IDS: readonly string[] = Array.from(
  { length: DIGEST_WEEKS_AHEAD },
  (_, i) => (i === 0 ? DIGEST_NOTIFICATION_ID : `${DIGEST_NOTIFICATION_ID}-${i + 1}`),
);

/**
 * Whether a pending request is one of the digest's, this build's or any
 * build's (a later one planning more or fewer weeks): the plan cancels any it
 * doesn't want.
 */
export function isDigestIdentifier(identifier: string): boolean {
  return (
    identifier === DIGEST_NOTIFICATION_ID ||
    new RegExp(`^${DIGEST_NOTIFICATION_ID}-\\d+$`).test(identifier)
  );
}

/**
 * Where a tap on a digest that announces the week leads: the Share sheet on
 * "This week". The sheet decides the window (the announced week while Today's
 * "Your week" row shows, the last seven days otherwise), so a late tap needs
 * no case of its own (round 3 ruling 5).
 */
export const WEEK_RECAP_PATH = '/share?tab=week';

/**
 * The data a digest carries. Every one: `kind` and `fireAt`, the instant it
 * fires (ISO), which the plan compares pending requests by (an expo DATE
 * trigger reads back from iOS as an interval in seconds from when it was set,
 * never as a date). One that announces the week adds `recap: true` and the
 * week's `[weekStart, weekEnd)` (ISO; `weekEnd` is `fireAt`).
 */
export type DigestData =
  | { kind: 'digest'; fireAt: string }
  | { kind: 'digest'; recap: true; weekStart: string; weekEnd: string; fireAt: string };

/** True, read loosely: iOS may hand a stored boolean back as 1. */
function isTrue(value: unknown): boolean {
  return value === true || value === 1;
}

/**
 * Whether a delivered or tapped notification is a digest that announces the
 * week (`recap`): its tap opens the week's recap, and the app lock turning on
 * takes it off the lock screen (it may show the week's outcome counts). A
 * digest from an older build has no `recap`, and opens the app as before.
 */
export function isWeekRecapDigest(data: Record<string, unknown> | null | undefined): boolean {
  return data?.kind === 'digest' && isTrue(data.recap);
}

/**
 * A notification response's key for routing once (scheduler.ts): the
 * identifier, and for a digest the instant it fired too, since the next
 * digest's identifier is the same every week and a long-lived process would
 * otherwise route only the first week's tap.
 */
export function responseKey(request: {
  identifier: string;
  content: { data?: Record<string, unknown> | null };
}): string {
  const data = request.content.data;
  if (data?.kind !== 'digest') return request.identifier;
  const when =
    typeof data.fireAt === 'string' ? data.fireAt : typeof data.weekEnd === 'string' ? data.weekEnd : '';
  return `${request.identifier}|${when}`;
}
