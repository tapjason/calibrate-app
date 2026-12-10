import type { RefObject } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { LengthCounter } from '@/components/ui/LengthCounter';
import { colors, radius, space, type } from '@/constants/theme';
import { CATEGORY_NAME_MAX } from '@/store/categoryStore';
import { fitEdit, graphemeLength, unitBackstop } from '@/store/text';

interface CategoryNameFieldProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Return. */
  onSubmit: () => void;
  /** Leaving the field. */
  onBlur?: () => void;
  /** What's wrong with the name, from the store's rule; shown under it. */
  problem: string | null;
  /** A save that failed, under the field in `destructive`. */
  error?: string | null;
  autoFocus?: boolean;
  inputRef?: RefObject<TextInput | null>;
}

/**
 * A category's name at the top of its page (inventory row 27d), centred as
 * Reminders' List Info sets a list's, in a `surface` field. No Save button:
 * the page saves on Return or on leaving the field, as iOS Settings' name
 * fields do. Under it, what's wrong with the name ("Give it a name.", "Keep
 * it to 24 characters.", "Another category already has that name.") and,
 * from 14 characters, the count ("14 of 24", "24 of 24, the most it takes").
 * Typing stops at 24 characters, and a paste is cut to fit (`fitEdit`).
 */
export function CategoryNameField({
  value,
  onChangeText,
  onSubmit,
  onBlur,
  problem,
  error,
  autoFocus,
  inputRef,
}: CategoryNameFieldProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.field}>
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={(t) => onChangeText(fitEdit(value, t, CATEGORY_NAME_MAX))}
          maxLength={unitBackstop(CATEGORY_NAME_MAX)}
          placeholder="Name"
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel="Name"
          accessibilityHint={problem ?? undefined}
          autoFocus={autoFocus}
          autoCorrect={false}
          clearButtonMode="while-editing"
          returnKeyType="done"
          // Return saves; the page lets go of the field itself once it has.
          submitBehavior="submit"
          onSubmitEditing={onSubmit}
          onBlur={onBlur}
          style={styles.input}
          testID="category-name-input"
        />
      </View>
      <View style={styles.note}>
        {problem ? (
          <Text style={styles.problem} testID="category-name-problem">
            {problem}
          </Text>
        ) : null}
        <View style={styles.count}>
          <LengthCounter
            length={graphemeLength(value)}
            max={CATEGORY_NAME_MAX}
            testID="category-name-count"
          />
        </View>
      </View>
      {error ? (
        <Text style={styles.error} testID="category-name-error">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  field: {
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: space.lg,
  },
  input: {
    ...type.title3,
    color: colors.textPrimary,
    paddingVertical: space.md,
    textAlign: 'center',
  },
  // The problem on the leading side, the count at the trailing edge.
  note: {
    alignItems: 'flex-start',
    columnGap: space.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: space.lg,
  },
  problem: { ...type.footnote, color: colors.textSecondary, flexShrink: 1, marginTop: space.xs },
  count: { marginLeft: 'auto' },
  error: { ...type.footnote, color: colors.destructive, paddingHorizontal: space.lg },
});
