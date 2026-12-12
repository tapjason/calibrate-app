import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { dueWithin } from '@/components/prediction/dueGroups';
import { chartVerdict } from '@/components/stats/chartTakeaway';
import { useStreakNow } from '@/components/stats/useStreakNow';
import { haptics } from '@/components/ui/haptics';
import { useAppearance } from '@/components/ui/useAppearance';
import { colors, space, type } from '@/constants/theme';
import { Button } from '@/components/ui/Button';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { track } from '@/analytics/track';
import { resolveTheme, wrappedFreeTheme } from '@/constants/cardThemes';
import { shareCard, shareText, type ShareOutcome } from '@/share/export';
import { appStoreLink, shareCampaign } from '@/share/link';
import { useEntitlementStore } from '@/store/entitlementStore';
import { useSettingsStore } from '@/store/settingsStore';
import { usePredictionStore } from '@/store/predictionStore';
import {
  useStatsStore,
  wrappedBadgeChanges,
  wrappedSummary,
  type WrappedSpan,
} from '@/store/statsStore';
import { useCategoryStore } from '@/store/categoryStore';

import { cardHiddenCategories } from './cardCopy';
import { nextBadgeProgress } from './nextBadgeCopy';
import { CARD_RADIUS, ScaledCanvas } from './ScaledCanvas';
import { useAnnouncedWeek } from './useAnnouncedWeek';
import { WrappedCard } from './WrappedCard';
import { wrappedShareText, type WrappedShareInput } from './wrappedCopy';

interface WrappedPanelProps {
  span: WrappedSpan;
}

const MESSAGES: Record<Exclude<ShareOutcome, 'shared'>, string> = {
  unavailable: "Sharing isn’t available on this device — screenshot it instead.",
  failed: "Couldn’t build the image. Try again?",
};

/**
 * Days whose weekly recap was already revealed this session. The week is a
 * rolling seven days, so it is a new recap each day, not each calendar week.
 */
const revealedWeeks = new Set<string>();

/** Test hook: forget which weeks have been revealed. */
export function __resetRevealedWeeksForTests(): void {
  revealedWeeks.clear();
}

const REVEAL_MS = 400;

/**
 * The weekly `reveal` (DESIGN_SYSTEM §6.1–6.2: no confetti). The *panel*
 * around the card moves, never the card: the card is what gets captured to
 * PNG, and an animation inside it could be caught mid-frame. It plays once
 * a day per session — a recap you've already seen shouldn't re-perform every
 * time you open Share — and only when the week has something in it.
 * Reduce Motion gets the 200 ms cross-fade; the haptic still fires.
 */
function useWeeklyReveal(dayKey: string, enabled: boolean) {
  const reduceMotion = useReducedMotion();
  const [play] = useState(() => enabled && !revealedWeeks.has(dayKey));
  const shown = useSharedValue(play ? 0 : 1);

  useEffect(() => {
    if (!play) return;
    revealedWeeks.add(dayKey);
    const duration = reduceMotion ? 200 : REVEAL_MS;
    shown.value = withTiming(1, { duration, easing: Easing.out(Easing.cubic) });
    const landed = setTimeout(() => haptics.reveal(), duration);
    return () => clearTimeout(landed);
  }, [play, reduceMotion, shown, dayKey]);

  return useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: reduceMotion ? [] : [{ translateY: 16 * (1 - shown.value) }],
  }));
}

/**
 * Calibration Wrapped for one window, with its share button.
 *
 * The recap is derived on render from the resolved list rather than stored:
 * it is a pure function of predictions the store already holds, and caching it
 * would only create a second thing to invalidate every time a resolution
 * lands.
 */
