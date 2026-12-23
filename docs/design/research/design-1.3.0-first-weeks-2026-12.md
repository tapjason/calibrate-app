# Design pass: 1.3.0 items B1 ("So far" on Today) and B2 (the weekly recap is announced)

Compacted 2026-12-23; the full text is in git at 7bb80c9.

Written 2026-12-10, built in 1.3.0 (D91, D92). Where `design-1.3.0-audit-rulings-2026-12.md` differs, it wins (B1: "You expected about N" from 5, no bare hit count; B2: the strict, fixed week). Section numbers are the original's.

## 2. B1. Something of yours on Today before the score exists

```
Question: Between the first answer and 20 scored answers Today shows a countdown; what the person has so far
is folded away on Insights. Should Today say it, and where: in the provisional block, or in a new row?
```
Problem and evidence named: yes. `feature-levels-2026-12.md` row 2 (7 of 11 fresh playtest installs would not
miss the app, 10 of 11 with a record would; AI-run playtests, not real users), D57 ("every tester's first
worthwhile moment was a plain count"), D62 c (nothing for weeks), D63 b (the pace line right after a first
answer was a round's low).

| Option | What changes | Record (R ids: holds / risk) | Persona served / risked | iOS fit | Cost | Downside | Your call? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Keep it as it is | Nothing | All hold | Serves none of the new ones; risks Maya, Destiny, Jun in week one | n/a | 0 | The gap every pass ranked first stays | No |
| **A. The provisional block says it (recommended)** | The block's own line above the bar, empty since D30 once the first answer lands, carries "So far: 4 scored, 3 happened." from 1 to 9 and the decided First look from 10 to 19; it is a row with a chevron that opens Insights with the fold open. The caption under the bar names one step ("A first look comes at 10.") in place of the next-due sentence, 1 to 9 only | R2 holds (counts; the bar is the progress). R4 / D58 hold (no range, no lean word). R5 holds if the counts come from `overallCounts` (scored only). R8 / D23: one template for every outcome, no confidence shown under 10; **risk**: "N scored, M happened" is a hit count, which the recap avoids leading with alone (`wrappedCopy.ts`, `expectedLine`'s comment): record-auditor to rule. R11: differs from History's "answered" by same-day answers, through the word "scored", as D53 already does | Serves Maya (a result she can read), Destiny (counts, no %), Jun (something there when he is back), Grace. Risks Noor (reads a count as a grade), Kai (wants it to move tonight; same-day is excluded), Walt (one more line at the largest text) | Good: the hero is already a button once rated; a chevron row is a standard disclosure; Dynamic Type needs the split described below; no glass, no new symbol beyond `chevron.right`. VoiceOver order and the largest text need the phone | S to M. **Estimate**: 5 source files, 120 to 180 lines, 200 to 250 lines of tests; no migration, no native change | Static on a quiet day: the line changes only when the person answers. One more line on a small phone (**estimate** 30 pt at default text) | Yes: the words, and the next-due sentence leaving Today at 1 to 9 |
| B. A separate "So far" row among the daily rows | The hero stays as it is; a third row (with streak and trivia) shows one count of the person's own, changing by local day: overall, then the busiest range ("At 60–80%, 3 of your 4 calls happened."), then the busiest category; a tap opens the same fold | R2 holds. **R4 / D58 at risk in spirit**: a range's counts at n = 3 with no caveat read as a lean without the word; D18 / D20 at risk (a verdict from a handful). Needs "Too early to read." on every range or category fact, which doubles the words | Serves Maya and Rosa a little more (it changes daily). Risks Noor and Tomás (a range at 3 answers), Dana at 320 (a third stacked row), Walt | A third row in the daily stack is where D48 found Today fills a small screen; with nothing ready it sits under the open lists, below the fold | M. **Estimate**: 250 to 350 lines plus a rotation rule to test | A second "progress" element beside the bar (the plan's own worry); two places say how many are scored; more words, against D76 | Yes |

### Why the block and not a new row

1. The slot exists. Before the first answer the block's lead sits above the bar in `headline` ("Your first
   answer lands tomorrow evening…"). After the first answer that slot is empty and the block gets quieter at
   exactly the moment the person has something. D30's rule, "the nearest thing first", extends naturally:
   before the first answer, when it lands; after it, what has landed.
2. One progress element. A row that counts scored answers beside a 20-segment bar that counts scored answers
   is the second progress bar the plan warned about, and DESIGN_SYSTEM §0.2 allows one hero.
3. DESIGN_SYSTEM §7.9: a main surface gains a sentence only by losing one. In the block the trade is local
   (the step sentence for the next-due sentence, which the first card under it already says). A new row only
   adds.
4. D48: with nothing ready the daily rows sit under the open lists; a new row there is below the fold on the
   days it is meant for.

### Option A, state by state (exact words)

Counts are `overallCounts` (scored Yes / No only). `n` = scored, `h` = happened.

| State | Own line (above the bar, tappable from 1) | Under the bar | Notes |
|---|---|---|---|
| 0, something open | "Your first answer lands tomorrow evening. 20 scored answers unlock your score." (unchanged, not tappable) | nothing (unchanged) | D30, D76 as decided |
| 0, nothing scored (only same-day or Can't tell answered, or nothing open) | none | "20 more scored answers unlock your score." + next due (unchanged) | No "0 scored" line: never a zero as news. Optional one-word fix while there: drop "more" when n = 0 |
| 1 | "So far: 1 scored. It happened." / "So far: 1 scored. It didn’t happen." | "19 more scored answers unlock your score. A first look comes at 10." | Same shape for Yes and No (R8); D53's own words |
| 2 to 9 | "So far: 4 scored, 3 happened." (numerals always: "3 scored, 0 happened.", "3 scored, 3 happened.") | "16 more scored answers unlock your score. A first look comes at 10." | One template, no branch on the outcome; History's form ("145 answered, 93 happened") with "scored" |
| 10 to 19 | "First look: you said about 75%, and 6 of your 12 scored predictions happened. Too early to rate." (D62 c, words unchanged; moved from under the caption into the own-line slot) | "8 more scored answers unlock your score. The next one comes due in 3 days." then the pace line when within three weeks (both unchanged) | Height at 10 to 19 is what it is today; only the order changes |
| The unlocking answer | Resolve's milestone card, unchanged. Today then shows the rated hero; the So far line is gone, its place taken by the rating and the one-line read | | Nothing new to write |

Steps at 5, 10 and 15: name **only 10**. It is the only step where something appears on Today. At 5 Log's
track record starts and says so itself ("Early days."); at 15 nothing changes, and a named step with nothing
behind it is a reward schedule, which Liu, Torous et al. found did not reduce dropout (read through a
secondary write-up). If the date is at risk, cut the step sentence first: the caption then stays exactly as
it is today.

No "%" and no "you said" under 10: D62 c set 10 as the floor for putting what was said beside what happened
on Today, and this design does not reopen it. If the record-auditor judges that "N scored, M happened" alone
reads as a hit rate, the alternative from 5 is the recap's form with Log's own caveat: "So far: 6 scored, 4
happened. You expected about 5. Early days." I do not recommend it for 1 to 4 (a comparison from a handful,
D18).

### The tap (Option A)

- The own line is a row with a trailing `chevron.right` from the first scored answer (the same condition as
  the fold's `canPeek`). It goes to the Insights tab with "See what’s here so far" already open: the chart with
  its first grey dots and each category's plain counts. No new sheet, no new screen.
- Mechanics for the builder: `router.navigate('/insights?early=1')`; Insights reads the param once, sets
  `showEarly`, and clears it with `navigation.setParams({ early: undefined })`, the way History handles
  `range` (`app/(tabs)/history.tsx`). D85 holds: the fold still closes when another tab is chosen and still
  opens closed from the tab bar. This does not reopen D85; it is the same deliberate tap, made one screen
  earlier.
- It sits with the rest unchanged: the pace line stays last and only within three weeks (D63 b); the streak
  and trivia rows are untouched; the first look keeps its words.

### Week-one share card

Recommend no change in 1.3.0. The Warm-up card leads Share until the unlock (D63 a) and the weekly recap card
already carries the person's own week-one counts ("4 predictions scored. 3 happened. You expected about 3."),
free and shareable; B2 is what brings people to it. A third week-one surface is D6 / A11's scope call, and C2
(a counted link on the shares that exist) is worth more first.

### Rules check (B1, Option A)

- §5: R2, R4, R5, R9 hold as in the table; R8 / D23 hold with the hit-count question for the record-auditor;
  R3, R6, R7, R10, R12 untouched. R11: Today's `n` equals the bar's filled segments, Insights' progress and
  the first look's count, all from the same store value.
- §6: nothing paywalled, nothing routes to the paywall. §7: counts before verdicts, no exclamation, no " · ".
  §8: no id, key or migration. DESIGN_SYSTEM §0: one hero (the bar), ink only.
- D18 / D20: the line reads the answers, never the person; no score. D27: no tier named. D41: "scored".

### Recommendation (B1)

Build Option A: the block already has the slot, the counts already exist and are already scored-only, and it
is the only version that adds no second progress element and can lose a sentence where it gains one. It gives
a new person a line of their own from the first answer and a way into the rest in one tap; it does not, by
itself, make a quiet day new. What would change this: the record-auditor ruling that a bare hit count on the
hero rewards correctness (then the "You expected about N. Early days." form from 5, or "4 scored" alone);
real day-7 data showing the quiet day still loses people (then Option B's changing line, with its caveats);
or the owner wanting the next-due sentence kept (then no named step, which is also the plan's first cut).

## 3. B2. The weekly recap is announced

```
Question: The weekly recap lives only in the Share sheet and covers a rolling seven days, so nothing ever says
it is ready. Should the digest that already goes out say so, and what does "your week" then mean?
```
Problem and evidence named: yes. The principles name "the weekly reveal" as the retention hook; the feature
map's rows 13b and 9 found that nothing announces it. Evidence that it moves retention is indirect only
(reminders go with less dropout, Liu, Torous et al., read through a secondary write-up; Duolingo's reminder
tests, primary, in `retention-2026-10.md` §2.4). The app has no baseline of its own.

| Option | What changes | Record (R ids: holds / risk) | Persona served / risked | iOS fit | Cost | Downside | Your call? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Keep it as it is | Nothing | All hold | Risks Jun and Maya (no reason to come back that is theirs) | n/a | 0 | The named retention hook stays unannounced | No |
| **A. The digest says it, and its tap opens the recap (recommended)** | One sentence of counts in the digest when the week has a scored answer; the tap opens Share on "This week"; a "Your week" row on Today through the day after the digest; the recap's week starts where the announced week started. The digest becomes dated one-shot requests, so a stale sentence can never fire twice | R2 holds (counts only, in the notification, the row and the card before unlock). R4 holds (no lean anywhere new). R5 holds if the tally is `scoredOnly` by `resolved_at`. R11: **the risk this option exists to close**: notification, row and card must count the same window. R9 untouched | Serves Jun (a way back), Maya, Rosa (lands on something she can post), Grace. Risks Elena (outcome counts on a lock screen: see the lock rule below), Noor ("4 scored, 0 happened" on a lock screen), Kofi (a new row to be announced) | Good: no new notification, the same passive level ("information people can view at their leisure"); the body states facts, no instruction; the tap "displays related content" (HIG). Delivery, the lock screen and the cold-start route need the phone | M to L. **Estimate**: 350 to 450 lines of source across three layers, 400 to 500 lines of tests; no native change, no migration | The scheduler is the most delicate file in the app (its own comments record several races); digests stop K weeks after the last open instead of never | Yes: K, the row's lifetime, the lock wording, the strings |
| B. In the app only | The "Your week" row on Today and the anchored window, as in A; the notification is not touched | Same as A without the lock-screen question | Serves people who open the app anyway; does nothing for Jun | Trivial | S. **Estimate**: 150 lines, 150 of tests; core-domain and mobile-ui only | It announces the recap only to people already looking at Today, which is not the gap | The fallback if the date is at risk |

### The window: what "your week" means

Definitions (pure, in `src/engine/wrapped.ts`, taking `now` and the digest's day, hour and minute):

- `digestMoment(now)`: the latest local (digest weekday, digest time) at or before `now`. It exists whether or
  not the digest or notifications are on; the default is Sunday 6 PM, and a stored choice wins.
- **The announced week** for a digest at D: from the digest moment before D up to D. Counted from the wall
  clock, not 7 × 24 h, so consecutive announced weeks tile exactly across a clock change and no answer is
  announced twice or never.
- **In the app**: from D until the end of the next local day (the announcement period), the recap's week
  starts where the announced week started and ends at now. Outside that period it is the rolling seven days,
  exactly as today. `wrappedBadgeChanges` takes its start from the same helper.

Why anchor the start: with the defaults the digest fires at 6 PM and reminders at 7 PM, so many answers are
given on the digest evening. A week later those answers are inside the announced week but an hour or two
outside a rolling window opened after 7 PM. Without the anchor the notification would say "5 scored" and the
card "3 scored" on the most common schedule there is (R11).

Why the end stays at now, and the variant: an answer given after the digest joins the card at once, as the
engine's own comment asks ("it would be baffling to leave it out"). The card can then show more than the
notification said, never fewer, and always by answers the person has just given. The stricter variant ends the
window at D for the period: card and notification then match to the unit, at the price of leaving out an
answer just given. I recommend "ends at now"; the record-auditor may prefer the strict one, and it is the same
code with one argument.

Cases:
- **Changed the digest day or time**: the week follows it. The first announced week after a change is still a
  full seven days ending at the new moment, so it overlaps the last one once. The row shows only if the new
  moment's period includes now.
- **Digest off, notifications off, or iOS said no**: nothing is sent; the window and the Today row work the
  same, from the stored day and time. This is who the row is for.
- **Nothing scored in the announced week**: no sentence, no row, no route; the digest is exactly today's.

### The row on Today

- **Where**: the first of the daily rows, above the streak row (so D22 and D48 hold: ready ones still come
  first). The trivia row's shape: icon, title, detail, chevron.
- **Words**: title "Your week" · detail "5 scored, 3 happened." (one scored: "1 prediction scored.") · spoken
  "Your week. 5 scored, 3 happened." with the hint "Opens this week’s recap". No dismiss button.
- **When**: from the digest moment, while the announced week has at least one scored answer; it goes away at
  the end of the next local day. With the defaults: Sunday 6 PM to Monday midnight. The plan says "for that
  day"; I recommend through the next day because the digest is passive (iOS adds it to the list "without
  lighting up the screen or playing a sound"), so many people will meet it on Monday. No stored "seen" state:
  the row is titled "Your week", not "is ready", so it stays true after a look, and no settings key is added.
- Its count is the card's count (same helper, same window), so the row and the card never disagree.

```
( hero )
Ready to answer                            1
  …
Your week                                  ›
5 scored, 3 happened.
( streak row )
( Today's trivia )
```

### The sentence in the digest (exact words)

`n` = scored Yes / No answers in the announced week on this phone; `h` = of those, happened. Same-day answers
and Can't tell are not in `n` (R5).

| Case | Title | Body |
|---|---|---|
| n ≥ 2 | Your week | "This week: 5 scored, 3 happened. 3 predictions are open." |
| n = 1 | Your week | "This week: 1 prediction scored. 3 predictions are open." |
| n ≥ 1, nothing open | Your week | "This week: 5 scored, 3 happened. No open predictions." (the question is dropped: "this week" twice, and too long) |
| n = 0, including a week of only same-day or Can't tell answers | Your week ahead (unchanged) | today's body, unchanged. Never "0 scored", never "2 answered, none scored" |
| Before the rating unlocks | as above | as above: counts are legal at any n (R2) |
| After it unlocks | as above | as above. Never the rating, a lean, a badge or a category in the digest: "Silver in health" on a lock screen names a subject, and an added category's name is the person's own words |
| App lock on, n ≥ 1 | Your week | "Your week is ready. 3 predictions are open." (no outcome counts) |
| "Show the prediction in reminders" on or off | no effect | the digest never carries a prediction's words either way (D79, D87) |

- **Does a count leak anything with the lock on?** No words, no category, no subject. It does say how many of
  the person's calls came true this week, which is a result of the record, not just its size; a reminder under
  the lock already shows a date and a confidence, and the digest already shows the open count. On a locked
  Face ID phone iOS usually hides previews until it sees the owner ("Weekly check-in" shows instead), so the
  practical exposure is small (not checked on the phone). I still recommend the lock-on body above, in the
  spirit of D64 (i) and D87's "never while the lock is on": one branch, and it spares a privacy finding at
  review. The policy-auditor may relax it.
- **Length limit**: 80 UTF-16 units, the reminders' `MAX_BODY`. The longest body above with four-digit counts
  is under 70 (**estimate**; make it a test over a grid of counts). No free text enters, so nothing is trimmed.
- **HIG**: facts, no instruction ("avoid sending a notification that tells people to perform specific
  tasks"), a title-style title without end punctuation, nothing "sensitive, personal, or confidential" in words.
- **The switch's line** in You → Notifications changes with it: "How many are open, never their words, once
  a week." becomes, for example, "How your week went and how many are open, never their words."

### Being right when it fires

The only way to add or change an answer is to run the app (an older reminder's Happened / Didn't opens the app
too). So a body computed the last time the app ran is correct at the next digest moment for this phone. It is
correct for that one firing only: a week later the same sentence would be false. Hence:

- **No repeating trigger.** Replace the one `WEEKLY` request with K dated one-shots: the next digest moment
  carries the sentence (when n ≥ 1) and the open count; the following K − 1 carry today's plain body and
  title. Keep `calibrate-weekly-digest` as the identifier of the next one, so the first run of 1.3.0 replaces
  the old repeating request in place and no id in profile §8 changes; add `calibrate-weekly-digest-2` … `-K`.
  `data: { kind: 'digest', recap: true, weekEnd: <ISO> }` on the first when it has a sentence.
- **K is the owner's call.** Today the digest repeats for ever; with one-shots it stops K weeks after the app
  was last opened. I recommend K = 4: a person who has not opened the app in a month stops getting "3
  predictions are open", which fits HIG's warning that people "may turn off all notifications from your app".
  Each one takes one of the 64 pending requests iOS allows an app (an Apple engineer on the developer forums,
  through a search summary; not on the documentation page I could read), next to one per open prediction.
- **When to plan again** (one function, `planDigest`, that computes the K requests and applies them only if
  they differ from the last applied): at activation after launch; when the app comes back to the front (a
  digest may have fired, so "next" moved); on any change of the answered list (an answer, a correction inside
  its 24 hours, a deletion, a pull from another phone) or of the open count; on the digest day or time, either
  switch, permission granted, and the app lock (new). Serialise the calls and debounce about a second: "Answer
  all 5" would otherwise start five plans of K requests, and the scheduler has already had requests finish out
  of order.
- **Cost**: at most K schedule calls per plan, a few milliseconds each (**estimate**), nothing when the plan
  is unchanged. No background task, no new package.
- **Limits, said plainly**: another phone's answers are unknown until a pull, so a two-phone person can see a
  lower count on one phone's notification; and if a dated one-shot is an absolute instant, a time-zone change
  moves the fire time until the app next runs (an API question below).

### Where the tap lands, and what shows first

- With a sentence (`data.recap`): `/share?tab=week`, which the Share sheet already accepts. First thing seen:
  the week card as it is, "Your week in predictions", "5 predictions scored. 3 happened. You expected about 3."
  The notification gave two of the three numbers; the card adds what the person's own numbers expected. That
  comparison is the reveal, and the Share button is under it.
- Without one: the app opens as now. An older build's delivered digest has no `recap` and behaves as now.
- With the app lock on, the route opens behind the lock, as a reminder's does.
- De-duplication: `routedResponseIdentifiers` is keyed on the request identifier and lives as long as the
  process. The digest's identifier repeats every week, so key digests on identifier plus `weekEnd`.

### Does the recap need to change to be worth announcing in week one?

No. Before the unlock the week card already has the count against expectation, one receipt by range, the
progress note ("4 of 20 scored answers toward your first calibration score."), the next badge's progress and
the streak, and it is only ever reached from the notification with n ≥ 1. The least change is the window's
start, above. (Its "calibration score" wording is C1's.)

### Rules check (B2, Option A)

- §5: R2, R4, R5, R9, R11 as in the table. R6, R7: a correction or a deletion re-plans the digest, so the
  sentence follows the record. R8: the sentence has the same shape for any outcome; "0 happened" is a numeral,
  not a judgement, but it is on a lock screen (Noor): the owner may prefer "5 scored" alone, at the price of
  the hook. R1, R3, R10, R12 untouched.
- §6: nothing paywalled; the tap lands on a free, shareable surface. §7: no streak in a notification (kept),
  no guilt, cooperative-only untouched. §8: the first identifier is kept, two to K are new, the category and
  its placeholder are unchanged, no settings key, no migration, no analytics event. DESIGN_SYSTEM §0: the row
  is ink on `surface`, no hue.
- D38 (day and time), D31 (the digest switch governs it), D64, D79, D87 hold as stated. DESIGN_SYSTEM §7.15's
  table and `DIGEST_LINE` need the new rows.

### Recommendation (B2)

Build Option A. The sentence is the cheapest way to tell someone who is not looking at the app that the recap
exists, the route and the sheet's tab are already there, and anchoring the week's start is what makes the
three places agree. The price is the scheduler: the digest must stop being a repeating request, which is real
work in the app's most delicate file and brings one behaviour change (digests end K weeks after the last
open). If that cannot be finished and checked on the phone by about 22 December, ship Option B (the row and
the window) in 1.3.0 and the sentence in the next build: B is a strict subset of A, so nothing is thrown away.
What would change the recommendation: the platform-api-checker finding that a dated one-shot cannot be relied
on, or the owner wanting the digest to repeat for ever (then no sentence can go in the notification without
going stale, and B is the answer).

## 4. Sources

- https://developer.apple.com/design/human-interface-guidelines/notifications (read through the page's JSON
  feed, 2026-12-10) — "Avoid including sensitive, personal, or confidential information in a notification";
  "Provide concise, informative notifications"; "Avoid sending a notification that tells people to perform
  specific tasks"; title-style titles; a tap should "display related content"; people "may turn off all
  notifications from your app" (said there of repeats for the same thing). Primary.
- https://developer.apple.com/design/human-interface-guidelines/managing-notifications — passive:
  "Information people can view at their leisure"; "Build trust by accurately representing the urgency of each
  notification." Primary.
- https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel/passive — "The
  system adds the notification to the notification list without lighting up the screen or playing a sound."
  Primary.
- https://developer.apple.com/design/human-interface-guidelines/typography — Body and Headline 17 pt at
  Large, 53 pt at AX5; Subhead 49, Title 3 55; hierarchy and truncation guidance. Primary.
- https://developer.apple.com/design/human-interface-guidelines/tab-bars — navigation, not actions; state
  kept per section; nothing on switching tabs from content. Primary.
- https://developer.apple.com/forums/thread/811171 — the 64 pending-request limit, from a search summary of
  an Apple engineer's answer; the page itself returned an error to me. Unverified wording.
- https://docs.expo.dev/versions/latest/sdk/notifications/ — trigger types (`DATE`, `CALENDAR` on iOS only,
  `WEEKLY`), `interruptionLevel` values. Primary, but the "latest" page, not SDK 55's, and silent on how
  `DATE` behaves across time zones.
- https://howwefeel.substack.com/p/the-week-unfolded-ef4 (2024-12-04) — How We Feel's weekly review: "You can
  access the weekly review every Sunday", needs at least three check-ins that week, opened from "the week-in
  review notification and/or … the week-in review card on the Check-in tab". The developer's own post
  (vendor): the same three parts as Option A (a fixed day, a minimum, a notification plus an in-app card).
- https://support.apple.com/en-kg/guide/iphone/iph53eb0d0e3/13.0 — Screen Time's weekly report opens from its
  notification (from a search summary of an iOS 13 guide; not opened by me). Secondary for today's iOS.
- In the repo, not re-read on the web: `docs/design/research/retention-2026-10.md` §2.4 (Yancey and Settles
  2020 on reminders, primary), `docs/design/research/feature-levels-2026-12.md` rows 2, 9, 13b, 13c and its
  Liu, Torous et al. 2025 entry (read there through a secondary write-up), and `UnlockProgress.tsx`'s Nunes
  and Drèze 2006 note.
