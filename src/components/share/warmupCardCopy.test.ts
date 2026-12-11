import { appStoreLink, shareCampaign } from '@/share/link';
import type { WarmupResult } from '@/types';

import { warmupCardCopy, warmupShareText } from './warmupCardCopy';

const result = (over: Partial<WarmupResult> = {}): WarmupResult => ({
  answered: 10,
  mean_confidence: 76.6,
  accuracy: 0.5,
  mini_score: 70,
  direction: 'overconfident',
  buckets: [],
  ...over,
});

describe('warmupCardCopy', () => {
  it('has nothing to say without answers', () => {
    expect(warmupCardCopy(null)).toBeNull();
    expect(warmupCardCopy(result({ answered: 0 }))).toBeNull();
  });

  it('turns the verdict into a first-person receipt', () => {
    expect(warmupCardCopy(result())).toEqual({
      eyebrow: 'My calibration warm-up',
      headline: '5 of 10 right',
      receipt: 'I was 77% sure. How sure are you?',
      context: '10 questions. Real predictions next.',
    });
  });

  it('says the counts whichever way the verdict leans', () => {
    expect(warmupCardCopy(result({ accuracy: 0.9, direction: 'underconfident' }))?.headline).toBe(
      '9 of 10 right',
    );
  });

  // CLAUDE.md: Warmup results never pass for the real rating.
  it('always says it is a warm-up', () => {
    expect(warmupCardCopy(result())?.eyebrow).toMatch(/warm-up/);
  });
});

describe('warmupCardCopy later on (D62)', () => {
  it('drops "Real predictions next." once there is a category card', () => {
    expect(warmupCardCopy(result())?.context).toBe('10 questions. Real predictions next.');
    expect(warmupCardCopy(result(), true)?.context).toBe('10 questions.');
  });
});

// 1.3.0 C2: the Warm-up card as text, so its share carries a counted link.
describe('warmupShareText', () => {
  const link = appStoreLink(shareCampaign('warmup', 'text'));

  it('is the card’s own lines, in its order, then the link with its own campaign', () => {
    const copy = warmupCardCopy(result())!;
    expect(warmupShareText(copy, link)).toBe(
      [
        'My calibration warm-up · Fairly Sure',
        '5 of 10 right',
        'I was 77% sure. How sure are you?',
        '10 questions. Real predictions next.',
        'https://apps.apple.com/app/apple-store/id6831917395?pt=129758335&ct=share-warmup-text&mt=8',
      ].join('\n'),
    );
    const lines = warmupShareText(copy, link).split('\n');
    expect(lines[lines.length - 1]).toBe(link);
    expect(new URL(lines[lines.length - 1]).searchParams.get('ct')).toBe('share-warmup-text');
  });

  it('says only what the card says, later on too', () => {
    const copy = warmupCardCopy(result(), true)!;
    const lines = warmupShareText(copy, link).split('\n');
    expect(lines.slice(1, -1)).toEqual([copy.headline, copy.receipt, copy.context]);
    expect(lines).not.toContain('10 questions. Real predictions next.');
    // No score, rating or lean: the card has none (D20, D36).
    expect(lines.join('\n')).not.toMatch(/rating|score|lean|overconfident|underconfident/i);
  });

  it('has no link line while the app has no App Store id', () => {
    const none = appStoreLink(shareCampaign('warmup', 'text'), { id: null, providerToken: null });
    expect(none).toBeNull();
    const text = warmupShareText(warmupCardCopy(result())!, none);
    expect(text.split('\n')).toHaveLength(4);
    expect(text).not.toMatch(/https?:/);
  });
});
