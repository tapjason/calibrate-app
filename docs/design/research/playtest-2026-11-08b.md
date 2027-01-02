# Blind playtests, 2026-11-08 (b): limits after step 160

Compacted 2026-12-23; the full text is in git at 7bb80c9. Findings below are verbatim and keep their numbers.

Raw findings, not decisions. A functional web pass and five blind runs on the web build after step 160 (`2771319`), aimed at the UI's limits: 200% text (CSS `zoom`, which doesn't raise `fontScale`), the narrowest and widest iPhones, very long names and notes, a fresh install and a 1,001-day streak with 1,000 answers, rapid taps, offline and slow network, keyboard-only and screen-reader order.

| Run | Persona | Start | Screen | Score, in a line |
|---|---|---|---|---|
| — | `web-playtester` | demo data, long names; fresh | 320–956, zoom 1.5 and 2 | Broken only at zoom 2, both stand-in effects; step 160's checks held |
| 1 | Dana, 31, QA engineer | fresh | 320 × 568, 440 × 956, landscape, light | 6: sturdy, but duplicates, a split emoji, an undone Can't tell, 45 categories nobody can delete |
| 2 | Walt, 67, macular degeneration, largest text | extreme record | 375 × 812 dark, zoom 2 and 1.5 | 5 (8 at normal size): the sums add up; the chart turns to mush |
| 3 | Rosa, 24, jokey emoji categories | demo | 440, 320, landscape, light | 6: her categories can't go on her card; names chopped at 320 |
| 4 | Kofi, 45, blind, keyboard and screen reader | run 3's data | 390 × 844, Reduce Motion | 5 (mostly web-only): good labels, focus lost after every button |
| 5 | Priya, 45, product director, three years of data | extreme record | 402, 320, landscape, light | 6: every number has receipts; two lines contradict each other on where she's weakest |

**Web-only, not ranked:** the ±5 covering the number at zoom 2 (a device check is owed, finding 15); focus, Escape and Space; no live regions; the Unmatched Route page; landscape (the app is portrait only).

