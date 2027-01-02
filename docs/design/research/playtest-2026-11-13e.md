# Blind playtest, 2026-11-13 (fifth): appeal on step 178, a diversified cast

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. Round 22, the sixth appeal round, on step 178 (D62, `cc1235d`); plan: [`round-plans.md`](round-plans.md#round-22). AI agents playing people. Median 7 (mean 6.6); five keep, three unsure; one very disappointed.

| Run | Persona | Age, tech, arrival | Stage (profile) | Screen | Verdict (if it disappeared) |
|---|---|---|---|---|---|
| 1 | Shigeru, retired actuary, Osaka | 68, L3, podcast | `habit` | 390 light, Voice Control | keep, 7 (somewhat) |
| 2 | Tharani, data-science student, Colombo, burnout | 31, L5, article | `return` | 440 light, fatigue | keep, 7 (somewhat): "it ate my words once" |
| 3 | Dawit, actuarial student, Dublin (Eritrean-born) | 21, L3, sister | `threshold` | 402 light, zoom 1.25 | keep, 7 (somewhat) |
| 4 | Nafisa, Class 10, Dhaka, dyslexic | 16, L4, podcast | `first-week` | 320 light, more contrast | unsure, 6 (somewhat): hidden words invite her brother |
| 5 | Rêbaz, junior civil engineer, Erbil | 24, L4, friend's card | fresh | 440 dark | keep, 7 (somewhat) |
| 6 | Jaylen, high-school senior, Sacramento, blind | 17, L3, debate coach | `long-time` | 390 dark, screen reader | keep, 7 (**very**) |
| 7 | Yolanda, fruit stall, Lima | 54, L1, nephew | fresh | 375 light, zoom 1.25 | unsure, 6 (somewhat) |
| 8 | Wanjiru, two matatus, bets on football, Nairobi | 47, L2, App Store | fresh | 375 dark, slow phone | unsure, 6 (not): "a mirror for my 'sure'", not tips |

- **Ease under 5:** hiding from someone with the phone (Nafisa gave up, 3), what it's for to a bettor (3), badge changes (3–4), rewording then another number (3). Comprehension 23 of 24.
- **Splits.** With a record four of four keep; fresh one of three; both L1–L2 unsure. The modest share privately only. Nobody pays today's price.
- **Dips:** How scoring works and Insights as walls of text (4); hiding that doesn't hide (2). **Peaks:** practice, the Warm-up result and card, a badge earned on a miss, the unlock. Boring–exciting the lowest pair.
- **Words:** Honest 8, Clever 7, Respectful 6, Too technical 5, Useful 5.
- **Step 178.** Worked: the perfect line (nobody read a second score), "Use another number", the Warm-up result on Today, the first look, notes after an answer, badge news on the recap, "New badge:" on a miss. Half: Hide the words (finding 1), the friend fold explaining squares but not the score (finding 9), the fine print's two names (finding 12), the badge line's missing full stop (finding 13).
- **Held up:** "Answered 22 times before: happened 17 of 22" moved Shigeru's number; interruptions; Tigrinya, Sorani and Spanish dates.

## Ranked findings

### P1: the record and privacy

1. **Hide the words leaves the person's own words in view** (runs 1, 4).
   - With the switch on, Nafisa's "📚 SSC exam" still shows on Log's category chips, Insights'
     badge rows, Categories and the share card; Shigeru's "Recovery" on Insights and the card;
     the recap's "Show prediction titles" switch still flips and shows titles.
   - "Words hidden. Open it to see them." invites the tap, and one tap shows everything, with Edit
     and Delete.
   - Built-in names ("Forecaster in health" on Today) stay by design (D62 (d)), and told Shigeru's
     daughter-in-law about his heart.
   - **No decision needed:** apply D62 (d)'s rule wherever a name the person chose is shown read-only
     (Insights' badge rows and furthest-off line, the share card's chips, the recaps), and keep the
     recap's titles switch off while hiding. **Needs the owner:** Log's chips (choosing needs the
     name), the card's wording ("Open it to see them"), built-in names, and the lock (step 179, as
     documented).
2. **"Use another number" throws away words typed in Edit** (run 2). Tharani changed the words,
   then tapped "Use another number": Log opened with the old words, and at midnight she nearly
   saved "I go to the gym" at a new number. **No decision needed:** carry the edited words,
   category and date into the new Log.
3. **The unlocking answer hides the badge earned with it** (run 3). One milestone at a time, and
   the rating's unlock wins, so "Forecaster in health" was said nowhere on Resolve (D62 removed the
   category-unlock card, whose case this was). Dawit found it later on Today, half under the title
   bar. **No decision needed:** on the unlocking answer, the unlock card also names the badge that
   came with it.
4. **The perfect line beside "Give or take 10" reads as a contradiction** (run 1, a retired
   actuary). "Further off than luck alone explains" sits two lines from "give or take 10 points",
   and 88 + 10 reaches 95. They answer different questions (luck in the rating's own answers, and
   what a perfect forecaster scores on the same confidences), and the screen doesn't say so.
   **Needs the owner (wording):** say what each measures, or drop one beside the other.
