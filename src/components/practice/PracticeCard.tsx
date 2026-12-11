import { DailyRow } from '@/components/ui/DailyRow';
import { usePracticeStore } from '@/store/practiceStore';

import { practiceCardCopy } from './practiceCopy';

interface PracticeCardProps {
  onOpen: () => void;
  /** Nothing real answered yet (D62): "While you wait". */
  beforeFirstAnswer?: boolean;
  testID?: string;
}

/**
 * Today's practice on Today (roadmap step 88): one row, like the streak's,
 * saying what's waiting, how far it got, or what it came to. The whole row
 * opens the practice sheet (DESIGN_SYSTEM §7.21: no capsule hiding inside a
 * row). Real predictions resolve when they come due, which the person doesn't
 * choose, so this is the reason to open the app on a day when nothing is due.
 */
export function PracticeCard({
  onOpen,
  beforeFirstAnswer = false,
  testID = 'practice-card',
}: PracticeCardProps) {
  // Subscribed so the row follows each answer; the day is read at render, and
  // Today re-renders when the day turns (useLocalDay).
  usePracticeStore((s) => s.answers);
  const store = usePracticeStore.getState();
  const day = store.today();
  const total = store.questionsFor(day).length;
  if (total === 0) return null;
  const copy = practiceCardCopy(store.dayTally(day), total, beforeFirstAnswer);

  return (
    <DailyRow
      onPress={onOpen}
      label={copy.spoken}
      hint={copy.action}
      symbol={
        copy.done
          ? { sf: 'checkmark.circle.fill', fallback: 'checkmark-circle' }
          : { sf: 'target', fallback: 'locate-outline' }
      }
      title={copy.title}
      detail={copy.detail}
      // Done, the row's chevron is enough: "See answers" crowded the count
      // onto a second line at 375pt. It stays in the spoken hint.
      action={copy.done ? null : copy.action}
      testID={testID}
    />
  );
}
