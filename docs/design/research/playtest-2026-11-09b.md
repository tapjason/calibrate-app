# Blind playtest, 2026-11-09 (b): a wider cast

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. Seven blind runs on the web build (step 161), all by personas never cast before, after the cast was widened (`e8de19d`). Median 7.

| Run | Persona | Start | Screen | Verdict |
|---|---|---|---|---|
| 1 | Lucía, 13–17, school student, Mexico City | fresh | 390 × 844 light | keep for now, 7: "20 answers before it tells me anything real is sooo far" |
| 2 | Hiroshi, 61+, retired engineer, Osaka, sceptical expert | day 3 | 320 × 568 light, Reduce Motion | keep, 7: "like a proper technical report", but it threw away his typed text and won't say when a score comes |
| 3 | Destiny, 18–25, retail worker, plain-language, "7 in 10" | fresh | 375 × 812 dark | unsure, 5: nothing about her money for 11 days; "no clear lean" told her nothing |
| 4 | Marcus, 26–40, HVAC technician, eight months sober | three weeks | 402 × 874 light | keep, 7: "didn't kick me when I was down", couldn't say whether he's off in recovery |
| 5 | Ravi, 26–40, software tester, autistic, literal | five months | 440 × 956 dark | keep, 7: numbers agree everywhere; "resolved" means two things |
| 6 | Rahel, 26–40, Eritrean in Frankfurt, shared phone | day 4 | 375 × 812 light | unsure, 5: anyone who opens the phone sees "Mum's things" |
| 7 | Conceição, 61+, retired biostatistician, dyslexic, ADHD (wildcard) | back after two months | 402 × 874 dark | keep, 7: honest about luck; doesn't say what happened while she was away |

**Ease under 5:** interruptions in Log and the Warm-up (3.5; four runs lost what they typed), the Warm-up (4), when a score comes (4), whether you're off in one category (2, gave up), the streak (3), what 70 / 85 / 90 are (2), answered against resolved against scored (3), the change-answer rule (3), privacy on a shared phone (2), what an answered miss means (3).

**Comprehension:** 20 of 21 right; the partial one was how long a Can't tell stays answerable (finding 7).

**Held up:** How scoring works is why the three experts keep it; every count reconciles; the tone after a miss; answering and correcting; "About 7 times in 10" under every percentage; Japanese, Ge'ez and Spanish at 320; Plus never pushed.

## Ranked findings

"No decision" means the fix doesn't change what a screen says or how it's
arranged; "needs the owner" means it does, or touches a decided D number.
Each finding names the runs that hit it and the axis that exposed it.
"Again" marks a finding from `playtest-2026-11-09.md` that this cast hit too.

### P1: what loses people

1. **Work in progress is lost when the app closes, now in the Warm-up too**
   (1, 2, 3, 6; the interruption, on the move, shared phone). Destiny's
   reload at question 5 sent her back to question 1 with nothing kept: the
   Warm-up keeps answers in memory and saves only at the tenth
   (`warmupStore.answer`). She nearly tapped "Skip for now", on the screen
   that's meant to win her in the first minute. Log lost a typed title for
   Lucía (reload); on iOS the × and the back swipe would have asked (2, 6).
   *No decision* for the Warm-up: keep the answers given so far and reopen at
   the next question (the ten are the same for everyone). *Needs the owner*
   for Log (again, finding 1 there): keep an unsaved draft.
