# Handoff

What a new session needs to pick up the work. Overwritten each PR; the history is in git.

## Built for a build 31 (2026-12-23): Insights' rows, the counts list, the fold cue (D96 to D99)

- Branch `claude/hopeful-fermat-x4fwpe` (pushed): builder/1.3.0 plus this work. **Build 30 is still the one with
  Apple; none of this is in it. A build 31 is needed and waits on his confirmation of the exact command.**
- His words, 12-22: "Build B to go into 1.3.0 ... i view poor UI choices as blocking at this point"; the joining
  line may go; a palette for the ranges, with A/B testing and research; "I do like the chevron cue".
- **D96:** Insights' chart is rows, one per range (`RangeRows.tsx`); the scatter stays on the Warm-up and trivia
  without its joining line. **D97:** a fold's chevron turns and what it opens fades in; the "Saved, due …" pill
  fades; no height animation. **D98:** the counts list is one drawing per list, the gap to the expected mark in
  the lean's colour. **D99:** no palette for the ranges; the legend names the dot colours drawn. Decided by the
  main session on the tests he asked for; **he has not yet seen the palette result or the final counts list**.
- Evidence: `docs/design/research/chart-ab-2026-12.md` (two mock A/B rounds, nine simulated users each) and
  `chart-ab-2026-12/review.html` with every capture and three recordings.
- Full check: see the line below. One suite is flaky under load here and on build 30's code alike
  (`src/supabase/auth.localOnly.test.ts`, "a refresh started later", 1 failure in 8 runs on 8c21959).
- **Web only: nothing native has seen any of it.** No review was called. His phone list:
  `docs/HUMAN_VERIFICATION.md`, "Next: 1.3.0 (31)". The store's Insights screenshot is to be retaken.
- Not built, his call: a line per medal saying what it means (How scoring works → Badges; wording to the record
  auditor first); category colours (recommended no); the later motion cues (segments, Save, switch rows).
