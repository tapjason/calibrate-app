import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from 'react-native';

import { askToConfirm } from '@/components/ui/askToConfirm';
import { appLocked } from '@/components/ui/appLocked';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { colors, space, type } from '@/constants/theme';
import {
  CategoryDeleteRefused,
  categoryDeleteRefusal,
  categoryOptions,
  categoryTitle,
  isCategoryHidden,
  useCategoryStore,
} from '@/store/categoryStore';
import type { Category } from '@/types';

import {
  DELETE_FAILED,
  DELETE_MESSAGE,
  deleteTitle,
  HIDDEN_FOOTER,
  LAST_SHOWN_NOTE,
  LIST_FOOTER,
  SAVE_FAILED,
} from './categoryCopy';
import { categoryRowInset, CategoryRow } from './CategoryRow';
import { HeaderTextButton } from './HeaderTextButton';
import type { HeaderSlot } from './pageHeader';
import { SettingsGroup } from './SettingsGroup';
import { SettingsRow } from './SettingsRow';
import type { SwipeAction } from './SwipeRow';

type Section = 'shown' | 'hidden';

interface CategoryListProps {
  /** A category's own page. */
  onOpen: (id: Category) => void;
  /** New category's page. */
  onNew: () => void;
  /** The bar's right side: Edit, or Done while editing. */
  header: HeaderSlot;
  /**
   * Whether the list is the page in view (the route's `useIsFocused`). The
   * You tab keeps its pages mounted, so what is filed is read again each
   * time it comes back into view, not only on opening. True when left out.
   */
  focused?: boolean;
}

/**
 * You, then Categories (1.2.0; roadmap D39, D40; inventory rows 26–27x), an
 * iOS list as Reminders' lists are: one row per category in Log's order (the
 * five built-ins, then the added ones as added; nothing reorders), each
 * opening its own page, and **New category** last. Under it, whenever
 * something is hidden, a **Hidden** section: not offered when logging, its
 * predictions and record kept, and Show a tap away.
 *
 * Every row's actions, Hide or Show and, for an added category with nothing
 * filed under it, Delete, are a swipe away, behind the Edit minus, on the
 * category's page and VoiceOver's custom actions. The last one shown has
 * none, and the footer says why. Delete waits for the store to read what is
 * filed (`loadFiled`, here each time the list comes into view); until then
 * the store says 'filed' and nothing offers it. A delete the store refuses
 * anyway says why in the store's own sentence.
 */