2. **Nothing about me for weeks** (1, 2, 3, 4; first five minutes, "7 in 10",
   a miss that hurts). The first read waits on 20 answers; a student with five
   exams a term (1) and someone predicting a monthly payday (3) can't get
   there for months, and Hiroshi couldn't find a date or an estimate ("how
   many days at my pace?"). Marcus gave up (ease 2) on "am I too sure about
   Recovery?" with 9 answered: the counts are in History, but Insights gives a
   category nothing before 15, the row isn't tappable, and the Plus card's
   "what your 80% really means" read as if the answer was paid. *Needs the
   owner:* a plain-counts line per category before its score unlocks ("You
   said about 90%; 7 of 9 happened"), never a lean (D35, D28); an estimated
   date for the rating from the person's pace.
3. **What other people can see** (4, 6; shared phone, a miss that hurts).
   - Every category, the person's own names included, is on the card and the
     recaps until switched off (`cardHiddenCategories`). Marcus's "Recovery"
     came first, and the week recap headlined "Surest thing that didn't: 90%":
     his missed meeting.
   - The due-day reminder's body is the prediction's title
     (`reminderBody(p.title, …)`, `scheduler.ts:315`), and nothing in the app
     says so. Rahel moved reminders to 07:00 to be safe.
   - Today shows full titles to anyone who opens the phone. There's no lock
     and no hidden titles; "hide" in Categories reads like privacy but isn't
     (6).
   - The Privacy policy link 404s, because GitHub Pages is off (an owner
     step in the plan).

   *Needs the owner* (D39, D42, the open "hide titles" item; worth a
   `policy-auditor` pass): an added category off the card by default; say
   what a reminder shows, and offer reminders without the title.
4. **Coming back says nothing** (7; back after a gap, anxious, ADHD; again,
   findings 5 and 7 there). No "welcome back". The rating on Today went
   91 → 89 with no word, and Insights said "Down 1 since last week, from 7
   answers": all seven were July–September predictions answered that
   morning. The streak was gone without a word, and the streak row and
   "2 rest days saved" do nothing on a tap (4, 7). "All caught up" counted
   only the answers since the interruption (7; again, finding 17). *Needs
   the owner.*

### P1: the record's story

5. **The ±5 buttons make a sure answer cheaper than an unsure one** (1, 2, 3;
   "7 in 10", impatient). From empty, the first tap lands next to where the
   resting thumb shows (D36): 80 or 70 in the Warm-up and practice, 55 or 45
   on Log. A coin flip then costs five taps and 70% costs one. Twice Destiny
   "just took 70 because it was one tap, which means I said I was surer than
   I was". Hiroshi wanted the starting value shown, and the same on every
   screen. This is a record risk, because effort shapes the stated number.
   *Needs the owner* (D36).
6. **A miss reads as a grade** (4, 6, 7; a miss that hurts, anxious).
   - The rating moves on Today at once, with nothing said (4: 90 → 87; 7:
     91 → 89).
   - The miss screen's "In your 80–100% range, 7 of 9 have happened" doesn't
     say whether that's good or bad. The longer form ("That's 81%, against
     the 90% you said") did help Conceição.
   - "A 60% call that doesn't happen isn't a mistake" appears on the Warm-up
     and in How scoring works, but not on the miss screen, where Marcus
     needed it.
   - The reflection box asks "What surprised you?" on a miss.
   - Log opened right after his miss with the coverage nudge ("Try one you
     think won't happen… the confident half of you… tells us far more"). The
     wording reads like self-help (4), and "far more" overstates: a 25% yes
     carries what a 75% no does (7).
   - The answered-miss details say only "so a miss can't be quietly undone
     later" (6).

   *Needs the owner.*
7. **Rules said after they apply, or said two ways** (5, 6, 7; literal
   reader, third language, statistics expert).
   - The 24-hour change window isn't on Resolve's "Change to" or in How
     scoring works. It's said only on a locked answer, as "a day" (5; again,
     finding 4).
   - Nothing at the moment of Can't tell says it can be answered later. How
     scoring works says "until a week after its due day", while the skip
     screen says "end of Tue, Nov 10" for a September match (7). Both are
     D45, which also never gives less than the correction window, but How
     scoring works leaves that floor out (`scoringCopy.ts:119`).
   - A Can't tell gets no "Recorded" screen and silently doesn't count toward
     the day's goal (5; again, finding 13).
   - On an answered prediction, a category move saves on the tap; an open
     prediction's Edit has Save and Cancel (5).

   *No decision:* add D45's floor to How scoring works ("…or a day after you
   chose it, whichever is later"). *Needs the owner:* the window on Resolve,
   the later-answer note on the skip, and one save model.
8. **One word, two meanings** (all seven; worst for 5, 6, 7).
   - "Resolved" means Yes or No on Insights ("147 resolved"), while History
     labels every answered card "resolved <date>", Can't tell included
     (`PredictionCard.tsx:91`). The details screen says "answered", and
     "Ready to resolve" means due.
   - "Resolutions" read as New Year's (1, 3), and "call" as a phone call (2).
   - Also read twice or more: "lean", "n=4", the grey-bars caption, "pad",
     "flatter", "on their way", "Goal: 1 of 3", "thesis".
   - "20" stands for four different thresholds (2, 3, 7; and the category
     score at 15).

   *Needs the owner* (the open terminology pass).
9. **70 / 85 / 90 are unlabelled** (4, 5, 7; third round running). They read
   as a rising trend (4, 7), they don't respond to a tap, and they're hidden
   from the accessibility tree (5). *Needs the owner* (again, finding 10).
10. **The card's and recaps' headlines contradict or skip** (3, 4, 5, 7).
    - "Calibrating" sits above "Calibration 89/100" when the rating has
      unlocked but no category has 20 (4; `shareLines` falls back to
      `UNGATED_IDENTITY`).
    - Of two Forecaster categories, the identity line names one and leaves
      out the other by an unstated rule (5).
    - The year recap headlines "Tracker in health: 6 to go" where Futebol is
      her main subject (7).
    - The week recap calls two months of old answers "your week" (7).
    - The week panel says "Nothing came due this week. Log a prediction and
      the story starts." after one was logged (3; `wrappedCopy.ts:68`).

    *No decision* for the last: drop "Log a prediction…" when one is open.
    *Needs the owner* for the rest (D27, D42).

### P2: the people the app wasn't shaped around

11. **A student has nowhere to file school, and can't find how to add it**
    (1; teenager). Log and Edit offer the five categories and no way to add
    one; Lucía found Categories in You "by luck". The starter ideas are adult
    ones. Exam marks come back days after the exam, so a due date on exam day
    asks too early: the due date means "when you'll know", and nothing says
    so. *Needs the owner:* a way from Log's chips to Categories; the due
    date's meaning on Log; student starter ideas.
12. **A due prediction whose outcome isn't known yet** (6; third language,
    careful). "The letter arrives this week" is due on Monday. Resolve offers
    only Yes, No and Can't tell, with no "not yet" and no way to move the
    date. *Needs the owner.*
