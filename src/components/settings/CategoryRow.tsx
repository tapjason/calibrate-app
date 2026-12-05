import { Platform, Pressable, StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native';

import { CategoryIcon, Icon } from '@/components/ui/Icon';
import { colors, radius, space, type } from '@/constants/theme';
import { categoryTitle } from '@/store/categoryStore';
import type { Category } from '@/types';

import { SwipeRow, type SwipeAction } from './SwipeRow';

/** The Edit control's box before a row: a 44pt target. */
const EDIT_CONTROL = 44;
/** A row's icon box, as on You's other rows. */
const ICON_BOX = 24;

/**
 * Where the hairline between category rows starts: under the name, past the
 * icon, and past the Edit control while it shows.
 */
export function categoryRowInset(editing: boolean): number {
  const iconStart = editing ? space.xs + EDIT_CONTROL + space.xs : space.lg;
  return iconStart + ICON_BOX + space.md;
}

interface CategoryRowProps {
  category: Category;
  /** Hidden from Log's choices: in the Hidden section, with a plus in Edit. */
  hidden: boolean;
  /** Hide or Show, then Delete where it's offered; none for the last one shown. */
  actions: readonly SwipeAction[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSwipingChange: (swiping: boolean) => void;
  editing: boolean;
  /** A tap on the row: its page, or closing whichever row is open. */
  onPress: () => void;
}

/**
 * One category in the list (inventory rows 27c, 27w, 27x): its icon (symbol,
 * emoji or picture, in its own colours, D40), its name, wrapped whole rather
 * than cut, and a chevron; the whole row opens its page. Its actions sit
 * behind it, a swipe away (`SwipeRow`).
 *
 * In Edit an ink disc leads it: a minus that opens the actions, as iOS's
 * does, before a row that can hide; a plus that shows it at once, before a
 * hidden one; an empty box before the last one shown, so the names stay in
 * line. Ink, not iOS's red: red is kept for Delete itself (§2.2), and a red
 * minus on a row that only hides would read as a delete. The chevron fades,
 * and the row still opens its page (Reminders).
 *
 * VoiceOver: one button, the name; the actions as its custom actions, so
 * nothing is swipe-only, and the icon hidden (§7.24). On the web, the Left
 * arrow opens the actions of a focused row and Right or Escape closes them.
 */
export function CategoryRow({
  category,
  hidden,
  actions,
  open,
  onOpenChange,
  onSwipingChange,
  editing,
  onPress,
}: CategoryRowProps) {
  const name = categoryTitle(category);
  const show = actions.find((a) => a.key === 'show');
  const canDelete = actions.some((a) => a.key === 'delete');

  const onAction = (e: AccessibilityActionEvent) => {
    actions.find((a) => a.key === e.nativeEvent.actionName)?.onPress();
  };

  const keys =
    Platform.OS === 'web' && actions.length > 0
      ? {
          onKeyDown: (e: { key: string; preventDefault?: () => void }) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault?.();
              onOpenChange(true);
            } else if ((e.key === 'ArrowRight' || e.key === 'Escape') && open) {
              e.preventDefault?.();
              onOpenChange(false);
            }
          },
        }
      : {};

  let control = null;
  if (editing) {
    if (hidden && show) {
      control = (
        <Pressable
          style={styles.control}
          onPress={show.onPress}
          accessibilityRole="button"
          accessibilityLabel={`Show ${name}`}
          testID={`category-plus-${category}`}
        >
          <View style={styles.disc}>
            <Icon sf="plus" fallback="add" size={14} color={colors.onAction} />
          </View>
        </Pressable>
      );
    } else if (!hidden && actions.length > 0) {
      control = (
        <Pressable
          style={styles.control}
          onPress={() => onOpenChange(!open)}
          accessibilityRole="button"
          accessibilityLabel={`${canDelete ? 'Hide or delete' : 'Hide'} ${name}`}
          accessibilityState={{ expanded: open }}
          testID={`category-minus-${category}`}
        >
          <View style={styles.disc}>
            <Icon sf="minus" fallback="remove" size={14} color={colors.onAction} />
          </View>
        </Pressable>
      );
    } else {
      control = <View style={styles.control} testID={`category-no-control-${category}`} />;
    }
  }

  return (
    <SwipeRow
      actions={actions}
      open={open}
      onOpenChange={onOpenChange}
      onSwipingChange={onSwipingChange}
      swipeEnabled={!editing}
      testID={`category-swipe-${category}`}
    >
      <View style={styles.front}>
        {control}
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityActions={actions.map((a) => ({ name: a.key, label: a.label }))}
          onAccessibilityAction={onAction}
          style={({ pressed }) => [styles.row, editing && styles.rowEditing, pressed && styles.pressed]}
          testID={`category-row-${category}`}
          {...keys}
        >
          <View style={styles.icon}>
            <CategoryIcon category={category} size={ICON_BOX} color={colors.textPrimary} />
          </View>
          <Text style={styles.name}>{name}</Text>
          <View style={editing && styles.faded} testID={`category-chevron-${category}`}>
            <Icon sf="chevron.right" fallback="chevron-forward" size={16} color={colors.textTertiary} />
          </View>
        </Pressable>
      </View>
    </SwipeRow>
  );
}

const styles = StyleSheet.create({
  front: { alignItems: 'stretch', flexDirection: 'row' },
  control: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: space.xs,
    minHeight: 44,
    width: EDIT_CONTROL,
  },
  disc: {
    alignItems: 'center',
    backgroundColor: colors.action,
    borderRadius: radius.pill,
    height: 22,
    justifyContent: 'center',
    width: 22,
  },
  row: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: space.md,
    minHeight: 48,
    minWidth: 0,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  rowEditing: { paddingLeft: space.xs },
  pressed: { backgroundColor: colors.surfaceSunken },
  icon: { alignItems: 'center', flexShrink: 0, width: ICON_BOX },
  // The whole name, wrapped by word: never "Hot girl w…" (playtest
  // 2026-11-08b, finding 17).
  name: { ...type.callout, color: colors.textPrimary, flex: 1, fontWeight: '500', minWidth: 0 },
  faded: { opacity: 0 },
});
