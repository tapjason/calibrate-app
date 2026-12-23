# Blind playtest, 2026-11-12 (b): appeal

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. Round 13, the first appeal round: eight blind runs by the appeal kit (`docs/playtest-appeal.md`; plan: [`round-plans.md`](round-plans.md#round-13)) on `6e6e28d`. The testers are AI agents playing people: their answers show where groups part ways, never a market number. Median 6 (mean 6.4); three keep, five unsure.

| Run | Persona | Age, tech, arrival | Start | Screen | Verdict (if it disappeared) |
|---|---|---|---|---|---|
| 1 | Bernard, retired bus mechanic, Glasgow | 61+, L1, his son installed it | fresh | 375 light, zoom 1.25 | unsure, 5 (not) |
| 2 | Dale, farmer, Iowa | 61+, L2, podcast | fresh | 440 light | unsure, 6 (not) |
| 3 | Amara, tailor, Nairobi, prepaid | 26–40, L3, friend's card | fresh | 320 light | unsure, 6 (not) |
| 4 | Ruth, CBT therapist, Melbourne | 41–60, L3, colleague | fresh | 402 light | unsure, 6 (somewhat) |
| 5 | Zara, sixth-former, Leeds | 13–17, L4, friend's card | back (`return`) | 390 dark | keep, 6 (somewhat) |
| 6 | Victoria, consulting partner, London, premium | 41–60, L4, article | `long-time` | 440 dark | keep, 8 (very) |
| 7 | Ji-woo, product designer, Seoul | 26–40, L5, newsletter | fresh | 402 dark | unsure, 7 (somewhat) |
| 8 | Héctor, retired network engineer, Montevideo (wildcard) | 41–60, L5, podcast | fresh | 390 light | keep, 7 (somewhat) |

One carry-over: Zara's left-off card categories reached Victoria's run (finding 24).

- **Ease under 5:** showing someone, or seeing what it says over time. Comprehension 20 of 24, four partly ("no clear lean" read as a shrug).
- **Splits.** Tech literacy: every L1–L3 five-second read "maybe", every L4–L5 "yes"; the scoring page is a lecture to one and the reason to trust it to the other. Record: attachment tracks having data more than any persona trait. Culture: six of eight would send the card to a person or closed group, one publicly.
- **Mood.** Dips: the Warm-up's first (chemistry) question, streak and "Goal: 1 of 3" on first sight, empty Insights, the paywall for three. Peaks: the Warm-up result, first save ("Save, due Saturday", "about 7 times in 10").
- **Words:** Honest 8, Calm 7, Too technical 6, Respectful 5, Clever 4. Boring–exciting the lowest pair everywhere.
- **Held up:** the frequency line, Save naming the date, the track record on Log (Victoria 85 → 75), the paywall's honesty, interruptions, "Your predictions live only on this phone", practice as a reason to return.

## Ranked findings

Appeal order (`docs/playtest-appeal.md`): a record risk first, then what loses
people before the first reward, then no reason to come back, tone and
identity, sharing and worth, polish. Repeats of the twelfth round
(`playtest-2026-11-12.md`) say so.

### P1: the record

1. **A due date can be moved once the outcome is known** (run 8, sceptic,
   L5). Edit on an open prediction changes the due date
   (`PredictionDetails.tsx`, `earliestDueForEdit`), and nothing counts a
   postponement the way a deleted due prediction is counted (D45). Héctor's
   case: Friday's blood-pressure reading comes in high on Thursday, so push
   Friday to next week. Not tested on or after the due day (a due prediction
   opens Resolve from Today; the details sheet handles a due one reached by
   link, line 187). **Needs the owner** (a D45-style rule: lock the date on
   the due day, or count a move made inside some window). Run
   `record-auditor` on it.

### P1: lost before the first reward

2. **The Warm-up opens on school trivia.** The same ten for everyone (D18), a
   fixed random draw whose first question is "Which element has the higher
   atomic number? Silver / Cobalt" (`practice.ts:365`). The first screen dipped
   for five of six fresh installs (runs 1, 2, 3, 4, 7: "isnae for the likes of
   me", "I farm", "I'm a tailor", "a cold open for exam anxiety"), and the
   daily practice opened Amara's day on "Plutonium or Radon" and she closed
   it. Metric units to a US farmer (6,961 m, 1.27 million km²); US and
   European places to a Kenyan and a Leeds teenager. At the other end Héctor
   got 10 of 10 at 92% and called questions 5–7 "a children's quiz" (Jupiter,
   Venus, Vancouver). Axes: L1–L3, non-Western, US units; L5 for "too easy".
   **Needs the owner** (D18: which kinds lead, whether the order is chosen,
   units by region).
3. **The day-one card isn't the card the arrival promised.** Both friend's
   card arrivals and the newsletter one came for "Sharp in health · Tracker in
   finance"; a fresh install gets "9 of 10 right. I was 77% sure. How sure are
   you?" (runs 3, 7), which Ji-woo, Ruth and Dale read as a trivia boast. It
   has no "Share as text" (health check), so the share loop's text form
   starts weeks in. Bernard (+2) and Amara (+1) liked it; the dare line worked
   in every culture that shared. **Needs the owner** (what Day 0 can share;
   GROWTH §0).
4. **The Warm-up's result reads like a report.** Runs 1, 7, and the chart
   caption in runs 2, 3, 4, 8. "Make a real prediction" and "Share my result"
   come before the evidence; the chart caption is five sentences; the thesis
   example arrives with no lead-in ("I'm not a student", "no source"); the
   page runs about 2,000 px at 402 wide. For Bernard, "no clear lean" then
   "says nothing either way yet" made the quiz feel pointless (the twelfth
   round's finding 27 again, at L1). The same screen was +2 for three runs
   who read the top three lines. **Needs the owner** (D18, D36: lead with one
   sentence and the chart; what L1 hears after 9 of 10).

### P1: no reason to come back

5. **Twenty answers, and no "when" until the third.** "0 of 20 scored" with
   no estimate on a fresh record (runs 1, 2, 3, 7: "well into next year",
   "past Christmas", "many weeks"); the pace line needs 3 scored answers in
   28 days (D53). Zara wanted "about 3 weeks to your next badge", not "9 more
   scored answers". **Needs the owner** (an estimate from the logging pace, or
   what the first week builds toward).
6. **Built for an office.** The five categories, the starter ideas ("finish my
   most important task", "read before bed") and the example ("I'll finish the
   draft") read as one life (runs 1, 2, 3, 5). Rain went under Work, the
   football under Personal, the chemistry test under Work; nobody saw on Log
   that they can add their own (Amara found it in You; Dale "wouldn't go
   looking in settings"). Dale's "one thing that would make me love it" was
   Weather, Markets and Machinery on Log; Bernard's, a place for the football
   and the horses. Axes: retired, farming, self-employed, in school. **Needs
   the owner** (an "Add your own" chip on Log; starter ideas by life, not by
   job).

### P2: tone and identity

7. **When a feared thing doesn't happen, nothing names it** (run 4,
   therapist). After No on "I'll stuff up the presentation" at 90%: "Recorded:
   it didn't happen", then admin ("Not scored: you logged it today") and "Log
   it again, due tomorrow" as the main button, which invites rehearsing the
   fear. Amara met the same after a client really paid that day: a true
   answer "isn't scored", then "Log it again" for a one-time payment.
   **Needs the owner** (D50, D56: a line that names a high-confidence miss
   plainly; when "Log it again" leads).
8. **Streak, daily goal and rest days from day one, with no way to hide
   them** (runs 2, 4, 7, 8; Bernard: "I'm retired, every day's a rest day").
   "Goal: 1 of 3" on the first save read as a failure message to Ruth's
   perfectionists, as Duolingo to Ji-woo and as stickK's pressure to Héctor;
   "nothing is lost when it ends" is only in How scoring works. **Needs the
   owner** (D17: a switch in You; the line on Today).
9. **The scoring words grade the person.** "A 40-point miss, and a score of
   60" and the Oracle ladder (Ruth: "a failed exam"; Dale: "Oracle. Come
   on."); "so a miss can't disappear without a trace" (surveillance, to a
   client who deletes out of shame); the card's subtitle "Where your judgment
   holds up, and where it doesn't." (`app/share/index.tsx:51`, a verdict on
   the person). Runs 2, 4. **Needs the owner** (copy).
10. **The Brier line: one line, opposite asks.** Victoria: the most important
    thing the app knows (her 0.23 equals the baseline, so no skill over
    saying 64% every time) is grey line four; make it the headline. Zara: it
    reads as "a robot saying 66% beats you", nearly left. The twelfth round's
    finding 5. **Needs the owner** (D24, D35).
11. **A badge unlock has no moment** (run 5, under 20). Forecaster in health
    arrived as a grey emblem "that looks like a settings icon"; "All caught
    up" and the recaps don't mention it. Her best moment "felt like a
    receipt". Planned, not built (`FUTURE_UI.md` §B). **Needs the owner.**
12. **Today's second line names a tier, not the weak spot** (run 6): "Tracker
    in finance" reads neutral while Insights says "Furthest off: Finance".
    The 70 / 85 / 90 bar under it has no label (runs 5, 6; the twelfth
    round's finding 5). **Needs the owner** (D27).

### P2: sharing and worth

13. **The way to the card.** Tapping "Forecaster in health" on Today opens the
    badge explanation (D27, as decided), when Zara wanted the card; Share is
    under You and at the foot of Insights (run 5). Bernard found his card two
    scrolls down (run 1). **Needs the owner.**
14. **"2 categories not shown" on the image** read as "snitchy" (run 5); D42
    decided the card says so. Recorded as a tension, not a reversal.
    **Needs the owner** only to revisit D42.
15. **Themes.** A locked theme opens the paywall with no preview on her own
    card (run 7); the free theme is grey on black, "not story-pretty" (run 5).
    **Needs the owner.**
16. **Nothing to compare against** (run 6, competitive): no benchmark,
    percentile or typical-user figure. New scope. **Needs the owner.**
17. **Plus on day one is worth nothing to anyone without a record.** Nobody
    would start the annual today. Victoria would buy lifetime after a sample
    of Trends; Zara and Héctor would pay a few pounds or dollars once
    (colours; month-by-month trends); Ruth would pay for a way for a client to
    share their record with her; Bernard distrusts "free month then they
    charge you". An AI reading their numbers interested nobody below L4.
    **Needs the owner** (GROWTH §4; a Trends sample on the Plus card).

### P3: polish

18. **"Washington, D.C.. You got it"**: the answer key's row joins the answer
    and the verdict with a full stop (`verdictCopy.ts:136`), doubled after
    "D.C.". Runs 1, 5, 7, 8. **No decision needed.**
19. **The week recap names an arbitrary category** (run 2): "Tracker in
    finance: 20 to go" for a farmer with two Work calls and one Finance; with
    every category at 0 resolved, the tie breaks alphabetically
    (`nextBadgeCopy.ts:58, 70`). **No decision needed:** break the tie by
    predictions made.
20. **Warm-up question 1 at 320 × 568:** the intro pushes the confidence
    control below the fixed Next / Skip bar, and Next is disabled with no
    visible reason until you scroll (run 3). On Log at 320, "Due Saturday,
    Nov 14" sits behind the fixed Save (run 3). **No decision needed**
    (padding under the fixed bars); check on an SE.
21. **The year recap** puts "Boldest call that landed: 95%" above "Surest
    thing that didn't: 95%" (run 6, `WrappedCard.tsx:84-87`): reads as a typo,
    and "boldest" for a 95% sounds wrong. **Needs the owner** (copy).
22. **"Score 98, give or take 8"** reads as up to 106 (run 6, Social on
    Insights). **Needs the owner** (say the range, capped).
23. **Date styles mixed on one screen** (run 7): "Thu, Nov 19", "Wednesday
    evening", "Due Wednesday, Nov 18", "Save, due Wednesday", "due Wed, Nov
    18"; and month-first for Glasgow, Melbourne and Nairobi (runs 1, 4; the
    twelfth round's finding 16). **Needs the owner.**
24. **Erase keeps the settings.** "Erase all data on this device" clears the
    database, the Warm-up and practice, but not the stored settings: the
    card's left-off categories, theme and shape, reminder times, dismissals
    (`db/account.ts:30`, `settingsStore.ts`). Found by the method (run 6
    inherited run 5's card). **Needs the owner** (what Erase means); **no
    decision needed** for the playtest loader to reset the card settings.
25. Smaller ones: "Your rating stays at 88. One answer nudges it either way."
    when nothing moved (run 6); Log's category chips wrap 3 + 2 with "Pick a
    date" alone (run 7); the Warm-up's Next and Skip touch (run 2, the twelfth
    round's finding 10); a half-typed prediction lost to a reload (run 2, its
    finding 14); `n=` labels on the dots (runs 5, 7, its finding 19); "Trends:
    your 4 months on file" after five (run 6, its finding 17); the track
    record the store page promises is invisible until five answers (runs 7,
    8, its finding 28).
