// Presentation helper for the Day-0 share card: the Warmup's counts shaped as an invitation for a chat thread. Pure and testable.
//
// DESIGN_SYSTEM §7.5 / rule 0.10: Share is never empty. Before any real
// prediction resolves, the Warmup result *is* the card — "5 of 10 right.
// I was 77% sure. How sure are you?". It is labelled a warm-up so it can't pass
// for a real calibration rating (CLAUDE.md: Warmup results never mix with real stats).

import { APP_NAME } from '@/constants/app';
import type { WarmupResult } from '@/types';

export interface WarmupCardCopy {
  eyebrow: string;
  headline: string;
  receipt: string;
  context: string;
}

/**
 * Null when there is nothing honest to show — no answers, no card.
 * `laterOn`: there's a category card now, so "Real predictions next." would
 * read oddly weeks or months on (D62, blind playtest 2026-11-13d, finding 11).
 */
export function warmupCardCopy(
  result: WarmupResult | null,
  laterOn = false,
): WarmupCardCopy | null {
  if (!result || result.answered === 0) return null;
  const stated = Math.round(result.mean_confidence);
  const n = result.answered;
  const right = Math.round(result.accuracy * n);
  return {
    eyebrow: 'My calibration warm-up',
    // The counts as an invitation, not a personality (roadmap D18 (5)).
    headline: `${right} of ${n} right`,
    receipt: `I was ${stated}% sure. How sure are you?`,
    context: `${n} ${n === 1 ? 'question' : 'questions'}.${laterOn ? '' : ' Real predictions next.'}`,
  };
}

/**
 * The Warm-up card as text (1.3.0 C2), so its share can carry the App Store
 * link an image can't: the card's own lines in its order, first person as the
 * card is, the eyebrow beside the name in its footer as the category card's
 * text opens ("My calibration · Fairly Sure"). Nothing the card doesn't say.
 *
 *   My calibration warm-up · Fairly Sure
 *   5 of 10 right
 *   I was 77% sure. How sure are you?
 *   10 questions. Real predictions next.
 *   https://apps.apple.com/app/apple-store/id…?pt=…&ct=share-warmup-text&mt=8
 *
 * The link (`appStoreLink(shareCampaign('warmup', 'text'))`) is the last
 * line, and absent while the app has no App Store id.
 */
export function warmupShareText(copy: WarmupCardCopy, link: string | null = null): string {
  const lines = [`${copy.eyebrow} · ${APP_NAME}`, copy.headline, copy.receipt, copy.context];
  if (link) lines.push(link);
  return lines.join('\n');
}