export function CategoryList({ onOpen, onNew, header, focused = true }: CategoryListProps) {
  // The helpers below read the store; these keep the list in step with it.
  useCategoryStore((s) => s.defs);
  useCategoryStore((s) => s.filed);
  const [editing, setEditing] = useState(false);
  const [openId, setOpenId] = useState<Category | null>(null);
  const [swiping, setSwiping] = useState(false);
  const [error, setError] = useState<{ section: Section; text: string } | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    // A failure shown belongs to the visit it happened on: by the next one
    // what blocked a delete may be gone, and Delete offered again right above
    // "Something is filed under it…" read as a contradiction (code review of
    // 1.2.0, round 2). Cleared as the list is left, so it doesn't show for a
    // moment on coming back.
    setError(null);
    // Each time the list comes into view: a prediction logged on Today since
    // files something (review of 1.2.0). A failed first read leaves `filed`
    // unread, so Delete simply isn't offered; `remove` checks again anyway.
    if (!focused) return;
    useCategoryStore
      .getState()
      .loadFiled()
      .catch(() => undefined);
  }, [focused]);

  const all = categoryOptions({ includeHidden: true });
  const shown = all.filter((c) => !isCategoryHidden(c));
  const hidden = all.filter((c) => isCategoryHidden(c));

  /** `sayFailure`: a failure is announced too, as a delete's outcome always is. */
  const run = async (
    section: Section,
    failure: string,
    work: () => Promise<void>,
    sayFailure = false,
  ) => {
    if (busy.current) return;
    busy.current = true;
    setOpenId(null);
    setError(null);
    try {
      await work();
    } catch (e) {
      // A refusal says why ("Something is filed under it, so it can be hidden
      // but not deleted."), not "Try again", which would change nothing.
      const text = e instanceof CategoryDeleteRefused ? e.message : failure;
      setError({ section, text });
      // Said, as "Grad school deleted." is: under VoiceOver the row's Delete
      // action vanishes and this sentence appears (code review of 1.2.0, round 2).
      if (sayFailure) AccessibilityInfo.announceForAccessibility(text);
      // Something was filed under it after all: stop offering Delete.
      if (e instanceof CategoryDeleteRefused) {
        useCategoryStore
          .getState()
          .loadFiled()
          .catch(() => undefined);
      }
    } finally {
      busy.current = false;
    }
  };

  const setHidden = (c: Category, hide: boolean, section: Section) => {
    const name = categoryTitle(c);
    void run(section, SAVE_FAILED, async () => {
      await useCategoryStore.getState().setHidden(c, hide);
      // The row moves between sections: said, not only drawn.
      AccessibilityInfo.announceForAccessibility(`${name} ${hide ? 'hidden' : 'shown'}.`);
    });
  };

  const askDelete = (c: Category, section: Section) => {
    const name = categoryTitle(c);
    askToConfirm(
      deleteTitle(name),
      DELETE_MESSAGE,
      'Delete',
      () => {
        // An alert can outlive the app lock coming up (appLocked.ts).
        if (appLocked()) return;
        void run(
          section,
          DELETE_FAILED,
          async () => {
            await useCategoryStore.getState().remove(c);
            AccessibilityInfo.announceForAccessibility(`${name} deleted.`);
          },
          true,
        );
      },
      () => setOpenId(null),
    );
  };

  /** Inner to outer: Hide or Show, then Delete where the store allows it. */
  const actionsFor = (c: Category, section: Section): SwipeAction[] => {
    if (section === 'shown' && shown.length <= 1) return [];
    const actions: SwipeAction[] = [
      section === 'hidden'
        ? {
            key: 'show',
            label: 'Show',
            tone: 'ink',
            onPress: () => setHidden(c, false, section),
            testID: `category-show-${c}`,
          }
        : {
            key: 'hide',
            label: 'Hide',
            tone: 'ink',
            onPress: () => setHidden(c, true, section),
            testID: `category-hide-${c}`,
          },
    ];
    if (categoryDeleteRefusal(c) === null) {
      actions.push({
        key: 'delete',
        label: 'Delete',
        tone: 'destructive',
        onPress: () => askDelete(c, section),
        testID: `category-delete-${c}`,
      });
    }
    return actions;
  };

  /** A tap on a row while another is open only closes that one, as iOS does. */
  const tap = (go: () => void) => {
    if (openId !== null) {
      setOpenId(null);
      return;
    }
    go();
  };

  const row = (c: Category, section: Section) => (
    <CategoryRow
      key={c}
      category={c}
      hidden={section === 'hidden'}
      actions={actionsFor(c, section)}
      open={openId === c}
      onOpenChange={(open) => setOpenId(open ? c : openId === c ? null : openId)}
      onSwipingChange={(now) => {
        setSwiping(now);
        // Starting to swipe one row closes another.
        if (now && openId !== null && openId !== c) setOpenId(null);
      }}
      editing={editing}
      onPress={() => tap(() => onOpen(c))}
    />
  );

  const inset = categoryRowInset(editing);

  return (
    <ScrollView
      scrollEnabled={!swiping}
      onScrollBeginDrag={() => setOpenId(null)}
      testID="categories-scroll"
    >
      {header({
        right: (
          <HeaderTextButton
            label={editing ? 'Done' : 'Edit'}
            onPress={() => {
              setEditing(!editing);
              setOpenId(null);
            }}
            testID="categories-edit"
          />
        ),
      })}
      {/* A tap on the page outside any row closes an open one. */}
      <View
        style={styles.wrap}
        onStartShouldSetResponder={() => openId !== null}
        onResponderRelease={() => setOpenId(null)}
        testID="categories-list"
      >
        <View style={styles.section}>
          <SettingsGroup
            separatorInset={inset}
            footer={shown.length <= 1 ? LAST_SHOWN_NOTE : LIST_FOOTER}
            testID="categories-shown"
          >
            {shown.map((c) => row(c, 'shown'))}
            {/* Not while editing, as Reminders hides Add List in Edit: the
                rows move right for their minus and New category, which has
                none, fell out of line with them (the review of 1.2.0). */}
            {!editing && (
              <SettingsRow
                key="new"
                label="New category"
                icon={{ sf: 'plus.circle', ion: 'add-circle-outline' }}
                tone="action"
                chevron={false}
                onPress={() => tap(onNew)}
                testID="categories-new"
              />
            )}
          </SettingsGroup>
          {error?.section === 'shown' && (
            <Text style={styles.error} testID="categories-error">
              {error.text}
            </Text>
          )}
        </View>

        {hidden.length > 0 && (
          <View>
            <SectionHeader title="Hidden" inset testID="categories-hidden-header" />
            <View style={styles.section}>
              <SettingsGroup separatorInset={inset} footer={HIDDEN_FOOTER} testID="categories-hidden">
                {hidden.map((c) => row(c, 'hidden'))}
              </SettingsGroup>
              {error?.section === 'hidden' && (
                <Text style={styles.error} testID="categories-error">
                  {error.text}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl, padding: space.lg, paddingBottom: space.huge },
  section: { gap: space.sm },
  error: { ...type.footnote, color: colors.destructive, paddingHorizontal: space.lg },
});
