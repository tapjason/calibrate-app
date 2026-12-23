# Feature levels against the market, December 2026

Compacted 2026-12-23; the full text is in git at 7bb80c9: each row's market and "Fairly Sure today" cells and the source lists.

What each feature of Fairly Sure, and each feature the market has that it lacks, is worth: **Necessary,
Important, Optional, Later or Disregard**. Asked for by the owner on 2026-12-10 ("analyze each feature, or lack
thereof compared to the market … document levels of needed features, or features to disregard properly").
Research only: nothing here is a design or a decision, and no D number is assigned. 1.2.0 was live and 1.2.1
(build 26) was uploaded when this was written.

## How it was made

- Three passes on 2026-12-10 (the trending mental-health and self-reflection apps' product and design; their
  store pages, prices and rules; an inside audit of this app's journey and seams), then five analysts, one per
  cluster below, each with the same comparison set, the same five levels and the same evidence grades. Their
  sections follow the summary unedited; the summary is the main session's merge.
- Comparison set. Mood, journal and self-care: Daylio, How We Feel, Bearable, Rosebud, Stoic, Reflectly, Finch,
  Apple Journal, Clarity CBT, Headspace, Calm. Habit trackers: those in `competitors-2026-11.md`. Direct: the
  calibration, prediction and decision journals in section E.
- 184 rows: 54 the app already has with nothing owed, 10 Necessary (8 distinct), 18 Important, 34 Optional,
  36 Later, 32 Disregard.

**Read this first.** Every statement about how people use Fairly Sure comes from AI-run playtests
(`aggregate-2026-11-12.md`, `playtest-2026-11-14.md`); the app has no real-user data yet, and no rival in its
own niche has enough users for its features to count as evidence. Store facts are the US listings as read on
2026-12-10. Peer features were read from listings and sites; no rival app was run.

## Levels

- **Necessary**: without it the app breaks a promise it already makes (its principles, its store page, its
  paywall, its privacy policy), a platform or legal rule, or a basic expectation the evidence ties to people
  leaving. Before growth work.
- **Important**: good evidence that it matters to retention, trust or a coherent experience, but nothing breaks
  without it.
- **Optional**: common in the market, weak or no evidence of effect.
- **Later**: worth doing, blocked by something named.
- **Disregard**: conflicts with a project rule or decision, or the evidence says it does not help, or it belongs
  to a different product.
- **Has**: the app has it and nothing is owed.

Evidence grades: **A** measured and independent; **B** the app's own playtests or docs, or most of the set does
it and reviews confirm use; **C** vendor or blog claim; **D** judgement only.

## The market in one paragraph

The mood, journal and self-care apps are adjacent, not the same market: they sell feeling better, this app sells
judging better. The overlap is a person's evening minutes and a buyer used to about $35 a year. Moving nearer
would cost a health-topics age rating, the disclaimer and crisis-line convention D73 rules out, the states'
chatbot laws and an expectation of AI that reads typed words, for a search pool where the best published figure
is 3.3% still opening the app at day 30 (Baumel 2019). The direct niche is larger than the earlier research said
(at least 14 iPhone apps) and nobody in it is visibly growing. So: keep the positioning (Productivity,
self-knowledge, no health claims), borrow how the adjacent category delivers what it has, and copy nothing from
the direct rivals for now.

## Necessary (8)

| # | What is owed | Why it is Necessary | Evidence | Whose move |
|---|---|---|---|---|
| 1 | The App Privacy label matches the app (C12, D35a, E) | Live: Coarse Location and Device ID only; `APP_PRIVACY.md` §1 records eight collected types. Apple requires an accurate label; no build needed | A | Owner, in App Store Connect, before 1.2.1 is reviewed |
| 2 | The privacy manifest and the label say one thing (C13) | Build 26 declares eight types and no Coarse Location; the live label shows Coarse Location; the docs call it open | B | Owner's Coarse Location answer, then the next build |
| 3 | The state health-data laws are answered (C17) | Washington's My Health My Data Act has no size floor and a private right of action; signed-in users sync text filed under "Health"; no D row or counsel list names it | A (the statute); counsel decides scope | Counsel, with the under-13 question |
| 4 | The in-app notice the privacy policy promises (C26a) | Policy §11 promises a notice in the app before a change that matters; none is built. Due before the next change to what leaves the phone | B | Unbuilt; falls due with D81 (b) or `UTC_OFFSET_SYNC` |
| 5 | Something personal to see before the score exists (B2; with A13c and D2) | The pitch promises an identity and delivery takes weeks; 7 of 11 fresh playtest installs would not miss the app, 10 of 11 with a record would | B (A for the day-30 window) | Owner: the order against the queued Coach work |
| 6 | Reads that agree across surfaces (B8) | The chart, recaps and Trends read range by range; Furthest off and the Coach read pooled; they can contradict in the person's sight (R4, R11) | B | Owner: which level decides a lean |
| 7 | Paid Trends show what the paywall names (B12b) | "Trends: month by month", but a month scores only at 20 answers, so a subscriber's free month cannot contain a scored month | D; a policy question | Policy auditor to rule; then words or window |
| 8 | The Coach's drift and weekday cards get a luck gate (B22; D81 a) | They can cite noise at 20 answers, against R12 and "never present a number built on noise" | B (an unreproduced simulation) | Owner: D81 (a) is proposed, not decided |

## Important (14)

| # | What | Why | Evidence | Depends on |
|---|---|---|---|---|
| 1 | The weekly recap is announced (A13b, B9, D3) | The principles name "the weekly reveal" as the retention hook; it lives only inside Share. Reminders go with less dropout (Liu et al.) | B (A indirect) | The recap is a rolling seven days, so "ready" needs defining |
| 2 | One name per idea on every screen (B6) | "Rating", "score", "Calibration 87/100"; "chart" and "curve". DESIGN_SYSTEM §7.9 already rules one word per thing | B | Owner: "rating" as the word; decided card copy is his |
| 3 | An answer to "am I getting better?" (B12) | A playtest's 1,000-day user gave up on the question; progress monitoring helps (Harkin 2016) | B (A for caution) | A give-or-take on the difference first |
| 4 | Something of your own on a day with nothing due (A13c) | Today shows open predictions, the streak and trivia; the adjacent category's loop is daily | B | Counts only under the gates (R2, R4) |
| 5 | Starter ideas after the first prediction (A2) | A blank title is the hard part and ideas stop after the first log | B | — |
| 6 | Repeating entries (A3; E: Later) | "Habit" and "goal" keywords bring these people; 6 to 8 taps a night today | B (playtests only) | A record ruling first: a daily habit at 90% buys badges by repetition |
| 7 | Entry speed, measured (A1) | "Easy" is the most lopsided praise in the review data; "under 15 seconds" has never been timed on a phone | B | The owner's phone |
| 8 | A link on every share, and something to share in week one (D2, D4) | Only the category card's text share carries a counted link, so the share gate (GROWTH §7) counts one form of one surface | B | Before any traffic is read |
| 9 | Ratings, and a way to leave one (D32) | Zero ratings where every link lands; Apple says few ratings discourage downloads. D15's prompt is right but slow | B | No change to D15 without data |
| 10 | Trust said where a store visitor sees it (D34, C14) | No account needed, offline, Coach sees numbers only, free export: below the description's fold. Direct rivals lead with privacy | B | Store copy is the owner's |
| 11 | No-account data loss, and what sync leaves behind (C7, C6) | Delete-and-reinstall loses a guest's record; export has no restore; category names read "Other" on a second phone; the free Supabase plan keeps no automatic backups | B | Mechanism (CloudKit or a restore) is Later |
| 12 | Accessibility claimed as far as it is true (C18; D35b) | Three labels are declared; VoiceOver, Reduce Motion and Differentiate Without Color are built but unclaimed. Apple: required "over time" | A | A VoiceOver pass on the phone |
| 13 | Mac and Apple Vision availability (D N1, C22b) | The live page lists both; nothing has been run on either | B (one fetch) | Owner's look in App Store Connect |
| 14 | The live listing matches the decided copy (store pass) | Subtitle "Know…" against "Learn…" on the screenshots and preview; an unrecorded promotional text; the old description | A (the live page) | Owner, with the next metadata edit |

## Optional (34)

Per-item reminder time · search in History and Spotlight · Control Center and the Action button · share-extension
input · voice entry · a monthly review · a calendar or grid of history · self-set goals · the record of one
repeated prediction · iPad · a native Mac app · in-app feedback (no evidence, but the only real-user channel) ·
a "what's new" note · paid cosmetics · promo and win-back offers · lapse handling · Family Sharing · in-app
events · a featuring nomination · the name and subtitle · the first three screenshots · the preview video · the
iOS 27 header and search assets · a marketing URL · social accounts · launch posts · a larger practice bank ·
a second look after an outcome · saying the differences on the store page (no cap, counted deletions, Brier).

## Later (36), with what blocks each

| Blocked by | Features |
|---|---|
| The owner's SDK upgrade (D5). Expo SDK 58 shipped 2026-10-15, so Expo no longer blocks it | Home and Lock Screen widgets; Siri, App Intents and Shortcuts (`expo-app-intents` is still alpha) |
| Real-user data | Onboarding length and Day 0 (#53); the rating prompt's timing (D15); a daily prompt when nothing is due (he removed the trivia reminder, D79 c); "smart" reminder timing; custom product pages and optimisation tests; replying to reviews; keyword changes (and nothing while 1.2.1 is in review) |
| A year of answers | The year in review's format and timing (the app launched 2026-11-23) |
| Counsel | Age rating and under-13 handling; other storefronts and languages |
| An owner decision | Sending a result to one person, friends and challenges (D44, A9); paid acquisition (GROWTH §0); web checkout; a web page or landing page for a shared card (A8); Android; where AI runs as a setting; feedback on an insight; retaking the Warm-up |
| A prior feature or service | Creating an account by email and password reset (a mail sender); sync with no account (CloudKit); the cold-start baseline (a phone run) |
| A record rule to settle first | Revising confidence before the due date (R7); shared or team forecasts |

## Disregard (32), with the rule or the evidence

| Why | Features |
|---|---|
| The record's rules | Import from another tool (R5, R6: imported answers cannot be verified); logging for a past date; partial or "mixed" outcomes (R1); odds or range input; comparison with other people and leaderboards (D44: reward calibration, not correctness) |
| D73: no typed words to a model | AI chat or free-text replies; AI summaries of a period; AI that writes or resolves questions |
| No health claims | Apple Health and State of Mind; correlations between tracked things |
| The adjacent category's loudest complaints | A paywall inside onboarding; personalisation quizzes; a separately priced AI tier or caps on paid AI |
| D79: reminders carry no actions | Answering from the notification; interactive widgets; Live Activities (events here last days, not minutes) |
| Evidence says no effect, or a different product | Pets and reward economies (gamification did not help in the trials, Liu et al.); referral rewards; student pricing; a community feed; decision frameworks and premortems (`debiasing-2026-10.md`); Slack, browser extension and API; world questions that grade themselves; Apple Watch, Focus filters, calendar integration and photos (cost against no evidence) |

## What this pass corrected in the earlier ones

- Widgets are not blocked by Expo: SDK 58 shipped 2026-10-15. The repo's own review data also shows widgets and
  Watch apps complained about nearly as often as praised, with no measured retention effect, so "no glanceable
  surface" is a weaker gap than first ranked.
- The "AI added to a journal" review backlash could not be confirmed from a primary source, and RevenueCat's
  weak AI-retention figure covers apps sold as AI, so both bear only loosely on the Coach.
- A year-end recap is not urgent: the app is weeks old.
- "Calibrate: Decision Journal" is not new (version 1.0 from July, never updated). The active namesake is
  "Calibrate: My Decision Journal". The closest twin is Reticle. `competitors-2026-11.md`'s "no rival has count
  gates or a luck band" is out of date (Futures Study 2.0, Reckon, Reticle).
- "prediction journal" as a search returns rivals, not betting apps; the bare word "prediction" returns betting.
- Three accessibility labels are already on the live page; OWNER_NOTES #43 ("tests only") and
  HUMAN_VERIFICATION's check 9 (passed) disagree about the largest text sizes.

## The owner's decisions this map waits on

1. Positioning: stay Productivity and self-knowledge (recommended by every pass), or move toward wellness.
2. Which level decides a lean (Necessary 6).
3. "Rating" as the one word for the overall number (Important 2).
4. Coarse Location: yes or no (Necessary 2).
5. The order of Necessary 5 and Important 1, 4 and 8 against the Coach work already queued (D81 to D83).
6. Whether forecasters are a target persona at all: it decides import, revising confidence and how prominent
   Brier is (section E).
7. Whether the store name keeps "Calibration Log" (section E), and nothing changes while 1.2.1 is in review.

## Not verified

Any behaviour of real users; any rival feature in use (listings and sites only); search ranks (one day's order
from Apple's search API, no volumes); download or revenue figures for any direct rival; the privacy manifest
inside a built `.ipa`; whether the two-item privacy label is a publishing delay; the Mac and Vision listing
(one fetch); anything on the iPhone.

---

## A. Capture and the daily loop

The capture loop itself is in good shape: Log, drafts, editing limits, streak forgiveness, daily trivia, offline and the welcome-back path already match or beat the set, and most of their stricter edges are deliberate record rules (D41, D45, D34). What is owed sits in three places. First, habit users: the store keywords bring them, every habit tracker repeats an entry for them, and the app's own playtests show a nightly habit costing 6 to 8 taps with no repeat (aggregate-2026-11-12 B6). Second, an ordinary day with nothing due: trivia is the only reason to open, nothing of the person's own appears, and the weekly recap is never announced. Third, everything outside the app (widgets, Siri, Spotlight) is blocked on one owner decision, the SDK 58 upgrade (D5), and Expo SDK 58 has been out since 2026-10-15, so the block is now the upgrade, not Expo's calendar. Counts below are "stated on the store page read today"; an app may ship more than its page says.

| Feature | Level | Ev. | Why |
|---|---|---|---|
| 1. Speed of an entry | Important | B | "Easy" is the most lopsided praise in 8,057 reviews (elements-2026-10 §1). The bar is the app's own; owed is a measured time, not a redesign. |
| 2. Starter ideas, templates | Important | B | The audit's top gap is the empty middle (day 1 to 20 answers); a blank title is the hard part and ideas stop after the first log. |
| 3. Repeating entries | Important | B | Keywords "habit" and "goal" bring these users (competitors-2026-11 §5, §7.4); B6: 6 to 8 taps a night. See note 1 for the record trap. |
| 4. Logging for a past date | Disregard | B | A backdated prediction is made knowing the outcome; it breaks R5 and R6 (D41, D45). Belongs to diaries, not to a forecast record. |
| 7. Voice entry or dictation | Optional | D | A title is one line; the keyboard's dictation covers it (persona Ben). A spoken title through Siri belongs to row 21. |
| 8. Photos or attachments | Disregard | D | A diary feature. It adds private media to sync, export and deletion for no gain in knowing whether a call was right. |
| 11b. Per-item reminder time | Optional | B | One run met a 7 PM meeting asked about at 7 PM (B6). Real but thin; a fourth field would cost the 15-second Log. |
| 11c. "Smart" reminder timing | Later | C | Needs real-user answer times; none exist. Duolingo's tested gain was fresh wording, not timing (retention-2026-10 §2.4). |
| 12. Notification text, answering from it | Disregard | B | Decided by the owner (D79 b). Resolve shows the stated confidence first; a lock-screen tap skips that and the same-day note. Text itself: Has. |
| 13. Daily prompt when nothing is due | Later | A | Evidence favours reminders (Liu 2025; Yancey and Settles 2020, +2.0% new-user day 7), the owner removed it. Reopen with a retention baseline. |
| 13b. Weekly recap announced (added) | Important | B | Principle: people return for "the weekly reveal", and nothing reveals it. One sentence in a notification already sent; no new permission. |
| 13c. Something of your own on a quiet day (added) | Important | B | Market pass and the empty-middle gap agree. Counts only, never a lean under the gates (R2, R4), or it becomes a number on noise. |
| 17. Home Screen widget | Later | B | Dependency: D5. Reviews mention widgets and Watch as often in complaint as in praise (ratio 0.91); no primary retention figure exists (market.md). |
| 18. Lock Screen widget | Later | C | Dependency: D5. Counts only: words on the Lock Screen are off by default (D87) and never shown with the app lock on (D64). |
| 19. Interactive widget | Disregard | B | A one-tap Yes skips the stated confidence (DESIGN_SYSTEM §7.10) and the same-day note; the owner removed the same from reminders (D79 b). |
| 20. Live Activities, Dynamic Island | Disregard | A | Apple: for tasks "that have a defined beginning and end", "don't exceed eight hours". Predictions run for days. |
| 21. Siri, App Intents, Shortcuts | Later | C | Dependency: D5, then `expo-app-intents`, still alpha in SDK 58 and needing Xcode 27. iOS 27 leans on intents for Siri, so its weight is rising. |
| 22. Spotlight search of content | Optional | D | A system index of titles sits outside the app lock (D64). In-app History search is the cheaper answer: row 22b. |
| 22b. Search in History (added) | Optional | B | One long-time run asked for it (Earl, 1,000 days). Matters only at hundreds of entries; nobody real has those yet. |
| 23. Control Center, Action button | Optional | D | "Open Log" as a control would be cheap once an intent exists (row 21); no evidence anyone wants it. |
| 24. Apple Watch app or complication | Disregard | D | A second native target with no Mac and no Expo path; setting a confidence on a wrist is poor. Revisit only if real users ask. |
| 25. Focus filters | Disregard | D | Nobody ships it; the app has one kind of content and little to filter. |
| 26. Share-extension input | Optional | D | Suits forecasts about the news; this app's predictions are about one's own life and start in the head. A native target as well. |
| 27. Calendar or Reminders integration | Disregard | D | Writing a prediction into Calendar puts its words outside the app, the lock and Erase (D64, D71). |
| 28. Apple Health, State of Mind | Disregard | B | They sell feeling better; this sells judging better (positioning finding). Health data brings claims and privacy duties the app avoids. |
| 29. Import from another app or file | Disregard | B | Imported answers cannot pass the same-day, deletion or rewording rules (R5, R6), so they could not be scored. Own-export restore: note 6. |
| 33. Partial outcomes or counts (added) | Disregard | B | The engine scores a stated chance against a yes or no (R1). "4 of 5" needs a different product; the title can say "at least 4". |

**Has, nothing owed** (at 1.2.0): 5. Editing, deleting, limits; 6. Drafts; 9. Custom categories, icons; 10. Due dates, what is coming; 11a. Reminder time of day; 14. Streaks, forgiveness, hiding; 15. Daily goal or quota; 16. Daily content not one's own; 30. Working fully offline; 31. Welcome-back path; 32. Backlog when many are overdue.

### Notes
- **1. The trap in repeating entries.** A daily walk at 90% reaches 20 scored answers in three weeks on one repeated call, in one range and one category, so repetition buys the first badges faster. CLAUDE.md records "discounting ... repeated titles" as not adopted. Any repeat needs `record-auditor` first, and the prefill question (D56: the number never carries over, anchoring) settled before a schema. The evening-before rule (D41) still applies to each instance.
- **2. The SDK 58 dependency has changed shape.** Expo SDK 58 shipped 2026-10-15, built for iOS 27. The brief's "parked until SDK 58" is now "parked until the owner's D5 upgrade" (due Q1 2027, L-sized). Widgets and Siri differ in readiness: `expo-widgets` documents Home and Lock Screen families and interactive buttons; `expo-app-intents` is still alpha and needs Xcode 27. So a widget can follow the upgrade, a Siri intent should wait longer.
- **3. Sources disagree on a daily prompt.** The evidence (reminders in Liu et al.; Duolingo's reminder test) supports a daily nudge; the owner removed the trivia reminder (D79 c) and the app's tone rules forbid streak-loss framing. I filed it as Later, not Disregard, because the decision predates any real retention number. Reopening D79 (c) is his call alone.
- **4. Widgets are expected more than they are proven.** The only numbers in the repo are review-theme shares (praise 3.8%, complaints 4.2%) and a "+60% commitment" claim market.md marks as not to be cited. Habit-tracker complaints centre on widgets that broke (Habitify). Level Later rests on market presence, not on measured effect.
- **5. Rows 13b and 13c carry a record condition.** A recap line or a look-back shown before the gates can say counts ("3 answered this week, 2 happened") but never a lean or a score (R2, R4), and a notification must not carry the words unless D87's switch is on.
- **6. Import versus restore.** Importing someone else's format is out for record reasons. Reading back the app's own CSV for a guest who lost a phone is a different question (the loud review theme is data lost on reinstall) and belongs to the accounts and data cluster; it has the same scoring problem unless restored rows are marked.
## B. Insight and reflection

The app's insight layer is already more honest than anything in the set: count gates, a give-or-take on every score, one lean rule, a chart explained on its own screen. Only Futures Study (luck ranges per band, v2.0) comes near. What is owed is not more insight but four repairs to promises the app already makes: something of the person's own in the first weeks (the rating needs 20 scored answers), reads that agree between surfaces, a Coach that cites nothing luck could produce, and a paid Trends page that shows what the paywall names. After those, delivery matters more than content: the weekly recap exists and nobody is told. Most of what the mood and journal market adds on top (correlations, AI summaries, chat, leaderboards) conflicts with a project rule or with the record, and is set aside below with the rule named. Every statement about Fairly Sure users rests on AI-run playtests; there is no real-user data.

| Feature | Level | Ev. | Why |
|---|---|---|---|
| 2. Something personal before the score exists | Necessary | B (A for the window) | Baumel 2019: median 3.3% open at day 30. Playtests: 7 of 11 fresh installs "not disappointed" if it vanished, 10 of 11 with a record cared. Pitch promises identity; delivery takes weeks. |
| 6. One name per idea across screens | Important | B | Three names for one number make R11's reconciling figures look like different figures. Copy-only, but decided card copy is the owner's to change. |
| 8. Reads that agree across surfaces | Necessary | B | Breaks R4 ("one lean rule everywhere") and R11 in the user's sight; the yearly recap can say "well calibrated" from pooled numbers. Owner's call which level decides. |
| 9. Weekly review, and learning it is ready | Important | B (A indirect) | CLAUDE.md names "the weekly reveal" as a retention hook, yet nothing announces it. Liu et al.: reminders go with less dropout. Cheapest gap here. |
| 10. Monthly review | Optional | D | Weekly and yearly windows exist. A month rarely holds 20 scored answers, so a monthly card would mostly restate counts. |
| 11. Year in review: format and timing | Later | C | Depends on records existing (the app launched 2026-11-23), on row 8 (the pooled "well calibrated"), and on D6. December 2027 is the first real one. |
| 12. Trends, and "am I getting better?" | Important | B (A for caution) | Playtest R15: a 1,000-day user gave up on the question. Harkin 2016: progress monitoring helps (d 0.40). Any answer needs a give-or-take on the difference. |
| 12b. Paid Trends show what the paywall names | Necessary | D | A new subscriber's free month cannot contain a scored month. RevenueCat 2026: Productivity has the highest refunds and lowest first renewal. Reconcile the words or the window. |
| 13. Correlations between tracked things | Disregard | B | Many cells at small n are numbers built on noise (R2, R4). Health-data links are another product and invite health claims. |
| 14. Comparison with others or a benchmark | Disregard | B | D44: nothing ranks people; self-picked questions make any table reward gaming (D41). The self-benchmark already exists. |
| 15. Calendar or grid of history | Optional | D | No evidence of effect. Trap: cells coloured by Yes or No make colour mean correct (R8, D33). Ink for "answered" only. |
| 16. History: search, filters, sorting | Optional | B | One playtest ask, at 1,000 entries. On-device search sends nothing anywhere. Becomes Important only once real records grow. |
| 21. AI summaries of a period | Disregard | C | With numbers only, a model adds nothing to the app's own sentence and adds error risk on a shareable, which must stay free and AI-free in the core path. |
| 22. AI coach or insight cards: disclosure, gating, grounding | Necessary | B | Owed: D81 (a). Drift and weekday cards have no luck gate (HANDOFF), against R12 and "never a number built on noise". The rest (D81 b, D82) is Later, his call. |
| 23. AI chat or free-text replies | Disregard | B | D73: no typed words reach a model. Chat reopens screening, AI-companion laws and the age rating (Rosebud is 18+). |
| 24. Where AI runs, as a setting | Later | C | Blocked by SDK 58, D11 and an unchecked bridge. Smaller gain than for a journal: the Coach sends numbers, not words. |
| 25. Goals or targets the person sets | Optional | D | A target on a confidence or a hit rate is out (D23, R8). A focus category is the only fitting form and waits on D83. |
| 29. Added: the record of one repeated prediction | Optional | B | Playtest R15 (two habit users): "walked 17 of 22 days" has nowhere to live. Counts only, never past confidences (anchoring). |
| 30. Added: feedback on an insight | Later | C | Blocked by an analytics event to receive it and by usage-count consent (D71 d, D72 b). |
| 31. Added: retaking the baseline, then against now | Later | D | An owner decision: a retake overwrites the Day-0 result and card. Ten questions cannot show a change beyond luck (day0-2026-10). |

**Has, nothing owed** (at 1.2.0): 1. Headline score, and when first seen; 3. The main chart, explained where shown; 4. Per-category breakdown; 5. Badges, levels or tiers; 7. Plain "you tend to" statements; 17. Notes on an entry, read back later; 18. Prompts to reflect after an outcome; 19. Education in the app; 20. Practice content, and what it claims; 26. An honest account of uncertainty; 27. Export of insights or a report; 28. Empty and waiting states on insight screens.

### Notes
- Row 2 is the largest gap and the least built-for. The honest material already exists (plain counts, the range's record after an answer); what is missing is a place for it on a day with nothing due. Any version must stay counts-only below 10 per range (R4, D58) and show no score below 20 (R2).
- Rows 8, 11 and 22 form a chain. Deciding which level names a category's lean (range by range or pooled) comes first; the yearly recap and the Coach both inherit it. Promoting a recap that can say "well calibrated" from pooled numbers would spread the contradiction. This touches the record: `record-auditor` before the owner decides.
- Row 9's trap: the weekly recap is a rolling seven days, so "ready" has no moment. Announcing it needs a fixed day (the digest's day is the obvious one) and a rule for a week with nothing scored. The notification must carry no prediction words (D79, D87) and respect the app lock.
- Rows 12 and 12b: the honest answer to "am I getting better?" will usually be "about the same", since the research on feedback improving calibration is mixed (Martin 2025: none; Lichtenstein and Fischhoff 1980: mostly the first session). That is still an answer, and better than silence, but it will not sell Plus by itself. The 1,000-day playtest asked for a then-and-now line in counts; the removed recent-versus-earlier line returns only with a give-or-take (D37).
- Rows 21 to 24: RevenueCat's 21.1% against 30.7% describes apps sold as AI apps, not apps with one bounded AI feature, so it argues against making the Coach the pitch, not against having it. I could not confirm the "AI added to a journal" review backlash from a primary source today; the one documented case found was Google's Pixel Journal (secondary). Stoic, Rosebud and Ebb all take free text; Fairly Sure's numbers-only Coach is the outlier, and its trust advantage is real only while D81 (a) keeps it from citing noise. The D81 simulation is the analyst's own and unreproduced.
## C. Onboarding, accounts, trust and platform

What matters most here is that the store page and the app say the same true thing about data: the live App Privacy label lists two types where `docs/APP_PRIVACY.md` §1 records eight, and that is the one item in this cluster that breaks a platform rule today. Second is what happens to a person who never signs in: five of the sixteen store pages read keep data in the person's own iCloud with no account, while a Fairly Sure guest who deletes the app starts from nothing, and "data lost on reinstall" is one of the four loudest review themes. Third, the app is live in the US with a "health" category and synced free text, and nobody has yet asked whether Washington's My Health My Data Act reaches it. The first minutes themselves (no account, no permission, no paywall, a result in about a minute) are already ahead of the set and should be left alone until real installs say otherwise. Counts below are out of the 16 App Store pages read on 2026-12-10 (11 mood, journal and self-care; Streaks and Habitify; Calibrate: Decision Journal, Prior, Futures Study) plus Fatebook on the web.

| Feature | Level | Ev. | Why |
|---|---|---|---|
| 1. Onboarding length and what the first session delivers | Later | B | Shorter than the mood set already. "Are ten needed?" (#53) waits on `warmup_started` against `warmup_completed` from real installs. |
| 2. Personalisation questions in onboarding | Disregard | C | In the set it feeds a "your plan is ready" paywall, a different product. The Warm-up is already the person's own result; answers would be new data to hold. |
| 3. A paywall inside onboarding | Disregard | B | Profile §6 forbids it, and it is one of the four loudest 1 to 2 star themes. Cost stated in Notes: vendor data says it converts more. |
| 5. Sign-in methods, creating an account by email, password reset | Later | B | Blocked by a domain and a mail sender (SHIP_READINESS decisions 6, 12). New people have Apple and Google, so nothing breaks; a forgotten password goes to support. |
| 6. Sync and backup, and a second device | Important | B | The policy says "backed up to our server"; the free plan keeps no automatic backups. "Other" breaks the per-category identity on a second phone. |
| 7. Protection against data loss for someone with no account | Important | B | Loud review theme across the set, and most installs never sign in. An under-13 phone (D70) can never back up: its export cannot be brought back. |
| 7b. Import of a record from another tool (added) | Disregard | B | An imported answered prediction cannot be told from an invented one: it would buy a badge in minutes (R5 to R7, D41). Restoring the app's own backup is row 7. |
| 12. The App Privacy label and whether it matches the app | Necessary | A | Apple: "You're responsible for keeping your responses accurate"; no app update needed. Synced prediction text and the email are undeclared today. His action in App Store Connect. |
| 13. A privacy manifest that matches the label | Necessary | B | Label and manifest must end up saying one thing: Coarse Location is on the live label, absent from the manifest, and "open" in the docs. |
| 14. A plain statement of what leaves the phone, in the app and on the store page | Important | B | Both direct rivals lead with it and carry "Data Not Collected". The app's true version is strong but scattered; no one in-app place says it. |
| 16. Age rating, under-13 handling and age assurance | Later | B | Built beyond the set. What is left is counsel's and was planned before the US release: the frozen account, Texas, Utah, Louisiana, Quebec (HANDOFF). |
| 17. State and national privacy laws for a US-first app with a "health" category | Necessary | A | Washington's Act has no size floor and a private right of action; its definition includes "infer". Whether synced "health" titles fall inside is counsel's to answer before growth work. |
| 17b. Apple Health connection (added) | Disregard | D | It would make the app a collector of health data beyond argument (row 17) and a different product. No health claims is a project rule. |
| 18. Accessibility and Apple's Accessibility Nutrition Labels | Important | A | Apple: voluntary now, "over time, you'll be required", no date. VoiceOver needs a proficient pass on the phone before it may be claimed; two more labels need one check each. |
| 20. Languages and localisation | Later | B | Blocked by real installs and the EU and UK decision; Spanish and Portuguese are noted as asked most. Every direct rival is English only. |
| 21. iPad | Optional | D | Common, but logging a prediction is a phone act and no evidence ties iPad to staying. Guideline 2.4.1 only says "should run on iPad". |
| 22. Mac, native | Optional | D | No evidence of effect; no Mac to build or test on (profile §18). |
| 22b. Mac and Apple Vision Pro as an iPhone app (added) | Optional | B | Apple offers it unless switched off per app. Untested lock, reminders and purchases are on sale there; one checkbox removes the surface until tested. |
| 22c. Apple Watch (added) | Later | D | Needs a native target, so it follows the SDK 58 upgrade and the widget (D5, D12). Answering needs the stated number shown first. |
| 23. Android | Later | D | Blocked by proof that the iPhone app keeps people (GROWTH §0, §7 gates). A second platform doubles every phone check for one developer. |
| 24. A web version or a web landing page | Later | D | Blocked by the domain, which waits on the name's clearance (APP_STORE_LISTING §0), and by A8's call on counting web visitors. |
| 25. Help, support contact, and feedback from inside the app | Optional | D | No measured effect. It is cheap, and it would be the app's only channel for real people's words, which the project lacks entirely. |
| 26a. An in-app notice before a privacy change (added) | Necessary | B | The app's own written promise. It falls due before D81 (b) or `UTC_OFFSET_SYNC` changes the policy, so before the next Coach work. |
| 26b. A "what's new" note after an update | Optional | D | No evidence of effect. The surface 26a needs could carry it at no extra cost. |
| 27. The rating prompt: when peers ask, and when this app asks | Later | A | Baumel 2019: median 3.3% still open at day 30, so few installs may reach the gate (estimate). Revisit D15 only with real counts; never tie it to an outcome. |
| 28. Performance people notice: cold start, launch, size | Later | B | Size is fine. The baseline is the owner's measurement on the phone (HUMAN_VERIFICATION D8); until it exists nothing can be budgeted. |

**Has, nothing owed** (at 1.2.0): 4. Using the app with no account; 8. Deleting an account, erasing data, and finding each; 9. App lock and what it covers; 10. What notifications reveal on the lock screen; 11. Consent for usage analytics and turning it off; 15. Third-party AI disclosure and opt-in; 19. Light and dark appearance and theming.

### Notes
- **Contradictions with the earlier passes.** (a) The market pass said built accessibility is not declared on the store page: the live page declares three of nine labels (Larger Text, Dark Interface, Sufficient Contrast), more than ten of the sixteen pages read, so the gap is VoiceOver, Differentiate Without Color Alone and Reduced Motion, not everything. (b) The store pass's label finding holds on two separate reads. (c) `docs/APP_PRIVACY.md` calls Coarse Location "open", yet it is on the live label. (d) OWNER_NOTES #43 says the largest text has "tests only" behind it, while HUMAN_VERIFICATION records checks 1 to 29 passed on 2026-12-07, check 9 being largest text. (e) Seen through a summarising reader, so check by eye: the live version history shows 1.0 with 1.2.0's text, and 1.1.2's text opening with "Fairly Sure — App Store Listing".
- **Row 7 has a trap and two edges.** Copying "import a spreadsheet" opens the score hole the record rules close (row 7b); the honest shape is restoring the app's own whole database, by the person's iCloud or a file. Edge one: under D70 a phone can never sign in, and its footer says Export "keeps a copy", which nothing can read back. Edge two, inferred from ACCOUNT_SPEC §2.1 and not run: on a phone restored from a backup the Keychain session does not come across, so a signed-in person may meet an empty Today until they sign in again.
- **Row 17, what the texts say (no ruling here).** Washington, RCW 19.373.010: "consumer health data" is personal information "that identifies the consumer's past, present, or future physical or mental health status", "collect" includes "infer, derive", small businesses are covered (their date was 2024-06-30), and a violation is a Consumer Protection Act violation open to private action. If it applies, the Attorney General's page asks for a separate consumer health data policy linked from the homepage, and consent beyond what the requested service needs. Nevada SB 370 is narrower ("uses to identify"), Attorney General only. Connecticut's amended Act (2026-07-01) is reported to reach anyone processing sensitive data, with secondary sources disagreeing on the thresholds. New York's bill was vetoed 2025-12-19 and reintroduced. Texas, Utah and Louisiana app-store acts: `docs/design/research/under-13-2026-11.md`.
- **Row 3's cost, stated plainly.** RevenueCat's 2026 data (vendor, large) says most trials start on day 0 and hard paywalls convert 10.7% against 2.1% at day 35; Adapty (vendor) says longer, question-heavy flows earn more per open and warns the link is not causal. Keeping the paywall out of the first minutes is a trade of early revenue for trust, made by profile §6, and Plus forecasts should assume the freemium figure.
- **Dependency chains.** Name clearance → domain → mail sender → Create account and password reset → landing page, web Warm-up, invite links. SDK 58 (D5) → widgets (D12) → Watch. Counsel → the under-13 residuals, Washington and its neighbours, Quebec. Real installs → the Warm-up's length (#53), the rating gate (D15), languages, Android. The in-app notice (26a) → D81 (b) and `UTC_OFFSET_SYNC`.
## D. Sharing, social, money and the store page

What matters most here is not a missing feature but two things the app already promises and has not finished. The live App Privacy label lists two data types where the app's own answer sheet records eight, and the share loop, the premise of the whole free tier (GROWTH §1), can be counted on one form of one card only, so its gate would read low whatever people do. The money side is the strongest part of the cluster: nothing in the core is capped, the paywall waits for a tap, and the one-month trial with a reminder answers the set's loudest complaint; little is owed there beyond owner settings. Social features are where the market has most and the app should take least: D44, Apple's 2026 social-media rating rule and the under-13 gate all point the same way. On the store page the gaps are cheap and mostly the owner's: zero ratings, trust lines below the fold, and a Mac and Apple Vision listing nobody has run.

Set: 17 apps (the brief's 11, Streaks, Habitify, and Calibrate: Decision Journal, Prior, Futures Study, Fatebook). 14 App Store pages and Fatebook's site were read on 2026-12-10; Apple Journal and Clarity CBT were not re-read. "n of 17" counts what a page or site shows; a blank is unknown, not absent.

| Feature | Level | Ev. | Why |
|---|---|---|---|
| 2. Something worth sharing in the first week | Important | B | Median 3.3% still open such apps at day 30 (Baumel), so week one is the share loop for most installs. Owed first: a link on the card that exists, not a new surface. |
| 3. A shareable weekly or yearly recap | Important | B | Free where Daylio charges (Strava's paywalled recap drew backlash, UI_ROADMAP). Owed: announcing the week's recap. A year-end moment waits for a year of answers. |
| 4. A link back to the store, and counting installs from shares | Important | B | The share gate (GROWTH §7) is the plan's own test of its premise and it counts one form of one surface. Fix before any traffic is read. |
| 5. Sending an entry or result to one person | Later | B | Playtests say one person or a closed group is where a share would go. A new surface: waits on the share gate, a scope call like D6. |
| 6. Friends, following or a social graph | Later | C | Duolingo's "22% more likely" is its own correlational figure. Blocked by real sync users, the domain, counsel, and Apple's social-media rating question. |
| 7. A community feed, groups or forums | Disregard | D | A different product. It brings Guideline 1.2 moderation, Apple's Social Media descriptor with a 13+ floor, and the under-13 gate, for no shown benefit. |
| 8. Leaderboards or comparison with others | Disregard | B | D44 and R8. Liu and Torous 2025: gamification did not reduce dropout. Three playtest personas asked for a friends board; that loss is accepted. |
| 9. Challenges with other people | Later | C | Same blockers as row 6. Only the cooperative form; no winner, not even by Brier on a shared event. |
| 10. A referral or invite reward | Disregard | C | Crediting an inviter needs an identifier the share count avoids on purpose (D43). Evidence is vendor-only, and a pass that auto-renews is the set's loudest complaint. |
| 11. A web page that explains a shared card | Later | D | The shortest path from a card to a try. Blocked by the domain, the call on counting web visitors (D43) and the share gate. |
| 16. Family Sharing of the subscription | Optional | D | No evidence of effect. Apple: enabling "can't be undone". Each person keeps their own record, so it fits. The owner's call. |
| 17. Student, regional or sliding-scale pricing | Disregard | D | Hardship pricing answers a paywalled core. Here the core is free and Plus sells interpretation, so nothing essential is withheld. |
| 18. Promo and offer codes, win-back offers | Optional | C | Offer codes redeem by URL with no new build: useful for testers or one campaign. Win-back needs lapsed subscribers first. |
| 21. What happens when a subscription lapses | Optional | C | Nothing is held hostage. Owed: the owner's choice on Apple's grace period (3, 16 or 28 days), which keeps access while Apple retries a failed renewal. |
| 22. Paid cosmetics (themes, icons) | Optional | B | Playtests asked for card colours as a one-time buy and a preview before the paywall. GROWTH §8: cosmetics after substance. |
| 23. A separately priced AI tier or caps on paid AI | Disregard | A | A numbers-only Coach costs cents a year, so no tier is needed. AI apps keep 21.1% of annual subscribers against 30.7%. Watch the $20 limit: a hit fails silently for payers. |
| 24. Paid acquisition | Later | A | Freemium earns about $0.38 an install by day 60 (RevenueCat). Blocked by the app's own measured revenue per install; today the sums say no. |
| 26a. Name and subtitle | Optional | B | A decided line not yet pasted; the cards say "Learn". One word, no evidence it moves anything, a minute's work. |
| 26b. Keywords and the betting-word problem | Later | B | Which words bring the right people can't be told without impressions (#63: none yet). Then: keep, drop, or route "prediction" with a keyword-assigned custom page. |
| 27. Screenshots: what the first three say | Optional | D | The first three hold no trust line and not the per-category identity the spec calls the aha. Reordering is free; proof needs traffic. |
| 28. An app preview video | Optional | D | Apple: previews autoplay muted in search and on the page. No measured effect for an app this size. The cost is his viewing and an upload. |
| 29. In-app events | Optional | C | Apple excludes repeating daily tasks; the yearly recap or a New Year theme could qualify. Seen mostly by people who already have the app. Needs a deep link. |
| 30. Custom product pages and optimisation tests | Later | C | Both can be read only with traffic, and the app has no impressions yet (#63). Apple's "+2.5 points" for custom pages is Apple's own average. |
| 31. The iOS 27 header and search creative assets | Optional | D | Submitted alone through the Asset Library; Apple's preview tool shows the crop. No effect data exists yet for anyone. |
| 32. Ratings count and the rating prompt | Important | B | Apple: "having few ratings may discourage" downloads, and every campaign link lands here. D15's gate is right but slow; a review link in Help and asking known testers are owed. |
| 33. Replying to reviews | Later | C | Apple: the reviewer is notified and can update the review. Blocked by a first review existing; then it is five minutes of the owner's. |
| 34. Trust statements where a store visitor sees them | Important | B | The set's four loudest complaints (trial charges, onboarding paywalls, lost data, AI in a journal) are all answered here, where few visitors read. |
| 35a. Privacy label on the page | Necessary | B | Apple requires an accurate label, and the description says "no tracking" beside it. The owner's form to correct, before any campaign. |
| 35b. Accessibility labels on the page | Later | B | Ahead of most of the set. More labels need every common task checked on the phone; VoiceOver has never been run on a build (HANDOFF). |
| 36. A marketing or landing URL | Optional | D | Store links work without one. The domain matters more for what it unblocks: the mail sender, password reset, invite links. |
| 37. Featuring nominations | Optional | C | Free to file. Apple wants two weeks' notice and weighs ratings, accessibility and localisation, where the page is thin today. |
| 38. Social accounts for the app | Optional | D | No measured effect at this size, but cheap to measure: a campaign shows after five first-time downloads. No outcome claims, no betting words. |
| N1. Listed for Mac and Apple Vision | Important | B | A platform on sale that no check has run: purchases, the lock, reminders, the age-range sheet. One availability setting, the owner's. |
| N2. Web checkout or a link-out purchase | Later | C | RevenueCat's own test: adding a web button earned 93 cents per IAP dollar. Blocked by the Supreme Court's link-out ruling and a test of the app's own. |
| N3. Other languages and storefronts | Later | D | Apple's editors weigh localisation. Blocked by the six-week gates, EU trader status and a UK representative. Spanish and Portuguese were asked most. |
| N4. Launch posts on community sites | Optional | D | One-day spikes with no evidence of lasting installs; forecasters expect free tools and aren't the target. Measurable with a `launch-` link. |

**Has, nothing owed** (at 1.2.0): 1. A shareable card of a result; 12. What is free and what is paid; 13. Where the paywall appears; 14. Trial length and how the conversion is disclosed; 15. Monthly, annual and lifetime plans and prices; 19. A reminder before a trial ends; 20. Managing or cancelling in the app; restore; 25. Category and age rating.

### Notes
- **The share gate reads one form of one surface.** Only the category card's "Share as text" carries `ct=share-card-text` (`src/components/share/ShareCardPanel.tsx`, `src/share/link.ts`). The Warm-up card, which leads Share until 20 scored answers, both recaps and every PNG carry no link, so their installs land as ordinary search. GROWTH §7 fails the premise under 3%; as built it could fail with sharing working. Order: links on every share form (row 4), then traffic, then the gate, then rows 2, 5, 10, 11, D6 and A11. The owner's `launch-x-*` links are counted apart from `share-*`, as they should be.
- **Three points differ from the earlier passes.** (1) Accessibility is declared on the live page (Larger Text, Dark Interface, Sufficient Contrast), not absent. (2) The live page offers the app on Mac and Apple Vision (N1); no earlier pass or release gate mentions it. (3) "Larger Text" is claimed while OWNER_NOTES #43 says the largest sizes were checked by tests only; Apple's bar is every common task, purchase included, and Guideline 2.3 covers a label that overstates. Confirmed as found: the two-type privacy label and the "Know" subtitle.
- **What copying a social feature would cost here.** Apple's age-rating form asks about social media capabilities (required since September 2026): a feed of other people's content puts an app in Social Media with a 13+ floor unless it is switched off under 13 through the Declared Age Range API. How We Feel's friends feature already shows "Messaging and Chat" and 9+. APP_STORE_LISTING §1 notes a friend comparison would change the contests answer. D44 allows only the cooperative form (A9), and even that needs accounts on both sides, which the under-13 rule (D70) rules out on some phones.
- **Money traps in the set.** Headspace's guest pass needs a card and renews to an annual plan, the pattern behind the set's loudest reviews; don't copy it as a referral. Stoic's and Rosebud's AI tiers exist because their AI reads words at real cost; the Coach's cost does not justify one. Family Sharing can't be switched off once on. Annual plans are where this app points people, and a secondary summary of RevenueCat 2026 puts year-one annual cancellations near 72% (Productivity's first renewal: 23%, from the brief); the first annual renewals here fall in December 2027, so D16's reminder and Apple's Retention Messaging are the levers, never an offer inside the reminder.
- **Timing.** A nomination needs two weeks at least and an in-app event can be promoted 14 days ahead, so early January is the nearest window either could reach, and only if filed within days. The yearly recap is not that moment in 2026: the app has been live since 2026-11-23, so almost no record can pass the 20-answer gate (R2) by year end (an estimate; there is no install data). The first real year-end is December 2027.
- **Needs you, and not verified.** Owner-only: correct the App Privacy form; decide Mac and Apple Vision availability; paste the subtitle; watch and upload the preview and the header; choose Family Sharing and the billing grace period; decide on a nomination this week or not at all for January. Not verified: peers' screenshots, captions and preview videos (the store's web pages don't expose them); Apple Journal and Clarity CBT (not re-read); US prices are listed without durations, so monthly and annual are inferred; where Headspace and Calm show a paywall; Apple's ratings guidance in the HIG (the page did not load); the Fairly Sure page's support link (the fetch showed none). Every share of people reaching a gate is an estimate: there is no real-user data. Nothing here was seen on the iPhone.

## E. Direct competitors: calibration, prediction and decision journals

Nothing in this cluster is forced by a rival. On 2026-12-10 no prediction or decision journal that is still being updated shows more than one App Store rating, and the one web incumbent, Fatebook, is in maintenance, so no rival feature arrives with evidence that people use it. What has changed is supply: at least 14 iPhone apps now do log, confidence, resolve, and three of them (Futures Study, Reticle, Reckon) now have count gates, a luck range or a ten-question warm-up, so those are no longer Fairly Sure's alone. Still Fairly Sure's alone: the padding rules (same-day answers, counted deletions and late changes), medals per category earned at the low end, and a free tier with no cap and the chart included. Most rival features Fairly Sure lacks would break a record rule if copied as built; the rest wait on SDK 58 or on real users. The one item owed now is the privacy label, which reads worse than every rival's.

### The set (read 2026-12-10)

Ratings, dates and versions are from Apple's public lookup API (US store) on 2026-12-10. "Dormant" means no update in four months or more. No download figures were available for any of them.

| Product | What it is | Platform | Price | Ratings | First release, last update | State |
|---|---|---|---|---|---|---|
| Fatebook (Sage Future) | Type a question, a percent, a date; Brier, relative Brier, chart; teams | Web, Slack, Discord, Chrome, API | Free, open source | 66 GitHub stars | 2023-07; last commit 2026-06-12 | Alive, maintenance: team says it spends little time on it |
| Futures Study | Forecasting journal with six reasoning frameworks | iPhone, iPad, Mac, Watch | $4.99 once | 5.0 (1) | 2026-07-16; v2.0 2026-10-24 | Alive |
| Reticle: Prediction Journal | Prediction journal; closest to Fairly Sure in stance and copy | iPhone, iPad | Free; Pro $5.99/mo, $39.99/yr (1 month free), $99.99 lifetime | 0 | 2026-08-17; v1.2.0 2026-11-12 | Alive |
| Reckon: Decision Journal | Decision journal with check-ins and a second look | iPhone, iPad (iOS 26) | $3.99 once | 5.0 (1); 121 Product Hunt points | 2026-06-12; v1.0.8 2026-10-10 | Alive |
| Calibrate: My Decision Journal (Agragami Tech) | Journal, self-grading news questions, frameworks, lessons | iPhone, iPad | Free; Pro (price not read) | 0 | 2026-09-16; v1.4.1 2026-12-10 | Alive, most updated |
| Calibrate: Decision Journal (Antonio Vargas) | Decision journal; hit rate free, curve and Brier in Pro | iPhone | Free to 15 decisions; Pro $4.99/mo, $29.99/yr | 0 | 2026-07-15; v1.0, never updated | Dormant |
| Prior: Calibration Trainer | Trivia trainer, a journal, a global leaderboard | iPhone, iPad | Free to 10 active; Pro $4.99, $34.99 | 0 | 2026-05-11; v1.0, never updated | Dormant |
| Calibrate: Forecast Journal (Yoshifumi Sato) | 1–99%, true, false or void; Brier, curve; offline | iPhone, iPad | $2.99 once | 0 | 2026-08-05; v1.1.1 2026-11-28 | Alive |
| Forecall: Prediction Journal | Own-life predictions 50–99%; 0–100 "call score" on Brier; badges, widget | iPhone, iPad | Free | 0 | 2026-11-30; v1.0.3 2026-12-02 | New |
| Augur: Prediction Tracker | Locked predictions, category breakdown, deadline extension on record | iPhone, iPad | Free | 5.0 (1) | 2026-09-13; v1.1 2026-10-16 | Alive |
| FoMind (Forecast Training) | 1–99%, resolution criteria, Brier trend, 29 lessons, widget, iCloud | iPhone, iPad (iOS 26) | Free | 0 | 2026-11-13; v1.0.2 2026-11-15 | New |
| Calibr; Prediction Tracker Journal | Two more 50–99% journals with a chart | iPhone, iPad | Free | 0 | 2026-07, 2026-06; last 2026-07, 2026-08 | Dormant |
| Foresee: Predictions Tracker | The niche's most-rated journal | iPhone, iPad | Free | 4.2 (17) | 2023-04; last 2023-06-05 | Abandoned |
| Hedge: Calibrated Trivia; Suppose | Practice only: daily trivia with a confidence | iPhone, iPad (Hedge: Apple TV) | Free | 5.0 (5); 5.0 (2) | 2026-06, 2026-08; Hedge v3.1.0 2026-11-08 | Hedge alive |
| Quantified Intuitions; Clearer Thinking "Calibrate Your Judgment" | Practice only, web | Web | Free | none found | Open Philanthropy says its app is no longer maintained (secondary) | Up, not developed |
| Metaculus, Manifold, Good Judgment Open | World questions; a personal record as a by-product | Web; Manifold iOS 4.5 (147) | Free | — | Manifold iOS last 2026-08-31 | Alive; a different job |
| Journals, notes apps, AI assistants | Searched for a 2026 prediction or forecast-tracking feature | — | — | — | — | None found |

Also seen, not counted: an open-source Android app named Calibrate (LessWrong, 2025-11-16, 16 karma); an unofficial Fatebook Android app; Better Decisions App (5.0 from 2, last update 2025-02); Chok (a ledger for tarot readings) and Kesin (a prediction-market portfolio), which do other jobs. Présage's site does not resolve; iRecall's listing returns 404.

### Feature matrix

"n/s" = not stated on the listing or site. Fairly Sure's column is from CLAUDE.md and docs/app-profile.md §5.

| Feature | Fairly Sure | Fatebook | Futures Study | Reticle | Reckon | Calibrate: My Decision Journal | Prior |
|---|---|---|---|---|---|---|---|
| Day-0 exercise | Warm-up, ten, no score (D18, D20) | No (links to practice sites) | Rounds of ten known answers; three sample entries | Ten true/false; "a score on day one" | No | Practice rounds inside lessons | The trivia engine |
| Free-text prediction with confidence | Yes | Yes | Yes | Yes | Yes | Yes | Yes, 10 active free |
| Confidence input | Slider 0–100%, starts empty | Typed percent | Slider, own record under it | Slider; under 50 flips the claim | One number, 0–100 | n/s | Slider |
| Due date, reminder | Yes; local reminder, weekly digest | Yes; email or Slack | Yes; morning reminder | Yes; on-device | Review date; three reminder kinds | Yes | Date; reminder n/s |
| Yes, No, ambiguous | Yes, No, Can't tell | Yes, No, Ambiguous | Against your own written bar | Happened, didn't, can't be judged | Right, wrong, mixed; satisfaction 1–5 | Right or wrong | n/s |
| Changing an answer | 24 hours, then the record (D34) | n/s | n/s | n/s | Read-only once written | n/s | n/s |
| Categories or tags | Five built in, own, icons | Tags | Five STEEP domains | Tags | Four domains | n/s (topics for its news questions) | Domains |
| Calibration chart | Free, luck bars, title in words | Free | Yes, luck range per band | Pro | "Preview" under 10 | n/s | Pro |
| Single score | 0–100 from calibration error; Brier quiet from 50 | Brier, relative Brier | Brier, hit rate | Brier, hit rate (free) | Brier, hit rate | "Calibration score", formula n/s | Brier |
| Per-category results | Free, from 20, with ± and a badge | Per tag | By band and domain | Pro | From 15, 3 per domain | n/s | Pro |
| Badges or identity | Medals per category, identity line | No | No | Verdicts in words | No | No | Paid Pro badge |
| Count gates, noise | 20 to unlock, 10 per range, 80% luck, ± | No (issue #96 asks) | Luck range; pattern only outside it | "Enough data", number n/s | 10 and 15/3 | n/s | n/s |
| Same-day, padding | Same-day unscored; deletions, late changes counted | No | No | Locked after logging | Locked; author calls self-grading unsolved | No | No |
| Recurring questions | "Log it again" | n/s | n/s | n/s | n/s | n/s | n/s |
| World as well as own life | Own life (any text allowed) | Any | Mostly world signals | Any | Own decisions | Both; news questions grade themselves | Both |
| Question bank | Three a day, same for all, apart from the record | No | Rounds of ten | Ten | No | Yes | "Infinite", ranges in Pro |
| Team or shared | No (parked, D44) | Teams, tournaments, share by link | No | No | No | No | No |
| Public profile, leaderboard | No (D44) | Public page, tournaments | No | No | No | No | Global, by Brier |
| Integrations | Share sheet only | Slack, Discord, Chrome, API, embed, Beeminder | Share extension, Spotlight | No | No | No | No |
| Import, export | CSV export, free | Import PredictionBook, spreadsheet; export | Import Fatebook, spreadsheet; JSON, CSV | Import Fatebook, PredictionBook; CSV in Pro | iCloud only | n/s | n/s |
| AI | Coach (Plus), numbers only | No | "No AI" | No | No | n/s | n/s |
| Widgets | No (D12) | — | Home widget, Watch | n/s | No | n/s | n/s |
| Platforms | iPhone | Web, Slack, Discord, Chrome | iPhone, iPad, Mac, Watch | iPhone, iPad | iPhone, iPad | iPhone, iPad | iPhone, iPad |
| Account | None needed; optional | Required | None exists | None exists | None (iCloud) | Optional | Optional; needed for leaderboard |
| Price | Free; Plus $4.99, $34.99, $79.99 | Free | $4.99 once | Free; $39.99/yr | $3.99 once | Free; Pro | Free; $34.99 |

### Feature levels

Set for "n of 6": the six rivals in the matrix. Others are named where they are the clearest example.

| Feature | Level | Ev. | Why |
|---|---|---|---|
| Odds or "1 in X" input | Disregard | C | A forecaster's request. It adds a choice to the 15-second Log (profile §12) for a persona the app does not target. |
| Partial outcome ("mixed") | Disregard | C | Breaks R1's actual rate and reopens the parked miss D34 closed. Reckon's author says he cannot settle how to score it. |
| Revising confidence before the due date | Later | C | Needs the scoring rule written into CLAUDE.md, then real-user demand. Scored on the latest number it breaks R7; see Fatebook issue #109. |
| Recurring questions | Later | B | No rival pressure. Blocked on A4's schema and the prefill-or-anchoring call. The internal audit says habit users miss it. |
| World questions that grade themselves | Disregard | D | A different product: a server, an editor, a resolver. Trivia transfers weakly to one's own plans (Lichtenstein and Fischhoff 1980, in day0-2026-10.md). |
| Practice bank size | Optional | A | Training studies are mixed: gains in Chang 2016 and Gruetzemacher 2024, none in Martin and Mandel 2025. More questions is not shown to help. |
| Range estimates | Disregard | D | The engine is yes or no in five buckets (R1). A second question type, for practice only. |
| Shared or team forecasts | Later | C | Fatebook's team issues (#74, #81, #100) show its users are workplaces. Blocked on accounts with real users and guideline 1.2 work. |
| Leaderboard | Disregard | B | Ranks self-chosen, self-graded answers: it rewards gaming (D41) and correctness (R8). Prior shows no traction with it. |
| Slack, browser extension, API | Disregard | C | Workplace forecaster tooling. Fatebook's extension draws its most-discussed bug reports (#95, #69, #75). |
| Capture from elsewhere (share extension, Spotlight) | Later | D | Blocked on SDK 58 (D5) and a native target. No evidence of use. |
| Import | Optional | C | Serves forecasters, not the target personas. Imported answers cannot be checked against R5 or R6, so they could not count toward a badge. |
| AI that writes or resolves questions | Disregard | B | D73: no typed words reach a model. Refine was cut as a product problem, not a prompt problem. |
| Widget | Later | C | Blocked on SDK 58 (D5), a native target and a new development build. Three rivals ship one; none shows use. |
| iPad, Mac, Watch | Optional | D | No sign anyone picks a rival for it. |
| Sync with no account | Later | B | "Data lost on reinstall" is a top complaint in the wider set. Needs real numbers on guests and an iCloud path checked first. |
| Privacy label | Necessary | B | The Store pass found the label does not match APP_PRIVACY.md. Beside these rivals it also reads worst in the niche. |
| Decision frameworks, premortem, lessons | Disregard | B | debiasing-2026-10.md §1: premortems are not worth building. A framework ends the 15-second Log. |
| A second look after the outcome | Optional | D | Reckon keeps it out of its own score. One more reminder for a note; no evidence. |
| The differences, said on the store page | Optional | D | Pages with no ratings compete on copy alone. Cheap, but nothing shows copy moves installs here. |
| The search phrases the niche uses | Later | B | Needs keyword popularity from the owner's Apple account, then his naming call. Ranks are from Apple's search API, a proxy. |

**Has, nothing owed** (at 1.2.0): Day-0 calibration exercise; Confidence scale; Due date and reminder; "Can't judge" answer; Changing an answer; Locked predictions; Calibration chart; Headline score; Per-category results; Badges, identity; Count gates and luck; Same-day and padding rules; Export; AI; Share card; Free tier and price.

### Notes

- **Is anyone growing? No, and the evidence is the store's own counts.** The best-rated journals still being updated have one rating each (Futures Study, Reckon, Augur); the most-rated, Foresee (17), was abandoned in June 2023. Of the first 30 results for "decision journal", 27 were released in 2026 and 28 have no rating. Reckon drew 121 Product Hunt points and one rating. Fatebook's last commit is 2026-06-12 and its lead wrote that the team no longer spends much time on it; issues are still filed (October, November 2026), so it is used. Supply is growing; demand is unproven. This is why no row is Important: no rival has enough users for its features to count as evidence.
- **What the rivals' users ask for** (all grade C, small numbers). Fatebook: a phone app, push instead of email, offline use, odds input, uncertainty drawn on the chart (#96), team notifications. Foresee's reviews: probabilities under 50%, teams, and a name that can be found again ("a low-frequency app; I forget what it is called"). Reckon's launch thread: sample decisions to start from, reminders, and the plainer "track record" over "calibration", which its maker agreed is clunky. Fairly Sure already has the phone app, local reminders, offline use, 0–100, luck bars and starter ideas.
- **Rival features that would break a rule if copied as built.** Brier leaderboard (Prior): D44, R8. Confidence revised and scored on the latest number (Futures Study, Reckon, Fatebook): R7, D25. "Mixed" outcome (Reckon): R1, D34. Flipping a claim under 50% (Reticle) and 50–99% scales: D77 and the coverage principle. A "bold call" badge and a card of right calls (Forecall): D23, R8. A score from the warm-up on day one (Reticle): D20, R2. Practice scored beside the journal (Prior): R9. A per-domain read from 3 answers (Reckon): R2, D46. A cap on predictions or a paid chart (Calibrate (Vargas), Prior, Reticle): profile §6. Imported answers that count: R5, R6.
- **What Fairly Sure has that no listing read claims, and whether its live page says so.** Same-day answers unscored: said. Counted deletions, late changes and moved answers; the 24-hour correction window; a rating with its give-or-take; Brier against one's own base rate; weekly and yearly recaps: not said (Brier is in the repo's draft, not the live text). Medals per category that need a track record: said. No cap on predictions: not said, though the page says the free app works offline with no account. No longer unique: the warm-up, the luck range, a share card and the track record beside the slider (all four in Futures Study), and count gates (Reckon, Reticle).
- **The name.** Four store rivals now carry the word: Calibrate: Decision Journal, Calibrate: My Decision Journal, Calibrate: Forecast Journal and Calibr, plus an open-source Android Calibrate and the health company whose mark keeps "Calibrate" out of the keywords (APP_STORE_LISTING.md §0). Fairly Sure's internal ids are not a search problem: Apple indexes name, subtitle, keywords and primary category, not slugs or product ids. The only place a person meets "calibrate" is the support and privacy address (`…/calibrate-app/…`, src/constants/app.ts:120 and 128), a cosmetic overlap the open `fairlysure.app` domain would end. The live search problem runs the other way: the name spends its descriptor on "Calibration Log", a phrase only Fairly Sure uses, while rivals hold "decision journal", "prediction journal" and "forecast journal" by having them in their names. "Fairly Sure" itself returns the app first of two.
- **What changed since competitors-2026-11.md.** New or newly found: Reticle, Reckon, Calibrate: My Decision Journal, Calibrate: Forecast Journal, Calibr, Forecall, Augur, FoMind. Its line that no rival shows "count gates and a luck band" is out of date. Prior is now filed under Games and has never been updated. The app this morning's passes called new, Calibrate: Decision Journal, is version 1.0 from July; the same-named app that is being worked on is Agragami's. And "prediction" alone returns betting apps, but "prediction journal" returns three rivals in its first four results.
- **Does personal prediction tracking stick? The community's own answer is "sometimes, for a while"** (grade C or D: single accounts). Reasons given for stopping: friction in the tool and a novelty that wears off (a Fatebook user, January 2026); payoff only after hundreds of predictions; predictions about one's own behaviour distorting it (Congdon 2022). One four-year, 1,000-prediction record found good calibration on the world and overconfidence about the writer's own behaviour (Grace 2022), which is Fairly Sure's premise from a sample of one. Training studies are grade A and mixed: under an hour of training improved Brier scores 6 to 11% (Chang et al. 2016), a 2024 reanalysis disputes that and the authors dispute the reanalysis, a 153-student app study found modest gains, a 2025 study found none. None tests a phone journal of one's own life.
