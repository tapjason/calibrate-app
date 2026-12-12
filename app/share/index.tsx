import { useRoute } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { track } from '@/analytics/track';
import { ShareCardPanel } from '@/components/share/ShareCardPanel';
import { WrappedPanel } from '@/components/share/WrappedPanel';
import { chosenProps } from '@/components/ui/chosen';
import { CloseButton, SHEET_CLOSE_TOP, sheetTitleInset } from '@/components/ui/CloseButton';
import { colors, elevation, type } from '@/constants/theme';

type Tab = 'card' | 'week' | 'year';

/** Past this the three tabs can't hold a word each at 320 pt. */
const TAB_MAX_SCALE = 1.6;

/** The sheet's own side and top padding (its sides differ from Log's; kept). */
const SHARE_GUTTER = 20;

const TABS: ReadonlyArray<{ key: Tab; label: string }> = [
  { key: 'card', label: 'Card' },
  { key: 'week', label: 'This week' },
  { key: 'year', label: 'This year' },
];

/** The tab a link names, else the card. */
function tabFrom(param: string | undefined): Tab {
  return TABS.some((t) => t.key === param) ? (param as Tab) : 'card';
}

/**
 * Share screen — the identity card and Calibration Wrapped, per the screen
 * list in CLAUDE.md. Reached from Insights, the Warm-up's result and You's
 * summary card; a sheet rather than a tab, since it is a thing you go do, not
 * a place you live.
 *
 * Everything here is free. There is no entitlement check on this screen and
 * there should never be one: the free tier is the marketing budget.
 */
export default function ShareScreen() {
  const router = useRouter();
  // A link can open on a tab (`/share?tab=week`): Today's "Your week" row and
  // a tap on the weekly digest (1.3.0 B2). Insights' one Share button opens on
  // the card with the week one tab along (the owner's notes #9 and #10).
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(() => tabFrom(params.tab));
  const scrollRef = useRef<ScrollView>(null);
  // With Share in front, "This week" from outside it (`openWeekCard`, or a
  // tap on the digest) hands this screen new params instead of pushing a
  // second sheet. Each change opens on the tab it names, even the one already
  // named, at the top of the sheet: not partway down the card it replaced
  // (code review, 1.3.0). A tap on the tabs themselves leaves the scroll as it is.
  const routeParams = useRoute().params;
  const seenParams = useRef(routeParams);
  useEffect(() => {
    if (routeParams === seenParams.current) return;
    seenParams.current = routeParams;
    setTab(tabFrom(params.tab));
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [routeParams, params.tab]);
  const { fontScale } = useWindowDimensions();

  // Opened vs. completed is the difference between "people look at this" and
  // "people send this to someone", and only the second one is the growth loop.
  useEffect(() => {
    void track('share_opened', {
      surface: tab === 'card' ? 'card' : tab === 'week' ? 'weekly' : 'yearly',
    });
  }, [tab]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.wrap} testID="share-scroll">
        {/* The × at every sheet's top inset, the title's first line centred
            on it (the review of 1.2.0: 8 off); the line under the title keeps
            its spacing. */}
        <View style={styles.headerRow} testID="share-header-row">
          <View
            style={[styles.header, { paddingTop: sheetTitleInset(type.title2.lineHeight, fontScale) }]}
            testID="share-title-block"
          >
            <Text style={styles.title} accessibilityRole="header">
              Your card
            </Text>
            <Text style={styles.body}>
              Where your judgment holds up, and where it doesn’t.
            </Text>
          </View>
          {/* The way out at the top (roadmap step 79). A bottom Done sat
              under two share buttons, a third capsule in a row of them. */}
          <CloseButton
            onPress={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/' as never);
            }}
            testID="share-close"
          />
        </View>

        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              testID={`share-tab-${t.key}`}
              accessibilityRole="tab"
              {...chosenProps('tab', tab === t.key)}
              onPress={() => setTab(t.key)}
              style={[styles.tab, tab === t.key && styles.tabActive]}
            >
              <Text
                style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}
                // Three tabs in one row at every size (D62): capped so "This
                // week" wraps between words, never inside one (code review).
                maxFontSizeMultiplier={TAB_MAX_SCALE}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {tab === 'card' ? (
          <ShareCardPanel
            onUpgrade={() => router.push('/paywall?from=share_theme' as never)}
            onTakeWarmup={() => router.push('/warmup' as never)}
          />
        ) : (
          <WrappedPanel span={tab} />
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  wrap: { gap: 20, padding: SHARE_GUTTER, paddingBottom: 40 },
  // Up from the gutter to the sheets' one top inset for the ×.
  headerRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    marginTop: SHEET_CLOSE_TOP - SHARE_GUTTER,
  },
  header: { flex: 1, gap: 6 },
  title: { ...type.title2, color: colors.textPrimary },
  body: { ...type.subhead, color: colors.textSecondary },
  tabs: {
    backgroundColor: colors.surfaceSunken,
    borderRadius: 10,
    flexDirection: 'row',
    // Three equal tabs in one row at every size (D62): stacked two and one at
    // a large text size, they read as two controls (blind playtest
    // 2026-11-13d, run 7). A long label wraps inside its tab, between words.
    gap: 4,
    padding: 4,
  },
  tab: {
    alignItems: 'center',
    // Every tab has the edge, clear on the unchosen ones, so choosing doesn't
    // move a label by a point; the padding gives the point back, so a tab is
    // the size it was before it had one (step 195).
    borderColor: 'transparent',
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: 0,
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 3,
    paddingVertical: 7,
  },
  // Raised, as the sign-in switch's chosen segment is: the card colour, the
  // cards' shadow and an edge. Alone, surface on the sunken track was 1.19:1
  // in light and 1.13:1 in dark; textTertiary is 4.66:1 on the track (4.92:1
  // in dark) and 5.57:1 on the tab's own surface (step 195).
  tabActive: {
    ...elevation.e1,
    backgroundColor: colors.surface,
    borderColor: colors.textTertiary,
  },
  // Stretched to the tab, so a long label wraps inside it at large sizes
  // instead of running into the next one (playtest 2026-11-03, run 3).
  tabLabel: {
    ...type.subhead,
    alignSelf: 'stretch',
    color: colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  tabLabelActive: { color: colors.textPrimary },
});
