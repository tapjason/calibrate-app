import { useEffect, useMemo, useState } from 'react';

import { useLocalDay } from '@/components/ui/useLocalDay';
import { usePredictionStore } from '@/store/predictionStore';
import { useSettingsStore } from '@/store/settingsStore';
import { announcedWeekRecap, digestWeeksAhead, type WeekRecap } from '@/store/weekRecap';

/**
 * The week "Your week" announces, with its counts, exactly while Today's row
 * shows; null otherwise (1.3.0 B2; audit rulings round 3, item 5). The one
 * place that decides which week the week card shows: Today's row reads its
 * counts here, and the week card (`WrappedPanel`, whichever way Share was
 * reached: the row, a tap on the digest, or the "This week" tab) passes it
 * to the recap as its fixed window, so the row and the card count the same
 * answers. Null means the rolling seven days, as before 1.3.0.
 *
 * Independent of the Notifications and Weekly digest switches and of the
 * streak's: the week ends at the digest's day and time whether or not a
 * digest is sent, and the row is there for people who get none.
 *
 * Read again when the answers, the digest's day or time or its two stored
 * weeks change, at midnight (the row's time ends at the end of the day after
 * the digest), on a return to the app on a later day, and at the next digest
 * moment while the app stays open (when the next week's row can start).
 */
export function useAnnouncedWeek(): WeekRecap | null {
  const resolved = usePredictionStore((s) => s.resolved);
  // One field each: a selector building one object would re-render on every
  // change of the settings store.
  const digestDay = useSettingsStore((s) => s.digestDay);
  const digestTime = useSettingsStore((s) => s.digestTime);
  const announcedDigestWeek = useSettingsStore((s) => s.announcedDigestWeek);
  const nextDigestWeek = useSettingsStore((s) => s.nextDigestWeek);
  const day = useLocalDay();
  const moment = useNextDigestMoment(digestDay, digestTime);

  return useMemo(
    () =>
      announcedWeekRecap(resolved, new Date(), {
        digestDay,
        digestTime,
        announcedDigestWeek,
        nextDigestWeek,
      }),
    // `day` and `moment` re-read it when the clock crosses a boundary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolved, digestDay, digestTime, announcedDigestWeek, nextDigestWeek, day, moment],
  );
}

/**
 * The next digest moment (ISO), which changes once the clock passes it while
 * the app is open: a timer to just after it, so the row can appear then
 * without waiting for something else to redraw Today.
 */
function useNextDigestMoment(
  digestDay: number,
  digestTime: { hour: number; minute: number },
): string | null {
  const [passed, setPassed] = useState(0);
  const next = useMemo(
    () => digestWeeksAhead(1, new Date(), { digestDay, digestTime })[0]?.weekEnd ?? null,
    // `passed` moves it on once the moment has gone by.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [digestDay, digestTime, passed],
  );
  useEffect(() => {
    if (!next) return undefined;
    const wait = Date.parse(next) - Date.now();
    if (!Number.isFinite(wait)) return undefined;
    // A second past it, so the read can't land a hair before; a week at most,
    // well inside what setTimeout can hold.
    const timer = setTimeout(() => setPassed((n) => n + 1), Math.max(0, wait) + 1000);
    return () => clearTimeout(timer);
  }, [next]);
  return next;
}