5. **A badge given and taken back within a minute** (run 2). In an answer run, Forecaster on the
   gym miss, back to Tracker on the next card. D60 decided per-answer drops and no hysteresis.
   **Needs the owner:** announce a run's badge changes once, at its end.

### P1: a reason to stay, for the newcomer

6. **Nobody tells a newcomer what it's good for in their world** (runs 8, 5).
   - Wanjiru came for football: "if my 90s only come true 6 times in 10, I'm staking too much" is
     the answer she had to work out from How scoring works, while Insights showed a Plus box.
   - Rêbaz had nothing comparable to send back to Saman's "score 84" ("9 of 10 right" is another
     game); he wants the two cards side by side.
   - **Needs the owner:** the empty Insights' first line, and a friend comparison (D61 parked
     head-to-head).
7. **Plain-language and Spanish readers are left out** (runs 7, 8, 5). Yolanda's phone is in
   Spanish; only the dates follow it, and the long sentences she skipped carried the meaning. Three
   runs wanted a short answer where How scoring works gives a wall. **Needs the owner:**
   localisation, and shorter lead lines per section.
8. **The default reminder time doesn't fit evening or morning events** (runs 8, 5). A 19:00
   reminder lands before Saturday's football ends; Rêbaz's 7 am pour waits for 7 pm. One time for
   every prediction. **Needs the owner** (a per-prediction time, or the reminder after the due
   time).

### P2: words

9. **The friend fold explains the squares, not the score** (run 5). "Got a friend's card?" gives
   the squares' key, but not what "score 84, give or take 5" means or which range each square
   covers. **No decision needed:** add both to the line (the score in one sentence, the ranges low
   to high).
10. **Edit's number note reads as a no and a yes** (runs 1, 4, 8). "The number you said stays as
    it is: it's the record. You made it today, so you can still use another number."; and on Log,
    "A change on the day it was made isn't counted" (counted as what?). How scoring works has the
    plain words ("that's fixing a slip"). **No decision needed:** "It's the record from tomorrow.
    You made it today, so you can still change it:" over the button; on Log, "…Changing it on the
    day you made it is fixing a slip, so nothing is counted against you."
11. **How scoring works and Insights are walls for a tired or plain reader** (runs 2, 3, 5, 7,
    8). **Needs the owner:** one plain lead line per section, the rest behind a tap.
12. **"More about your record" opens as "Hide the fine print"** (runs 1, 2): two names, and "fine
    print" sounds like hiding. **No decision needed:** "Show less".
13. **The badge card runs two sentences together** (run 2): "…with 20 or more scored answers
    Badges follow how well…" (the taglines have no full stop; step 178). **No decision needed.**
14. **A double full stop after a date that ends in one** (run 7): "sáb, 14 nov.." on Insights,
    "7:00 p. m.." in You (`dueGroups.ts:109`, `SettingsView.tsx:174`, `:208`). **No decision
    needed:** don't add a full stop after one.
15. **The personal paragraph sits above How scoring works' heading** (run 6), so a heading jump
    skips "Your rating is 87…". **No decision needed:** give it its own heading.

### P2: structure

16. **A reload mid-run restarts its count and its summary** (run 2): "1 of 3" after "4 of 6", and
    "None happened" at the end, for a night with a finished problem set. **No decision needed:**
    keep the run's start and its answers across a reload.
17. **What changed with my badges, and when** (runs 6, 3): only the week recap says it; a missed
    drop is gone. **Needs the owner** (a badge history on Insights).
18. **Recap and card labels lead with counts; the verdict comes fourth** (run 6). **Needs the
    owner.**
19. **High numbers cost many ±5 taps** (runs 1, 3, 4, 5; Shigeru has a tremor). **Needs the
    owner** (D49; a ±10 step or typing the number).
20. **The Warm-up row leaves Today with the first save** (run 7: it was her way back). By design
    (D62); **needs the owner** only to keep it until the first answer.
21. **The week recap counts a backlog answered this week** (run 2: "1 happened, you expected about
    4" on her bad patch). It counts answers given in the week, as decided; **needs the owner** only
    to revisit.
22. **A shared phone mixes people's predictions** (run 4) and practice (run 1, a grandson's
    answers). **Needs the owner**, not now.

### P3: polish

23. **Small things in single runs:**
    - The chart's n= labels on bars and dots (runs 1, 4; the Warm-up chart, run 7).
    - Insights' range box counts scored answers, and History's list under it shows the unscored
      too, with nothing saying so (run 4).
    - Edit says the same-day rule twice (run 2).
    - The Tracker emblem reads as "no" (run 2).
    - "Down 3 since last week, from 5 answers given since then" when all five were tonight (run 2).
    - The card's key wraps with a stray "·" (run 2).
    - "chance 82–92%" in the counts table, and "Each dot is 2 predictions" for a screen reader
      (run 6).
    - The Warm-up called a 9 of 10 luck, which stung (run 8; D36's rule, worded by D61).
