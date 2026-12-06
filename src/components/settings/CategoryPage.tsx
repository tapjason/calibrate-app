import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type TextInput,
} from 'react-native';

import { askToConfirm } from '@/components/ui/askToConfirm';
import { appLocked } from '@/components/ui/appLocked';
import { colors, space, type } from '@/constants/theme';
import {
  CategoryDeleteRefused,
  categoryDeleteRefusal,
  categoryIcon,
  categoryNameProblem,
  categoryOptions,
  categoryTitle,
  isCategoryHidden,
  useCategoryStore,
} from '@/store/categoryStore';
import { isCategory, type Category } from '@/types';

import {
  DELETE_FAILED,
  DELETE_FOOTER,
  DELETE_MESSAGE,
  DELETE_ROW,
  deleteTitle,
  LAST_SHOWN_NOTE,
  SAVE_FAILED,
  SHOW_SWITCH_LABEL,
  SHOW_SWITCH_LINE,
} from './categoryCopy';
import { CategoryIconSection, type PickPicture } from './CategoryIconSection';
import { CategoryNameField } from './CategoryNameField';
import { CategoryTile } from './CategoryTile';
import type { HeaderSlot } from './pageHeader';
import { SettingsGroup } from './SettingsGroup';
import { SettingsRow } from './SettingsRow';
import { SettingsToggleRow } from './SettingsToggleRow';

interface CategoryPageProps {
  /** The category's id, from the address: anything that isn't one goes back. */
  id: string;
  /** The bar's title: the name, once its field has scrolled under the bar. */
  header: HeaderSlot;
  pickPicture: PickPicture;
  /** After a delete: back to the list. */
  onDeleted: () => void;
  /** No such category on this phone (deleted elsewhere, a stale link): back to the list. */
  onMissing: () => void;
  /**
   * Whether the page is the one in view (the route's `useIsFocused`). The You
   * tab keeps its pages mounted, so what is filed is read again each time it
   * comes back into view, not only on opening. True when left out.
   */
  focused?: boolean;
}

/**
 * A category's own page (1.2.0; inventory rows 27d–27q, 27s, 27t, 27v): its
 * icon large at the top, its name in the field under it, saved on Return or
 * on leaving the field, **Show when you log**, the Icon section, and, for an
 * added category with nothing filed under it, **Delete category**.
 *
 * Every rule is the store's: the name's three problems, a built-in renamed to
 * its own word keeping no name of its own, the last one shown staying on,
 * the one-emoji rule, and whether Delete can be offered (read again here each
 * time the page comes into view, `loadFiled`; a delete the store refuses
 * anyway says why in its own sentence). A hidden category keeps its
 * predictions and record.
 */
