import { SHARE_SURFACES } from '@/analytics/events';

import { appStoreLink, shareCampaign, type ShareForm } from './link';

const SHARE_FORMS: readonly ShareForm[] = ['text', 'image'];

/** The `ct` values in a link's query, decoded (none when there is no query). */
function campaignTokens(link: string): string[] {
  const query = link.split('?')[1] ?? '';
  return query
    .split('&')
    .filter((pair) => pair.startsWith('ct='))
    .map((pair) => decodeURIComponent(pair.slice('ct='.length)));
}

describe('share links (GROWTH §0, step 1)', () => {
  it('names one campaign per surface and form', () => {
    expect(shareCampaign('card', 'text')).toBe('share-card-text');
    expect(shareCampaign('warmup', 'image')).toBe('share-warmup-image');
  });

  // App Store Connect's limit for a campaign token. Loops over the surfaces
  // the analytics catalogue declares, so a new surface is checked by itself.
  it('keeps every campaign within 30 characters', () => {
    for (const surface of SHARE_SURFACES) {
      for (const form of SHARE_FORMS) {
        const campaign = shareCampaign(surface, form);
        expect(campaign.length).toBeLessThanOrEqual(30);
        expect(campaign).toMatch(/^[a-z-]+$/);
      }
    }
  });

  it('carries every campaign as ct with a provider token, and no ct without one', () => {
    for (const surface of SHARE_SURFACES) {
      for (const form of SHARE_FORMS) {
        const campaign = shareCampaign(surface, form);

        const counted = appStoreLink(campaign, { id: '6740000000', providerToken: '118000' });
        expect(counted).not.toBeNull();
        expect(campaignTokens(counted as string)).toEqual([campaign]);

        const bare = appStoreLink(campaign, { id: '6740000000', providerToken: null });
        expect(bare).not.toBeNull();
        expect(campaignTokens(bare as string)).toEqual([]);
      }
    }
  });

  it('is null without an App Store id', () => {
    expect(appStoreLink('share-card-text', { id: null, providerToken: null })).toBeNull();
    expect(appStoreLink('share-card-text', { id: null, providerToken: '123' })).toBeNull();
  });

  it("uses the app's own id (App Store Connect record, 2026-11-07)", () => {
    expect(appStoreLink('share-card-text')).toMatch(
      /^https:\/\/apps\.apple\.com\/app\/apple-store\/id6831917395/,
    );
  });

  it("the configured link is the one App Store Connect generated (2026-11-23)", () => {
    expect(appStoreLink(shareCampaign('card', 'text'))).toBe(
      'https://apps.apple.com/app/apple-store/id6831917395?pt=129758335&ct=share-card-text&mt=8',
    );
  });

  it('links to the product page without a campaign until there is a provider token', () => {
    expect(appStoreLink('share-card-text', { id: '6740000000', providerToken: null })).toBe(
      'https://apps.apple.com/app/apple-store/id6740000000',
    );
  });

  it("builds Apple's campaign link: pt, ct, mt=8", () => {
    expect(appStoreLink('share-card-text', { id: '6740000000', providerToken: '118000' })).toBe(
      'https://apps.apple.com/app/apple-store/id6740000000?pt=118000&ct=share-card-text&mt=8',
    );
  });
});
