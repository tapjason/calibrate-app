import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { isReadyToResolve, RUN_THRESHOLD } from '@/components/prediction/dueGroups';
import { expectedLine } from '@/components/share/wrappedCopy';
import { StreakLine } from '@/components/stats/StreakLine';
import { Button } from '@/components/ui/Button';
import { CloseButton } from '@/components/ui/CloseButton';
import { colors, radius, space, type } from '@/constants/theme';
import { usePredictionStore } from '@/store/predictionStore';
import { useRatingStore } from '@/store/ratingStore';
import { useResolveRunStore } from '@/store/resolveRunStore';
import type { AnswerTally } from '@/types';

import { ResolvePrompt } from './ResolvePrompt';

/** Home offers a run once this many predictions are ready (roadmap step 18). */
export { RUN_THRESHOLD };

/**
 * What the run came to (roadmap step 65): "3 answered. 2 happened. You
 * expected about 2." Counts against the user's own numbers, as Wrapped says
 * it, so it compares confidence with reality without a verdict at n = 3; a
 * hit rate alone would reward safe calls. Null when nothing was answered
 * here (everything was resolved elsewhere meanwhile).
 *
 * An answer given the day it was logged isn't scored (D41), so it's in
 * neither "happened" nor "expected": it's an answer, named as not scored in
 * History's words and order. "3 answered, 1 not scored. 1 happened. You
 * expected 1 or 2." With none scored, the counts are all there is to say.
 */
export function runSummary(tally: AnswerTally): string | null {
  const { resolved, skipped, notScored = 0 } = tally;
  const yesNo = resolved + notScored;
  if (yesNo === 0 && skipped === 0) return null;
  if (yesNo === 0) return `${skipped} marked can’t tell.`;
  const counts = [
    `${yesNo} answered`,
    notScored > 0 ? `${notScored} not scored` : null,
    skipped > 0 ? `${skipped} can’t tell` : null,
  ]
    .filter(Boolean)
    .join(', ');
  const expected = expectedLine(tally);
  return expected ? `${counts}. ${expected}` : `${counts}.`;
}

interface ResolveRunProps {
  /** Leave the run: after "All caught up", or straight away if nothing is ready. */
  onClose: () => void;
  /** The current card's unsaved reflection, so the screen can guard a dismissal. */
  onDraftChange?: (predictionId: string, draft: string) => void;
  /** The × beside the progress (roadmap step 79): leave mid-run. */
  onDismiss?: () => void;
  /**
   * The run moved on to the next card or to "All caught up", so the screen
   * can start it at the top: the scroll kept the last card's position, and
   * "All caught up" opened with its heading above the screen (blind playtest
   * 2026-11-13, run 1).
   */
  onStep?: () => void;
}

/**
 * Resolve every ready prediction in one sitting (roadmap step 18). A backlog
 * of overdue predictions is where people quit, and resolution is what feeds
 * the data.
 *
 * One ResolvePrompt at a time, in due order. Yes or No shows the usual
 * acknowledgement and waits for **Next**: an automatic advance would take the
 * pace away from the user (WCAG 2.2.1) and hide the bucket line. Skip moves on
 * at once, as it does alone. A milestone appears on the card that earned it.
 *
 * The queue is a snapshot taken when the run opens, so a sync landing midway
 * can't reshuffle it; a card resolved elsewhere in the meantime is passed over.
 */