**Held up:** the record reconciled to the unit everywhere (1,002 answered = 973 scored + 27 Can't tell + 2 same-day); no verdict without its counts, though two opposite verdicts did appear (finding 8); every text limit is stated and holds; odd input, other scripts and rapid taps held; same-day and early-answer warnings come before the answer.

## Ranked findings

Each is checked against the code. "No decision" means the fix doesn't change
what a screen says or how it's arranged; "needs the owner" means it does, or it
touches a decided D number. Device-only behaviour is flagged.

### P1: breaks and record risks

1. **Three Save taps in one instant save three predictions** (Dana; `LogPredictionForm.onSubmit`).
   - The guard is the `submitting` state, which doesn't change until the next
     render, so taps landing in the same frame all run.
   - The copies count toward the daily goal ("Today's goal met").
   - Ordinary double taps were safe.
   - Fix: a ref guard set synchronously at the top of `onSubmit`, and the
     same check on any other create path. *No decision.*
2. **"Answer it now" on a Can't tell reopens it before any answer** (Dana; `ResolvePrompt`, the skipped branch).
   - The button calls `reopen` at once. Leaving without answering turns the
     skip into an open prediction, with nothing said.
   - It is no new score hole: an open prediction can always go unanswered.
     But a tap that looks like navigation changes the record.
   - Fix: show Yes / No with the skip intact, and write only when one is
     tapped. *No decision* (D45's week still applies).
3. **Today's identity line doesn't follow a rename** (Rosa; `IdentityLine` → `buildShareCard` → `categoryLabel`).
   - `categoryLabel` reads `useCategoryStore.getState()`, so nothing
     re-renders the line on a rename. It stayed "Forecaster in personal" until
     she logged something; rows, Insights and the card had already changed.
   - Fix: subscribe to the category defs where the line is built. *No
     decision.*
4. **Double-tapping "N more" in Log selects the chip that slides under the finger** (Rosa; `CategoryChips`).
   - The expansion moves the chips, and the second tap of the double tap
     lands on one, deselecting the chosen category without a word. That
     files a prediction in the wrong category.
   - Likely on iOS too: chips move the same way under a fast double tap.
   - Fix: ignore chip presses for about 300 ms after expanding, or append
     the extra chips so none moves under "N more". *No decision.*
5. **The recaps' badge line can feature a category with no answers** (Walt, Dana; `nextBadgeProgress`).
   - It names the category fewest answers from its next badge. An empty
     category is always 20 away, so once every real category has its count,
     the week and year cards say "Tracker in Extraordinarily long cat: 20 to
     go". A score gate in a real category would be the line to show.
   - Recommendation: skip categories with nothing resolved. *Needs the owner*
     (what a card says).
6. **A name can be cut through an emoji, and the counter counts code units** (Dana; `TextInput maxLength`, `LengthCounter`).
   - "Friends and famil" plus 👩‍👩‍👧‍👦 was saved as half a family while the
     counter said "23 of 24".
   - Whether iOS's own `maxLength` cuts mid-grapheme needs the device. The
     counter's count is wrong on both.
   - Fix: count and cut by grapheme (`Intl.Segmenter`, or a trailing-ZWJ
     trim on save). *No decision.*
7. **Times follow the language, not the phone's 24-hour setting** (the owner's device screenshot, 2026-11-07).
   - Reminder time shows "19:00" (the native picker reads the setting), but
     the descriptions say "at 7:00 PM", "Sunday at 6:00 PM" and "8:00 AM".
     They come from `toLocaleTimeString(undefined, …)`, and en-US is
     12-hour whatever the switch says. The same applies to "Until 8:17 PM
     tomorrow" in a prediction's details and `reminderTimeLabel`.
   - Fix: read `uses24hourClock` from `expo-localization`. That is a new
     native package and needs a new development build. *Needs the owner*
     (install approval).

### P1: hierarchy and story (all need the owner)

8. **"Furthest off" and the category scores contradict each other** (Walt, Priya).
   - Insights says "Furthest off: finance. You said about 61%, and 106 of 194
     happened", while Finance is Sharp at 92 and Health is lowest at 87.
   - Both are right: one is a single-range lean, the other the error across
     ranges. Nothing on screen says so.
   - Separately, a 94 rating sits beside "too sure at 80–100%: 225 of 300,
     about 270 expected".
   - Either explain the difference in one line, or name the furthest-off
     category by the same measure as the score.
9. **Today and the card lead with best plus weakest** ("Oracle in personal · Forecaster in health"; Walt, Priya, Rosa).
   - Testers ask why personal leads over an equal work, and why the weakest
     is on a card they'd post.
   - This is the open "identity line names the weakest second" question,
     now eight runs.
10. **A long-time user can't see improvement without Plus** (Priya).
    - Free gives "No change since last week, from 7 answers". Trends ("your
      32 months on file") is Plus.
    - "This year" is calendar 2026 only, with no score for the year and no
      past years or all-time recap. The year card quotes the all-time social
      score under "This year".
11. **A 1,000-day streak isn't recognised** (Walt, Priya).
    - Checkpoints are 7, 30, 100, 365 and then yearly, so day 1,000 passes
      unremarked.
    - The streak isn't on the share card; it is on the recaps.
    - Nothing says "1,000 predictions since February 2024".
    - The number has no thousands separator ("1001-day streak").
      `streakCopy`, `wrappedCopy` and `CalibrationView` print it raw; adding
      the separator is *no decision*.
12. **Insights' category rows don't open anything** (Priya).
    - She came to see where in health she's off, and a row gives only its
      badge sentence.
    - At least: open History filtered to the category. Better: that
      category's ranges and counts.
13. **History doesn't navigate a long record** (Priya, Walt).
    - Reaching February 2024 took about 97,000 px of scrolling.
    - There are no month or year headers (this year's rows carry no year,
      older ones do) and no jump to a date or search. The filters scroll away.
    - Re-tapping the History tab doesn't scroll to the top: no screen uses
      `useScrollToTop`, so on iOS too. That part is *no decision*.

### P2: large text and narrow screens (iOS-likely)

14. **You's switch rows break words mid-word at the largest sizes** ("Notifica / tions", "Due- / day / reminde / rs"; Walt at zoom 2).
    - The iOS switch keeps its 63 pt while the label grows. At AX5 on 402
      wide, "Notifications" (17 pt × ~3.1) is wider than the room beside it,
      so this happens on the phone too.
    - Fix: above a `fontScale`, put the switch under the label.
    - *No decision*; device check.
15. **The confidence control near its switch-over** (from the web stand-in).
    - At `fontScale` ≤ 1.15 on 360–380 wide, the inline steppers sit beside
      "100%" and the frequency text.
    - Check on the phone at the largest non-accessibility size that "100%"
      and its words stay clear.
    - *Device check.*
16. **Chart and its pills at large text** (`web-playtester`, Walt, Priya).
    - **Real Dynamic Type text:** the range buttons ("277300" run together,
      "80– / 100 / %"), the region pills and the 70/85/90 marks merging into
      "7085".
    - **Fixed-size SVG text:** the n= labels. On the phone they collide only
      when the chart is narrow; Priya saw "n=277" crowd "n=300" at 320 with
      no zoom.
    - Fix: keep each range on one line and give counts a separator; thin or
      drop n= labels when they'd touch a dot or each other, as tick labels
      already do.
    - *No decision.*
17. **Categories at 320 truncates most real names** (Rosa: 13 of 20; Walt, Dana).
    - Since 2771319 the name gets 57 pt on the iPhone at 320. Built-ins
      mostly fit; anyone's own names mostly don't. Rosa's list became
      "Hot girl w…", "Group chat…", "Situations…".
    - Fix: below about 360 wide, let Rename and the switch wrap to a second
      line under a full-width name (the row already wraps at large text).
    - *No decision* (layout only).
18. **Insights' badge rows place their pill inconsistently at 320** (Rosa, Priya).
    - Rows whose name fits keep the pill on the right; others drop it under
      the text, left-aligned.
    - Fix: decide per list, not per row (all rows wrap when any must).
    - *No decision.*
19. **The card preview is too small to check at large text** (Walt).
    - The preview is the 360-wide card scaled to fit; at 200% its chips and
      dots are about 7 px.
    - Offer a full-size view on tap. *Needs the owner* (new behaviour).

### P2: consistency and polish

20. **Edit has no draft guard** (Dana).
    - Log asks before a draft is dropped (`useLogDraftGuard`); a prediction's
      Edit doesn't, so swiping its sheet away on iOS loses the change
      silently.
    - Resolve keeps its note.
    - Fix: apply the guard to Edit. *No decision.*
21. **Many categories** (Dana, Walt, Rosa).
    - **No decision:** expanded "N more" can't be collapsed (add "Show
      fewer"). History's filter strip lists every category, including those
      with nothing in them (52 chips, ~4,000 px); list only categories with
      predictions, plus the chosen one.
    - **Needs the owner (D39):** added categories can be hidden but never
      deleted, and there is no cap.
22. **The Categories switches have no visible label** (Walt, Kofi).
    - "The switch offers a category when you log." sits under the whole list,
      18 screens down at 200%.
    - Move it above the list. *Needs the owner* (arrangement), trivial.
23. **The two-year due-date maximum is never stated** (Dana).
    - Typing 2099 silently becomes Nov 8, 2028; the minimum has its line.
    - Add "Up to two years ahead" beside "Tomorrow at the earliest". *Needs
      the owner* (copy).
24. **Double-tapping "+" opens Log and the second tap closes it** (Dana, Rosa).
    - On web the sheet's Close lands exactly under "+". On iOS the
      page-sheet animation may absorb the second tap.
    - *Device check.* If it reproduces, ignore Close for 300 ms after open.
25. **A ±5 double tap moves once** (Dana).
    - Both taps compute from the rendered value.
    - Fix: read `latest.current ?? middle`, as `set` does. *No decision.*
26. **Emoji icons sit about 3 px left of the text edge**, where built-in symbols line up (Rosa). *No decision.*
27. **Resolve's note box doesn't grow** past 80 px for 500 characters, and a saved note can only be removed, not edited (Rosa).
    - The box growing is *no decision*. Editing a saved note *needs the
      owner* (D34's window).
28. **Built-in names in lower case** in screen-reader labels ("finance, 85% confident"), "Furthest off: finance." and "Show finance on the card" (Kofi, Rosa).
    - It's `categoryLabel`'s mid-sentence form.
    - At a sentence start, use `categoryTitle`. *No decision.*
29. **Screen-reader order and states** (Kofi, iOS-likely).
    - **No decision:**
      - a prediction's details reads "On Nov 4 you said 85%" before the
        title;
      - the icon picker's emoji have no selected state, and "X icon.
        Change" doesn't name the current icon;
      - Today's section headers read "Next 7 days, 7" with no noun;
      - the "it's early" warning before Answer now is text a swipe reaches,
        but it isn't in the button's hint.
    - **Needs the owner:** the card screen's Share buttons come before the
      choices.
    - *Device check:* where VoiceOver focus lands after a sheet opens or an
      answer is recorded.

### P3: needs the owner, copy and policy

30. **"Boldest call that landed: 95%"** (Priya): a 95% call that happens is the safest, not the boldest.
31. **The hidden category is on by default on the card** (Rosa).
32. **The paid themes can't be previewed** before the paywall (Rosa).
33. **"Usage stats" reads as the person's stats**; it's the analytics switch (Priya).
34. **The sign-in nag returns indefinitely** after "Not now" (Priya, D31).
35. **The week recap reads as homework** ("To reach Sharp in …: 19 more resolved and a score above 85 at its low end") and has no Post/Story shape (Rosa).
36. **Decided, recorded for completeness:**
    - the card shows no person's emoji (D40);
    - the card prints "2 categories not shown" (D42);
    - Rosa wanted both changed.
