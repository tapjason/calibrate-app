import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/analytics/track';

import { WarmupIntro } from '@/components/warmup/WarmupIntro';
import { WarmupQuiz } from '@/components/warmup/WarmupQuiz';
import { WarmupVerdictScreen } from '@/components/warmup/WarmupVerdict';
import { selectCurrentQuestion, useWarmupStore } from '@/store/warmupStore';

/**
 * Onboarding. A page saying what the warm-up is, then ten estimation
 * questions, then an immediate calibration verdict — the Day-0 aha, before
 * the user has a single real prediction on file.
 *
 * Thin by convention: which part to show is a store read and one flag, and
 * "continue" hands off to Today with the Log sheet open, so the very next
 * thing they do is the core loop.
 */
export default function WarmupScreen() {
  const router = useRouter();
  const question = useWarmupStore(selectCurrentQuestion);
  const finished = question === null;

  // Denominator of D0 aha completion (GROWTH §7): everyone who reached the
  // Warm-up, against the warmup_completed events. Fired on mount, now the
  // intro's, rather than at Start or the first answer, because someone who
  // opens it and leaves is exactly who that metric is about.
  // A quiz reopened part-way (its answers are kept, playtest 2026-11-09b) has
  // already been counted.
  const resumed = useWarmupStore((s) => s.index > 0);
  useEffect(() => {
    if (!finished && !resumed) void track('warmup_started');
    // Deliberately once per mount, not per question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The intro comes first (the owner, 2026-11-27), but never over a quiz
  // already under way: one reopened part-way, or on question 1 with a pick
  // kept, opens on its question, as before.
  const begun = useWarmupStore((s) => s.index > 0 || s.pick !== null);
  const [started, setStarted] = useState(false);
  const skip = () => router.replace('/' as never);

  // Reached via first-run redirect, and the root Stack draws no header, so
  // this route insets its own edges: the top, and the bottom for the bar.
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {finished ? (
        // Its own scroll view, so the verdict opens at its top: sharing the
        // quiz's, it once kept the quiz's offset and opened on the chart.
        <ScrollView key="verdict" contentContainerStyle={styles.wrap}>
          <WarmupVerdictScreen
            // Log is a sheet now (roadmap D3): put Today underneath first, so
            // the sheet has somewhere to close back to.
            onContinue={() => {
              router.replace('/' as never);
              router.push('/log' as never);
            }}
            onShare={() => router.push('/share' as never)}
          />
        </ScrollView>
      ) : started || begun ? (
        // An escape hatch, because this route replaces the stack. Without it
        // the only way out is answering all ten questions, which turns any
        // mis-fire of the first-run redirect into a user locked away from
        // their own data.
        <WarmupQuiz onSkip={skip} announceOnOpen={started} />
      ) : (
        <WarmupIntro onStart={() => setStarted(true)} onSkip={skip} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  wrap: { gap: 16, padding: 20, paddingBottom: 40 },
});
