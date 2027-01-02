# The owner's notes: the living list

Compacted 2026-12-23; the full text is in git at 7bb80c9.

**One list for every note the owner sends** (UI, wording, bugs, store), kept current with every review and
release. Read it before planning any release.

**How it's kept**
- Every note gets the next number and keeps it forever: other docs and code cite them ("his note #54"). A
  re-sent note gets no new number; the change log says it was re-checked.
- An open note keeps a row with what's left. A shipped or closed note is one line under *Shipped*; a dropped one
  is one line under *Won't do* with his reason.
- **Status:** *Open* · *Planned x.y.z* · *In x.y.z* (built, not shipped) · *Shipped x.y.z* · *Verified* (seen
  on his iPhone) · *Owner* (his action, no code) · *Won't do*.
- The main session updates it with every release, review and new note, with a line in the change log (the last four
  weeks are kept). Phone checks: `docs/HUMAN_VERIFICATION.md`; *Verified* only when he reports it.

**Now (2026-12-23):** 1.2.0 (build 24) is live. 1.3.0 (30) is uploaded; #76's follow-up (D96–D99) needs a build 31.
The campaign is paused at his word (#66).

---

## Open and planned

| # | Note | Status | What's left |
|---|---|---|---|
| 43 | Largest text sizes clip, words break mid-word | In 1.2.0 | Never reported on by name from the phone. Left: Log's Save footer is tall at the largest size. |
| 11b | Subtitle and promotional text to the new slogan | Owner | The live listing still differed on 12-10 (subtitle "Know…"). With the next submission: the subtitle "Learn when to trust your gut", the medal promo line (`APP_STORE_LISTING.md`). |
| 63 | No installs or impressions; a campaign once the UI is revamped, the You page first | Paused at his word, 12-09 (#66) | 1.2.0 is live with the new screenshots; #7's prices are met. Plan: `GROWTH_AND_MONETIZATION.md` §0 and §7; nothing is posted. |
| 66 | "Pause the campaign links for now, I don’t really want to create a new campaigning social media nor posting on current ones" (12-09) | Owner; paused | No links made, nothing posted. `launch-<place>` was proposed for his own links (`ct` must not start with `share-`, which the in-app share link uses). Store-page tools and the in-app share loop stay. |
| 67 | An app preview video for the store page (12-09) | Made, waiting on his viewing | `screenshots/store/preview/fairly-sure-preview-v3.mp4` and `-v4.mp4` (v4's end line: "Plus is an optional subscription."; his to approve). Simulator footage, 28.27 s, silent. Nobody has watched it play. He uploads it with the next version and sets the poster frame (`APP_STORE_LISTING.md` §5). |
| 68 | A scripted recording for App Review, with seamless motion, grounded in what well-performing apps do (12-12) | Made, waiting on his viewing | Attach `screenshots/store/preview/fairly-sure-review-1.3.0-v2.mp4` (37.8 s, without the "What changed" sheet) under App Review Information. It shows the digest but not a tap on it. Script: `research/review-recording-script-2026-12.md`. |
| 69 | The "What changed" sheet: "it just looks like a flood of text" (12-12, build 27) | In 1.3.0 (7121294) | "pass for now" on the development build, 12-12: a lead line, three points, two short lines. |
| 70 | "I also don’t think the streak should be a setting under notifications." (12-12) | In 1.3.0, on Appearance under "Today" | Its place is still his call. Recommended: stay there until there are two or three such switches, then a category of its own. |
| 71 | You page: values against the right arrow (12-12) | In 1.3.0; verified on build 29 (12-18) | The first fix took the labels off every row with a value on native (build 28); fixed in 5849c74. |
| 75 | "The Insights tab has WAY too much text. At least separate into categories or collapsible options, you decide based on best judgement please." (12-13) | In 1.3.0 (89672e3, D94); the folds verified on build 29 | Joins #2–#4 and the plain, warm, less-text rule. |
| 76 | Insights: the graph directly under the numbers, "as little word clutter as possible"; where the explanations live; "I am unsure if coach should be higher overall" (12-18) | In 1.3.0: D95 (c6fa21c, build 30); its chart as rows, D96–D99, for build 31, web only | His to decide still: Share's distance down the page, "too sure" against "Overconfident", the Plus card's length. The Coach stays below the categories. His look at the palette result and the counts list. |
| 49 | Coach more personalized, not a list of categories | Order and voice shipped 1.1.3 (verified build 21); the luck gate in 1.3.0 (D93); the rest after the 1.4.0 redesign | D81 (b): the per-range counts and the app's "furthest off" (the privacy policy §3 first). `research/coach-next-2026-11.md`. |
| 50 | Coach insights as cleaner cards (Airbnb as a reference) | Planned, 1.4.0; proposal for his call | D82: a small drawn picture of said against happened in the lean colours, a headline in counts, "Next time" as its own row, no new hue. He reviews a mock first. |
| 52 | A short survey at the start; Coach guides by that focus | Open, 1.4.0; proposal for his call | D83: no start survey; one optional "Focus" on the Plus page when Coach is first turned on, sent as a built-in category id. |
| 53 | Warm-up: are ten questions needed; is it worth it as the introduction | Count: Open | Decide from started and finished counts once real installs arrive (`/live-review`). Carry-over: *Won't do* (below). |
| 5 | Insights: less, or move under You? | Open, 1.4.0 | A tab decision (D3). |
| 21 | Categories replace Insights for now? | Open, with #5 | |
| 17 | A due date of today | *Won't do* for now (below); re-raised 12-02 | A `/design` pass on D41 is his to call. |
| 72 | "I’m confused what the purpose of the lock is in the first place." Do other apps have one? (12-12) | Answered; open | Optional, off by default (D64). Whether it stays, now that iOS can lock any app from the Home Screen, is his call. |
| 73 | "In the future we want streaks to be a core part of the app logic, not a supplementary display setting." (12-12) | Open; 1.4.0 or later | Today the streak is derived on read, can be hidden (D59) and gates nothing. A `/design` question: what it would drive, and what happens to the hide switch. |
| 74 | Badges: "clearer colors for each of the badges, or maybe redefine and reiterate on the design so that they can be more expressive. They don’t need to match the exact app icon." (12-13) | Open; a `/design` question, 1.4.0 | Today: grey for Getting started, Bronze and Silver, gold for Gold, ink for Platinum (DESIGN_SYSTEM §7.4); the brand has no hue (D33), so medal colours need a line in DESIGN_SYSTEM §2 first. |

## Shipped

**1.1.1** (seen on a simulator, not on his phone; #7a seen live, #33 not reachable there): #1 due dates in words
(D78) · #6 medal badge names (D80) · #7a "Try again" when plans don't load · #11 slogan on the cards, "Learn when to
trust your gut" (D80) · #12 "Got a friend's card?" removed (D79) · #18 a custom date opens the calendar at once (D78)
· #19 "Add" for a new category · #20 a new category's emoji fixed (D78) · #22 "Pick a date" opens at once · #23
reminders show no words (D79; partly reversed by #64) · #24 Practice kept as Trivia, its reminder gone (D79) · #28
"+" on Today only (D79) · #30 "Hide the words" removed (D79) · #33 "due today by 11:59 PM" (D80).

**1.1.2** (build 20): #7 Plus prices for a new user (three prices seen live by him, 12-05) · #36 Coach figures
rounded · #37 a weekday card no longer headed by a category · #39 Warm-up slider fits at iPhone 17 size · #40 no
reminder promised before iOS allows · #41 "Answer it now" note by its button · #42 Sign in's gap closed · #46 Sign in
in one sentence · #47 Usage stats as a titled row under sign-in · #48 the keyboard keeps the field in view · #51 an
intro page before the Warm-up. #39, #46–#48, #51 verified on his iPhone, build 20.

**1.1.3** (build 22; verified on his iPhone, builds 21–22, except #38, #44): #38 a number to try in Coach's advice,
replaced by #60 · #44 Coach drops tier, rank, medalist, trophy and "level up" words · #54, first part: the switch
asks iOS, "Open Settings" after a no · #55 "Answer it now" opens Resolve directly · #57 the Post card is crisp ·
#58 the share key on two set lines · #60 Coach's suggestion holds no number · #62 recap cards follow dark mode.

**1.2.0** (build 24, live by 12-09; his phone checks passed 12-07): #2 Insights for a new user, #3 axis titles, #4 dots
that read at a glance (D85) · the You page (`YOU_REDESIGN.md`): #8 and #16 less text, #9 and #10 one Share button above
the Plus ad, on You and Insights, #13 account at the bottom, #14 profile summary, #15 System / Light / Dark (D84),
#25 a Plus page, #26 and #27 Usage stats under Advanced, #29 Categories as a row, #31 Privacy, #32 grouped like
WhatsApp, #34 a Notifications page · #45 the six App Store screenshots retaken (1.3.0 changes Insights': retake it) ·
#54 one notifications switch, iOS's setting included · #59 Categories more iOS-like: Edit, a page each, swipe · #61
the card's read in one sentence (D86) · #64 the prediction's words in reminders, by choice (D87).

**Closed without a change:** #35 Annual's free month: shows for a new account; verified on his iPhone, build 19 · #65
Annual's free month not shown to an Apple ID that has subscribed before: kept as D62 has it (his word, 12-07; a change
was built and withdrawn) · #56 Plus stays after sign-out and reinstall on TestFlight: expected (the Apple account owns
the purchase). To see the free month again (#35, #56): delete the customer in RevenueCat and sign out of Media &
Purchases.

## Won't do

- #17 A due date of today: an answer on the day it's logged isn't scored (D41), so it couldn't count (his call, 11-25).
- #53 Carry the Warm-up's number to the next question: each number must be the person's own (D13, D77); a
  carried one anchors the next and lets ten taps of Next make a verdict about a preset.

## Release plan

Out: 1.1.1, 1.1.2 (20), 1.1.3 (22), 1.2.0 (24). 1.2.1 (26) was never submitted; folded into 1.3.0 at his word, 12-12.

1. **1.3.0:** leans read range by range, the So far line, the digest that announces the week and the Your week row,
   What leaves this phone, Rate Fairly Sure, Insights' folds and rows. The Coach ships as it is (his call, 12-12).
2. **The campaign** (#63): paused at his word, 12-09 (#66).
3. **1.4.0:** first the Coach's redesign (the app writes the words, the model only chooses), then the rest of the
   Coach work (#49, #50, #52), then the tab question (#5, #21); streaks as part of the app's logic (#73); badge
   colours (#74).

## Change log

- **2026-12-23:** his answers: B into 1.3.0 ("poor UI choices as blocking"), the joining line off, a palette test,
  the chevron cue liked. Built: D96–D99 after a second mock A/B round. D98 and D99 confirmed by him 12-24. Waiting on him: a build 31,
  the medal meaning line. This file compacted at his request; 1.2.0's notes moved to *Shipped*.
- **2026-12-22:** he asked for three chart options with A/B tests, colour on the range counts and counts list, badge
  alternatives, category colours, fold motion (`research/chart-ab-2026-12.md`).
- **2026-12-18:** build 29's seven phone checks pass. New #76, built as D95; he asked that UI design work always get a
  mock A/B test ("run AB tests always for UI").
- **2026-12-13:** his report on build 28: #71 reopened; new #74, #75. The empty app was a deleted and reinstalled one.
- **2026-12-12:** new #68–#73. His answers on 1.3.0's review: the Coach ships as it is, its redesign first in 1.4.0,
  ahead of #49, #50 and #52. Decided by the main session, for his eye: the Coach never ranks categories, names one
  category per card, never compares a category with the overall rating, and gives only plain figures for a category
  with no single lean. For his call: a What's New line for the range-by-range leans; a second demo account with seven
  answers; the `Claude-Session:` trailer on commits.
- **2026-12-10:** his decisions on 1.3.0: Coarse Location yes (RevenueCat's IP country), D88, D89, D90, the So far line
  and the digest's words (D91, D92), the paywall's Trends wording, the policy notice built as a test, the server
  holding back "well calibrated" Coach cards from older builds. 1.3.0 aims at the New Year window. The record audit
  ruled out the bare hit count he had first approved.
- **2026-12-09:** 1.2.0 (build 24) is live. New #66, #67.
- **2026-12-07:** build 24's phone checks passed ("the fixes all pass"). New #65.
- **2026-12-06:** 1.1.3 passed review without the new screenshots; new #64; #49, #50, #52 wait for after 1.2.0.
- **2026-12-04 and 12-05:** 1.1.2 live; new #63; #7 done; the You page built.
