import { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { holdRanges } from '@/components/ui/holdRanges';
import { LensEmblem } from '@/components/ui/LensEmblem';
import { DEFAULT_THEME, type CardTheme } from '@/constants/cardThemes';
import { CARD_MAX_SCALE, FONT_FAMILY, paletteOn } from '@/constants/theme';
import type { ShareCard } from '@/types';
import { categoryTitle } from '@/store/categoryStore';

import { hiddenLine, shareLines, shareSubline } from './cardCopy';
import { scaleSizes } from './cardFit';

interface IdentityCardContentProps {
  card: ShareCard;
  theme?: CardTheme;
  /**
   * The card's read of its ranges under the receipt (`cardLeanLine`), or null
   * for none.
   */
  lean: string | null;
  /** The best tier's emblem above the words on a shaped card (88 Post, 112 Story), or none. */
  heroSize: number | null;
  /**
   * The shrink that fits the canvas (`contentFit`), applied to every size on
   * the content: type, spacing, the chips and the emblems. 1 is the card as
   * designed. Never a transform: iOS draws a transformed text by resampling
   * its bitmap, which went soft on the Post card (1.1.3).
   */
  fit: number;
  /**
   * The unseen copy, at full size, that measures how tall the content is.
   * Hidden from screen readers and without test ids, so tests and tools find
   * the one card that shows.
   */
  measuring?: boolean;
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
}

/** The chips' emblem edge, beside each category's name. */
const CHIP_EMBLEM = 18;

/**
 * What the identity card says, between its top and its footer: the best
 * tier's emblem on a shaped card, the identity and contrast lines, the
 * receipt and its lean line, the badges and the hidden line (DESIGN_SYSTEM
 * §7.5). IdentityCard places it and fits it to the canvas.
 */
export function IdentityCardContent({
  card,
  theme = DEFAULT_THEME,
  lean,
  heroSize,
  fit,
  measuring = false,
  style,
  onLayout,
}: IdentityCardContentProps) {
  const s = useMemo(() => scaleSizes(BASE, fit), [fit]);
  const id = (testID: string) => (measuring ? undefined : testID);
  const { identity, contrast } = shareLines(card);
  const hidden = hiddenLine(card);
  // Emblems take the palette that reads on this card, fixed so the PNG looks
  // the same from a dark-mode phone (D7).
  const emblemPalette = paletteOn(theme.background);
  const shrunk = fit !== 1;

  return (
    <View
      style={[s.content, style]}
      onLayout={onLayout}
      testID={measuring ? 'card-measure' : 'card-content'}
      {...(measuring && {
        'aria-hidden': true,
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants' as const,
      })}
    >
      {heroSize !== null && card.categories[0] && (
        <View style={s.hero} testID={id('card-hero-emblem')}>
          <LensEmblem
            tier={card.categories[0].badge_level}
            size={heroSize}
            displaySize={shrunk ? heroSize * fit : undefined}
            palette={emblemPalette}
            testID={measuring ? 'lens-measure' : undefined}
          />
        </View>
      )}
      <Text maxFontSizeMultiplier={CARD_MAX_SCALE} style={[s.eyebrow, { color: theme.accent }]}>
        My calibration
      </Text>

      <Text
        maxFontSizeMultiplier={CARD_MAX_SCALE}
        style={[s.identity, { color: theme.foreground }]}
        testID={id('card-identity')}
      >
        {identity}
      </Text>
      {contrast && (
        <Text
          maxFontSizeMultiplier={CARD_MAX_SCALE}
          style={[s.contrast, { color: theme.muted }]}
          testID={id('card-contrast')}
        >
          {contrast}
        </Text>
      )}

      {/* The receipt, and under it in the same type the chart's read in the
          first person, its second half. The read replaced the five-mark strip
          and its two-line key, which the owner found ambiguous (his note #61). */}
      <View style={s.receiptBlock}>
        <Text
          maxFontSizeMultiplier={CARD_MAX_SCALE}
          style={[s.receipt, { color: theme.foreground }]}
          testID={id('card-receipt')}
        >
          {shareSubline(card)}
        </Text>
        {lean && (
          <Text
            maxFontSizeMultiplier={CARD_MAX_SCALE}
            style={[s.receipt, { color: theme.foreground }]}
            testID={id('card-lean')}
          >
            {holdRanges(lean)}
          </Text>
        )}
      </View>

      <View style={s.badges}>
        {card.categories.map((c) => (
          <View
            key={c.category}
            testID={id(`card-badge-${c.category}`)}
            style={[s.chip, { borderColor: theme.divider }]}
          >
            <LensEmblem
              tier={c.badge_level}
              size={CHIP_EMBLEM}
              displaySize={shrunk ? CHIP_EMBLEM * fit : undefined}
              palette={emblemPalette}
              testID={measuring ? 'lens-measure' : undefined}
            />
            <Text
              maxFontSizeMultiplier={CARD_MAX_SCALE}
              style={[s.chipLabel, { color: theme.foreground }]}
            >
              {categoryTitle(c.category)}
            </Text>
          </View>
        ))}
      </View>
      {/* Said on the card itself, so a curated card can't pass for the
          whole record (decided 2026-11-03). */}
      {hidden && (
        <Text
          maxFontSizeMultiplier={CARD_MAX_SCALE}
          style={[s.hidden, { color: theme.muted }]}
          testID={id('card-hidden')}
        >
          {hidden}
        </Text>
      )}
    </View>
  );
}

// The card's own sizes, at full size; `scaleSizes` shrinks every one of them
// by the same factor when the content must fit (share cards keep literal
// sizes, DESIGN_SYSTEM §3).
const BASE = StyleSheet.create({
  content: { gap: 8 },
  hero: { marginBottom: 12 },
  eyebrow: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '700', letterSpacing: 0.4 },
  identity: {
    fontFamily: FONT_FAMILY,
    fontSize: 34,
    fontWeight: '700',
    lineHeight: 40,
    marginTop: 4,
  },
  contrast: { fontFamily: FONT_FAMILY, fontSize: 20, fontWeight: '700', lineHeight: 26 },
  // The receipt's 6 above it, on the block, so its lean line follows at the
  // receipt's own line height, as one passage.
  receiptBlock: { marginTop: 6 },
  receipt: { fontFamily: FONT_FAMILY, fontSize: 15, lineHeight: 21 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipLabel: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '700' },
  hidden: { fontFamily: FONT_FAMILY, fontSize: 13, lineHeight: 18 },
});