export function WrappedPanel({ span }: WrappedPanelProps) {
  const resolved = usePredictionStore((s) => s.resolved);
  const pending = usePredictionStore((s) => s.pending);
  const isPlus = useEntitlementStore((s) => s.isPlus);
  const cardThemeId = useSettingsStore((s) => s.cardThemeId);
  const streakShown = useSettingsStore((s) => s.streakShown);
  // The streak as it stands now, as Today reads it: the stored one waits for
  // a write, so the recap kept a streak that had ended (record audit,
  // 2026-11-18).
  const streak = useStreakNow().streak;
  useCategoryStore((s) => s.defs); // re-render on a rename (roadmap D39)
  const userStat = useStatsStore((s) => s.userStat);
  const categoryStats = useStatsStore((s) => s.categoryStats);
  const nextBadges = useStatsStore((s) => s.nextBadges);
  const categoryRanges = useStatsStore((s) => s.categoryRanges);
  const buckets = useStatsStore((s) => s.calibration.buckets);
  const storedHidden = useSettingsStore((s) => s.cardHiddenCategories);
  // What the person left off their card stays off the recaps (playtest
  // 2026-11-04, run 3): its counts, its titles and its next badge.
  const hidden = cardHiddenCategories(categoryStats, storedHidden);
  // The recap's categories are the card's: answered and not left off. A
  // category with open predictions only was never on the card, so its next
  // badge named it ("…in Trips") on a shareable image (record audit and code
  // review, 2026-11-14).
  const shownStats = categoryStats.filter(
    (c) => c.predictions_resolved > 0 && !hidden.has(c.category),
  );
  const cardRef = useRef<View>(null);
  // One share at a time, image or text, as ShareCardPanel keeps it (code
  // review, 1.3.0): the ref is the guard, checked and set first in either
  // handler, so a second tap before the buttons redraw disabled starts
  // nothing; the two flags are only what the buttons show.
  const inFlight = useRef(false);
  const [sharing, setSharing] = useState(false);
  const [sharingText, setSharingText] = useState(false);
  const busy = sharing || sharingText;
  // Nothing is set once the panel has gone (Share closed under a share sheet).
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [message, setMessage] = useState<string | null>(null);
  // Off by default: titles only reach a card someone chose to put them on.
  const [showTitles, setShowTitles] = useState(false);

  // The week the digest announced, while Today's "Your week" row shows (1.3.0
  // B2): then the week card is that fixed week, its counts, read and badge
  // news, whichever way Share was reached, so it counts what the row counted.
  // Otherwise null: the rolling seven days.
  const announced = useAnnouncedWeek();
  const week = span === 'week' ? announced : null;
  // `now` is frozen per render pass of this list so the window doesn't shift
  // underneath a capture that's already in flight.
  const summary = useMemo(
    () => wrappedSummary(resolved, span, new Date(), week),
    [resolved, span, week],
  );
  // The span's own badge news leads (D62), among the categories on the card;
  // for the announced week, between its start and its end. Memoized on the
  // answers and the window alone: it bootstraps each category twice.
  const badgeChanges = useMemo(
    () => wrappedBadgeChanges(resolved, span, new Date(), week),
    [resolved, span, week],
  );
  const badgeNews = badgeChanges.find((c) => !hidden.has(c.category)) ?? null;
  const ratingRange = useStatsStore((s) => s.ratingRange);
  const hasTitles = summary.boldest_hit !== null || summary.biggest_miss !== null;
  const revealStyle = useWeeklyReveal(
    new Date(summary.end).toDateString(),
    span === 'week' && summary.resolved > 0,
  );

  // Unthemed, the recap follows the phone's appearance (2026-12-02, the
  // owner's note): its light look in light, the category card's free dark look
  // in dark. A chosen Plus theme applies to both cards in either appearance,
  // which is what makes it feel like a look rather than a per-screen setting.
  const appearance = useAppearance();
  const chosen = resolveTheme(cardThemeId, isPlus);
  const theme = chosen.plus ? chosen : wrappedFreeTheme(appearance === 'dark');

  // What the card says, once: drawn by the card and written out by its text
  // share (1.3.0 C2), so the two can't part.
  const content: WrappedShareInput = {
    summary,
    overall: userStat
      ? {
          resolved: userStat.total_resolved,
          provisional: userStat.rating_is_provisional,
          // None on the recap while it's off in You (step 173).
          streak: streakShown ? streak : 0,
          // Insights' read, for the week's card to set beside its own.
          lean: chartVerdict(buckets, userStat.rating_is_provisional)?.title ?? null,
          // The year's card carries the rating (D62).
          rating: userStat.calibration_rating,
          giveOrTake: ratingRange?.giveOrTake ?? 0,
        }
      : null,
    upcoming: span === 'week' ? dueWithin(pending, new Date(), 7) : 0,
    hasOpen: pending.some((p) => p.status === 'pending'),
    badge: nextBadgeProgress(
      shownStats,
      nextBadges,
      Object.fromEntries(
        Object.entries(categoryRanges).map(([c, r]) => [c, r?.giveOrTake ?? 0]),
      ),
    ),
    badgeNews,
    hidden,
  };
  const surface = span === 'week' ? 'weekly' : 'yearly';

  const onShare = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setSharing(true);
      setMessage(null);
      const outcome = await shareCard(cardRef);
      // Counted once it reached the share sheet, the panel still open or not.
      if (outcome === 'shared') void track('share_completed', { surface });
      if (mounted.current) setMessage(outcome === 'shared' ? null : MESSAGES[outcome]);
    } finally {
      inFlight.current = false;
      if (mounted.current) setSharing(false);
    }
  };

  // The recap as text, as the category card offers its own (1.3.0 C2): only
  // what the card says, never a title, then the App Store link under the
  // recap's own campaign (GROWTH §0; an image can't carry one).
  const onShareText = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setSharingText(true);
      setMessage(null);
      const link = appStoreLink(shareCampaign(surface, 'text'));
      const outcome = await shareText(wrappedShareText(content, link));
      if (outcome === 'shared') void track('share_completed', { surface });
      if (mounted.current) setMessage(outcome === 'shared' ? null : MESSAGES[outcome]);
    } finally {
      inFlight.current = false;
      if (mounted.current) setSharingText(false);
    }
  };

  return (
    <View style={styles.wrap} testID={`wrapped-panel-${span}`}>
      <Animated.View style={revealStyle} testID="wrapped-reveal">
        {/* The 360pt card canvas, scaled to the screen (roadmap step 57). */}
        <ScaledCanvas radius={CARD_RADIUS.wrapped} testID="wrapped-preview">
          <WrappedCard ref={cardRef} {...content} theme={theme} showTitles={showTitles} />
        </ScaledCanvas>
      </Animated.View>

      {hasTitles && (
        <Pressable
          style={styles.toggleRow}
          onPress={() => setShowTitles((v) => !v)}
          accessibilityRole="switch"
          accessibilityState={{ checked: showTitles }}
          aria-checked={showTitles}
          accessibilityLabel="Show prediction titles on the card"
          testID="wrapped-titles-toggle"
        >
          <Text style={styles.toggleLabel}>Show prediction titles on the card</Text>
          <ToggleSwitch
            value={showTitles}
            onValueChange={setShowTitles}
            style={styles.switchFixed}
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </Pressable>
      )}

      <Button
        label={sharing ? 'Preparing…' : 'Share my recap'}
        testID="wrapped-share-button"
        disabled={busy || summary.resolved === 0}
        onPress={onShare}
      />
      <Button
        label="Share as text"
        variant="secondary"
        testID="wrapped-share-text-button"
        disabled={busy || summary.resolved === 0}
        onPress={() => void onShareText()}
      />

      {message && (
        <Text style={styles.message} testID="wrapped-share-message">
          {message}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.lg },
  message: { ...type.footnote, color: colors.textSecondary, textAlign: 'center' },
  toggleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: space.md,
    justifyContent: 'space-between',
    minHeight: 44,
  },
  toggleLabel: { ...type.subhead, color: colors.textPrimary, flex: 1, minWidth: 0 },
  switchFixed: { flexShrink: 0 },
});
