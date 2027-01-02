# Blind playtest, 2026-11-13 (c): appeal, a randomized cast

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. Round 20, the fourth appeal round, on step 176 (`7135744`): five people drawn at random, three cast to fill gaps (kit: `docs/playtest-appeal.md`; plan: [`round-plans.md`](round-plans.md#round-20)). AI agents playing people. Median 6.5 (mean 6.25); four keep, four unsure; five somewhat disappointed, three not.

| Run | Persona | Age, tech, arrival | Stage (profile) | Screen | Verdict (if it disappeared) |
|---|---|---|---|---|---|
| 1 | Nadia, retired draughtswoman, Manchester (from Kharkiv) | 67, L2, Facebook short | `day1` | 440 dark, Increase Contrast, zoom 1.15 | unsure, 6 (not): her son would see her blood pressure |
| 2 | Youssef, lycée pupil, Casablanca | 16, L4, podcast | `return` | 320 light | keep, 7 (somewhat) |
| 3 | Callum, game programmer and carer, Cardiff, ADHD | 23, L5, TikTok | fresh | 375 dark | unsure, 6 (somewhat) |
| 4 | Somchai, coffee roaster, Chiang Mai | 47, L3, App Store | `threshold` | 375 light | keep, 7 (somewhat): "It doesn't praise me, it counts" |
| 5 | Rim, pharmacy assistant, Tunis (wildcard) | 24, L2, App Store | fresh | 390 light, left thumb | unsure, 6 (not): brothers read everything |
| 6 | Mateo, fintech sales, Santiago | 31, L4, friend's card | fresh | 402 dark | keep, 7 (somewhat) |
| 7 | Lakshmi, flower seller, Chennai | 58, L1, her son installed it | fresh | 390 dark, zoom 1.25 | unsure, 4 (not): "talks like my son's office" |
| 8 | Katrin, head of procurement, Hamburg | 51, L4, her coach | `long-time` | 440 light | keep, 7 (somewhat) |

- **Ease under 5:** show or tell in five of eight (Youssef gave up); privacy on both shared phones (Rim gave up); the first look for Rim, Mateo, Lakshmi; fixing a number (Katrin). Comprehension 19 of 24, five partly.
- **Splits.** Stage more than age: with a record three of four keep, fresh one of four. L1–L2: none keep. Modest cultures share privately only; both shared-phone households want a lock.
- **Dips (three or more runs):** the paid plan; the Brier line; "20 more" and empty Insights. **Peaks:** the Warm-up card (+2 for four, the most-shared thing), practice, what each answer did, the track record under the slider (Youssef 70 → 65, Katrin 90 → 70), the kept draft.
- **Words:** Honest 8, Respectful 8, Too technical 6, Calm 5. Boring–exciting the lowest pair.
- **Step 176:** reminder words off by default liked by four, disliked by Callum (finding 22); "Save and log another" keeping the category liked; the Can't tell note puzzled Youssef; the squares key sits last on a long page (finding 6).

## Ranked findings

Earlier rounds' numbers are kept where a finding repeats ("R14 #5").

### P1: lost before the first reward

1. **The Warm-up is someone else's school** (run 7, L1; R14 #4; runs 3, 5 and 6 called it trivia,
   kindly). Atomic numbers at question 2 nearly lost Lakshmi, a flower seller whose son
   installed it because "you know when the rain will come". Aconcagua, the Louvre and the Gold
   Rush are Western school knowledge in English. Her 7 of 10 felt like luck, and it taught her
   nothing about her own knowing. Rim's five-second read was "a geography quiz, not the family
   thing I searched for". **Needs the owner** (D18: the fixed ten; an everyday set; a first
   screen that says what the app is for before question 1).
