import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChoiceList } from '@/components/ui/ChoiceList';
import { ConfidenceControl, TWO_CHOICE_HINT } from '@/components/ui/ConfidenceControl';
import { usePinnedFooter } from '@/components/ui/usePinnedFooter';
import { useScrollReveal } from '@/components/ui/useScrollReveal';
import { colors, space, type } from '@/constants/theme';
import {
  MAX_WARMUP_CONFIDENCE,
  MIN_WARMUP_CONFIDENCE,
  selectCurrentQuestion,
  useWarmupStore,
} from '@/store/warmupStore';

import { WarmupFooter } from './WarmupFooter';

/**
 * Shown on the first questions only (roadmap D60 (g)), after the two-choice
 * hint (TWO_CHOICE_HINT, shared with practice). Never spoken: the slider is
 * hidden from VoiceOver, which adjusts the control by swiping.
 */
export const WARMUP_TAP_TIP = 'Tap the bar to pick a number.';
const WARMUP_TAP_TIP_QUESTIONS = 3;

/**
 * The Warmup quiz: one binary question at a time with a stated confidence.
 *
 * There is deliberately no right/wrong reveal between questions. The whole
 * quiz is meant to take about a minute (CLAUDE.md Warmup Module), and a
 * per-question reveal both doubles the taps and lets people recalibrate
 * mid-run — which would blunt the verdict. The answer key lands all at once
 * on the result screen instead.
 */
interface WarmupQuizProps {
  /** The way out, under Next. Omitted, there's none. */
  onSkip?: () => void;
  /**
   * Say the question it opens on, as Next does for the ones after: opened
   * from the intro's Start, the button VoiceOver was on is gone (1.1.2).
   */
  announceOnOpen?: boolean;
}

/*
 * Next is pinned under the scrolling question (2026-10-09, `WarmupFooter`).
 * Each question opens at its top: a scroll kept from the last one hid the
 * progress bar. Nothing sits above the progress, since the intro is a page of
 * its own (`WarmupIntro`, 1.1.2).
 */