export function CategoryPage({
  id,
  header,
  pickPicture,
  onDeleted,
  onMissing,
  focused = true,
}: CategoryPageProps) {
  useCategoryStore((s) => s.defs);
  useCategoryStore((s) => s.filed);
  const known = isCategory(id) && categoryOptions({ includeHidden: true }).includes(id);
  const category = id as Category;

  // Typed and not yet saved; null shows the saved name.
  const [draft, setDraftState] = useState<string | null>(null);
  const draftRef = useRef<string | null>(null);
  const setDraft = (next: string | null) => {
    draftRef.current = next;
    setDraftState(next);
  };
  const [nameError, setNameError] = useState<string | null>(null);
  const [shownError, setShownError] = useState(false);
  // A refusal's own sentence, or the generic failure; null for none.
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [titleShown, setTitleShown] = useState(false);
  const fieldBottom = useRef(0);
  const inputRef = useRef<TextInput | null>(null);
  const saving = useRef(false);
  // Deleting, or deleted: the page is on its way out and changes nothing more.
  const leaving = useRef(false);

  useEffect(() => {
    // A delete's failure belongs to the visit it happened on: by the next one
    // what blocked it may be gone, and Delete offered again right above it
    // read as a contradiction (code review of 1.2.0, round 2). Cleared as the
    // page is left, so it doesn't show for a moment on coming back.
    setDeleteError(null);
    // Each time the page comes into view: a prediction logged on Today since
    // files something under it (review of 1.2.0).
    if (!focused) return;
    useCategoryStore
      .getState()
      .loadFiled()
      .catch(() => undefined);
  }, [focused]);

  useEffect(() => {
    if (!known && !leaving.current) onMissing();
    // Once, when the category goes; onMissing is the route's and may be new each render.
  }, [known]);

  // A name typed and then left by Back, before the field let go: saved as
  // leaving it would save it, unless it's refused or the category is gone.
  useEffect(
    () => () => {
      const typed = draftRef.current;
      draftRef.current = null;
      if (typed === null || leaving.current || saving.current) return;
      if (!categoryOptions({ includeHidden: true }).includes(category)) return;
      if (categoryNameProblem(typed, category) !== null || typed.trim() === categoryTitle(category)) {
        return;
      }
      useCategoryStore
        .getState()
        .rename(category, typed)
        .catch(() => undefined);
    },
    [category],
  );

  if (!known) return null;

  const saved = categoryTitle(category);
  const hidden = isCategoryHidden(category);
  const lastShown = !hidden && categoryOptions().length <= 1;
  const canDelete = categoryDeleteRefusal(category) === null;
  const problem = draft === null ? null : categoryNameProblem(draft, category);

  /** Return (`leaving` false) or leaving the field (true). */
  const commitName = async (leavingField: boolean) => {
    const typed = draftRef.current;
    if (typed === null || saving.current || leaving.current) return;
    if (categoryNameProblem(typed, category) !== null) {
      // A refused name left behind keeps the saved one, silently (27d).
      if (leavingField) setDraft(null);
      return;
    }
    const before = categoryTitle(category);
    if (typed.trim() === before) {
      setDraft(null);
      if (!leavingField) inputRef.current?.blur();
      return;
    }
    saving.current = true;
    try {
      await useCategoryStore.getState().rename(category, typed);
      setNameError(null);
      const after = categoryTitle(category);
      // Said, not only drawn (playtest 2026-11-08, finding 38).
      if (after !== before) AccessibilityInfo.announceForAccessibility(`Renamed to ${after}.`);
    } catch {
      setNameError(SAVE_FAILED);
    } finally {
      saving.current = false;
      setDraft(null);
    }
    if (!leavingField) inputRef.current?.blur();
  };

  const setShown = async (on: boolean) => {
    setShownError(false);
    try {
      await useCategoryStore.getState().setHidden(category, !on);
    } catch {
      setShownError(true);
    }
  };

  const askDelete = () => {
    const name = categoryTitle(category);
    askToConfirm(deleteTitle(name), DELETE_MESSAGE, 'Delete', () => {
      // An alert can outlive the app lock coming up (appLocked.ts).
      if (appLocked() || leaving.current) return;
      void remove(name);
    });
  };

  const remove = async (name: string) => {
    leaving.current = true;
    setDeleteError(null);
    try {
      await useCategoryStore.getState().remove(category);
    } catch (e) {
      leaving.current = false;
      // A refusal says why ("Something is filed under it, so it can be hidden
      // but not deleted."), not "Try again", which would change nothing.
      const said = e instanceof CategoryDeleteRefused ? e.message : DELETE_FAILED;
      setDeleteError(said);
      // Said, as a delete that went through is: under VoiceOver the row can
      // vanish and this sentence take its place (code review of 1.2.0, round 2).
      AccessibilityInfo.announceForAccessibility(said);
      // Something was filed under it meanwhile: stop offering Delete.
      if (e instanceof CategoryDeleteRefused) {
        useCategoryStore
          .getState()
          .loadFiled()
          .catch(() => undefined);
      }
      return;
    }
    AccessibilityInfo.announceForAccessibility(`${name} deleted.`);
    onDeleted();
  };

  // The bar shows the name once its field has scrolled under it, as Contacts does.
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const past = fieldBottom.current > 0 && e.nativeEvent.contentOffset.y >= fieldBottom.current;
    if (past !== titleShown) setTitleShown(past);
  };
  const onFieldLayout = (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    fieldBottom.current = y + height;
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      onScroll={onScroll}
      scrollEventThrottle={16}
      testID="category-page-scroll"
    >
      {header({ title: titleShown ? saved : '' })}
      <View style={styles.wrap}>
        <View style={styles.top} onLayout={onFieldLayout} testID="category-page-top">
          <CategoryTile category={category} icon={categoryIcon(category)} />
          <CategoryNameField
            inputRef={inputRef}
            value={draft ?? saved}
            onChangeText={(t) => {
              setDraft(t);
              setNameError(null);
            }}
            onSubmit={() => void commitName(false)}
            onBlur={() => void commitName(true)}
            problem={problem}
            error={nameError}
          />
        </View>

        <View style={styles.section}>
          <SettingsGroup>
            <SettingsToggleRow
              label={SHOW_SWITCH_LABEL}
              description={lastShown ? LAST_SHOWN_NOTE : SHOW_SWITCH_LINE}
              value={!hidden}
              disabled={lastShown}
              onValueChange={(on) => void setShown(on)}
              testID="category-shown"
            />
          </SettingsGroup>
          {shownError ? (
            <Text style={styles.error} testID="category-shown-error">
              {SAVE_FAILED}
            </Text>
          ) : null}
        </View>

        <CategoryIconSection
          name={saved}
          category={category}
          current={categoryIcon(category)}
          onChoose={(icon) => useCategoryStore.getState().setIcon(category, icon)}
          pickPicture={pickPicture}
        />

        {canDelete || deleteError !== null ? (
          <View style={styles.section}>
            {canDelete ? (
              <SettingsGroup footer={DELETE_FOOTER}>
                <SettingsRow
                  label={DELETE_ROW}
                  tone="destructive"
                  chevron={false}
                  onPress={askDelete}
                  testID="category-delete"
                />
              </SettingsGroup>
            ) : null}
            {deleteError !== null ? (
              <Text style={styles.error} testID="category-delete-error">
                {deleteError}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  top: { gap: space.xl },
  section: { gap: space.sm },
  error: { ...type.footnote, color: colors.destructive, paddingHorizontal: space.lg },
});