- Left: "See what’s here so far" turns its chevron but its content does not fade (a wrapper there breaks a D95
  layout test); `FoldBody`'s `fades` prop is unused; a pressed row is `surfaceSunken` under lean marks for a
  moment; the folded key explains the colours while calibrating though the legend withholds them (as the old
  chart's key did); the same record can be dots at 402 pt and bars at 320 pt; `scripts/web-serve.sh stop`
  leaves Expo running on Linux (`docs/tooling-notes.md`).
- The 12-18 test's captures (`.tooling/ab95/`) and the review recordings are git-ignored on his machine; a
  cloud session cannot show them.

## 1.3.0: the release gate says NO-GO for the App Store, GO for a production build to TestFlight (2026-12-12)

- **BUILD 30 IS UPLOADED (2026-12-18, his `eas submit`)**: submission
  `f4a4d296-b1c9-48f7-bf26-d3a7d5453c04`, with Apple for processing. Next: his five Insights checks on the
  phone (`docs/HUMAN_VERIFICATION.md`, "Now: 1.3.0 (30)") and Apple's processing email.
- **BUILD 30 IS BUILT (2026-12-18): 1.3.0 (30), production, from 17f6534**, id
  `111642c2-971c-48e9-8e7e-1ec84b9cfa82`,
  https://expo.dev/accounts/tapjason/projects/calibrate/builds/111642c2-971c-48e9-8e7e-1ec84b9cfa82. He
  confirmed the exact command ("Yes, build now"). Pre-flight: tree clean but for his two drafts;
  `check.sh --release` exit 0 (299 suites, 7,932 tests, doctor 20/20, no drift, bundle 7.48 MB, both public
  pages 200); `tapjason`; the three production env names; no native change or migration since 29. Charged
  ($3.00 of additional usage this period). No release gate was run on D95 (a layout re-order, no reviewer
  called). **Next: his `eas submit --id`, then the Insights checks in `docs/HUMAN_VERIFICATION.md`, "Now:
  1.3.0 (30)". Build 30 replaces 29 as the one to submit.** What led to it: After build 29's checks he asked for Insights' layout
  to change before launch ("Fix the insights layout in the next build. I think this is needed before the actual
  campaign and launch"), then for 2 to 3 designs and a mock A/B test. Done: D95 (c6fa21c), chosen over two
  prototypes by nine simulated users (`docs/design/research/insights-layout-ab-2026-12.md`; branches
  `proto/insights-a`, `-b`, `-c` kept, local); two new playtest profiles (6952e04). Full check passing at
  c6fa21c (exit 0; 299 suites, 7,932 tests). **Web only: nothing native has seen D95.** Then on the phone Insights only (the chart whole on
  the first screen, the points line opening How scoring works, the two chart folds, the count and "More about
  your record" above Share, largest text on the lead line) plus the update over 29. Build 29's GO below stands
  for everything else. The store's Insights screenshot is to be retaken from the new layout. He may still
  prefer another design: asked 12-18.
- **THE GATE IS GO FOR THE APP STORE ON BUILD 29 (2026-12-18).** His phone report on 1.3.0 (29), installed over
  28: all seven of the short list pass (the update kept data, settings and Plus; You's labels; Insights' folds;
  the Badges sentence ends in "category.", the last-line fix's first native look; the digest with the week's
  counts, its tap and the Your week row; a due-day reminder and its tap; a Coach request against the function
  deployed 12-16). Not run on 1.3.0, left off at his request for a minimal list: the largest text, VoiceOver,
  the offline launch, the digest from a cold start, with the lock on or over an open Share, purchases, the
  fresh-install run-through. Still his before Add for Review: Apple's processing email, the v2 recording, the
  policy page live (the main session sets Effective and merges to `master` on his word; he pushes), the demo
  account re-seeded that day, the version page with build 29. **Open with him:** his note #76 (Insights: the
  chart straight under the number, explanations out of the way, the Coach higher?); whether it goes into 1.3.0
  as a build 30 or into the next version is his call, asked 12-18.
- **BUILD 29 IS BUILT (2026-12-13): 1.3.0 (29), production, from 4d8ff4e**, id
  `5ae9c614-654c-49fa-95d8-d805c901f54c`,
  https://expo.dev/accounts/tapjason/projects/calibrate/builds/5ae9c614-654c-49fa-95d8-d805c901f54c. Pre-flight:
  tree clean but for his two draft files; `check.sh --release` exit 0 (299 suites, 7,911 tests, doctor 20/20,
  no drift, bundle 7.48 MB, both public pages 200); `tapjason`; the three production env names; no native
  change or migration since 28. He confirmed the command and so waived a full gate for this TestFlight build
  (the narrow review since the gate was clean); the build was charged (past the period's credits). **Uploaded
  to App Store Connect by him (12-13, submission `8a60f065-ef02-4306-8042-d1038e1aa15b`)**; the "Apple 401"
  lines in that run are only the skipped TestFlight group setup (it wants an Apple ID sign-in), not the upload.
  The last-line text fix gets its first native look on this build. The gate for the App Store is still to be
  recorded as GO once his phone checks pass: **the list in `docs/HUMAN_VERIFICATION.md`, "Now: 1.3.0 (29), the
  short list"** (seven with the Coach; he asked for a minimal list, 12-15; what it leaves off is named there).
- **BUILD 28 MUST NOT BE SUBMITTED (2026-12-13).** His phone report: every You row with a value has no label
  (7121294's alignment fix; on native `flexBasis: 'auto'` does not undo `flex: 1`, so the label box was 0
  wide; `app-profile.md` §18). Fixed in 5849c74 with a scan test (`src/components/nativeFlex.test.ts`); full
  check passing (297 suites, 7,858 tests); **not yet seen on any native screen**. A build 29 is needed and is
  charged (97% of the period's credits used), so everything going into it is to be looked at natively first:
  the development build on his phone (it shares the bundle id with TestFlight, so installing one replaces the
  other) or a cloud simulator session with the `dev-simulator` build and Metro (needs his yes).
- **The owner-called review of the diff since the gate (2026-12-13): no blocker.** code-reviewer (two rounds,
  CLEAN): the label fix is right in every row state (checked against Yoga in `node_modules`), no other
  instance of the trap, no test weakened; two touch-target overlaps on Insights, fixed. record-auditor (two
  rounds, R2 holds): no score, badge, lean or count changed and nothing became unreachable; a category under
  20 was folding its count to go, fixed (only a row past the gate folds). Fixes in 3f426b4; full check
  passing (298 suites, 7,895 tests). Left for 1.3.1: "What does this mean?" and "More about your record"
  overlap by 4 pt while the rating is locked (as at 9dc7231); Trends' five fold titles are buttons, no longer
  headings.
- **Cloud simulator session, 2026-12-13 (his yes), 12 min 2 s, stopped** (`01a27168`; dev-simulator build
  `1eed9b2f`, Metro on 8082, today's code at 3f426b4; demo record, Plus previewed; screenshots in
  `.tooling/sim29/`). **Seen native for the first time:** You's rows with a value show their labels, values
  against the chevrons, light and dark, and stacked correctly at an accessibility text size after a clean
  start; Insights' folds closed and open (a category row, a Trends list), closed again after leaving the tab
  with no gap, "How badges work" opening the Badges section. **One defect found:** in How scoring works →
  Badges the opening sentence's fourth line ("category.") is not drawn (frame 87.99988 pt for four 22 pt
  lines); the sheet's code is the same as 1.2.0's, so it is probably live. He is to look at it on build 28
  (You → Help → How scoring works → Badges).
- **That defect's cause and fix (c40325a, 0647f93; code-reviewer rounds 3 and 4, CLEAN).** React Native 0.83
  draws a Text into a container exactly its frame, and Yoga's pixel-grid rounding at 3x can leave a text
  frame a float step short (88 − 2⁻¹³ between 1,024 and 2,048 pt down), so TextKit does not lay out the last
  line; 0.88 adds 0.001 to the measurement, 0.83 has no tolerance. `src/components/ui/lastLineSlack.ts` adds
  `paddingBottom: 0.001` to text styles on: How scoring works, What leaves this phone, the "What changed"
  sheet, Insights' components, the settings rows, the fold toggle, section headers, `PredictionCard`, the
  paywall, the under-13 page, the Warm-up result and `Button`'s label. Not in `type` (a `paddingBottom` beats
  `padding`); no share card touched. Also: You's rows stack from Extra Large below 360 pt (`stackAt` 1.1).
  Full check passing (299 suites, 7,911 tests). **The fix has not been seen on a native screen**: to confirm,
  the Badges sentence must end in "category." (a second simulator session needs his yes, or the phone).
  Not covered: text deep on other long screens; the app-wide cure is React Native 0.88 or a patch, 1.4.0.
- **Build 29's app code is 0647f93** (4d8ff4e adds docs only). Next: the short list on his phone.
- **From that report.** (1) The app opened empty until he signed in: he had deleted and reinstalled build 28
  (his word, 12-13), so it was a fresh install working as designed; D13 (data kept over an update) is still to
  be run, on build 29 over 28. (2) Still open, no "Your week" row: the row follows only a digest carrying the
  week's counts (`announcedWeekRecap`: scored 0 in the announced week means no row); he has been asked which
  digest he got.
- **Built for build 29 (89672e3, D94, his note #75, "the Insights tab has WAY too much text"):** Insights folds
  its long parts with no word changed: the chart's caption into "How to read this chart", the badges intro
  replaced by a "How badges work" link, each category row's next-badge line shown on a tap, Trends' five
  sub-sections as closed folds (`src/components/ui/FoldToggle.tsx`). On Plus, 740 words to 393 and 3,060 pt
  to 1,985 (demo record, 402 pt). Full check passing (297 suites, 7,884 tests); web screenshots at 402 and
  320 read by the main session (`.tooling/insights-d94-*.png`); **nothing native has seen it**. BUILT_LOG row
  230. A narrow review of the diff since the gate (code-reviewer, record-auditor, over 9dc7231..HEAD) is
  was called by him (12-13: "we should definitely proceed with the review, and also run a cloud simulator
  session"): code-reviewer and record-auditor first, fixes, then one simulator session on the final code.
- **The privacy policy was read line by line (policy-auditor, 12-13): no must-fix.** Six clarifications are on
  the branch (9e68a3f), unpublished. It must be live on or before the release day (the sheet links to it).
  OpenAI's DPA is still unsigned (his).
- **The Coach is deployed (he ran `npx supabase functions deploy coach --yes`, 2026-12-16)**: `supabase/functions`
  as committed, last changed in 68f8f49, `WITHHOLD_UNREAD_CALIBRATED` on. A request with no sign-in gets 401, so it
  is up and still closed to strangers. **No real Coach answer has been seen from it yet**: his one request on Plus
  (D7), and the demo account's re-seed, are still owed.

- **The gate, at 68f8f49** (`check.sh --release` passing: 296 suites, 7,847 tests, expo-doctor 20/20, no drift,
  bundle 7.47 MB, both public pages 200; log `.tooling/check-1.3.0-release2.log`). Code review (release mode,
  against `submitted-1.2.0`): CLEAN; no migration edited, no id or identity value changed, analytics closed,
  the upgrade from 1.2.x read through. Policy audit: no FAIL. Release audit: no blocker in code, config or
  bundle. Web playtest: works, no app-code bug, no console error. Record audit: every rule holds bar R12, the
  accepted state; **it found one rule the owner had been told was structural leaking** ("above your calibration
  rating" on a category card), fixed with two neighbours in 68f8f49 and re-reviewed clean (one prompt line
  followed from that re-review). No sim-playtester run: no preview build of this commit exists. BUILT_LOG row 229.
- **Production build 27 of 1.3.0 is finished on EAS** (2026-12-12; build `d754bf1b`, from 9dc7231; he typed the
  command himself: "eas build --profile production --platform ios"; docs-only commits since). **Uploaded to App Store Connect by him the same evening** (`eas submit … --id
  d754bf1b-…`; Apple is processing it for TestFlight). That is an upload, not Add for Review: no
  `submitted-1.3.0` tag yet. Nothing has run from it yet; his phone checklist for it was given in the session
  (the notice on update, the digest's delivery and its tap four ways, the row, What leaves this phone, Rate,
  Share as text, the largest text, VoiceOver on the row) and its results are to be recorded here and in
  `docs/HUMAN_VERIFICATION.md`. He should read Apple's processing email for ITMS-91053.
- **Production build 28 of 1.3.0 is finished on EAS** (2026-12-12; build `126d4b59`, from 8584344; he ran the
  command himself after `/build production`'s pre-flight: release check passing, 296 suites, 7,851 tests, no
  native or migration change since 27). It adds what his phone report on build 27 asked for (7121294, 8584344):
  a You row's value against the chevron, the "What changed" sheet as a lead line, three points and two short
  lines, "Streak and daily goal" on You → Appearance under a "Today" heading. The gate's reviewers have not
  read those four changes; he built on that footing. **Uploaded to App Store Connect by him the same evening** (processing for TestFlight; not added for
  review, so no `submitted-1.3.0` tag yet). Nothing has run from build 28 yet.
  EAS says 97% of the plan's build credits are used this period: further builds are charged.
- **The recording to attach is v2:** `screenshots/store/preview/fairly-sure-review-1.3.0-v2.mp4` (37.8 s; v1
  without the "What changed" sheet, whose text changed; 12 cuts, each between identical still frames; rebuild
  with `bash screenshots/store/preview/review130/tools/make.sh`, v1 with `REVIEW_VERSION=v1`). The main
  session read its first contact sheet (no sheet, no dimmed Today); nobody has watched it play. The review
  notes say "A recording of the digest, the row and the So far line is attached" (3,976 of 4,000 bytes).
- **Why NO-GO for the App Store:** nothing in 1.3.0 has run on the iPhone. **Why a TestFlight build may go
  ahead:** no blocker in code. Next: `/build production` once he confirms the exact command, then his phone
  checks on that build (`/device-check`).
- **Before submission, the owner's, in order:** (1) **1.2.1 was never submitted** (the owner, 2026-12-12: "1.2.1 is at prepare for
  submission, so I can ignore it for now while we move on for 1.3.0"): no `submitted-1.2.1` tag; on its version
  page he changes the version number to 1.3.0 and selects **build 29** (the main session's understanding of App
  Store Connect, not read from Apple), and the app preview waiting for 1.2.1 goes up with 1.3.0 after a look
  against 1.3.0's screens; What's New carries 1.2.1's one line as its fifth; read Apple's processing
  emails for builds 25 and 26 for ITMS-91053; (2) the production build and his `eas submit`; (3) on the phone:
  **tap a delivered digest** (warm, cold start, lock on) and see Share open on This week, since the review notes
  say it does and no device has shown it (else "Its tap, and" comes out of the notes), plus the other checks
  listed below; (4) watch the recording, then attach it (or its sentence comes out of the notes); (5) publish
  the policy page with Effective set to that day, **before submission**: the notice's link opens the live
  page, which still says the digest shows only how many are open; (6) (deployed 12-16, see above) `npx supabase functions deploy coach`
  after confirming `WITHHOLD_UNREAD_CALIBRATED`, then seed the demo account and make one Coach request;
  (7) App Store Connect: What's New, the notes (3,976 of 4,000 bytes), the label's nine types, the screenshots
  (taken from 1.2.0 on 6 December; Today and Insights have changed), subtitle and promotional text.
- **His calls, none blocking:** one more What's New line for D89 ("Your chart, cards and recaps now read a lean
  range by range, so they agree."); a second demo account seeded with the `so-far` profile so a reviewer can
  reach the So far line live (about 100 bytes of notes); "It can be wrong." on the Plus teaser's sample;
  History's "happened" counting a same-day answer where Today's does not (5 against 4 on the `so-far` profile).
- **Commits from this session carry a `Claude-Session:` trailer from 68f8f49 on** (the harness asked for it
  once remote control was on); the `Co-Authored-By` line stays out as he asked. He may want that trailer out too.

## 1.3.0 is built and reviewed; the Coach ships as it is, its redesign is first in 1.4.0 (2026-12-12)

- Branch `builder/1.3.0`, from `builder/1.2.1` (1.2.1 build 26 was uploaded and never submitted, so there is no
  `submitted-1.2.1` tag and nothing is merged; 1.3.0 carries it). Nothing pushed. `app.json` says 1.3.0.
- The plan: `docs/design/research/plan-1.3.0-2026-12.md`. The designs and what three record-audit rounds and
  one policy audit ruled before any code: `design-1.3.0-leans-coach-2026-12.md`,
  `design-1.3.0-first-weeks-2026-12.md` and **`design-1.3.0-audit-rulings-2026-12.md` (wins over both; its
  appendix holds the privacy page's sentences)**. Decisions D88 to D93. Target: the New Year window, 28 December
  to 10 January.
- **Built and committed, `check.sh` passing at 80dc3f0 (294 suites, 7,308 tests), all by Opus at xhigh:**
  C1 names (eacdb9e); A3 the paywall's Trends line and C3 Rate Fairly Sure (4575760); A1 and A2 engine
  (dcac86b, 96592f5), Coach (d6a9724, **not deployed**), words (532faa5); B1 and B2 engine and store (845c5ae),
  notifications (5f7b91a), screens (d95cc73); C2 counted links on text shares and the first playtest's fixes
  (211df3a); A5 the manifest's ninth type and version 1.3.0 (04372f8); A4 and C4 store (9c0ebf1) and screens
  (d126d37); the second playtest's fixes (80dc3f0). BUILT_LOG rows 224 to 227.
- **Reviewed (the owner's call, 2026-12-12; code, record and policy, three rounds and one narrow confirmation,
  all Opus at xhigh), `check.sh` passing at 6e19a04 (296 suites, 7,806 tests):** the code review ended clean
  bar the Coach (its one screen finding, Share as a singular route that could reorder native modals, is gone:
  af321b0, c6b4dc2, 0713624); the policy audit ended PASS (af321b0, 0713624; documents 1077330, 7d37de2;
  review notes and What's New in `docs/APP_STORE_LISTING.md`, da9d2bc: 3,924 characters, 3,988 bytes); the
  record audit found every number, lean and count on every screen holding, and **R12 at risk in the Coach's
  validators in every round** (d4883ed, 89be77e, ab57882, b127106, 6e19a04). What held there is structural:
  the allow-list of sentence shapes for `mixed` and `no_lean` categories, no ranking over categories ever,
  one category per card, no comparison with the overall rating. What cannot be closed is the deny-lists:
  on fresh paraphrases in round 3, 10 of 20 change idioms, 6 of 10 praise wordings on a leaning category and
  21 of 78 ranking wordings got through (the reported ones were then added; the last four leaks, fixed in
  6e19a04, were **not** re-audited). A careful model's twelve honest cards: 11 kept. BUILT_LOG row 228.
- **The owner's decision (2026-12-12: "A agree with your decision for now"):** the Coach ships in 1.3.0 as it
  is, and its redesign (the app writes the words, the model only chooses) is the first work of 1.4.0. Not
  chosen: Coach off for new builds; holding 1.3.0. No further audit round on the Coach's word lists; the
  gate's record audit will report R12 at risk there and that is the accepted state, not a blocker he has not
  seen. His `coach` deploy was done on 2026-12-16.
- **Not built:** B3 (starter ideas after the first prediction), the plan's first cut; proposed for 1.4.0.
- **Seen on a screen:** two web playtests (320, 375 and 402 wide, light and dark): the first found five small
  things, the second three; all fixed, the fixes themselves seen only by tests. Screenshots in the git-ignored
  `.playwright-mcp/playtest-130/` and `playtest-130b/`. **Seen on the cloud simulator (2026-12-12, the recording take; the 9 December `dev-simulator` build with
  this commit's JS, the `so-far` profile, 17 min 9 s of the 30 he allowed):** the "What changed" sheet rising
  over Today; the So far line and the line under the bar; its tap opening Insights with the fold open; the
  Your week row arriving by itself at the digest's minute; **the digest delivered at that minute with the right
  words** ("Your week" / "This week: 3 scored, 1 happened. You expected 1 or 2."), seen in Notification
  Center; the row opening Share on This week with the card. **Not seen there:** a tap on the digest (the
  controller's taps in Notification Center only slid the notification aside), so the digest's own route to the
  card is still a phone check. **Never seen:** anything on the phone;
  the signed-in "What leaves this phone" page (no sign-in on web).
- **Owed before a build:** `/release-gate`. On the phone (`/device-check`): the old repeating
  digest replaced by four dated ones, delivery, the lock screen with previews on and off, the digest's tap from
  a cold start and with the lock on, the "Your week" row at the digest moment, the notice after Face ID and its
  swipe-dismiss, VoiceOver on the So far line, the row and the notice, the largest text (the bar's last pip
  and the tab label clipped at browser zoom 2), the share sheet with "Share as text", Rate Fairly Sure's
  link, a time-zone change; a recap digest's tap with Share open on Card, with Share under the paywall, and from a
  cold start with the lock on (the routing is proven with the real router in Jest only); the Coach's luck gate
  on a 1,000-answer record (2 x 400 simulations per category on the JS thread). The dev seed profile `so-far`
  shows the So far line. **For App Review (2.3.1(a)):** no reviewer can reach the So far line or the Your week
  row on a fresh install (same-day answers aren't scored) and the demo account has 153 answers: a recording
  goes with the submission. **It is made and waits on his viewing:**
  `screenshots/store/preview/fairly-sure-review-1.3.0-v1.mp4` (git-ignored; 43.5 s, 886 × 1920, silent, seven
  captions, 13 cuts each between identical still frames, no dissolve, nothing retimed; rebuild with
  `bash screenshots/store/preview/review130/tools/make.sh`; edit list `review130/v1-edl.md`). The main session
  read two of its four contact sheets; nobody has watched it play. The review notes now say a recording is
  attached (3,987 of 4,000 bytes; that edit was not re-audited). What the native footage showed that a browser
  could not, all left as they are: the "What changed" sheet is about 40% empty under OK; the Your week row
  arrives in one frame and the rows under it jump; Share's title and × scroll away with the card (step 210's
  structure); with three answers the week card says the same miss twice (the range line and "Surest call that
  didn’t happen"). **Its script**
  is `docs/design/research/review-recording-script-2026-12.md` (OWNER_NOTES #68): one continuous take of the
  `so-far` profile on the cloud simulator, the app's own motion as the only transitions. `/release-gate` is
  next. **Apple counts the notes
  in bytes** (4,000; ours 3,988), so the sentence saying a recording is attached needs a trim elsewhere.
- **Owner:** (1) `npx supabase functions deploy coach` once this is merged (either order with the build; it
  also gates 1.2.x); confirm `WITHHOLD_UNREAD_CALIBRATED` (`contract.ts`, on) with him first; no live Coach
  call has been made with the new prompt. (2) Publish the policy page with or after the build (push
  `master`; set **Effective:** that day). (3) The store description's Trends line, 1.3.0's review notes and What's New (all in
  `docs/APP_STORE_LISTING.md`, counted by script) go in with the submission. (4) Track 0
  of the plan is still his: the App Privacy label against `APP_PRIVACY.md` §1, the live subtitle and
  promotional text, Mac and Vision availability, counsel, ratings, a VoiceOver pass. (5) Confirm the paywall's
  $29.99 / $59.99 seen on web are the Test Store's, not App Store Connect's.
- **Known and left:** the Coach's validators are still deny-lists outside the structural rules above; a
  share sheet that never presents leaves its panel disabled until Share closes (as before 1.3.0); "Take the
  warm-up" pushed from Share probably opens behind the sheet on iOS (as before); if the first launch's
  settings write fails a fresh install can see the notice once; two phones can
  send different week counts; a correction after the digest fires leaves its text stale; the pooled-only chart
  title stays "Your chart so far" where other surfaces say "on average"; the recap's text share is in the
  second person ("Your week in predictions") because the card is; the notice has one button and no ×
  (DESIGN_SYSTEM §7.7 expects one); the notice and the rating prompt could arrive together after a reminder
  deep link; Resolve, Log and the paywall sheets carry no modal accessibility semantics (the notice now
  does); `categoryRoutes.test.tsx` and `CategoryPage.test.tsx` have each timed out once under load, and
  Windows killed a jest worker once for memory (re-runs pass).
- **History rewritten once, on his word (2026-12-12: "Clean up the commits"):** a commit had swept in the
  owner's two store-listing drafts (`docs/design/research/store-listing-draft-1.0.1.md`,
  `store-listing-paste-1.1.0.txt`) and the next took them out. Neither was pushed. The 22 commits from there
  were rebuilt as 21 without the drafts (that commit is now b28ecd9; the removal commit is gone); the tree is
  byte-identical to before (a8d2775), so no check was re-run, and the ids in this file and BUILT_LOG rows 225,
  227 and 228 are the new ones. His working copies are untouched. Commits name their files explicitly since.
- His wording approvals of 2026-12-10, and the sentences changed or added since for his eye (Furthest off's
  two lines, How scoring works' eight sentences and its "on average" clause, the digest switch's line, the
  notice's words, the privacy page), are in `docs/design/OWNER_NOTES.md`'s change log, the rulings file and
  BUILT_LOG.

## Before 1.3.0 (2026-12-09)

- Branch `builder/1.2.1`, from `master`; the 1.2.1 changes below are committed, not pushed.
- Live: 1.2.0 (build 24). Local only, nothing pushed: tag `submitted-1.2.0` at 905dbe4 (the commit build 24 was
  made from); `builder/1.2.0` merged into `master` as 48aad55 (master's content equals builder/1.2.0's tip).
  He pushes `master`, the tag and the branch; `origin/master` is still 8d345b8. Tags `submitted-1.1.2` and
  `submitted-1.1.3` are pushed. Local tag `docs-full-2026-12-06` (7572efd) holds every document in full before the
  compaction.
- 1.2.1 (code and config by Opus at xhigh, documents by Sonnet and the main session):
  1. `app.json`: version 1.2.1; `ios.privacyManifests.NSPrivacyCollectedDataTypes` declares the label's eight
     collected types, each linked and not tracking, with the label's purposes (Email Address, Name, Other User
     Content, User ID, Product Interaction, Other Diagnostic Data, Purchase History, Device ID; build 25 held
     Device ID alone). Coarse Location is not declared: his call. Native config, so it needs a new build.
  2. Billing: a failed purchase says "That didn’t go through. Nothing was charged." only when the store
     certainly took no payment (the offering couldn't be read, the identity changed before the sheet, or
     RevenueCat codes 3, 5, 42). Every other failure is the new notice `failed_maybe_charged`: "That didn’t go
     through. If Apple charged you, tap Restore purchases." A failed restore is `restore_failed`: "Restore didn’t
     go through. Try again in a moment." (the gate's fix; build 25 still said "Nothing was charged." there).
     Cancel stays silent, by `userCancelled` or code 1 (`purchaseFailureFor`, `NOT_CHARGED_CODES`,
     `isCancelledError`, `RESTORE_NOTICE`, `noticeText`). `check.sh` passed (276 suites, 6611 tests).
  3. `eas.json`: a `dev-simulator` profile (development client, internal, simulator), used to record the app
     preview.
- **Build 1.2.1 (25) is built** (2026-12-10): EAS `e6ef2852`, profile production, from d275fe1, run by the main
  session at his confirmation. The release auditor said READY (`check.sh --release` passed, `expo-doctor` 20/20,
  dependencies up to date, the three production env names present); he waived `/release-gate` for this small
  release. He submitted it 12-10 (submission `a078f4f2`). **Build 25 is not the one to send for review.**
- **`/release-gate`, called by him 2026-12-10 on build 25's code: NO-GO** (BUILT_LOG 223). `check.sh --release`
  passed; the §8 checks against `submitted-1.2.0` passed; the record auditor: holds, nothing new; the web
  playtester: works, no console errors, numbers agree, the footer reads 1.2.1; the release auditor: no blocking
  flag. Blocking: a failed restore said "Nothing was charged." (code reviewer and policy auditor); the review
  notes were 1.2.0's and What's New's "Small fixes." had nothing behind it (policy auditor); no phone check on any
  1.2.1 build. Fixed after it: `restore_failed`, the cancel check, the eight-type manifest (the policy auditor's
  finding), the review notes and What's New. Round 2: code reviewer clean; policy auditor failed one sentence of
  the notes, corrected, round 3 passed. No simulator pass was run (no layout change). **Build 26 is the build for review:**
  1.2.1 (26), EAS `865b9be9`, profile production, from 5816a1c, built 2026-12-10 by the main session at his
  confirmation (he chose to build before reading build 25's processing email). He submitted it 12-10 (submission `468b7b63`).
- **Build 26's phone checks: approved by him, 2026-12-10** ("Approved phone checks continue and I will add for
  review"; no per-check detail given, so which of Batch C, D2, D8 and D13 he ran is not recorded). With that the
  gate's last blocker is closed and build 26 can go to review; he adds it for review himself. The main session
  tags `submitted-1.2.1` and merges once he says it is added.
- The App Store campaign links were paused at his word (2026-12-09, OWNER_NOTES #66); on 2026-12-10 he asked for
  an X campaign plan on a new, app-only account (given in the session, not yet a document; nothing posted, no
  account made). Links for it: `launch-x-bio`, `launch-x-pin`, `launch-x-post`.
- The app preview video is made (OWNER_NOTES #67): `screenshots/store/preview/fairly-sure-preview-v3.mp4`
  (28.27 s, 886 x 1920, silent; end line "Free to use. Plus is an optional subscription.") and `-v4.mp4` (end line
  "Plus is an optional subscription.", larger; checked by the main session 12-10 from its frames and ffprobe, and
  the one to upload). v1 and v2 are not for upload. The end line's wording is his to approve. Nobody has watched
  it play.
- **A feature-level map against the market** (his request, 2026-12-10; research only, no D numbers):
  `docs/design/research/feature-levels-2026-12.md`. 184 features in five clusters, each Necessary, Important,
  Optional, Later or Disregard with an evidence grade. Eight Necessary: the live App Privacy label (two types
  against eight collected) and the manifest matching it, Washington's health-data law for counsel, the policy
  §11 in-app notice, something personal before the score exists, the lean-level disagreement, the paywall's
  "Trends: month by month" against the 20-a-month gate, and the Coach cards' luck gate (D81 a). It also found the
  live listing differs from the decided copy (subtitle "Know…", promotional text, description) and that the live
  page lists Mac and Apple Vision. Seven decisions of his are listed at its top.
- **A plan for 1.3.0, "the first three weeks"** (his request, 2026-12-10; proposals, nothing decided):
  `docs/design/research/plan-1.3.0-2026-12.md`. All 22 Necessary and Important items in priority order; Track 0
  is his with no build (the privacy label, the listing, Mac and Vision availability, counsel, ratings, a
  VoiceOver pass); 1.3.0 holds A (one lean rule, the Coach's luck gate, the paywall's Trends line, the policy's
  in-app notice), B (a "So far" row before the score, the weekly recap announced in the digest, starter ideas)
  and C (one name per idea, counted share links, a rating link, what leaves the phone). It says the app is not
  ready for a campaign push and why. **His answers (2026-12-10):** Coarse Location yes (RevenueCat's IP country;
  `docs/APP_PRIVACY.md` §1; the manifest follows in 1.3.0); range by range decides a lean (D89, which closes the
  lean-level call under "Known and left"); 1.3.0 aims at the New Year window (28 December to 10 January);
  positioning stays self-knowledge in Productivity (D88). Open: one name for the overall number (recommended
  "rating", and "Calibration rating 87/100" on cards). Design passes for A1 and A2 (leans, the Coach's gate) and
  B1 and B2 (the "So far" row, the recap in the digest) come before any `/step`.
  **Both design passes are in (2026-12-10; proposals, his yes still owed on the words):**
  `research/design-1.3.0-leans-coach-2026-12.md` (D89 as one decision table: a range with 10 that leans decides,
  a pooled lean only when no range has 10 and worded "on average", never "well calibrated" from pooled numbers;
  four new sentences; a closed-form luck gate for the Coach's drift and weekday cards, simulated false positives
  2 to 4%; one `coach` deploy, his) and `research/design-1.3.0-first-weeks-2026-12.md` ("So far: 4 scored, 3
  happened." in the provisional block's own line, no new row; the digest gains "This week: 5 scored, 3
  happened." and becomes dated one-shots, four weeks ahead; a "Your week" row on Today; fallback: the row
  without the sentence if the scheduler can't be checked on his phone by 22 December). Both drafted a "D90":
  numbers are assigned when he decides.
- A header image for the App Store's iOS 27 "creative assets" (product page header and search results; submitted
  alone from the Asset Library, no app version needed) is made, at his request 2026-12-10, not uploaded:
  `screenshots/store/header/medals-midnight-row-v2.png` (recommended) and `medals-midnight-pair-v2.png`, each
  5244 x 2950, sRGB-tagged, no alpha. The app's own Lens emblem twice on the Midnight card ground, "Gold / in
  health" beside "Bronze / in finance", inside Apple's art safe area (1402 x 962 at x 1921, y 660, read from
  Apple's Photoshop template); the row version continues outward with dimmed category medals as auxiliary art.
  Page and tools beside it (`index-v2.html`, `render-v2.js`, `proof-v2.py`). Not verified: how Apple crops it
  and what it draws over it (not published; App Store Connect's preview tool is the test). His calls: row or
  pair, and whether "finance" may lead the first impression.
- After 1.2.1: his calls #49, #50, #52 (D81-D83), #17, #5 with #21, #53, and the lean-level question under
  "Known and left".

## The owner's next steps, in order

1. Push `master`, the tag `submitted-1.2.0` and the branch `builder/1.2.1` (local only so far).
2. Build 26 is uploaded to App Store Connect (submission `468b7b63`, 2026-12-10, by him; the command was
   `npx eas submit --profile production --platform ios --id 865b9be9-cb8d-4053-8cb2-485c0c5c1177 --non-interactive`).
   Read Apple's processing emails for builds 25 and 26 for any ITMS-91xxx warning and tell the main session
   (ITMS-91053 would mean `app.json` also needs `NSPrivacyAccessedAPITypes`, and another build).
3. In App Store Connect create version 1.2.1, choose build 26 (not 25), paste What's New and the review notes
   (`docs/APP_STORE_LISTING.md` §1 and §4), and check the App Privacy label lists the eight types of
   `docs/APP_PRIVACY.md` §1.
4. Upload the preview video (v4 once checked, else v3) into "iPhone with Dynamic Island (medium display)", wait for
   processing, then set the poster frame before submitting: 1.5 s is recommended (the full chart under "How sure
   are you, really?"); the default 5 s lands mid-typing. Approve the end line first. Not confirmed: whether
   uploading a preview or setting its poster frame works from a Windows browser (Apple's page lists a Mac with
   Safari), or whether a custom product page takes a preview.
5. Phone checks on build 26: approved by him 12-10 (above). The list was: Batch C; D2 (the
   paywall loads and buys in sandbox; a purchase interrupted by airplane mode after confirming shows the new
   sentence; Restore while still offline says "Restore didn’t go through. Try again in a moment."; online it
   recovers the purchase; a cancelled sheet stays silent); D13 (over 1.2.0: data, settings and Plus kept); D8
   (launch three times, and a first cold-start time as the baseline).
6. Add for Review; then the main session tags `submitted-1.2.1` and merges; he pushes `master` and both tags.
7. Waiting while the campaign is paused (#66): decide paid installs or not (GROWTH §0 says none while revenue per
   install is below cost); counsel on the under-13 rule and Supabase Pro (both "before the public release": do or
   waive); storefront availability matching "no EU or UK" and trader status; the OpenAI $20 limit (the Coach fails
   silently for paying users if hit). If he makes links later, `launch-<place>` was proposed (`ct` must not start
   with `share-`, which the in-app share link uses).

## Not verified

Build 24 passed his phone checks 1–29 (12-07). Never run on any build: VoiceOver (not his priority), a
cold-start baseline.

1.2.1: the privacy manifest inside a built `.ipa`, and Apple's privacy report; no real purchase has run on the
new billing notices (only the phone shows which codes real StoreKit failures carry, and that Restore recovers a
charged-but-failed purchase). The preview video: nobody has watched it play (scroll smoothness and the two
tap-cuts in Log are what to watch), and whether Apple's page takes it from his browser is unconfirmed.

## Known and left

Most consequential first.

- **Which level decides a category's lean** (his call; a `/design` note after 1.2.0). Range by range (chart,
  recaps, Trends) or pooled (Furthest off, the Coach context) disagree when ranges cancel: the Coach can call a
  compressor category "well calibrated" while Trends says "leans both ways"; the chart and card can say "well
  calibrated overall" beside thin far-off ranges the recap calls overconfident; the yearly recap says "well
  calibrated" from pooled numbers when no range has 10. All live since before 1.2.0. Probes:
  the record auditor's `probe3`-`probe5` (scratchpad, not kept).
- Trends after unlock: the recent-versus-earlier line is removed until it has a give-or-take (D37); the
  correction table still names a leaning range from 10 answers (§7.16). The paywall's "month by month" stays.
- Reminders: a failed iOS cancel leaves an orphan reminder until the next launch.
- Remote migration history lists 001-009 though 010-012 are applied (SQL, 2026-11-20). No
  `supabase db push` until he repairs it (`supabase/README.md`, "Applying a new migration", 6).
- Device ID is declared in `app.json`'s `ios.privacyManifests.NSPrivacyCollectedDataTypes` in 1.2.1 (needs the
  new build); Coarse Location waits on his choice (RevenueCat's manifest lists only Purchase History). Once
  OpenAI's DPA is signed: policy §4 names OpenAI "on our behalf".
  For counsel too: Texas SB 2420's "significant change" (in force; the app has no PermissionKit), and the IDFV in
  RevenueCat's record from before an under-13 band (COPPA).
- Counsel not yet asked, with the app live in the US: the under-13 rule (D70;
  `docs/design/research/under-13-2026-11.md`, "For counsel", "Residuals"), Quebec by region, the
  frozen account's server data, the name (SHIP_READINESS 14, 24, 34).
- PRIVACY_POLICY §11 promises an in-app notice before a change that matters; none is built
  (`docs/PRIVACY_POLICY.notes.md`). Needed before D81 (b) or `UTC_OFFSET_SYNC` change the policy.
- Paywall notices, left by the 1.2.1 gate for a later build: "Plus isn’t available on this build yet." can show
  on a production build (RevenueCat's identity untrusted, for example its log-in failed offline, or a package
  missing from the offering); "Try again in a moment." gives no next step when a retry can't help; Ask to Buy
  (code 20) reads "That didn’t go through" while a parent may still approve; no test covers a restore that
  succeeds after a failed one (the code is right).
- Layout at 320 wide (the gate's web playtest): the Warm-up question needs a scroll to reach ±5; in dark the
  "80–100%" range chip wraps to two lines.
- Billing: a read under way at sign-out can put the old account's Plus in the guest's mirror
  until the next refresh; Restore doesn't schedule the trial reminder (SHIP_READINESS 25, 30).
- His: RevenueCat's Restore behaviour setting (SHIP_READINESS 33); `docs/OWNER_MESSAGES.md` 4
  (RevenueCat sandbox access) and 5 (OpenAI's DPA), unsent.
- Coach: the drift and weekday cards have no luck gate and may be noise at 20 answers (D81 (a)).
  Validators read word lists: other phrasings pass, one "lower" or "trust" counts, "be more
  realistic" reads as down.
- Reminders: the digest's on/off copy has a two-call window at setup.
- Record (gate 12-06 and earlier): a leaning dot's rounded subtitle can show a gap under 5 (D57's
  rounding, ~130 answers in a range); comments in `src/engine/direction.ts`, `coachValidate` and
  the server contract say "at least 5", the engine "more than 5"; a deleted category's id from
  another phone shows as "Other"; History's "N happened" counts same-day Yes answers; the
  give-or-take depends on row order; `demoData.test.ts` doesn't pin low-end badges; a trivia
  headline naming one range can sit over a pooled line leaning the other way.
- No password reset or Create account until a custom mail sender works in Supabase (needs a
  domain; SHIP_READINESS decisions 6, 12).
- Text left from D76 (`docs/design/research/voice-and-text-plan-2026-11-23.md`, status predates
  1.1.2): the Warm-up's answer key, starter ideas, the Brier line, badge rows, practice record,
  paywall and account copy.
- Small UI: Log's Save footer is tall at the largest text; Resolve's before-answer line goes
  stale past midnight (safe side); a new category with an icon and an emoji-led name takes three
  writes, a part-way failure unsaid; "Nothing else." on the reminder ask isn't true in a Plus
  trial; the Post card's 13 pt lines can drop under 11 px when crowded (measured before 1.2.0).
- Code nits: the launch-error title has no colour token (`app/_layout.tsx`); no `+not-found`
  route; `UTC_OFFSET_SYNC`'s comment says it waits for 011, which is applied.
- Flaky once under full-suite load: `predictionStore.test.ts` "an answer from another phone moved
  here…", `LogPredictionForm` "clamps confidence steppers at 0 and 100".
- Server: check 7f weekly (`supabase/README.md`); 7e, the purge's first run, was never recorded.
- His leftovers: `docs/design/research/store-listing-draft-1.0.1.md` (modified) and
  `store-listing-paste-1.1.0.txt` (untracked), old drafts ("Sharp"), keep or drop;
  `.env.example`'s `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, read by nothing; simulator sessions
  01a201f7, 01a2043c, 01a204af, 01a215c6, 01a215ec may still be on expo.dev.
- Unasked: what his 11-25 "due date centralized" meant.

## Standing facts

- `eas submit` is his; from the `!` shell: `npx eas submit --profile production --platform ios
  --id <build id> --non-interactive` (that shell can't answer EAS's prompt).
- `check.sh` runs in the foreground (low memory, `docs/tooling-notes.md`), one full run at a
  time; reviewers don't re-run the suite beside other agents.
- Live database: agents may run `npx supabase db query --remote --read-only`; migrations, writes
  and function deploys are his.
- `coach`, `revenuecat-webhook`, `delete-account` are deployed and match the repo (`coach` from
  47824a4's tree, 2026-12-03); `refine` isn't. A change under `supabase/functions/` reaches users
  only when he deploys it (`supabase/README.md`); Coach validators change in lockstep.
- Never "Remove from Review" without re-attaching the Plus products: that is how 1.1.1 went live
  without Plus (OWNER_NOTES #7).
- The paywall shows the free month only to an eligible account; to see it again, delete the
  customer in RevenueCat and sign out of Media & Purchases (OWNER_NOTES #35, #56).
- Development and TestFlight builds share a bundle id: Erase or delete one before installing the
  other, or the data (and a Test Store Plus mirror) carries over.
- The `preview` EAS environment had no Supabase or RevenueCat values (2026-11-22): a simulator
  build can't sign in or load plans.
- OpenAI's spend limit is $20; the Coach caps each user (4 a minute, 25 a day).
- Expo SDK 55 to 58 is due in Q1 2027 (iOS 27 SDK required from April 2027): its own iteration;
  breaking changes in `expo-router`, `expo-sqlite`, `expo-file-system`.
- On the web build, You's back control is a bare arrow, Appearance doesn't recolour, and the
  footer can show an old version from Metro's cache.
- Elsewhere: `UTC_OFFSET_SYNC` (`docs/app-profile.md` §8), migrations (§4), counsel and
  human-only actions (§16), web server and typed routes (`docs/tooling-notes.md`).

## Checks

`bash scripts/check.sh` must end in `CHECK PASSED` before a task is done; test its own exit code, never a
pipe's. The other commands (`--quick`, `--release`, the web server, the harness check) are in `CLAUDE.md`,
"Commands".

## Where to look

- `docs/design/OWNER_NOTES.md`: every owner note, its status, the release plan.
- `docs/design/UI_ROADMAP.md` §2: decisions. `docs/design/BUILT_LOG.md`: what was built.
- `docs/HUMAN_VERIFICATION.md`: phone checks. `docs/APP_STORE_LISTING.md`: store text.
- `docs/app-profile.md`: the agents' reference; `docs/tooling-notes.md`: machine quirks.
- `docs/personas.md`: the full playtest personas (the profile's §10 keeps an index).
- `docs/SHIP_READINESS.md`: pre-launch decisions and open work.
- `docs/design/research/coach-next-2026-11.md`: the next Coach work (D81-D83).
- The documents were compacted on 2026-12-06. Their full earlier text is at the tag `docs-full-2026-12-06`
  (commit 7572efd): `git show docs-full-2026-12-06:<path>`.
