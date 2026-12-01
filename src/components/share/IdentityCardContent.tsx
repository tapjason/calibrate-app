import { useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { LensEmblem } from '@/components/ui/LensEmblem';
import { DEFAULT_THEME, type CardTheme } from '@/constants/cardThemes';
import { CARD_MAX_SCALE, FONT_FAMILY, paletteOn } from '@/constants/theme';
import { MIN_N_BAND, type BucketStat, type Direction, type ShareCard } from '@/types';
import { categoryTitle } from '@/store/categoryStore';

import { hiddenLine, shareLines, shareSubline, STRIP_KEY } from './cardCopy';
import { FIT_WRAP_SLACK, scaleSizes, typeFit } from './cardFit';

interface IdentityCardContentProps {
  card: ShareCard;
  theme?: CardTheme;
  buckets?: readonly BucketStat[];
  /** Whether to draw the range strip and its key (`showsRanges`). */
  showStrip: boolean;
  /** The best tier's emblem above the words on a shaped card (88 Post, 112 Story), or none. */
  heroSize: number | null;
  /**
   * The shrink that fits the canvas (`contentFit`), applied to every size on
   * the content: type, spacing, the strip, the chips and the emblems. 1 is the
   * card as designed. Never a transform: iOS draws a transformed text by
   * resampling its bitmap, which went soft on the Post card (1.1.3).
   */
  fit: number;
  /**
   * The content's width at full size (the room's), once it is shrunk: the
   * strip's key, stopped at 11 pt, takes that width at its own factor, so it
   * keeps its two set lines however far the rest shrinks.
   */
  fullWidth?: number;
  /** The strip key's laid-out size, for the measuring copy: its height at full size. */
  onKeyLayout?: (e: LayoutChangeEvent) => void;
  /**
   * The unseen copy, at full size, that measures how tall the content is.
   * Hidden from screen readers and without test ids, so tests and tools find
   * the one card that shows.
   */
  measuring?: boolean;
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
}

const BAND_LOWS = [0, 20, 40, 60, 80] as const;

/**
 * The strip's ends and key, at full size. The smallest type on the card, so
 * the first a shrink takes under 11 pt: they stop there (`typeFit`), and
 * IdentityCard's fit makes room for the key's floored height. (The 13 pt
 * lines, the chips' among them, aren't floored: a chip at its floor would be
 * wider than the fit allows and could wrap the row.)
 */
export const STRIP_TYPE = 12;

/** The styles whose type stops at 11 pt when the content shrinks. */
const FLOORED = ['stripEnd', 'stripKey'] as const;

/** The chips' emblem edge, beside each category's name. */
const CHIP_EMBLEM = 18;

/** Dot colours for the card's own background: light marks on light, dark on dark. */
function marksFor(background: string): Record<Direction, string> {
  const p = paletteOn(background);
  return {
    overconfident: p.overMark,
    underconfident: p.underMark,
    calibrated: p.calibratedMark,
  };
}

/**
 * What the identity card says, between its top and its footer: the best
 * tier's emblem on a shaped card, the identity and contrast lines, the
 * receipt, the range strip and its key, the badges and the hidden line
 * (DESIGN_SYSTEM §7.5). IdentityCard places it and fits it to the canvas.
 */
export function IdentityCardContent({
  card,
  theme = DEFAULT_THEME,
  buckets = [],
  showStrip,
  heroSize,
  fit,
  fullWidth,
  onKeyLayout,
  measuring = false,
  style,
  onLayout,
}: IdentityCardContentProps) {
  const s = useMemo(() => scaleSizes(BASE, fit, FLOORED), [fit]);
  // Stopped at 11 pt, the key is wider than the fit gives the rest: it takes
  // the full width at its own factor, as everything else takes it at the fit,
  // so its lines break where they do at full size. Still inside the body.
  const keyFit = typeFit(STRIP_TYPE, fit);
  const keyWidth =
    keyFit > fit && fullWidth !== undefined && fullWidth > 0
      ? fullWidth * keyFit + FIT_WRAP_SLACK
      : undefined;
  const id = (testID: string) => (measuring ? undefined : testID);
  const { identity, contrast } = shareLines(card);
  const hidden = hiddenLine(card);
  const marks = marksFor(theme.background);
  // Emblems take the palette that reads on this card, fixed so the PNG looks
  // the same from a dark-mode phone (D7).
  const emblemPalette = paletteOn(theme.background);
  const byLow = new Map(buckets.map((b) => [b.low, b]));
  const maxN = buckets.reduce((m, b) => Math.max(m, b.total_resolved), 1);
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

      <Text
        maxFontSizeMultiplier={CARD_MAX_SCALE}
        style={[s.receipt, { color: theme.foreground }]}
      >
        {shareSubline(card)}
      </Text>

      {showStrip && (
        // Labelled and not colour-only (roadmap D47): the row's ends say
        // it runs from how unsure to how sure, and each range's shape
        // says which way it went, as its colour does: a ring on the line,
        // ▲ came true more often than said, ▼ less often. An empty range
        // is a dash, so it can't pass for the ring, and one under 10
        // answers a small grey dot (D58).
        <View style={s.strip} testID={id('card-strip')}>
          <Text
            maxFontSizeMultiplier={CARD_MAX_SCALE}
            style={[s.stripEnd, { color: theme.foreground }]}
          >
            0%
          </Text>
          {BAND_LOWS.map((low) => {
            const b = byLow.get(low);
            const size = b ? 10 + (b.total_resolved / maxN) * 12 : 8;
            // Under 10 answers a range shows no lean, by shape or colour
            // (roadmap D58): a small grey dot, there but not read yet.
            const thin = b !== undefined && b.total_resolved < MIN_N_BAND;
            const box = size + 2;
            return (
              <View
                key={low}
                style={s.stripCell}
                testID={id(`card-strip-${low}-${!b ? 'empty' : thin ? 'thin' : b.direction}`)}
              >
                {!b ? (
                  <View style={[s.stripEmpty, { backgroundColor: theme.muted }]} />
                ) : thin ? (
                  <View style={[s.stripThin, { backgroundColor: theme.muted }]} />
                ) : b.direction === 'calibrated' ? (
                  <View
                    style={{
                      width: size * fit,
                      height: size * fit,
                      borderRadius: (size * fit) / 2,
                      borderWidth: 2.5 * fit,
                      borderColor: marks.calibrated,
                    }}
                  />
                ) : (
                  // Drawn at its own size and shown at the fitted one, as
                  // vectors: the points keep their 1pt inset in proportion.
                  <Svg
                    width={box * fit}
                    height={box * fit}
                    viewBox={shrunk ? `0 0 ${box} ${box}` : undefined}
                  >
                    <Polygon
                      points={
                        b.direction === 'underconfident'
                          ? `${box / 2},1 ${size + 1},${size + 1} 1,${size + 1}`
                          : `1,1 ${size + 1},1 ${box / 2},${size + 1}`
                      }
                      fill={marks[b.direction]}
                    />
                  </Svg>
                )}
              </View>
            );
          })}
          <Text
            maxFontSizeMultiplier={CARD_MAX_SCALE}
            style={[s.stripEnd, { color: theme.foreground }]}
          >
            100%
          </Text>
        </View>
      )}
      {showStrip && (
        // What the marks mean, in the strip's own words (step 173): Sam,
        // colour blind, decoded ▼ only because the chart had told him
        // (blind playtest 2026-11-12f, finding 4). Two lines on purpose,
        // the leans over the rest (1.1.3).
        <Text
          maxFontSizeMultiplier={CARD_MAX_SCALE}
          style={[
            s.stripKey,
            { color: theme.foreground },
            keyWidth !== undefined && { width: keyWidth },
          ]}
          testID={id('card-strip-key')}
          onLayout={onKeyLayout}
        >
          {STRIP_KEY}
        </Text>
      )}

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
  receipt: { fontFamily: FONT_FAMILY, fontSize: 15, lineHeight: 21, marginTop: 6 },
  strip: {
    alignItems: 'center',
    flexDirection: 'row',
    height: 28,
    marginTop: 4,
  },
  stripCell: { alignItems: 'center', flex: 1 },
  // Both stop at 11 pt when the content shrinks (FLOORED; code review
  // 2026-12-01: on a crowded Post card they drew at about 10).
  stripEnd: { fontFamily: FONT_FAMILY, fontSize: STRIP_TYPE, fontWeight: '600' },
  // 12, the strip's ends' size, at full ink: smaller, and the fit-to-canvas
  // shrink took it under 11 in the PNG (code review 2026-11-12).
  stripKey: { fontFamily: FONT_FAMILY, fontSize: STRIP_TYPE, lineHeight: 15, marginTop: 2 },
  stripEmpty: { borderRadius: 1, height: 2, width: 10 },
  stripThin: { borderRadius: 4, height: 8, width: 8 },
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
