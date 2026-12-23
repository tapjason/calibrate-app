# Blind playtest, 2026-11-13b: a fortnight in the app

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. Round 19: four diaries with the clock moved between sittings, four single sittings aimed at open decisions (plan: [`round-plans.md`](round-plans.md#round-19)). Build `818eb35` (step 174); `49ed17d` from run 8. Median 6 (three keep, five unsure), UMUX-Lite 63.5 (round 18: 72.9). AI agents playing people.

| Run | Persona | Stage, screen, stand-ins | Verdict | Score |
|---|---|---|---|---|
| 1 | Grace, 58, baker, plain reader (diary) | fresh, +1, +16 days; 375 light | keep for now | 6 |
| 2 | Yusuf, 30, night baker (diary) | fresh, across midnight; 402 dark | unsure | 6 |
| 3 | Priya, 45, product director (diary) | five months, Sundays; 440 light | keep | 7 |
| 4 | Hannah, 30, long COVID (diary) | fresh, days 0, 2, 5; 390 light, Reduce Motion | keep | 7 |
| 5 | Rosa, 24, social-media manager | fresh, 402 light | unsure | 5 |
| 6 | Elena, 52, data-protection lawyer | five months, 375 dark | unsure | 5 |
| 7 | Tunde, 24, delivery rider | back after 3 weeks, 320, CPU 4×, slow network | unsure | 6 |
| 8 | Min-jun, 16, dyslexic, stylus (wildcard) | fresh, 390 dark, Seoul | unsure | 6 |

- **"Tomorrow 0–10" per sitting:** Grace 7, 6, 4; Yusuf 6, 6, 5; Priya 4, 5, 3; Hannah 7, 6, 8. Three of four fall by the third, for lack of anything to come back for, not ease. Hannah's rose with the streak off and "isn't a mistake".
- **Trust:** "I trust the numbers" 4 in seven runs; "I'd change what I do because of it" 2.6, the lowest. What moved people was their own count on Log (Priya 85 → 55 on "10 of 22").
- **Comprehension:** 22 of 24 right at 76% average confidence; none confidently wrong.
- **Under 5 or given up:** something to post or show (1–3), a reminder that doesn't show my words (2–3), data and battery on prepaid (3). Better than expected: turning down the streak (3 → 6), answering, coming back.
- **Step 174** landed: first category tap, the streak row opening Your streak, the run starting at the top. "Under 40%" still trips on a 40% call.
- **Held up:** answering, coming back after weeks, "times in 10", "Save, due Sunday", "Save and log another", offline by default, Korean titles.

## Ranked findings

### P1

1. **A badge named on one answer and gone on the next, without a word** (run 7).
   - In the answer run, Tunde's 20th health answer showed "Forecaster in health". The next one, a
     No at high confidence, pulled the category's low end under 70. Today and Insights then said
     "Tracker in health" (score 80, give or take 11, from 21). Nothing on screen said it had
     dropped.
   - Badges are computed afresh on every read (CLAUDE.md, Badge Levels), so this is the rule
     working. What the screen does with it is the problem: "If I'd screenshotted that banner for
     my guys, I'd have been posting a lie." His best moment and his worst were 30 seconds apart.
   - **Needs the owner:**
     - name a new tier only at the run's end, on what the run left;
     - say when a tier drops ("Back to Tracker in health: the last answer moved its low end
       under 70");
     - or hold a tier until the low end falls a few points further (hysteresis, which changes the
       badge rule).
2. **The day ends at midnight, but a night worker's day doesn't** (run 2).
   - At 00:00, both of Yusuf's 23:50 predictions turned "Ready to answer", though neither outcome
     could be known before 06:00 or that afternoon.
   - His streak day and daily goal split across one shift ("logged ten minutes ago now counts as
     yesterday"), and the practice reset mid-break.
   - "Your first answer: tomorrow evening" became "is ready" at midnight, hours before the
     evening it had promised.
   - Answering at 07:10 something logged at 23:52 the day before is scored. That's D41 as
     written, and he found it fair.
   - **Needs the owner:** "ready" from the reminder's time on the due day rather than from
     midnight, or a day-start setting for shift workers (both touch D41's local day and the
     streak).
3. **Privacy: the policy 404s, and nothing says what a reminder shows** (runs 6, 8; round 18 runs 3, 8).
   - The policy link opens "Site not found", for the second round running. It was where Elena
     went first.
   - On every launch the build calls RevenueCat (e.revenue.cat events and
     api.revenuecat.com subscribers, with a per-install anonymous id), signed out and on the free
     plan. Traced to the entitlement check (`configureBilling(null)`). The unpublished policy
     names it (§2 and its processors table). Against the store page's "No tracking", Elena read
     it as tracking.
   - Logging and deleting sent nothing at all (Elena checked).
   - Lock-screen content isn't said anywhere, and there's no app lock. Titles sit in full on Today
     and History. This is the third run over rounds 18–19.
   - Min-jun's deciding question: whether a reminder would show "토요일 손가락 운동…" on his lock
     screen beside his mum. No setting and no word, so he turned the digest off "just in case".
     That's four runs over rounds 18–19 (Sanjana, Bea, Elena, Min-jun).
   - **Needs the owner:** publish the policy (GitHub Pages); a line in You on what a reminder
     shows and what goes where (with run 7's data question); B9 (D52 (3) closed privacy beyond
     that).
4. **The squares Rosa installed for appear nowhere before 20 answers** (run 5).
   - A friend's text share brought her: ⬜🟩🟧. In the app, the squares exist only on the text
     share, and only once a range has 10 answers. Before that she had nothing of her own to post
     but the Warm-up card.
   - The round's one confidently wrong answer: asked what the squares mean, she said Wordle
     (green right, orange wrong), 25% sure. Under D35 they mean no clear lean, too sure, too
     cautious.
   - **Needs the owner** (B7: what a newcomer can share, and where the squares are explained).
5. **The recap's "Surest thing that didn't" and "Boldest call that landed"** (runs 1, 4; round 18
   runs 2, 3, 4; round 19 run 3).
   - Hannah logged a walk at 40%. On a bad day, it didn't happen. The recap called it "Surest
     thing that didn't: 40%, I'll manage the walk". It undid what Thursday's "isn't a mistake"
     had done: her worst moment.
   - Grace laughed at the same line. "Boldest" reads as betting.
   - That's six runs over rounds 18–19 (R13 #21 first).
   - **Needs the owner**, strongly: the line's name, or a floor under which no call is "surest".
6. **A 151-day streak ended without a word** (run 3).
   - Priya's two rest days went on Monday and Tuesday. Today said "The last 2 days were rest
     days", but not that none were left. Thursday ended the streak. On Sunday the row had gone
     and the end card said "1-day streak".
   - **Fixed in part** (`49ed17d`): the rest-day line now says "None saved now; the next comes
     with day N".
   - **Needs the owner:** saying a streak has ended (D51 does only after 14 days away).

### P2

7. **The empty middle** (runs 1, 3; round 18 run 3).
   - At two or three a week, Grace's estimate read "about 3 months (around 10 Mar 2027)". That was
     her worst moment: "months before it tells me anything".
   - The third diary over two rounds where week two had nothing to care about before 20.
   - **Needs the owner** (B3).
8. **Can't tell sounds final, and there's no "not yet"** (runs 2, 4).
   - "It won't count toward your score" reads as final, though a Can't tell can be answered for a
     week (D45).
   - Yusuf's sleep prediction sat "Ready to answer" for seven hours with no way to say "not yet".
   - Hannah felt Can't tell tempting as an escape from a hard No.
   - **Needs the owner** (D10's label; D52 (10) closed "not yet").
9. **Due dates people say in words** (runs 1, 4; round 16).
   - Three of Grace's four predictions needed Pick a date.
   - Hannah typed "on Thursday", and the due date stayed on Tomorrow.
   - **Needs the owner:** weekday chips (D55 left them out).
10. **The daily goal's "of 3"** (runs 4, 8).
    - On day one, Hannah read "Goal: 1 of 3" as being behind already.
    - Min-jun's physio says three times a day, so "Goal: 2 of 3" read as counting his exercises.
    - **Needs the owner** (D17: the goal is asked of nobody; off until day 2, or named "3 a
      day: the app's goal").
11. **Today's rating and badge line open the rules** (run 7).
    - These were two of Tunde's first three taps. Each time he wanted his numbers and got How
      scoring works.
    - D59 chose this for the rating.
    - **Needs the owner:** the badge line to Insights' badges instead?
12. **"Am I getting better?"** (run 3; round 18 run 3).
    - One free sentence ("Up 3 since last week…"); Trends is behind Plus with no preview.
    - Priya's Sunday decision ("bet lower on money") is never linked back.
    - **Needs the owner** (GROWTH, Plus).
13. **Nothing worth posting that shows a hit** (runs 5, 7; round 18).
    - Tunde: the card's ▼ "too sure" and the recap's "None of your 80–100% happened" — "the
      group chat would finish me". He wanted "Arsenal calls: 7 of 9".
    - Rosa: practice has no share; locked themes go to the paywall with no preview.
    - "2 categories not shown" invites "what are you hiding".
    - **Needs the owner** (B7, B10).
14. **The weekly recap counts a comeback day as "this week"** (run 7).
    - Six answers given late on Tunde's first day back made a week with "1 happened. You expected
      about 3."
    - Grace's recap said "You expected less than 1" for a week of old answers.
    - **Needs the owner.**
15. **Data and battery** (run 7).
    - On prepaid data, that's the first question. The only hint: "Not signed in. Your predictions
      live only on this phone."
    - **Needs the owner**, with finding 3's line in You.
16. **The Brier line reads as a put-down** (runs 3, 7; round 18 runs 1, 2, 4).
    - Tunde: "sounds like an insult". Priya: the most important sentence, as a footnote, with no
      so-what.
    - **Needs the owner** (B5).
17. **Usage stats are on by default** (runs 6, 8).
    - Decided ON; a guest's counts go up with no id.
    - Elena questioned the default for a lawyer's client. Min-jun, 16 and never signing in, asked
      why it's on, and turned it off.
    - **Needs the owner** (policy-auditor at the gate).
18. **No Shop, Energy or Football** (runs 1, 4, 7).
    - Testers wanted a category Log doesn't offer, and can't add one from Log.
    - Categories are added in You (D39).
    - **Needs the owner** (B4).
19. **A leading emoji in a category name isn't used as its icon** (run 5).
    - Rosa named hers "🍸 Nights out" and then set the icon too.
    - **Needs the owner**: pre-fill the icon from a leading emoji, or leave the name as typed.

20. **The Warm-up without dragging** (runs 4, 8).
    - With ±5 only, a question costs 7–9 taps from the coin flip. Hannah took about 45 taps and
      three minutes for "60 seconds". Min-jun, on a stylus, skipped at question 3: "homework".
    - **Needs the owner** (a tap on the track already sets any number; whether the Warm-up says
      so, or offers 60 / 70 / 80 / 90 chips).
21. **How scoring works is a wall for a dyslexic reader** (run 8; run 7).
    - The streak row and the badge line land mid-page in long grey paragraphs. He lost his place
      twice; "Today joins it with that; until then, yesterday's streak still stands" took three
      reads.
    - **Needs the owner** (a lead line per section, or the section alone).
22. **A daily habit shows nothing until the next day** (run 8).
    - D41 keeps same-day answers unscored, and the week's recap reads "2 on the way". "Are you
      doing them?" has no answer on day one.
    - D56 decided the habit flow; **needs the owner** only if habits are a use to court.

### P3

23. **The Erase confirmation didn't list everything** (run 6).
    - It named predictions, reflections and the Warm-up. It left out categories and icons,
      practice, the unsent usage queue, the kept draft and the age range, and it didn't say that settings stay.
    - **Fixed**: it now names all of them. The policy's "removes everything" line now says
      settings stay.
24. **"One answer nudges it either way…" three times in one answer run** (run 3).
    - **Fixed** (`49ed17d`): once per run. Single Resolve still says it each time.
25. **"Answer what you remember about each" with one left** (run 1).
    - **Fixed** (`49ed17d`): "about it".
26. **The Due line half behind the Save bar with Pick a date open** (runs 1, 7; round 18 run 5).
    - **Fixed** (`49ed17d`): opening Pick a date scrolls the line into view.
    - At 320 × 568 the chips also sit under the fixed bar until scrolled (run 7). The content
      scrolls, so nothing is lost.
27. **The recap's empty badge mark** (run 5): the "Getting started" lens with no progress (dashed,
    with a slash) read as a broken image. **Needs the owner** (DESIGN_SYSTEM's emblem).
28. **Coverage note: "under 40%" leaves out 40** (run 4; round 18 runs 3, 5).
    - The bucket boundary is 40, so 40% sits in 40–60.
    - **Needs the owner**: wording only, but it names the bucket rule.
29. **Got it on the welcome back looks small** (runs 1, 7): about 39 × 36 drawn, and Grace never
    tapped it. Its `hitSlop` of 8 makes the target about 55 × 52 on the phone, so the problem is
    how it looks: a quiet word, easy to miss. No decision needed if it stays as it is.
30. **Resolve, three weeks late:** "On 6 Nov you said 75%" without the due date, so "today" in the
    title is ambiguous (run 7). **Needs the owner.**
31. **The Warm-up's +5 dropped about 10 px mid-tap** (run 8): when the frequency wrapped to a
    second line, the inline steppers, centred on the row, moved down. **Fixed**: held level with
    the number's first line.
32. **Edit's unsaved words are lost on a reload** (run 8). Log keeps a draft (D59); Edit doesn't.
    **Needs the owner.**
33. **"Save and log another" clears the category** (run 8): for a run of exercise predictions he
    wanted Health kept. D59 starts the form over. **Needs the owner.**
34. **Words read twice:** "calibrating" against "calculated", "scored" against "stored" (run 8);
    "call" for a guess (run 1).
