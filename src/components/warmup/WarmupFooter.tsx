import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { Button } from '@/components/ui/Button';
import { colors, space, type } from '@/constants/theme';

interface WarmupFooterProps {
  /** The one primary: "Start" on the intro, "Next" or "See my result" on a question. */
  label: string;
  testID: string;
  onPress: () => void;
  disabled?: boolean;
  /** The way out, under the primary. Omitted, there's none. */
  onSkip?: () => void;
  /** Pinned under the scroll, or at its end (`usePinnedFooter`). */
  pinned: boolean;
  onLayout: (e: LayoutChangeEvent) => void;
}

/*
 * The Warm-up's bar: its one button with "Skip for now" under it, on the
 * intro and under every question, so the two pages end the same way.
 *
 * Pinned under the scrolling page (2026-10-09): two blind testers had to
 * scroll to find Next on the first question, at 375 × 667 and 320 × 568.
 * Pinned unless that would take over a quarter of the screen (large text on
 * a small phone): then it ends the scroll, which must pad by 20 sideways and
 * `space.lg` at the bottom, as this bar reaches out through that padding.
 */
export function WarmupFooter({
  label,
  testID,
  onPress,
  disabled = false,
  onSkip,
  pinned,
  onLayout,
}: WarmupFooterProps) {
  return (
    <View style={[styles.footer, !pinned && styles.footerInline]} onLayout={onLayout}>
      <View style={styles.footerButtons}>
        <Button label={label} testID={testID} disabled={disabled} onPress={onPress} />
        {/* An escape hatch, because this route replaces the stack: without it
            the only way out is answering all ten. A text button, so it doesn't
            compete with the primary (DESIGN_SYSTEM §7.20). */}
        {onSkip && (
          <Pressable
            onPress={onSkip}
            accessibilityRole="button"
            // Not upward: Skip's reach went into Next (blind playtest
            // 2026-11-12, finding 10).
            hitSlop={{ top: 0, bottom: 8, left: 8, right: 8 }}
            style={styles.skip}
            testID="warmup-skip"
          >
            <Text style={styles.skipText}>Skip for now</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: colors.canvas,
    borderTopColor: colors.hairline,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: space.sm,
    paddingHorizontal: 20,
    paddingTop: space.md,
  },
  // In the scroll: the same width as pinned (out through the scroll's
  // padding), so its height, which decides where it goes, doesn't change.
  // The primary and Skip touched (blind playtest 2026-11-12, finding 10).
  footerButtons: { gap: space.sm },
  footerInline: { marginHorizontal: -20, marginBottom: -space.lg },
  skip: { alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  skipText: { ...type.subhead, color: colors.actionText, fontWeight: '600' },
});
