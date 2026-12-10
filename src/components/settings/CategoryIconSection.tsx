import { useRef, useState } from 'react';
import {
  AccessibilityInfo,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { chosenProps } from '@/components/ui/chosen';
import { defaultCategorySymbol, emojiStyle, Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SUGGESTED_CATEGORY_EMOJI } from '@/constants/categoryIcons';
import { colors, radius, space, type } from '@/constants/theme';
import { categoryEmojiProblem } from '@/store/categoryStore';
import type { Category, CategoryIconChoice } from '@/types';

import { ANY_EMOJI_PLACEHOLDER, PICTURE_FAILED, PICTURE_FOOTER, SAVE_FAILED } from './categoryCopy';
import { ICON_ROW_INSET, SettingsGroup } from './SettingsGroup';
import { SettingsRow } from './SettingsRow';

/**
 * The photo library's square pick, shrunk to 120 px (src/media/iconImage.ts),
 * passed in by the route: a picture never leaves the phone.
 */
export type PickPicture = () => Promise<
  { status: 'picked'; uri: string } | { status: 'cancelled' } | { status: 'failed' }
>;

interface CategoryIconSectionProps {
  /** The category's name, for "Any emoji for Grad school"; empty on a new one. */
  name: string;
  /** For "Use the default"'s symbol; null on New category (a tag). */
  category: Category | null;
  current: CategoryIconChoice | null;
  /**
   * Saves the choice (a category's page) or holds it until Add (New
   * category); null for the default symbol. Throws when it can't.
   */
  onChoose: (icon: CategoryIconChoice | null) => Promise<void>;
  pickPicture: PickPicture;
}

/**
 * The Icon section of a category's page (roadmap D40; inventory rows
 * 27k–27o, 27t), one card: the 24 suggested emoji as a radio grid, the chosen
 * one ringed in ink, a tap saving at once; "Any emoji: type or paste one",
 * taking one emoji as soon as it's typed (no Use button) and saying why it
 * waits for one ("Use just one emoji.", "Use an emoji, not a letter.");
 * **Choose a picture** (**Choose another picture** once one is set), with a
 * failed pick said under it and the icon kept; **Use the default**, led by the
 * category's own symbol, only once an icon is set. The footer says pictures
 * stay on this phone; a save that failed is said under the card.
 */
export function CategoryIconSection({
  name,
  category,
  current,
  onChoose,
  pickPicture,
}: CategoryIconSectionProps) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [pictureFailed, setPictureFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const busyRef = useRef(false);
  const typedProblem = typed.trim().length > 0 ? categoryEmojiProblem(typed) : null;
  const symbol = defaultCategorySymbol(category);
  // The cells' own width, as many to a row as fit, so the grid sits centred
  // in its card: left-aligned, an iPhone 17 (402pt) had 8pt on the left and
  // 28 on the right, 49 at 375 (the review of 1.2.0). Null until the card is
  // measured.
  const [gridWidth, setGridWidth] = useState<number | null>(null);
  const onGridLayout = (e: LayoutChangeEvent) => {
    const next = emojiGridWidth(e.nativeEvent.layout.width - 2 * GRID_PADDING);
    setGridWidth((was) => (was === next ? was : next));
  };

  const run = async (work: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setSaveFailed(false);
    setPictureFailed(false);
    try {
      await work();
    } catch {
      setSaveFailed(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const onTyped = (text: string) => {
    const emoji = text.trim();
    // One emoji is taken at once (27l).
    if (emoji.length > 0 && categoryEmojiProblem(emoji) === null) {
      setTyped('');
      void run(async () => {
        await onChoose({ kind: 'emoji', emoji });
        AccessibilityInfo.announceForAccessibility(`Icon set to ${emoji}.`);
      });
      return;
    }
    setTyped(text);
  };

  const choosePicture = () =>
    run(async () => {
      const result = await pickPicture();
      if (result.status === 'cancelled') return;
      if (result.status === 'failed') {
        setPictureFailed(true);
        return;
      }
      try {
        await onChoose({ kind: 'image', uri: result.uri });
      } catch {
        // The store refuses a picture that isn't one of ours with the same words.
        setPictureFailed(true);
      }
    });

  return (
    <View>
      <SectionHeader title="Icon" inset testID="category-icon-header" />
      <View style={styles.section}>
        <SettingsGroup separatorInset={ICON_ROW_INSET} footer={PICTURE_FOOTER} testID="category-icon">
          <View
            key="grid"
            style={styles.gridArea}
            onLayout={onGridLayout}
            accessibilityRole="radiogroup"
            accessibilityLabel="Suggested emoji"
            testID="category-emoji-grid"
          >
            <View
              style={[styles.grid, gridWidth !== null && { alignSelf: 'center', width: gridWidth }]}
              testID="category-emoji-cells"
            >
              {SUGGESTED_CATEGORY_EMOJI.map((emoji) => {
                const selected = current?.kind === 'emoji' && current.emoji === emoji;
                return (
                  <Pressable
                    key={emoji}
                    onPress={() => void run(() => onChoose({ kind: 'emoji', emoji }))}
                    disabled={busy}
                    style={[styles.cell, selected && styles.cellSelected]}
                    accessibilityRole="radio"
                    {...chosenProps('radio', selected, busy)}
                    accessibilityLabel={emoji}
                    testID={`category-emoji-${emoji}`}
                  >
                    {/* Untouchable, so a tap lands on the cell it is in: the
                        glyph's text frame is wider than the cell (§7.24), and
                        on the New Architecture iOS hit-tests a child that
                        spills past its parent, so a tap at a cell's right edge
                        or in the gap went to the emoji to its right, which
                        saved at once (the review of 1.2.0). */}
                    <View pointerEvents="none" style={styles.glyph} testID={`category-emoji-glyph-${emoji}`}>
                      <Text allowFontScaling={false} style={EMOJI}>
                        {emoji}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View key="any" style={styles.anyRow}>
            <View style={styles.anyIcon}>
              <Icon sf="face.smiling" fallback="happy-outline" size={22} color={colors.textSecondary} />
            </View>
            <View style={styles.anyBody}>
              <TextInput
                value={typed}
                onChangeText={onTyped}
                // Room for the longest single emoji (a family with skin tones
                // is 19 UTF-16 units); the one-emoji rule is the store's.
                maxLength={32}
                placeholder={ANY_EMOJI_PLACEHOLDER}
                placeholderTextColor={colors.textTertiary}
                accessibilityLabel={`Any emoji for ${name || 'this category'}`}
                accessibilityHint={typedProblem ?? undefined}
                autoCorrect={false}
                editable={!busy}
                returnKeyType="done"
                style={styles.anyInput}
                testID="category-emoji-input"
              />
              {typedProblem ? (
                <Text style={styles.problem} testID="category-emoji-problem">
                  {typedProblem}
                </Text>
              ) : null}
            </View>
          </View>

          <SettingsRow
            key="picture"
            label={current?.kind === 'image' ? 'Choose another picture' : 'Choose a picture'}
            sub={pictureFailed ? PICTURE_FAILED : null}
            subTone="destructive"
            icon={{ sf: 'photo', ion: 'image-outline' }}
            tone="action"
            chevron={false}
            disabled={busy}
            onPress={() => void choosePicture()}
            testID="category-picture"
          />

          {current ? (
            <SettingsRow
              key="default"
              label="Use the default"
              icon={{ sf: symbol.sf, ion: symbol.fallback }}
              tone="action"
              chevron={false}
              disabled={busy}
              onPress={() => void run(() => onChoose(null))}
              testID="category-default"
            />
          ) : null}
        </SettingsGroup>
        {saveFailed ? (
          <Text style={styles.error} testID="category-icon-error">
            {SAVE_FAILED}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const CELL = 44;
const CELL_GAP = space.xs;
const GRID_PADDING = space.sm;

/**
 * How wide the suggested emoji's grid is in `room` points: as many 44pt cells
 * to a row as fit, with their gaps, so it can be centred while its last row
 * still starts at its left edge. Exported for tests.
 */
export function emojiGridWidth(room: number): number {
  const perRow = Math.max(1, Math.floor((room + CELL_GAP) / (CELL + CELL_GAP)));
  return perRow * CELL + (perRow - 1) * CELL_GAP;
}

/**
 * A suggested emoji at 24pt in its cell, through the icons' own emoji style:
 * a frame wider than the glyph, so the iPhone never cuts one (§7.24).
 */
const EMOJI = emojiStyle(30, colors.textPrimary);

const styles = StyleSheet.create({
  section: { gap: space.sm },
  gridArea: { padding: GRID_PADDING },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: CELL_GAP },
  cell: {
    alignItems: 'center',
    borderColor: 'transparent',
    borderRadius: radius.sm,
    borderWidth: 2,
    height: CELL,
    justifyContent: 'center',
    width: CELL,
  },
  glyph: { alignItems: 'center', justifyContent: 'center' },
  cellSelected: { borderColor: colors.action },
  anyRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: space.md,
    minHeight: 48,
    paddingHorizontal: space.lg,
    paddingVertical: space.xxs,
  },
  anyIcon: { alignItems: 'center', justifyContent: 'center', minHeight: 44, width: 24 },
  anyBody: { flex: 1, minWidth: 0 },
  // The field is the row's height, so the whole row takes the tap (44pt).
  anyInput: { ...type.callout, color: colors.textPrimary, minHeight: 44, paddingVertical: space.sm },
  problem: {
    ...type.footnote,
    color: colors.textSecondary,
    marginBottom: space.sm,
    marginTop: -space.xxs,
  },
  error: { ...type.footnote, color: colors.destructive, paddingHorizontal: space.lg },
});