export function ResolveRun({ onClose, onDraftChange, onDismiss, onStep }: ResolveRunProps) {
  // The run as it opened, or as it stood before a reload (step 179; blind
  // playtest 2026-11-13e, run 2: it came back as "1 of 3" and its summary
  // left out the answers before the reload).
  const [opening] = useState(() => {
    const now = new Date();
    const pending = usePredictionStore.getState().pending;
    const ready = pending
      .filter((p) => isReadyToResolve(p, now))
      .sort((a, b) => (Date.parse(a.due_date) || 0) - (Date.parse(b.due_date) || 0))
      .map((p) => p.id);
    const kept = useResolveRunStore.getState().run;
    // Resumed only when nothing new came due since, and it had begun.
    if (kept && kept.answered.length > 0 && ready.every((id) => kept.queue.includes(id))) {
      const open = new Set(pending.map((p) => p.id));
      const at = kept.queue.findIndex((id) => !kept.answered.includes(id) && open.has(id));
      return {
        queue: kept.queue,
        answered: kept.answered,
        index: at === -1 ? kept.queue.length : at,
        resumed: true,
      };
    }
    return { queue: ready, answered: [] as string[], index: 0, resumed: false };
  });
  const queue = opening.queue;
  const [index, setIndex] = useState(opening.index);
  // The cards answered here, as against the queue: one answered elsewhere and
  // passed over isn't part of what this run came to.
  const [answeredHere, setAnsweredHere] = useState<string[]>(opening.answered);
  // Kept for a kill or a reload from the start. Any way of leaving the run
  // on screen (the ×, a swipe, Done) unmounts it, and the next run starts
  // fresh; a kill runs no JavaScript, so only that resumes (code review,
  // step 179). Written on every mount, so a development double-mount puts
  // it back.
  useEffect(() => {
    useResolveRunStore.getState().start(opening.queue, new Date(), opening.answered);
    return () => useResolveRunStore.getState().clear();
  }, [opening]);
  // Whether a card in this run has said why one answer only nudges the
  // rating. Set by the card that said it, not by any answer: a skip or a
  // same-day answer first would otherwise leave the run never saying it.
  const [ratingExplained, setRatingExplained] = useState(false);
  // Yes and No say "Recorded" on their card; Can't tell moves straight on,
  // so the next card says it landed (blind playtest 2026-11-13c, finding 21).
  const [skipNotice, setSkipNotice] = useState(false);

  // Stable per card, so ResolvePrompt's draft effect doesn't re-fire on
  // every render of the run.
  const currentId = queue[index];
  const reportDraft = useCallback(
    (draft: string) => {
      if (currentId) onDraftChange?.(currentId, draft);
    },
    [currentId, onDraftChange],
  );

  // A run that ends on "All caught up" with answers in it is a natural
  // stopping point: Today may ask for a rating once the sheet closes (D15).
  const finishedWithAnswers = index >= queue.length && answeredHere.length > 0;
  useEffect(() => {
    if (finishedWithAnswers) useRatingStore.getState().noteMoment();
  }, [finishedWithAnswers]);
  // Over: nothing to resume after a reload now.
  const over = index >= queue.length;
  useEffect(() => {
    if (over) useResolveRunStore.getState().clear();
  }, [over]);

  const advance = (outcome?: 'skipped') => {
    setSkipNotice(outcome === 'skipped');
    const done = queue[index];
    setAnsweredHere((ids) => (ids.includes(done) ? ids : [...ids, done]));
    useResolveRunStore.getState().markAnswered(done);
    const stillOpen = new Set(usePredictionStore.getState().pending.map((p) => p.id));
    let next = index + 1;
    while (next < queue.length && !stillOpen.has(queue[next])) next += 1;
    setIndex(next);
    onStep?.();
  };

  if (index >= queue.length) {
    const predictions = usePredictionStore.getState();
    const summary = answeredHere.length > 0 ? runSummary(predictions.tallyFor(answeredHere)) : null;
    return (
      <View style={styles.done} testID="resolve-run-done">
        <Text style={styles.doneTitle} accessibilityRole="header">
          All caught up
        </Text>
        {/* The tally says what "caught up" came to; without one, the line
            says why the run is empty. */}
        {summary ? (
          <Text style={styles.summary} testID="resolve-run-summary">
            {summary}
          </Text>
        ) : (
          <Text style={styles.doneBody}>
            {queue.length === 0
              ? 'Nothing is ready to answer right now.'
              : 'Every prediction that was ready has an answer.'}
          </Text>
        )}
        {/* Three answers make a day count, so a run usually just did: say
            where the streak stands, checkpoint tint and all. */}
        {queue.length > 0 && (
          <StreakLine status={predictions.streakNow()} testID="resolve-run-streak" />
        )}
        <Button label="Done" onPress={onClose} testID="resolve-run-close" />
      </View>
    );
  }

  const id = queue[index];
  const last = index === queue.length - 1;
  const progress = (index + 1) / queue.length;

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <View
          style={styles.progress}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Prediction ${index + 1} of ${queue.length}`}
          accessibilityValue={{ min: 0, max: queue.length, now: index + 1 }}
          testID="resolve-run-progress"
        >
          <Text style={styles.count}>
            {index + 1} of {queue.length}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress * 100}%` }]} />
          </View>
        </View>
        {onDismiss && (
          <CloseButton onPress={onDismiss} testID="resolve-run-dismiss" />
        )}
      </View>
      {skipNotice && (
        <Text style={styles.notice} testID="resolve-run-skip-notice">
          Last one recorded: can’t tell.
        </Text>
      )}
      {/* A new key per card: each one starts fresh, with its own answer and
          reflection state. */}
      <ResolvePrompt
        key={id}
        predictionId={id}
        advanceLabel={last ? 'Finish' : 'Next'}
        reflectionCollapsed
        // Said once a run (blind playtest 2026-11-13b, run 3).
        ratingExplained={ratingExplained}
        onRatingExplained={() => setRatingExplained(true)}
        onResolved={advance}
        onAnswered={() => {
          setSkipNotice(false);
          // Kept as the answer lands, not on Next: a kill while the card's
          // acknowledgement is up would leave it out of the summary.
          useResolveRunStore.getState().markAnswered(id);
        }}
        onDraftChange={reportDraft}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
  },
  progress: { flex: 1, gap: space.xs },
  count: { ...type.eyebrow, color: colors.textSecondary },
  notice: {
    ...type.footnote,
    color: colors.textSecondary,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
  },
  track: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.pill,
    height: 4,
    overflow: 'hidden',
  },
  fill: { backgroundColor: colors.action, height: 4 },
  done: { flex: 1, gap: space.md, justifyContent: 'center', padding: space.xxl },
  doneTitle: { ...type.title2, color: colors.textPrimary },
  doneBody: { ...type.subhead, color: colors.textSecondary },
  summary: { ...type.body, color: colors.textPrimary },
});
