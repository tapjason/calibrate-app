import { forwardRef, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { APP_NAME } from '@/constants/app';
import { DEFAULT_THEME, type CardTheme } from '@/constants/cardThemes';
import { CARD_MAX_SCALE, FONT_FAMILY } from '@/constants/theme';
import type { BucketStat, ShareCard } from '@/types';

import { cardLeanLine, identityCardSummary } from './cardCopy';
import { contentFit, FIT_WRAP_SLACK } from './cardFit';
import { IdentityCardContent } from './IdentityCardContent';
import { CARD_CANVAS_WIDTH, CARD_RADIUS } from './ScaledCanvas';

interface IdentityCardProps {
  card: ShareCard;
  /**
   * Cosmetic only (Plus). Defaults to the free theme, so this card renders and
   * exports identically whether or not anyone has paid — the artifact is never
   * gated, only its palette.
   */
  theme?: CardTheme;
  /**
   * The user's calibration buckets, for the lean line under the receipt.
   * Said only when the card carries a rating and some range has 10 answers
   * (`showsRanges`): a verdict on a provisional record would be publishing
   * noise.
   */
  buckets?: readonly BucketStat[];
  /**
   * Export shape (DESIGN_SYSTEM §7.5): 'post' is 3:4, the tallest ratio X and
   * iMessage show uncropped; 'story' is 9:16 for Instagram/Snapchat stories.
   * Undefined keeps the compact in-app card.
   */
  format?: CardFormat;
}

export type CardFormat = 'post' | 'story';

/**
 * The shaped card is laid out on one fixed canvas on every phone (roadmap
 * step 53): 360 × 480 for a Post (3:4) and 360 × 640 for a Story (9:16),
 * exported at 3× as 1080 × 1440 and 1080 × 1920, the sizes DESIGN_SYSTEM
 * §7.5 is written for. It used to take the screen's width, so on a 375pt
 * phone the same content overflowed its 3:4 box: the emblem rose over the
 * Shape control and the badges ran into the footer, in the preview and the
 * exported PNG alike. The preview scales the canvas to fit instead
 * (ScaledCanvas), so what you see is what is sent.
 */
export const CARD_CANVAS_HEIGHT: Record<CardFormat, number> = { post: 480, story: 640 };

/** The best tier's emblem above the words, by shape: a tall card gives it more room. */
const HERO_EMBLEM: Record<CardFormat, number> = { post: 88, story: 112 };

/**
 * The category identity card — the app's core shareable artifact.
 *
 * Hierarchy (DESIGN_SYSTEM §7.5), built to read as a thumbnail in a chat
 * thread: the identity line large ("Gold in health"), the contrast line
 * beneath it ("Bronze in finance"), one receipt and under it the chart's
 * read in the first person ("I’m too sure at 80–100%.", the owner's note
 * #61; a five-mark strip and its key until then), then the badges and a
 * footer hook, "Learn when to trust your gut" (D80).
 *
 * Plain Views (and the SVG emblems) so react-native-view-shot rasterises
 * exactly what is on screen. The footer is the growth hook and is never
 * removed — this card is free forever.
 */
export const IdentityCard = forwardRef<View, IdentityCardProps>(function IdentityCard(
  { card, theme = DEFAULT_THEME, buckets = [], format },
  ref,
) {
  // Not until some range has 10 answers (roadmap D58), and never while the
  // rating is provisional.
  const lean = cardLeanLine(card, buckets);
  // A long identity line, five badges and a larger text size can still be
  // taller than the canvas. Then the content shrinks as one piece to fit,
  // rather than spilling into the footer: laid out at the shrunk size, never
  // under a transform, which iOS fills by resampling each text's bitmap (the
  // Post card went soft on the owner's iPhone, 1.1.3). An unseen copy at full
  // size measures how tall the content is, so the fit never feeds back on
  // its own layout.
  const [room, setRoom] = useState({ height: 0, width: 0 });
  const [natural, setNatural] = useState(0);
  const fit = format ? contentFit(room.height, natural) : 1;
  const onRoom = (e: LayoutChangeEvent) => {
    const { height, width } = e.nativeEvent.layout;
    setRoom({ height, width: width ?? 0 });
  };
  const onNatural = (e: LayoutChangeEvent) => setNatural(e.nativeEvent.layout.height);
  const content = {
    card,
    theme,
    lean,
    heroSize: format ? HERO_EMBLEM[format] : null,
  };

  return (
    <View
      ref={ref}
      // One element for a screen reader, in words (roadmap step 45).
      accessible
      accessibilityRole="image"
      accessibilityLabel={identityCardSummary(card, buckets)}
      style={[
        styles.card,
        { backgroundColor: theme.background },
        format && { width: CARD_CANVAS_WIDTH, height: CARD_CANVAS_HEIGHT[format] },
        // Stories keep content inside the middle band so app chrome at the top
        // and the reply bar at the bottom don't cover it.
        format === 'story' && styles.story,
      ]}
      testID="identity-card"
      collapsable={false}
    >
      {/* The shaped formats centre the story and give the best tier's emblem
          the room a tall card has; the compact in-app card stays tight. */}
      <View
        style={format ? styles.body : styles.bodyCompact}
        onLayout={format ? onRoom : undefined}
        testID="card-body"
      >
        <IdentityCardContent
          {...content}
          fit={fit}
          // Shrunk, it keeps the left edge it shares with the footer (playtest
          // 2026-11-08, finding 15) and its full-size line breaks: its width
          // shrinks with everything else.
          style={fit < 1 && room.width > 0 && { width: room.width * fit + FIT_WRAP_SLACK }}
        />
        {format && (
          <IdentityCardContent
            {...content}
            fit={1}
            measuring
            style={styles.measure}
            onLayout={onNatural}
          />
        )}
      </View>

      <View
        style={[
          styles.footer,
          { borderTopColor: theme.divider },
          format && styles.footerPinned,
        ]}
      >
        <Text
          maxFontSizeMultiplier={CARD_MAX_SCALE}
          style={[styles.footerMark, { color: theme.foreground }]}
        >
          {APP_NAME}
        </Text>
        {/* The growth hook: never the faintest line on the card. A question,
            "What are you sharp at?", until D80 (the owner's line since). */}
        <Text
          maxFontSizeMultiplier={CARD_MAX_SCALE}
          style={[styles.footerHook, { color: theme.accent }]}
        >
          Learn when to trust your gut
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS.identity, padding: 24 },
  // The content is centred in the room between the top and the footer. Its
  // bottom margin keeps the footer's 14pt gap when the content fills the room:
  // without it the chips sat on the divider (playtest 2026-11-08, finding 14).
  body: { flex: 1, justifyContent: 'center', marginBottom: 14, overflow: 'hidden' },
  bodyCompact: {},
  // The measuring copy: the body's width, its own height, out of flow and
  // unseen (opacity, not display: none, so it still lays out).
  measure: { left: 0, opacity: 0, pointerEvents: 'none', position: 'absolute', right: 0, top: 0 },
  footer: { borderTopWidth: 1, gap: 2, marginTop: 14, paddingTop: 14 },
  footerPinned: { marginTop: 'auto' },
  story: { paddingVertical: 56 },
  footerMark: { fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: '700' },
  footerHook: { fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '600' },
});