13. **The reminder's time isn't on Log or the details screen** (3; again,
    finding 2), and **Today's "Your first answer: Friday evening" ignores the
    reminder time** (1: set to 4 PM). That line is fixed text
    (`dueGroups.ts:126–128`). *No decision* for the line: name the part of the
    day from `dueReminderTime`. *Needs the owner* for showing the time on
    Log.
14. **Repeats are hard to tell apart** (3, 7). The same words logged twice
    while the first is open get no warning (3). History rows show when a
    prediction was answered, not when it was due, so two "Porto win at home"
    rows differ only by percentage (7). *Needs the owner.*
15. **Defaults and small things a daily user meets** (4, 5). Log's due date
    is "In a week" after the first prediction (by design, D18), and a daily
    user changes it every night (4). A hidden category still says "4 more
    resolved to reach Tracker" on Insights (5). The Categories switch has no
    visible label (5). "Resolve all 3" disappears after one answer (5).
    *Needs the owner.*

### P2: layout (iOS too)

16. **Practice's Next sits below the fold at 320** (2: 551–597 in a 569 px
    window). The Warm-up scrolls its confidence into view when an answer is
    picked (`WarmupQuiz` `pick`); practice doesn't. *No decision:* reuse the
    reveal.
17. **History's "You said 80–100%" filter drops while the Log sheet is open
    over it** (4). `useFocusEffect` clears the range whenever History loses
    focus, and a sheet takes it. *No decision:* clear only on a tab change.
18. **The prediction details screen has no heading** (web check), unlike
    Resolve. *No decision:* the title as the screen's header for VoiceOver.

### P3: polish and method

19. **Statistical caveats an expert would want** (7). A binned score sits
    below 100 for a perfectly calibrated person at small counts, and with
    three ranges tested at 80% a calibrated person will sometimes see a lean
    called. The give-or-take covers part of this. *Needs the owner*
    (scoring copy).
20. **Times and dates in three styles** (6: "Nov 9", "2026-11-17", "7:00 AM"
    beside "07:00"; again, finding 3). *Needs the owner* (`expo-localization`,
    a new build).
21. **A lone character wraps onto its own line in a Japanese title** ("く";
    web check). Cosmetic, and depends on the font. Not ranked further.
22. **Three require cycles in `src/store`** (categoryStore ↔ authStore;
    authStore → practiceStore → analytics → authStore; authStore ↔
    predictionStore) show as console warnings (web check). *No decision:*
    note them in `docs/tooling-notes.md` as known, or break them.