2. **"No clear lean" is the honest answer and it reads as a shrug** (runs 3, 5, 7; R14 #5).
   Callum came from a TikTok promising "you're more overconfident than you think" and got 9 of
   10 and "it says nothing either way yet". For Rim and Lakshmi, "lean" means meat or thin. "You
   expected about 6 right" put a number in Lakshmi's mouth she never said. **Needs the owner**
   (D36's wording; lead with the counts in plain words for the L1–L2 reader).
3. **The Warm-up result disappears once a real answer exists** (runs 1, 7; Callum hunted). The
   share card swaps it for the "Calibrating" card after the first answer (`ShareCardPanel`,
   `card ? null : warmupCardCopy`). Nadia couldn't recall or show hers on day 2. Lakshmi found
   it only through "Share my card" at the bottom of Insights, under the Plus box. It is the most
   shared thing in this round. **Needs the owner** (keep it findable: in You, or beside the
   card).

### P1: no reason to come back (fresh installs)

4. **Nothing about me for weeks** (runs 3, 6, 7; R13). "20 more scored answers" is a −1 for three
   people. For Lakshmi it raised "is that 20 days?". Callum: "at three a week that's six weeks".
   Fresh installs kept at one in four, against three in four with a record. **Needs the
   owner.**
5. **No way to compare with a friend** (runs 2, 5, 6; R14 Dev). Youssef gave up on "show Amine I
   call better". Rim came because she argued with her brother. Mateo can't answer Nico's card
   for weeks. All three under 32, and all three asked for the same thing unprompted: both give a
   number on the same event, and see who's better calibrated. **Needs the owner** (a social
   feature is new scope; GROWTH §0).
6. **A friend's card isn't explained where an arrival looks** (run 6; R14 #6 partly fixed by
   D59's key). The key is in the text, but what the squares *are* is the last section of How
   scoring works. Mateo took 2 minutes and 5 taps. **Needs the owner** (a line on the Warm-up
   result or Today for someone who has never seen a card).

### P2: trust and privacy

7. **No lock and no hidden words inside the app on a shared phone** (runs 1, 5; earlier Rahel,
   Aisling, Carol).
   - The newest prediction sits word for word at the top of Today.
   - Nadia reworded "blood pressure" into "Morning number". Rim gave up and will "write in code
     or delete it".
   - Both L2, both privacy-minded, both in households where the phone is picked up.
   - Reminder words being off (D60) was praised, and it covers only the lock screen.

   **Needs the owner** (Face ID / passcode lock, or a "hide titles on Today" switch).
8. **The paid plan dips three runs** (runs 1, 5, 7).
   - Dollars on the web (web-only, below), but also the price level: about 93 TND or ₹2,500 a
     year.
   - For Lakshmi, the free month that converts reads as "the TV-channel trap my neighbour fell
     in".
   - Coach needs a sign-in and sends numbers to OpenAI: Nadia and Somchai didn't want that.
   - Katrin (premium) wants to see Trends before paying, since Insights already tells her what
     her 80% means.

   **Needs the owner** (regional pricing P1; a Trends preview).

### P2: tone and identity

9. **The Brier line is the app's harshest sentence, and a footnote** (runs 2, 4, 8). "Saying 64%
   every time… would score about the same" under an 87 read as "my judgement adds nothing"
   (Katrin) and "a parrot does as well as me" (Somchai). It never says whether that's normal or
   what to do. It is a dip for all three who read it. **Needs the owner** (D35/D59 wording;
   whether to show it on the unlock day).
10. **No category for their life** (runs 1, 2, 5, 7; R14 Ramón).
    - Football, family, weather and the flower market went under Personal or Work. ESOL
      homework went under Work and showed a Work chip on Nadia's card.
    - Adding one means a trip to You → Categories, then moving each prediction: 19 taps for
      Youssef.

    **Needs the owner** (add a category from Log's chips; widen the built-ins).
11. **Insights opens on a wall of grey footnotes** (runs 2, 4, 8; How scoring works also for runs
    1, 4, 6). Seven lines before the chart sit under the 87:
    - the badge marks;
    - range by range;
    - the give-or-take;
    - Brier;
    - Can't tell;
    - same-day;
    - streak.

    Katrin: "like the footnotes in an audit report". Somchai: "the app talks too much here".
    **Needs the owner** (collapse the footnotes under one "About this number").
12. **The recaps lead with what's missing, not what was done** (run 4).
    - In the week Somchai became Forecaster in health, both recaps led with "To reach Tracker
      or higher in work: 20 more", a category he doesn't use.
    - Youssef's week card headlined his 95% miss.
    - Katrin couldn't tell whether the year card's "Social 20 · Health 55" were scores or counts
      (they're scored answers; the chips show a bare number).

    **Needs the owner.**
13. **Corrections feel like being caught** (runs 2, 3, 7, 8).
    - **Youssef:** a mis-tapped No got a badge celebration. "Change answer" then removed both
      the badge card and the rating line (D50, D60 by design). "For two minutes I thought
      being honest had cost me Forecaster."
    - **Callum and Lakshmi:** a one-letter typo fix warns that it becomes a new prediction, and
      leaves "Words changed" for good (D45's titleKey ignores case and punctuation, not
      spelling).
    - **Katrin:** she mistyped 90 for 70 and found no way to fix it but delete and retype.

    **Needs the owner** (D50: a neutral "Your badge is unchanged" after a correction; D45: a
    grace period or a one-character tolerance; Edit could at least say "to change the number,
    delete it and log it again", see 24).
14. **A note typed after an answer is lost if the app is left, and can't be added later** (run 4).
    Somchai's "Ran 5 km, air OK today" was his reason to keep notes. **Needs the owner** (keep
    the reflection as a draft like Log's; let an answered prediction take a note).

### P2: sharing and worth

15. **What to show someone** (five runs under 5).
    - The card leads with the best category. Katrin: "Finance's weakness hides behind Tracker".
    - The card is grey without paid themes (Callum).
    - It's about health in a football group (Youssef).
    - What people actually shared:
      - the Warm-up card, to a friend or sibling (Callum, Rim, Mateo);
      - the year recap, privately to a child or a coach (Somchai, Katrin).
    - Two asked for a page the card isn't:
      - a one-page summary for a coach (Katrin);
      - "Running: 6 of 8, this month and last" for a daughter (Somchai).

    **Needs the owner.**
16. **Nowhere says a badge can fall** (runs 4, 8). D60 says it on the answer that drops one. How
    scoring works' Badges section explains the bars but not that a badge follows the record both
    ways, so both guessed. **No decision needed:** add D60's sentence to the Badges section.

### P2: what's wrong on the screen (no decision needed)

17. **"1 answers scored so far"** in the text share (run 1): `cardCopy.ts:287` has no singular.
18. **The year card contradicts itself when the averages match** (run 4). "70% confident on
    average, and 70% happened. On 20 answers, luck often moves it that far." This happens when the
    averages agree but a well-evidenced band is more than 5 points off (`wrappedCopy.ts`
    `noLean()`). "That far" points at a gap of zero. Say the band's gap, or drop the luck clause
    when the averages are within 5.
19. **Today contradicts itself one answer from the unlock** (run 4). "1 more scored answer and
    your score unlocks. One is ready to answer now." sits beside "At your recent pace, about 2
    days (around Nov 16)". Hide the pace line when the answers ready now would unlock the rating.
20. **The reminder example is in US date order** (runs 1, 3). You's line is "like 'Your
    prediction from Nov 6 · You said 70%'" (`SettingsView.tsx:283`), while a real reminder uses
    the phone's format ("6 Nov" in en-GB). Build the example with the same date call.
21. **"Can't tell" in an answer run moves on with no visible "Recorded"** (run 2). Yes and No show
    "Recorded: it happened". A skip is only announced to VoiceOver, so Youssef wasn't sure it
    saved.

### P3: polish

22. **Wordless reminders don't say which prediction** (run 3). "Your prediction from 13 Nov · You
    said 70%" names nothing when two were made the same day at the same number. Callum (ADHD)
    would swipe it away. **Needs the owner** (D60 (b): add the category, which is the person's
    own word only when they named it).
23. **The chart** (run 1, 440 at zoom 1.15): the 100% dot is drawn half above the plot frame,
    and the 60–80% grey bar runs through the "Overconfident" label. The left axis has no "%". The
    "n=" labels sit on their bars (runs 2, 4, 8). **No decision needed.**
24. **Edit doesn't say how to change a number** (run 8). "The number you said stays as it is:
    it's the record." could add "To change it, delete this one and log it again." **No decision
    needed** (it describes what's already possible).
25. **Day 0's streak and "Goal: 1 of 3"** read as a duty nobody chose (runs 1, 7; R13). **Needs
    the owner.**
26. **Small things.**
    - "This week: It comes due in the next 7 days" for one due tomorrow (run 7).
    - The −5 and +5 steppers sit 8 pt apart, tight for a left thumb (run 5).
    - No visual "juice" on save (run 3; haptics untested on web).
    - "Band by band" in How scoring works against "Range by range" on Insights, two words for
      one idea (runs 2, 4; deliberate per `ratingMeaningLine`'s `unit`; **needs the owner** to
      pick one).
27. **The share link carries no campaign token** (health check). `appStoreLink` adds `ct=` only
    with a provider token, and `APP_STORE_PROVIDER_TOKEN` is unset, so shares can't be counted
    per surface. **Needs the owner** (the token from App Store Connect).
