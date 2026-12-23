# The owner's notes: the living list

**One list for every note the owner sends** (UI, wording, bugs, store), kept current with every review and
release. Read it before planning any release. Started 2026-11-25 (#1–#34); each row's full history is in git
(`git log -p -- docs/design/OWNER_NOTES.md`).

**How it's kept**
- Every note gets the next number and keeps it forever: other docs and code cite them ("his note #54"). A
  re-sent note gets no new number; the change log says it was re-checked.
- An open note keeps a row with what's left. A shipped or closed note is kept as one line under *Shipped*; a
  dropped one as one line under *Won't do* with his reason (compacted at his request, 2026-12-06).
- **Status:** *Open* · *Planned x.y.z* · *In x.y.z* (built, not shipped) · *Shipped x.y.z* · *Verified* (seen
  on his iPhone) · *Owner* (his action, no code) · *Won't do*.
- The main session updates it with every release, review and new note, with a line in the change log.
  HANDOFF.md points here. Phone checks: `docs/HUMAN_VERIFICATION.md`; *Verified* only when he reports it.

**Now (2026-12-09):** 1.2.0 (build 24) is live. 1.2.1 is in progress (billing wording, the Device ID privacy manifest, the app preview). The
campaign links are paused at his word (#66).

---

## Open and planned

| # | Note | Status | What's left |
|---|---|---|---|
| 2, 3, 4 | Insights for a new user (#2), axis titles on the chart (#3), dots that read at a glance (#4); D85 | In 1.2.0; his checks passed on build 24 (12-07) | His phone checks; his look before release. |
| 8, 9, 10, 13, 14, 15, 16, 25, 26, 27, 29, 31, 32, 34 | The You page (`YOU_REDESIGN.md`): less text (#8, #16); Share above the Plus ad and one Share button, on You and Insights (#9, #10); account at the bottom (#13); profile summary (#14); System / Light / Dark (#15, D84); a Plus page (#25); Usage stats under Advanced (#26, #27); Categories as a row (#29); Privacy (#31); grouped like WhatsApp (#32); a Notifications page (#34) | In 1.2.0; his checks passed on build 24 (12-07) | His phone checks; his second look before release ("I will take another look before release", 12-04). |
| 43 | Largest text sizes clip, words break mid-word | In 1.2.0, build 23; tests only | A simulator or the phone has to see it. Left: Log's Save footer is tall at the largest size. |
| 54 | Notifications: one switch, iOS's setting included | First part shipped 1.1.3 (below); the one switch In 1.2.0; his checks passed on build 24 (12-07) | Phone check against real iOS permission. The app can't change iOS's setting, so after a no the switch opens iOS Settings. |
| 59 | Categories more iOS-like: Edit, a page per category, swipe | In 1.2.0; his checks passed on build 24 (12-07) | Phone check: Edit, swipe to Hide or Show, Delete only for an added category with nothing filed. |
| 61 | The share card's strip is ambiguous | In 1.2.0; his checks passed on build 24 (12-07) | The card says its read in one sentence (D86); the text share keeps its squares. His look before release. |
| 64 | Reminders show the prediction's words | In 1.2.0; his checks passed on build 24 (12-07) (D87; partly reverses #23) | A switch, off by default, never while the app lock is on. The policy and support pages publish with 1.2.0. |
| 45 | Retake the six App Store screenshots | Owner; a gate on 1.2.0's submission | Retaken 2026-12-06 from the 1.2.0 screens (`screenshots/store/final-1206/`; an optional `07-you`, his call). He uploads them on the 1.2.0 version page before Add for Review. Shot list: `APP_STORE_LISTING.md` §5. |
| 11b | Subtitle and promotional text to the new slogan | Owner | At 1.2.0's submission: confirm the subtitle "Learn when to trust your gut", paste the medal promo line (`APP_STORE_LISTING.md`). |
| 63 | No installs or impressions; a campaign once the UI is revamped, the You page first | Paused at his word, 12-09 (#66); was planned after 1.2.0 (Owner) | 1.2.0 is live with the new screenshots. #7’s prices are met (12-05). Plan: `GROWTH_AND_MONETIZATION.md` §0 and §7; nothing is posted. |
| 49 | Coach more personalized, not a list of categories | Order and voice shipped 1.1.3 (verified build 21); the rest after 1.2.0 | D81 (`research/coach-next-2026-11.md`): (a) cite a drift or the weakest weekday only beyond luck; (b) give the Coach the per-range counts and the app's "furthest off" (the privacy policy §3 first). |
| 50 | Coach insights as cleaner cards (Airbnb as a reference) | Planned after 1.2.0; proposal for his call | D82: a small drawn picture of said against happened in the lean colours, a headline in counts, "Next time" as its own row, no new hue. He reviews a mock first. |
| 52 | A short survey at the start; Coach guides by that focus | Open; proposal for his call, after 1.2.0 | D83: no start survey; one optional "Focus" on the Plus page when Coach is first turned on, sent as a built-in category id. |
| 53 | Warm-up: are ten questions needed; is it worth it as the introduction | Count: Open | Decide from started and finished counts once real installs arrive (`/live-review`). Carry-over: *Won't do* (below). |
| 5 | Insights: less, or move under You? | Open, after 1.2.0 | A tab decision (D3), now that #2–#4 slim Insights. |
| 21 | Categories replace Insights for now? | Open, with #5 | |
| 17 | A due date of today | *Won't do* for now (below); re-raised 12-02 | A `/design` pass on D41 is his to call. |
| 66 | "Pause the campaign links for now, I don’t really want to create a new campaigning social media nor posting on current ones" (12-09) | Owner; paused | No links made, nothing posted. `launch-<place>` was proposed for his own links (`ct` must not start with `share-`, which the in-app share link uses). Store-page tools and the in-app share loop stay. |
| 67 | An app preview video for the store page (12-09) | Made, waiting on his viewing and on version 1.2.1 | `screenshots/store/preview/fairly-sure-preview-v3.mp4` and `-v4.mp4` (v4 only changes the end line to "Plus is an optional subscription."; its wording is his to approve). Real simulator footage, 28.27 s, silent. Nobody has watched it play. He uploads it with 1.2.1 and sets the poster frame (`APP_STORE_LISTING.md` §5). |
| 68 | "You should design a script with seamless animations and transitions for demonstrating for the app review. This should take a lot more research and analysis for common trends for apps that perform well on the market." (12-12) | Made (v2, 37.8 s, without the "What changed" sheet), waiting on his viewing | `research/review-recording-script-2026-12.md`: one take of the `so-far` profile, about 62 s, nine captions, the app’s own motion as the only transitions; 14 comparable previews measured (85 of 99 comparables ship none). Cut to the four features a reviewer cannot reach at his question ("what is the reason for needing a 60+ second screen recording?"). Recorded on the cloud simulator on his yes (17 of 30 minutes): `screenshots/store/preview/fairly-sure-review-1.3.0-v1.mp4`. It shows the digest but not a tap on it. He watches it, then attaches it under App Review Information. |
| 69 | The "What changed" sheet: "I think the paragraph should be more organized, right now it just looks like a flood of text." (12-12, build 27) | Built (7121294); "pass for now" on the development build, 12-12 | The same content as a lead line, three points and two short lines. Ships in the next build. |
| 70 | "I also don’t think the streak should be a setting under notifications." (12-12) | Built (7121294), on Appearance; its place still his call | He asked (12-12): "Do you think streak and daily goal should be under appearance or something else? I’m wondering if we need another category of settings … for app feature settings?" The main session’s answer: stay on Appearance under a "Today" header for now; a category of its own once there are two or three such switches. |
| 71 | You page: "On, System, Passcode on … should be aligned right so they are against the right arrow please." (12-12, his screenshot) | **Reopened 12-13: the fix broke the labels** (build 28); being fixed again | A bug on the iPhone only: the value did not fill its space. Web showed it right. Ships in the next build. **12-13, build 28:** every You row with a value lost its label ("you can see that You Appearance is missing completely, and the original Privacy, Notifications, category labels are gone"; "Fairly Sure Plus category label disappears after purchasing"). Cause: on native, `flexBasis: 'auto'` does not undo `flex: 1`, so with the grow set to 0 the label box was 0 wide; web and Jest hide it, and the development-build look checked only the values. |
| 72 | "I’m confused what the purpose of the lock is in the first place. If it is an emphasis on privacy, do other apps have the same?" (12-12) | Answered in the session; open | Optional, off by default (D64). Whether it stays, now that iOS can lock any app from the Home Screen, is his call. |
| 73 | "In the future we want streaks to be a core part of the app logic, not a supplementary display setting." (12-12) | Open; direction for 1.4.0 or later | Today the streak is derived on read, can be hidden (D59) and gates nothing. Making it core is a `/design` question (what it would drive, and what happens to the hide switch, which then stops being a display setting). Its place on Appearance under "Today" is for 1.3.0 only. |
| 74 | Badges: "I am rethinking if we need to add more clearer colors for each of the badges, or maybe redefine and reiterate on the design so that they can be more expressive. They don’t need to match the exact app icon." (12-13) | Open; a `/design` question, 1.4.0 | Today a chip is grey for Getting started, Bronze and Silver, gold for Gold, ink for Platinum (DESIGN_SYSTEM §7.4), and the brand has no hue (D33): colour means over, under or on the line. Medal colours would be a new meaning for colour and need a line in DESIGN_SYSTEM §2 first. |
| 75 | "The Insights tab has WAY too much text. At least separate into categories or collapsible options, you decide based on best judgement please." (12-13) | Built on the branch (89672e3, D94), web only; for build 29 | His call was mine to make (decide and continue): folds, no word changed; on Plus 740 words to 393. Joins #2–#4 and the plain-warm-less-text rule. |
| 76 | Insights, after build 29's checks: "I am unsure if coach should be higher overall"; "I'm wondering if the collapsed explanations should also be in You -> Help -> How scoring works. Or below at the bottom of the page? That way the graph can lie directly under the numbers so the natural opening of the page has as little word clutter as possible." (12-18) | Built on the branch (c6fa21c, D95), web only; for build 30 | Three designs and a mock A/B test at his word (12-18): chart first won (6 of 9 first, never last); the read as headline lost (8 last); two pages was calmest but hid the categories. Adopted: number, bar, the points line as the link, since last week, the chart; counts sentence under it; the count and fine print close the record; the chart's folds get chevrons. The Coach stays below the categories. His to decide still: Share's distance down the page, "too sure" against "Overconfident", the Plus card's length. `research/insights-layout-ab-2026-12.md`. |

## Shipped

**1.1.1** (seen on a simulator, not on his phone; #7a seen live, #33 not reachable there): #1 due dates in words (D78) · #6 medal badge names (D80) ·
#7a "Try again" when plans don't load · #11 slogan on the cards, "Learn when to trust your gut" (D80) · #12 "Got
a friend's card?" removed (D79) · #18 a custom date opens the calendar at once (D78) · #19 "Add" for a new
category · #20 a new category's emoji fixed (D78) · #22 "Pick a date" opens at once · #23 reminders show no
words (D79; partly reversed by #64) · #24 Practice kept as Trivia, its reminder gone (D79) · #28 "+" on Today
only (D79) · #30 "Hide the words" removed (D79) · #33 "due today by 11:59 PM" (D80).

**1.1.2** (build 20):
- #7 Plus prices for a new user: products attached; three prices seen on the live app by him (12-05).
- #36 Coach figures rounded; #37 a weekday card no longer headed by a category (server deployed 11-26).
- #39 Warm-up slider fits at iPhone 17 size; verified on his iPhone, build 20.
- #40 no reminder promised before iOS allows · #41 "Answer it now" note by its button · #42 Sign in's gap closed.
- #46 Sign in in one sentence · #47 Usage stats as a titled row under sign-in · #48 the keyboard keeps the field
  in view · #51 an intro page before the Warm-up; all verified on his iPhone, build 20.

**1.1.3** (build 22, passed review 2026-12-06):
- #38 a number to try in Coach's advice; replaced by #60.
- #44 Coach drops tier, rank, medalist, trophy and "level up" words.
- #54, first part: the switch asks iOS; "Open Settings" under it after a no; verified on his iPhone, build 21.
- #55 "Answer it now" opens Resolve directly; verified on his iPhone, build 21.
- #57 the Post card is crisp · #58 the share key on two set lines; both verified on his iPhone, build 21.
- #60 Coach's suggestion holds no number; verified on his iPhone, build 21 (12-03).
- #62 recap cards follow dark mode; verified on his iPhone, build 22.

**Closed without a change:** #35 Annual's free month: shows for a new account; verified on his iPhone, build 19 ·
#65 Annual's free month not shown to an Apple ID that has subscribed before: kept as D62 has it, "the logic in build 24 makes sense for the time being" (12-07; a change that named it to everyone was built and withdrawn) ·
#56 Plus stays after sign-out and reinstall on TestFlight: expected (the Apple account owns the purchase;
deleting the RevenueCat customer resets it).

## Won't do

- #17 A due date of today: an answer on the day it's logged isn't scored (D41), so it couldn't count (his call, 11-25).
- #53 Carry the Warm-up's number to the next question: each number must be the person's own (D13, D77); a
  carried one anchors the next and lets ten taps of Next make a verdict about a preset.

## Release plan

1. **1.1.2** (build 20, live by 12-04): #7, #36, #37, #39–#42, #46–#48, #51.
2. **1.1.3** (build 22, passed review 12-06, without the new screenshots): #38, #44, #49 (order), #54 (first part), #55, #57, #58, #60, #62.
3. **1.2.0** (build 24, checks passed): #2–#4, #8–#10, #13–#16, #25–#27, #29, #31, #32, #34, #43, #54, #59, #61, #64.
   Before Add for Review: his phone checks, the policy published (push `master`), the screenshots (#45), the store text (#11b).
4. **1.2.1** (billing wording, Device ID in the privacy manifest, the app preview #67): built (26), never submitted; folded into 1.3.0 at his word, 12-12.
5. **The campaign** (#63): paused at his word, 12-09 (#66).
6. **1.3.0** (built and reviewed, 12-12): leans read range by range, the So far line, the digest that announces the week and the Your week row, What leaves this phone, Rate Fairly Sure. The Coach ships as it is (his call, 12-12).
7. **1.4.0:** first the Coach's redesign (the app writes the words, the model only chooses), then the rest of the Coach work (#49, #50, #52), then the tab question (#5, #21); streaks as part of the app's logic (#73).

## Change log

- **2026-12-23:** his answers: B into 1.3.0 ("poor UI choices as blocking"), the joining line off, a palette
  test, the chevron cue liked. Built: D96 (rows), D97 (fold cue, the Saved pill), D98 (counts list), D99 (no
  range palette; the legend names the dot colours), after a second mock A/B round. Waiting on him: the palette
  result, a build 31, the medal meaning line.

- **2026-12-22:** he asked for three chart options with A/B tests, colour on the range counts and counts
  list with a condensed view, badge alternatives, category colours and fold motion. Prototyped and tested
  (`research/chart-ab-2026-12.md`): the row-by-row chart first for 8 of 9 simulated users. Waiting on his
  calls; nothing built for release.

- **2026-12-18 (later):** #76 built as D95 after three designs and a mock A/B test; he asked that UI design
  work always get one ("run AB tests always for UI").

- **2026-12-18:** build 29's seven phone checks pass. New #76 (Insights: the chart under the number, where the
  explanations live, the Coach's place).

- **2026-12-13:** his report on build 28. #71 reopened: the alignment fix took the labels off every You row
  with a value (a native-only flex trap). New #74 (badge colours), #75 (Insights has too much text). The app
  opened empty until he signed in, and no "Your week" row showed: both being looked into.

- **2026-12-12 (the recording and the release gate):** #68 made (43.5 s, waiting on his viewing) after he asked why it needed 60 seconds; it was cut to the four features a reviewer cannot reach. The gate: NO-GO for the App Store only because nothing has run on his iPhone; a production build to TestFlight may go ahead on his word. The record audit found the Coach rule "no comparison with the overall rating" leaking, which he had been told held; it is fixed and re-reviewed. For his call: a What's New line for the range-by-range leans; a second demo account with seven answers; the `Claude-Session:` trailer on commits.

- **2026-12-12 (his answers on the review):** the Coach ships in 1.3.0 as it is ("A agree with your decision for now"); its redesign, where the app writes the words and the model only chooses, is the first work of 1.4.0, ahead of #49, #50 and #52. A recording for App Review is wanted, scripted with care for motion and joins and grounded in what well-performing apps do ("you should design a script with seamless animations and transitions"). The local commits were rebuilt without his two draft files ("Clean up the commits"); nothing had been pushed.
- **2026-12-12 (the review he called on 1.3.0's code):** code and policy ended clean; every number, lean and count held; the Coach's wording checks were at risk in every round and cannot be closed by word lists. Decided by the main session, for his eye: the Coach never ranks categories, names one category per card and never compares a category with the overall rating; a category with no single lean gets only plain statements of its figures; the notice begins "In a week with a scored answer…"; the privacy page's Coach line reads "…or longer if the law requires it or to protect against harm." Asked and open: the Coach in 1.3.0 (ship as it is, off until redesigned, or hold for app-written cards); a screen recording of the So far line and the Your week row for App Review; his two draft files in local history.
- **2026-12-10:** his decisions on the 1.3.0 plan (`research/plan-1.3.0-2026-12.md`): Coarse Location yes (RevenueCat's IP country), range by range decides a lean (D89), 1.3.0 aims at the New Year window, positioning stays self-knowledge in Productivity (D88). One name for the overall number is open: he asked for a recommendation ("rating"; cards say "Calibration rating").
- **2026-12-10 (later):** he approved the four new lean sentences of `research/design-1.3.0-leans-coach-2026-12.md` (Furthest off both ways and "On average…", the recap's "no clear lean in any one range", Trends' "overconfident on average") and called the record and policy auditors on both 1.3.0 designs. Then: he approved the "So far" line and the digest's recap sentence as designed ("the most condensed and concise way to represent the weekly recaps"; "probably fine"), and "rating" as the one name, with the worry that it may feel formal (D90: always "your rating", in plain sentences). D numbers for the "So far" line, the announced recap and the Coach's gate wait for the two audits.
- **2026-12-10 (audits):** the record audit found two Coach blockers in the 1.3.0 designs and ruled out the bare hit count he had approved ("So far: 4 scored, 3 happened."); rulings in `research/design-1.3.0-audit-rulings-2026-12.md`. His answers: the paywall's new Trends wording is fine; the policy notice "should not matter too much" at about 5 installs, build it as a test and put the digest change in it; yes to the server holding back "well calibrated" Coach cards from older builds (as the main session read his "3. Yes").
- **2026-12-09:** 1.2.0 (build 24) is live. New #66 (the campaign links paused, his words) and #67 (the app preview video, v3 and v4, made, waiting on his viewing and on 1.2.1); #63 says paused. 1.2.1 begun on `builder/1.2.1`.
- **2026-12-07:** build 24's phone checks passed ("the fixes all pass"). New #65 (the paywall hides Annual's free month from his sandbox Apple ID): a fix was built, then withdrawn at his word; D62 stays. Build 24 is the one to submit.
- **2026-12-06, compacted** at his request ("reduce context needed"): shipped notes to one line, the change log
  from 12-04; every number kept, the full rows in git. Brought up to date on the way: 1.1.3's notes read
  Shipped, #45 says retaken 12-06, #50 waits for after 1.2.0 (his call of 12-06).
- **2026-12-06, build 23:** 1.2.0 (23) built by him from be4a9ef and uploaded to App Store Connect (submission
  45dc8593). His phone checks on TestFlight next.
- **2026-12-06, the gate** (BUILT_LOG 221): one blocker fixed (#54: allowing notifications in iOS Settings
  scheduled nothing until a restart); the six screenshots retaken (#45).
- **2026-12-06, later:** "Go with your recommendations": #64 built as a switch, off by default (D87); #49, #50
  and #52 wait for the version after 1.2.0; #43's rest built.
- **2026-12-06:** 1.1.3 passed review without the new screenshots, so #45 moves to 1.2.0; `submitted-1.1.3` at
  47824a4, `master` pushed by him. Re-sent #49–#52 (re-checked, nothing new); new #64.
- **2026-12-05, later:** #7 done (three prices on the live app). #2–#4, #61, and #9 and #10 on Insights join
  1.2.0 ("Sure you can add these"); release checks wait until right before submission.
- **2026-12-05:** the You page built on `builder/1.2.0` (#8–#10, #13–#16, #25–#27, #29, #31, #32, #34, #59,
  #54's rest); web only.
- **2026-12-04:** 1.1.2 (build 20) is live. New #63: the campaign waits for 1.2.0's You page, not 1.1.3.
