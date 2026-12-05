import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { ChosenIcon, defaultCategorySymbol, Icon } from '@/components/ui/Icon';
import { colors, DISPLAY_MAX_SCALE, radius, space } from '@/constants/theme';
import type { Category, CategoryIconChoice } from '@/types';

import { iconWords } from './categoryCopy';

/** The tile at the standard text size, and what it holds. */
const TILE = 80;
const SYMBOL = 44;
/** An emoji or a picture fills a little more of the tile than a symbol does. */
const CHOSEN = 52;

interface CategoryTileProps {
  /** Null on New category: a tag, as for any category the person adds. */
  category: Category | null;
  /** The emoji or picture chosen, or null for the default symbol. */
  icon: CategoryIconChoice | null;
}

/**
 * The icon large at the top of a category's page (inventory row 27j), as
 * Reminders' List Info shows a list's: a `surface` tile with a hairline edge.
 * Display-size, so it grows with text size only up to 1.6×
 * (`DISPLAY_MAX_SCALE`). The person's emoji or picture in its own colours
 * (D40). VoiceOver hears which icon it is (27q): "Icon: 🎓", "Icon: your
 * picture", "Icon: the default".
 */
export function CategoryTile({ category, icon }: CategoryTileProps) {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(fontScale, DISPLAY_MAX_SCALE);
  const tile = Math.round(TILE * scale);
  const symbol = defaultCategorySymbol(category);
  return (
    <View style={styles.hero}>
      <View
        style={[styles.tile, { width: tile, height: tile }]}
        accessible
        accessibilityRole="image"
        accessibilityLabel={iconWords(icon)}
        testID="category-tile"
      >
        {icon ? (
          <ChosenIcon icon={icon} size={Math.round(CHOSEN * scale)} color={colors.textPrimary} />
        ) : (
          <Icon
            sf={symbol.sf}
            fallback={symbol.fallback}
            size={Math.round(SYMBOL * scale)}
            color={colors.textSecondary}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingTop: space.xs },
  tile: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.lg,
    borderWidth: 1,
    justifyContent: 'center',
  },
});
