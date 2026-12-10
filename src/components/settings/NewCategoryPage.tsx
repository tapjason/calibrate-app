import { useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';

import { space } from '@/constants/theme';
import {
  categoryIcon,
  categoryNameProblem,
  categoryTitle,
  leadingEmoji,
  useCategoryStore,
} from '@/store/categoryStore';
import type { Category, CategoryIconChoice } from '@/types';

import { ADD_FAILED } from './categoryCopy';
import { CategoryIconSection, type PickPicture } from './CategoryIconSection';
import { CategoryNameField } from './CategoryNameField';
import { CategoryTile } from './CategoryTile';
import { HeaderTextButton } from './HeaderTextButton';
import type { HeaderSlot } from './pageHeader';

interface NewCategoryPageProps {
  /** The bar's right side: Add. */
  header: HeaderSlot;
  pickPicture: PickPicture;
  /** After Add: back to the list. */
  onAdded: () => void;
}

/**
 * New category (1.2.0; inventory rows 27r, 27s): a category's page before
 * it exists, titled "New category", the name field focused (placeholder
 * "Name"), the icon choosable first, **Add** in the bar, which waits for a
 * free name. Nothing is saved until Add, so Back discards. Add returns to the
 * list and says "Added Grad school."
 *
 * A name that starts with one emoji and a space makes the emoji the icon and
 * the rest the name (the store's rule, D60 (i)), unless an icon was chosen
 * here first: then that icon stays and the name keeps what was typed.
 */
export function NewCategoryPage({ header, pickPicture, onAdded }: NewCategoryPageProps) {
  // The name's rule reads the others' names.
  useCategoryStore((s) => s.defs);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<CategoryIconChoice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  // Not "Give it a name." on a new, empty one: Add waiting says it.
  const problem = name.trim().length > 0 ? categoryNameProblem(name) : null;
  const ready = !saving && categoryNameProblem(name) === null;

  const add = async () => {
    if (savingRef.current || categoryNameProblem(name) !== null) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    const store = useCategoryStore.getState();
    let id: Category;
    try {
      id = await store.add(name);
    } catch {
      // The store's own sentence when the name it keeps is taken (the part
      // after a leading emoji); otherwise a failed write.
      setError(categoryNameProblem(leadingEmoji(name.trim())?.rest ?? name) ?? ADD_FAILED);
      savingRef.current = false;
      setSaving(false);
      return;
    }
    if (icon) {
      try {
        // The store took a leading emoji as the icon and the rest as the
        // name: the icon chosen here wins, and the name keeps what was typed.
        if (categoryIcon(id) !== null) await store.rename(id, name);
        await store.setIcon(id, icon);
      } catch {
        // The category is added; only the icon or the emoji in its name
        // didn't stick, and its page can set either again.
      }
    }
    AccessibilityInfo.announceForAccessibility(`Added ${categoryTitle(id)}.`);
    savingRef.current = false;
    setSaving(false);
    onAdded();
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      testID="category-page-scroll"
    >
      {header({
        right: (
          <HeaderTextButton
            label="Add"
            onPress={() => void add()}
            disabled={!ready}
            testID="category-add"
          />
        ),
      })}
      <View style={styles.wrap}>
        <View style={styles.top}>
          <CategoryTile category={null} icon={icon} />
          <CategoryNameField
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError(null);
            }}
            onSubmit={() => void add()}
            problem={problem}
            error={error}
            autoFocus
          />
        </View>
        <CategoryIconSection
          name={name.trim()}
          category={null}
          current={icon}
          onChoose={async (next) => setIcon(next)}
          pickPicture={pickPicture}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  top: { gap: space.xl },
});
