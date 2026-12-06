import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { buildShareCard, shareLines } from '@/components/share/cardCopy';
import { LensEmblem } from '@/components/ui/LensEmblem';
import { colors, space, type } from '@/constants/theme';
import { useCategoryStore } from '@/store/categoryStore';
import type { BadgeLevel, CategoryStat, UserStat } from '@/types';

export interface HomeIdentity {
  identity: string;
  contrast: string | null;
  badge: BadgeLevel;
}

/**
 * The identity line for Home (roadmap step 28), from the same helpers as the
 * share card, so the two never disagree. Null until some category has climbed
 * past Guesser: before that it would only repeat "Guesser" every day.
 */
export function homeIdentity(
  userStat: UserStat | null,
  categoryStats: CategoryStat[],
): HomeIdentity | null {
  const card = buildShareCard(userStat, categoryStats);
  const best = card?.categories[0];
  if (!card || !best || best.badge_level === 'guesser') return null;
  return { ...shareLines(card), badge: best.badge_level };
}

/**
 * Past the largest standard text size (1.353×); iOS's accessibility sizes
 * start at 1.786×.
 */
const ACCESSIBILITY_SCALE = 1.5;

/**
 * Scripts written without spaces between words (Thai, Lao, Myanmar, Khmer,
 * kana, Han), which break between characters by design.
 */
const UNSPACED_SCRIPT =
  /[\u0E00-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF66-\uFF9F]/;

/**
 * The identity's words, one a line, at the accessibility text sizes (owner's
 * note #43; the simulator passes of 2026-11-22 and 11-25). On a 375pt screen
 * "Platinum" is wider than the line at title size from AX3, "finance" and
 * "personal" from AX4 and "Bronze" at AX5, and each broke inside the word (a
 * person's own names can be longer). Set one a line, and held to that many
 * lines, a word too wide for its line would need one more, so iOS shrinks the
 * whole line, evenly, until the longest word fits: every word whole, nothing
 * clipped.
 * Null below those sizes, where the line wraps as it always has, and for a
 * name in a script written without spaces, which breaks between characters.
 */
function stackedWords(identity: string, fontScale: number): string[] | null {
  if (fontScale <= ACCESSIBILITY_SCALE || UNSPACED_SCRIPT.test(identity)) return null;
  const words = identity.split(' ').filter((w) => w.length > 0);
  return words.length > 0 ? words : null;
}

interface IdentityLineProps {
  userStat: UserStat | null;
  categoryStats: CategoryStat[];
  /**
   * Explains the tiers (How scoring works, at Badges: roadmap D27). It opened
   * the share card until 2026-10-10; two testers expected an explanation.
   */
  onPress: () => void;
}

/**
 * "Gold in health", with the contrast smaller beneath: the product's
 * identity framing (CLAUDE.md) on the screen people open most, not only on
 * the share card.
 */
export function IdentityLine({ userStat, categoryStats, onPress }: IdentityLineProps) {
  // The names come from the category store through the card's helpers: a
  // rename re-renders the line (playtest 2026-11-08b, finding 3).
  useCategoryStore((s) => s.defs);
  const { fontScale } = useWindowDimensions();
  const line = homeIdentity(userStat, categoryStats);
  if (!line) return null;
  const words = stackedWords(line.identity, fontScale);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={line.contrast ? `${line.identity}. ${line.contrast}.` : `${line.identity}.`}
      accessibilityHint="Explains the badges"
      hitSlop={8}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
      testID="home-identity"
    >
      <View style={styles.row}>
        <View style={styles.emblem}>
          <LensEmblem tier={line.badge} size={30} />
        </View>
        {/* No cap: DESIGN_SYSTEM §3 caps only the display numbers, and this
            is Title 1, which scales with the text. */}
        <Text
          style={styles.identity}
          testID="home-identity-text"
          {...(words ? { numberOfLines: words.length, adjustsFontSizeToFit: true } : {})}
        >
          {words ? words.join('\n') : line.identity}
        </Text>
      </View>
      {line.contrast && <Text style={styles.contrast}>{line.contrast}</Text>}
    </Pressable>
  );
}

// The identity leads the hero (roadmap D33): left-aligned, at title size,
// with the contrast quieter beneath, indented to start under the words.
const EMBLEM = 30;

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-start', gap: space.xs, minHeight: 44 },
  pressed: { opacity: 0.6 },
  // On the first line, not centred on a headline that wraps (review, 2026-11-09).
  row: { alignItems: 'flex-start', flexDirection: 'row', gap: space.md },
  emblem: { marginTop: 2 },
  identity: { ...type.title1, color: colors.textPrimary, flexShrink: 1, letterSpacing: -0.4 },
  contrast: { ...type.callout, color: colors.textSecondary, marginLeft: EMBLEM + space.md },
});
