import { StyleSheet } from 'react-native';

import { DailyRow } from '@/components/ui/DailyRow';
import { space } from '@/constants/theme';
import type { WeekTally } from '@/types';

import { WEEK_ROW_HINT, WEEK_ROW_TITLE, weekRowDetail, weekRowSpoken } from './weekRecapCopy';

interface WeekRecapRowProps {
  /** The announced week's counts (`useAnnouncedWeek`), the week card's while it shows. */
  week: Pick<WeekTally, 'scored' | 'happened' | 'expected'>;
  onOpen: () => void;
  testID?: string;
}

/**
 * "Your week" on Today (1.3.0 B2): from the digest's moment to the end of the
 * next day, while that week has a scored answer, the first of the daily
 * rows. Trivia's shape; it opens the week's recap on Share. No dismiss and
 * nothing stored: "Your week" stays true after a look, and goes at its time.
 * A symbol already in the app's set: History's look back,
 * `clock.arrow.circlepath` (the calendar one has a "+", which reads as add).
 */
export function WeekRecapRow({ week, onOpen, testID = 'week-recap-row' }: WeekRecapRowProps) {
  return (
    <DailyRow
      onPress={onOpen}
      label={weekRowSpoken(week)}
      hint={WEEK_ROW_HINT}
      symbol={{ sf: 'clock.arrow.circlepath', fallback: 'time-outline' }}
      title={WEEK_ROW_TITLE}
      detail={weekRowDetail(week)}
      style={styles.row}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  // One of the daily rows, 8 above the next as the streak and trivia pair is
  // (D68): with a scored answer that week there is always a trivia row after
  // it (Today shows trivia from the first prediction).
  row: { marginBottom: space.sm },
});
