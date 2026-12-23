# Blind playtest, 2026-11-13 (d): appeal, a shuffled cast, on step 177

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. Round 21, the fifth appeal round, on step 177 (D61, `2c3444b`); plan: [`round-plans.md`](round-plans.md#round-21). AI agents playing people. Median 6.5 (mean 6.6); seven keep (three "for now"), one unsure; all somewhat disappointed.

| Run | Persona | Age, tech, arrival | Stage (profile) | Screen | Verdict |
|---|---|---|---|---|---|
| 1 | Leila, vet nurse, Amman | 23, L2, podcast | `day1` | 320 dark, zoom 1.25 | keep for now, 6: couldn't fix her own number |
| 2 | Imran, travel agency, Karachi | 52, L3, App Store | `long-time` | 440 light | keep, 7: hides client notes "only from a glance" |
| 3 | Lotte, vet student, Utrecht | 19, L3, App Store | `return` | 375 dark | keep, 7 |
| 4 | Omar, Alexandria | 15, L3, short video | fresh | 440 light, Reduce Motion | keep for now, 6 |
| 5 | Ellie, Belfast, blind | 14, L2, counsellor | fresh | 375 dark, accessibility tree and keyboard | unsure, 6: "counted my date fix like I was trying to cheat" |
| 6 | Thanh, biostatistics PhD student, Houston | 34, L4, sister | `threshold` | 402 light | keep, 8: 85 is about what a perfect forecaster gets from 20 |
| 7 | Mrs Lau, retired teacher, Hong Kong | 73, L1, grandson | fresh | 375 light, zoom 1.25 | keep for now, 6: for the daily three |
| 8 | Efua, product designer, Accra | 29, L5, friend's card | fresh | 390 dark | keep, 7: "I can't fudge my number after the fact" |

- **Ease under 5:** changing a number made minutes ago (Leila, Omar, Efua: 13–19 taps); showing someone (Imran, Lotte, Ellie). Nobody gave up. Comprehension 24 of 24.
- **Splits.** Fresh installs keep three of four (round 20: one of four), credited to the first screen, the Warm-up card and an own category. Both under-16s want privacy from family and met adult defaults. Modest cultures share privately (third round to say so).
- **Dips:** the paid plan (4), the Brier line (3), the locked number (3). **Peaks:** the Warm-up result and card, a first log in an own category, practice, Insights' method.
- **Words:** Honest 8, Respectful 7, Calm 7, Too technical 6; one Judgemental (Ellie's counted date fix).

| Step 177 change | Verdict |
|---|---|
| The Warm-up's intro; places and years first | works |
| The no-lean line in plain words | half: counts land, "lean" is still a riddle |
| "+ New category" in Log and Edit | the round's clearest win (six made one) |
| Edit's note on the day made | understood, but the fix costs 13–19 taps (finding 3) |
| Hide the words | found in seconds; one tap shows all, and an own category gives the subject away (finding 5) |
| The Warm-up card kept in Share | behind a second button; stale after week one (finding 11) |
| The Brier line's meaning | lands with the statistician only (finding 6) |
| A friend's squares | works for the friend's-card arrival, noise for the rest (finding 12) |
| "Last one recorded: can't tell." | stays up while the next card is answered (finding 14) |
| The eve delete counted | read right; its sibling, a due-date move, counts a same-day typo fix (finding 2) |

## Ranked findings

### P1: the record

1. **The rating is biased low at small counts, and the app reads the gap as the person's**
   (run 6, statistics expert). Simulated with the app's own formula (five bands, count-weighted
   absolute error), a perfectly calibrated person scores:

   | Answers | Mix | Mean | Middle 80% |
   |---|---|---|---|
   | 20 | Thanh's mix | **85** | 79–90 |
   | 20 | a typical 55–95% mix | 88 | — |
   | 50 | a typical 55–95% mix | 92 | — |
   | 100 | a typical 55–95% mix | 95 | — |

   So:
   - "Range by range, what you said averaged about 15 points away" puts on the person what is
     mostly sampling. With small ranges, absolute error is biased upward.
   - The badge bars sit on a compressed scale: 70, 85 and 90 at the low end, at 20, 50 and 100
     answers.
   - The grey bars handle this range by range; the headline number doesn't.
   - The unlock line "From here the number means something" says more than ±10 allows.

   **Needs the owner** (D24, D35, the badge bars). Options:
   - a chance reference beside the rating ("someone perfectly calibrated with your answers
     would typically score about 85 here");
   - a bias-corrected score;
   - keeping the score and rewording the line.

   Run `record-auditor` on whichever is chosen.
2. **A due date fixed on the day the prediction was made counts as a late move** (run 5). Ellie
   logged "I fail Monday's maths test" due tomorrow and moved it to Monday two minutes later.
   - Edit warned "the outcome may already be known".
   - Insights now keeps "1 prediction had its due date moved later".
   - "It felt like being called a cheat on day one" (−2).

   D61 (i) already exempts a delete on the day it was made; `postponementCounts` doesn't.
   **No decision needed:** exempt a move made on the prediction's own day, with the made day
   taken before this edit, so a rewording on the due day is still counted.

### P1: the first log, and the reason to come back

3. **Changing a number made minutes ago costs 13–19 taps** (runs 1, 4, 8; round 20 run 8). The
   note says what to do, but there's no button for it: Cancel, Delete, confirm, open Log,
   retype the words, choose the category again, set the number again. The due date resets to
   Tomorrow. Omar's streak row vanished while it was deleted. **Needs the owner:** a button on
   the day it was made, "Log it again with another number", that prefills the words, category
   and date and deletes the original. Deleting on the day made isn't counted (D61 (i)), and the
   number stays the record once a day has passed.
4. **Weeks before anything real, for the competitive and the curious** (runs 4, 8; round 20
   runs 3, 6, 7). "20 more scored answers" with the first answer a week out: Efua almost left
   there. The Warm-up card is the only day-zero payoff. **Needs the owner.**

### P2: trust and privacy

5. **Hidden words aren't private from someone who taps** (runs 2, 4).
   - One tap opens the words, with no lock.
   - A person's own category ("✈️ Family & travel") tells the story anyway.
   - **Needs the owner:** a Face ID or passcode lock is a native package (expo-local-authentication)
     and a new development build. Hiding added category names while the switch is on is a
     smaller step.
6. **The Brier line still stings** (runs 2, 3, 6). Its loss branch, "your numbers said less than
   your base rate would have", read as a put-down to Lotte; Imran needed three reads. Step 177's
   added sentence helped the reader who parsed it (Thanh). **Needs the owner:** shorter words,
   and whether to show it before the rating is past its noise (see finding 1).
7. **Ellie's screen reader** (run 5; mostly to confirm on the iPhone).
   - The ±5 buttons change the number silently: no announcement of the new value. **No decision
     needed:** announce "55%, 5 or 6 times in 10" after each step.
   - Focus falls to the page after Next, Save, Add and "Answer it now", and the slider isn't
     reachable by keyboard. Both are the web's (`docs/tooling-notes.md`); VoiceOver's adjustable
     on iOS is the real path. Check them with `/device-check`.

### P2: tone and identity

8. **A badge earned on a miss arrives with no word that it's new** (run 3; round 20 run 2).
   - A big "Forecaster in health" tile appears right after "No, I didn't sleep".
   - **No decision needed:** title it "New badge: Forecaster in health".
   - **Needs the owner:** whether to add "A No can earn one: badges follow how well your numbers
     match, not how often you're right."
9. **Unexplained words, every round** (runs 1, 4, 5, 7, 8): lean, run too sure, Calibrating,
   scored, rest day, Tracker, Getting started; band, range and "the 0–20% boxes" for one thing.
   **Needs the owner:** one vocabulary pass. Pick range or band, say "Getting started" means
   "fewer than 20", and gloss "lean".
10. **Defaults speak to office life** (runs 4, 5). Teenagers and a counsellor's referral met:
    - "my most important task" and "won't buy anything unplanned";
    - "thesis";
    - "the market";
    - "For something you do every day, log the next one the evening before" on a one-off maths
      test (D56's tip, shown for any same-day answer).

    **Needs the owner.**

### P2: sharing

11. **The Warm-up card is kept, but tucked away and stale** (runs 1, 2, 6, 7).
    - People looked in History, Practice and You before finding "Show my warm-up card".
    - Its footer, "10 questions. Real predictions next.", reads oddly six weeks or five months
      on.
    - **No decision needed:** drop the footer once there's a category card.
    - **Needs the owner:** a then-and-now card (Thanh: "Day 1 vs week 6").
12. **The friend's-squares line is noise for anyone who didn't come from a friend's card**
    (run 7). **Needs the owner** (D61 (d)): fold it behind "Got a friend's card?".
13. **The recaps miss the person's own story** (runs 2, 3, 6; round 20 run 4).
    - They lead with the next badge in a category the person barely uses.
    - They leave out a badge earned that week.
    - The year card leaves out the rating.
    - **Needs the owner.**

### P2: small breaks (no decision needed)

14. "Last one recorded: can't tell." stays up after the next card is answered, so two "recorded"
    lines show at once (run 3). Clear it when the next card's answer lands.
15. The recap's "Nothing under 40% this week" ignores an open 30% call logged an hour earlier
    (run 1). It counts answered calls only: say "answered".
16. A grammar slip in How scoring works and on the Warm-up result: "about 4 in 10 of them
    shouldn't" has no verb after it (run 7, an English teacher; Linda said the same in round
    14). Make it "shouldn't happen".
17. "About 9 times in / 10" breaks before the number; "Weather," leaves a comma dangling at a line
    end on the card; the card sheet's three tabs wrap at a large text size (runs 1, 7).

### P3: polish

18. **Small things in single runs:**
    - The chart's caption explains grey dots, not green, orange and blue (run 6).
    - The n= labels sit on their bars (runs 6, 8; recurring).
    - The chart joins dots even at n=1 (run 6).
    - "Hide the words on Today and History" is long enough that its switch drops below the label
      at 375 (run 3): shorten it to "Hide the words".
    - A starter idea's title says "tomorrow", which reads oddly on its due day (run 1).
    - The Save button names the date but not the number, so a fast tapper saved 55 for 85
      (run 4).
19. **Interrupted on the Warm-up result, Mrs Lau came back to Today**, with the result, "Share my
    result" and "make your first one about tomorrow" gone (run 7). **Needs the owner:** reopen
    the result until the first real prediction is saved.
20. **The paywall preselects the yearly trial** with "Start 1 month free" as the main button
    (runs 7, 8). "A free month that turns into a bill is the frightening kind" (Lau). **Needs the
    owner** (GROWTH §4).
21. **The recap's light card reads as the Plus Paper theme** (run 8). It's D33's free recap look,
    by design. **Needs the owner** only to revisit.
