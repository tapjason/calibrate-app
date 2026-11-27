import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { usePinnedFooter } from '@/components/ui/usePinnedFooter';
import { colors, space, type } from '@/constants/theme';

import { UsageStatsNotice } from './UsageStatsNotice';
import { WarmupFooter } from './WarmupFooter';

/** The intro's one line under its title (the owner, 2026-11-27). */
export const WARMUP_INTRO_BODY = 'Ten quick questions. Pick an answer, then say how sure you are.';

interface WarmupIntroProps {
  /** Opens question 1. */
  onStart: () => void;
  /** The way out, under Start. */
  onSkip?: () => void;
}

/**
 * The Warm-up's first page, before question 1 (the owner, 2026-11-27: "way
 * too much text for first screen"). Until 1.1.2 the intro, its paragraph,
 * the usage line and question 1 shared one screen, and on a 667 pt phone the
 * slider sat under the fold. Now this page says what the warm-up is and
 * carries the usage line with its switch (D69 (b)); the questions follow on
 * their own.
 *
 * The usage line is drawn here, so this page is where it has been seen
 * (`UsageStatsNotice` stamps `usageNoticeShownAt` when drawn, unlocked and
 * with Apple's age answer in): a guest's counts go up only after it, as
 * before. It sits at the foot of the page, just above Start, so it is read
 * before the first tap and doesn't compete with the title.
 */
export function WarmupIntro({ onStart, onSkip }: WarmupIntroProps) {
  const { pinned, onFooterLayout } = usePinnedFooter();
  const footer = (
    <WarmupFooter
      label="Start"
      testID="warmup-start"
      onPress={onStart}
      onSkip={onSkip}
      pinned={pinned}
      onLayout={onFooterLayout}
    />
  );

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} testID="warmup-intro-scroll">
        <View style={styles.middle} testID="warmup-intro-middle">
          <View style={styles.intro} testID="warmup-intro">
            <View style={styles.heading} testID="warmup-intro-heading">
              <Text style={styles.brand}>A 60-second warm-up</Text>
              {/* What the app is for, in plain words (D61): "a geography quiz,
                  not the family thing I searched for" (blind playtest
                  2026-11-13c, finding 1). The page's heading for VoiceOver. */}
              <Text style={styles.title} accessibilityRole="header">
                How sure are you, really?
              </Text>
            </View>
            <Text style={styles.body} testID="warmup-intro-body">
              {WARMUP_INTRO_BODY}
            </Text>
          </View>
        </View>
        {/* What usage counts go up, with their switch, before any is sent
            (D69 (b)). */}
        <UsageStatsNotice />
        {!pinned && footer}
      </ScrollView>

      {pinned && footer}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // The page fills the space above the bar: the intro in the middle of what
  // the usage line leaves, a little above centre, and the line at the foot,
  // over Start. The bottom padding is the one WarmupFooter reaches out
  // through inline.
  scroll: { flexGrow: 1, gap: space.xxl, padding: 20, paddingBottom: space.lg },
  // flexGrow, never flex: 1. With a basis of 0, Yoga would squash it under
  // its text at large sizes, where CSS wouldn't (docs/app-profile.md §18).
  middle: { flexGrow: 1, justifyContent: 'center', paddingBottom: space.xxxl },
  intro: { gap: space.md },
  heading: { gap: space.xs },
  brand: { ...type.eyebrow, color: colors.actionText, fontWeight: '700' },
  title: { ...type.title1, color: colors.textPrimary, fontWeight: '700' },
  body: { ...type.body, color: colors.textSecondary },
});
