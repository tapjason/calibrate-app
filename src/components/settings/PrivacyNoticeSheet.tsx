import { useEffect, useRef } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { openPrivacyPolicy } from '@/components/settings/openPrivacyPolicy';
import {
  PRIVACY_NOTICE_LINK,
  PRIVACY_NOTICE_OK,
  privacyNoticeFor,
} from '@/components/settings/privacyNoticeCopy';
import { Button } from '@/components/ui/Button';
import { lastLineSlack } from '@/components/ui/lastLineSlack';
import { TextButton } from '@/components/ui/TextButton';
import { colors, space, type } from '@/constants/theme';
import { useSettingsStore } from '@/store/settingsStore';

/**
 * The privacy-change notice (1.3.0, A4): this build's notice, once. A title,
 * two lines, the policy and one button, OK; no consent wall, no second
 * choice, nothing counted or sent.
 *
 * Seen means acknowledged, however it ends: OK, a swipe down, or the policy
 * opened from it (the person may never come back to the sheet). Each calls the
 * settings store's `acknowledgePrivacyNotice` once; the store turns the notice
 * off in memory at once, so it can't come back in this run, and stores it for
 * the next. A write that fails leaves the record as it was: the sheet still
 * closes and may show at the next launch.
 *
 * A swipe is seen as the sheet leaving (it unmounts). The check waits a tick,
 * so React's development double mount, which unmounts and mounts again at
 * once, doesn't count as a close.
 *
 * Laid out as Share and trivia are on the phone: the scroll view is the
 * sheet's only child, the title inside it (docs/app-profile.md §18), so at the
 * largest text everything scrolls into reach.
 *
 * A dialog to assistive tech (web playtest of 1.3.0: it read as a plain
 * heading, text and two buttons): the root is modal for VoiceOver, and on web
 * it is a dialog named by its title. None of the app's other sheets (Resolve,
 * Log, the paywall) mark themselves yet.
 */
export function PrivacyNoticeSheet({ onClose }: { onClose: () => void }) {
  const notice = privacyNoticeFor();
  const acknowledge = useSettingsStore((s) => s.acknowledgePrivacyNotice);
  const acknowledgeRef = useRef(acknowledge);
  acknowledgeRef.current = acknowledge;
  const done = useRef(false);
  const mounted = useRef(false);

  const acknowledgeOnce = () => {
    if (done.current) return;
    done.current = true;
    void acknowledgeRef.current();
  };
  const acknowledgeOnceRef = useRef(acknowledgeOnce);
  acknowledgeOnceRef.current = acknowledgeOnce;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      setTimeout(() => {
        if (!mounted.current) acknowledgeOnceRef.current();
      }, 0);
    };
  }, []);

  // A build whose version has no words (its copy test fails first): nothing to show.
  useEffect(() => {
    if (!notice) onClose();
    // Once, on opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!notice) return null;

  const webDialog = Platform.OS === 'web' ? { role: 'dialog' as const, 'aria-label': notice.title } : null;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      accessibilityViewIsModal
      {...webDialog}
      testID="privacy-notice"
    >
      <Text style={styles.title} accessibilityRole="header" testID="privacy-notice-title">
        {notice.title}
      </Text>
      <View style={styles.bodyBox} testID="privacy-notice-body">
        <Text style={styles.body}>{notice.lead}</Text>
        <View style={styles.points}>
          {notice.points.map((point) => (
            <View key={point} style={styles.point} accessible accessibilityLabel={point}>
              <Text style={styles.body} accessibilityElementsHidden importantForAccessibility="no">
                •
              </Text>
              <Text style={[styles.body, styles.pointText]}>{point}</Text>
            </View>
          ))}
        </View>
        {notice.after.map((line) => (
          <Text key={line} style={styles.body}>
            {line}
          </Text>
        ))}
      </View>
      <View style={styles.link}>
        <TextButton
          label={PRIVACY_NOTICE_LINK}
          onPress={() => {
            acknowledgeOnce();
            openPrivacyPolicy();
          }}
          testID="privacy-notice-policy"
        />
      </View>
      <Button
        label={PRIVACY_NOTICE_OK}
        onPress={() => {
          acknowledgeOnce();
          onClose();
        }}
        testID="privacy-notice-ok"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The local-only page's measure (LocalOnlyPage): title, paragraph, button.
  content: { gap: space.md, padding: space.xxl, paddingBottom: space.huge },
  // `lastLineSlack`, so iOS draws each paragraph's last line at any text size.
  title: { ...type.title2, ...lastLineSlack, color: colors.textPrimary },
  body: { ...type.body, ...lastLineSlack, color: colors.textSecondary },
  // Paragraphs a step apart; the list tighter, and indented under its lead.
  bodyBox: { gap: space.md },
  points: { gap: space.xs, paddingLeft: space.sm },
  point: { flexDirection: 'row', gap: space.sm },
  pointText: { flex: 1 },
  // The link at the paragraph's edge, its 44pt target kept.
  link: { alignItems: 'flex-start', marginBottom: space.sm },
});