export function WarmupQuiz({ onSkip, announceOnOpen = false }: WarmupQuizProps = {}) {
  const question = useWarmupStore(selectCurrentQuestion);
  const index = useWarmupStore((s) => s.index);
  const total = useWarmupStore((s) => s.questions.length);
  const answer = useWarmupStore((s) => s.answer);
  const { pinned, onFooterLayout } = usePinnedFooter();
  const savePick = useWarmupStore((s) => s.setPick);

  // From what was kept, so a reload or an interruption doesn't lose this
  // question's pick (blind playtest 2026-11-12c, finding 19).
  const [selected, setSelected] = useState<0 | 1 | null>(
    () => useWarmupStore.getState().pick?.option ?? null,
  );
  // Nothing preset (roadmap D13). It used to start at 75%, so tapping straight
  // through produced "75% sure, 50% right" on the first share card: a verdict
  // on our number, not the person's.
  const [confidence, setConfidence] = useState<number | null>(
    () => useWarmupStore.getState().pick?.confidence ?? null,
  );
  const [submitting, setSubmitting] = useState(false);
  const pickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The latest option and number, for the delayed save: a value captured at
  // the drag could overwrite an option tapped after it (code review
  // 2026-11-12).
  const latest = useRef({ selected, confidence });
  latest.current = { selected, confidence };
  useEffect(
    () => () => {
      if (pickTimer.current) clearTimeout(pickTimer.current);
    },
    [],
  );

  // At large text sizes, or on the first question at 375 × 667 while an intro
  // sat above it (until 1.1.2), the confidence control can be below the fold,
  // and two blind playtests (2026-11-01, 2026-11-03) found it only by
  // scrolling. Once an answer is picked, bring the control into view if it's
  // out of sight, no further than needed, without motion under Reduce Motion. Positions are kept from layout and scroll events, not measured
  // (useScrollReveal). The block sits inside the quiz's wrap, hence nested.
  const reveal = useScrollReveal({ nested: true });
  // The ScrollView is keyed by question, so each one opens at the top: forget
  // the last question's offset, or a needed scroll could be skipped.
  const shownIndex = useRef(index);
  const resetReveal = reveal.reset;
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    resetReveal();
  }, [index, resetReveal]);
  // A question that opens with a kept pick shows it: after a reload the kept
  // number sat under Next and Skip, and read as lost again (blind playtest
  // 2026-11-12e, finding 4). Once, as soon as the layout is known.
  const restored = useRef(selected !== null || confidence !== null);
  const revealRestored = reveal.reveal;
  useEffect(() => {
    if (!restored.current) return;
    restored.current = false;
    revealRestored();
  }, [revealRestored]);
  const pick = (choice: 0 | 1) => {
    setSelected(choice);
    if (pickTimer.current) clearTimeout(pickTimer.current);
    void savePick(choice, latest.current.confidence);
    reveal.reveal();
  };

  // Next swaps the question in place while focus stays on the button, so a
  // screen reader would never hear the new one (roadmap step 44). Say it. The
  // first one only when asked: opened from Start, whose button is gone.
  const firstQuestion = useRef(!announceOnOpen);
  useEffect(() => {
    if (firstQuestion.current) {
      firstQuestion.current = false;
      return;
    }
    if (question) {
      AccessibilityInfo.announceForAccessibility(
        `Question ${index + 1} of ${total}. ${question.prompt}`,
      );
    }
  }, [index, total, question]);

  if (!question) return null;

  const onNext = async () => {
    if (selected === null || confidence === null || submitting) return;
    setSubmitting(true);
    const choice = selected;
    const sure = confidence;
    // Reset for the next question. Confidence resets too: carrying it over
    // would quietly anchor every later answer to the first one. Before the
    // answer, which now waits on a save (kept progress, playtest 2026-11-09b):
    // after it, a frame could show the next question with this one's answer.
    setSelected(null);
    setConfidence(null);
    // A number still waiting to be kept belongs to this question, now answered.
    if (pickTimer.current) clearTimeout(pickTimer.current);
    try {
      await answer(choice, sure);
    } finally {
      setSubmitting(false);
    }
  };

  // Pinned under the question unless that would take over a quarter of the
  // screen (large text on a small phone): then it ends the scroll.
  const footer = (
    <WarmupFooter
      label={index + 1 === total ? 'See my result' : 'Next'}
      testID="warmup-next"
      disabled={selected === null || confidence === null || submitting}
      onPress={onNext}
      onSkip={onSkip}
      pinned={pinned}
      onLayout={onFooterLayout}
    />
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        key={index}
        ref={reveal.scrollRef}
        contentContainerStyle={styles.scroll}
        onLayout={reveal.onViewportLayout}
        onScroll={reveal.onScroll}
        onScrollBeginDrag={reveal.onScrollBeginDrag}
        scrollEventThrottle={32}
      >
        <View
          style={styles.wrap}
          testID="warmup-quiz"
          onLayout={reveal.onParentLayout}
        >
          {/* The count over its bar, one group 8 pt apart (1.1.2): at 16 they
              read as two things, and the first question's slider sat against
              the footer on an iPhone 17 (simulator run 3, 2026-11-22). */}
          <View style={styles.progressGroup} testID="warmup-progress">
            {/* Said as part of the question heading below, so not twice. */}
            <Text style={styles.progress} aria-hidden accessibilityElementsHidden>
              Question {index + 1} of {total}
            </Text>
            {/* Segmented, one per question: answered, current, to come. */}
            <View
              style={styles.segments}
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {Array.from({ length: total }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.segment,
                    i < index && styles.segmentDone,
                    i === index && styles.segmentCurrent,
                  ]}
                />
              ))}
            </View>
          </View>

          <Text
            style={styles.prompt}
            accessibilityRole="header"
            accessibilityLabel={`Question ${index + 1} of ${total}. ${question.prompt}`}
            testID="warmup-prompt"
          >
            {question.prompt}
          </Text>

          <ChoiceList
            label={question.prompt}
            options={question.options}
            selected={selected}
            onSelect={pick}
            idPrefix="warmup-option"
          />

          <View
            style={styles.block}
            testID="warmup-confidence-block"
            onLayout={reveal.onTargetLayout}
          >
            <ConfidenceControl
              value={confidence}
              onChange={(value) => {
                setConfidence(value);
                // A drag sends many values: keep the one it settles on.
                if (pickTimer.current) clearTimeout(pickTimer.current);
                pickTimer.current = setTimeout(
                  () => void savePick(latest.current.selected, latest.current.confidence),
                  300,
                );
              }}
              min={MIN_WARMUP_CONFIDENCE}
              max={MAX_WARMUP_CONFIDENCE}
              label="How sure are you?"
              hint={TWO_CHOICE_HINT}
              // The first three say a tap on the bar sets any number: with ±5
              // alone a question cost 7–9 taps, and a stylus user gave up at
              // question 3 (blind playtest 2026-11-13b, runs 4 and 8; D60).
              // Shown after the hint, never said: VoiceOver has no bar to tap.
              tip={index < WARMUP_TAP_TIP_QUESTIONS ? WARMUP_TAP_TIP : undefined}
              idPrefix="warmup-confidence"
            />
          </View>

        </View>
        {!pinned && footer}
      </ScrollView>

      {pinned && footer}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // The padding WarmupFooter reaches out through when it ends the scroll.
  scroll: { gap: 16, padding: 20, paddingBottom: space.lg },
  wrap: { gap: 16 },
  progressGroup: { gap: space.sm },
  progress: { ...type.footnote, color: colors.textSecondary, fontWeight: '600' },
  segments: { flexDirection: 'row', gap: 4 },
  segment: { backgroundColor: colors.hairline, borderRadius: 999, flex: 1, height: 6 },
  segmentDone: { backgroundColor: colors.action },
  // controlBorder (≥ 3:1 on the canvas), between the ink of the answered steps
  // and the hairline of those to come: emphasis was too close to hairline (D33).
  segmentCurrent: { backgroundColor: colors.controlBorder },
  prompt: { ...type.title2, color: colors.textPrimary },
  block: { gap: 8 },
});
