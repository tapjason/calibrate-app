# 1.3.0 designs: the audits' findings and what was ruled (2026-12-10)

The owner called the record auditor and the policy auditor on the two 1.3.0 designs
(`design-1.3.0-leans-coach-2026-12.md`, `design-1.3.0-first-weeks-2026-12.md`) before anything was built.
This file is the revision: where it and a design disagree, this file wins. Round 1: record audit BROKEN at
design level (two blockers, five should-fixes); policy audit NEEDS HUMAN (two definite fixes, no Apple rule
broken). "Main session" rulings are Fable's small calls; "owner" marks what is his and whether he has answered.

## A1. D89 applied (leans)

| Finding | Ruling |
|---|---|
| **B-1 (blocker; R4, R12).** Design §3.3's Coach row let `direction` carry a range's lean when the pooled said and happened were 5+ points apart on the same side. Example computed by the auditor: 12 at 90% (7 happened) and 20 at 60% (14 happened): the 80–100% range leans over, the pooled answers (71% said, 66% happened) do not, and both validators would keep a lean card citing 71% and 66%. | **Accepted (main session).** A category's `direction` is a lean only when a range with 10 leans that way **and the pooled answers' own lean, by the existing rule (`classifyDirection` over the category's pooled answers, as `direction` is computed today), is the same lean**. A range leans and the pooled answers do not, or they lean the other way: `direction: 'calibrated'` with `read: 'mixed'`. The Coach's lean cards after A1 are a subset of today's. |
| **N-3.** `read` would also be sent for a category under 20 answers. | **Accepted.** `read` is omitted below 20 scored answers in the category; the server answers 400 to a `read` on a category under 20. |
| **S-3 (R11).** Furthest off's range lines sit under a chart title that reads all categories ("You're well calibrated at 80–100%" above "Furthest off: Finance. You called 16 things 80–100% likely. 9 happened."). | **Main session's proposal; the both-ways sentence is the owner's (approved 2026-12-10), so this edit is his.** The range is tied to the category inside the sentence: "Furthest off: Finance. Of 16 finance calls at 80–100%, 9 happened." and "Furthest off: Finance. There, too sure at 80–100% and too cautious at 60–80%." An added category uses `categoryLabel` lower-cased as today's lines do. A cross-surface test pins that the Furthest off line never reuses the chart title's words without its category. |
| **S-5.** How scoring works (`scoringCopy.ts:107,110`) says a lean is called only for a dot outside its grey bar; pooled leans exist (row 4a). | **Accepted; `scoringCopy.ts` joins A1's files.** One clause, owner's words to approve: "With fewer than 10 answers in every range, a lean is read from all of them together and says 'on average'." |
| **N-5.** Row 3a's words column says the recap names the range when only one has 10; `wrappedCopy.ts:274` does not. | The table is corrected: the recap says "well calibrated" without a range; only the chart title names it. No code change. |
| **N-6 (R11).** The chart's one-range title ("well calibrated at 60–80%") ignores the pooled answers while `recordRead` does not. | **Accepted: one helper.** The chart's "well calibrated" titles, overall and one-range, both need the pooled answers within 5 whole points (design §3.5 extended). Otherwise: "No clear lean overall yet" / "No clear lean yet". |
| **N-7.** Trivia's pooled headline says "on average" only in its detail line. | Left as it is (trivia is practice, D77; its own copy rule in CLAUDE.md §9). Noted in HANDOFF. |
| **N-8.** Furthest off and Trends' correction lead can pick different categories when a row-4a category's pooled gap outranks the top leaning range. | **Ruled:** a category with a leaning range (rows 1, 2) outranks any row-4a category; among each group, by gap as designed. Trends' lead uses the same ordering helper. |
| **N-4.** 1.2.x builds send no `read`, so after the deploy they can still get a "well calibrated" Coach card beside a Trends row that leans both ways. | **Owner, before the deploy.** Recommended: yes, the server withholds close, no-lean and said-beside-happened wording for a `calibrated` entry that has no `read` (older builds lose some "strength" cards until they update; no contradiction is possible). |
| Policy: `read` and privacy policy §3. | Inside D73 and 5.1.2(i) (PASS). §3 gains one clarifying clause ("…or neither (and, when neither, whether what you said and what happened are close, show no clear lean, or lean different ways at different confidence levels)"). **Owner to record** in `PRIVACY_POLICY.notes.md` that this is a clarification, not a change that matters (recommended). `APP_PRIVACY.md:150` is corrected with the build (it already omits `direction`). |
| Fixtures F2 and F3 sit exactly on a band edge. | Labelled as boundary tests in the brief. |

## A2. The Coach's luck gate

| Finding | Ruling |
|---|---|
| **B-2 (blocker; R12; live today).** With no drift or weekday pattern in the context, both validators keep "Your health calls have improved lately. Health scores 88." and "Mondays are your trickiest day. Your overall rating is 85." (`coachValidate.ts:1419-1422`, `:1491/1508`; the same in `contract.ts`). The gate withholds patterns, so without this the model can still say them. | **Accepted into A2's scope (main session), both files in lockstep with shared fixtures:** (1) any change word about a category or the person's calls (improved, better, worse, slipped, rising, falling, lately, trend and their forms) needs a citable drift of that scope, said in the direction it went, else the insight is dropped; (2) any weekday named needs a citable `weakest_day_score` and must be `weakest_day_of_week`; (3) the server removes the weekday's three pattern entries together and each drift together with its half count; (4) the prompt's weekday example (`contract.ts:2158`) is replaced by one that needs no withheld pattern. The owner's one `coach` deploy carries it and protects 1.2.x builds. |
| **S-4 (D23, R12).** The gate tests luck only. A calibrated person who narrows the newer half to sure things clears "improved" about 12% of the time; the reverse clears "slipped" about 12%; a moderate widening about 2%. | **Accepted (main session), phone side only.** 1.3.0 withholds a drift when the two halves' `perfectReference` typical scores differ by 5 points or more (the confidence mix moved, so the two scores are not comparable). The server keeps the closed-form gate for older builds. If the builder finds `perfectReference` too slow or unseeded for this use, report before building an alternative. |
| Constants. | 32,850 and 11,772 stand (the exact z values give 32,847 and 11,791; the difference is under 0.03 points). The gate runs after `asShown`; `rating − day score > 5` is checked before the squared test. |
| The design's claim that a cleared drift "agrees" with Insights' "since last week". | Withdrawn: they measure different things (one category's halves over its history; the overall rating over seven days). No copy says they agree; nothing to build. Noted so no later copy claims it. |
| Policy: the server withholding patterns. | No disclosure needed (it reduces what reaches the model). PASS. |
| The weekday card. | Kept, gated (main session; the owner was told and did not object). |

## B1. "So far" on Today

| Finding | Ruling |
|---|---|
| **S-1 (R8, D23, D62 c).** "So far: 4 scored, 3 happened." is a bare hit count on the hero from the first answer. Everywhere else before the unlock, "happened" is paired with what was said or expected (category rows, the first look from 10, the recap, Log's track record from 5 with "Early days."); the recap's own code rules a hit count alone out because it rewards being right. Sure things due tomorrow would fill the hero with "9 scored, 9 happened." | **The owner approved the earlier words on 2026-12-10; this changes them, so it is his again. Recommended (the auditor's smallest change):** 1 to 4 scored: no new line (the bar and its caption as today, plus "A first look comes at 10."). 5 to 9: "So far: 6 scored, 4 happened. You expected about 5. Early days." via `expectedPhrase`, so it matches the week card. From 10: the first look, unchanged. Alternative for 1 to 4, to be audited before use: the latest scored answer as a fact, not a tally ("Latest: you said 70%, and it happened."). |
| **N-12.** The bar reads `userStat.total_resolved`, the line would read `overallCounts`; they differ in the load branch with no user stat. | Both read one value (`overallCounts`); a test covers the no-user-stat branch. |
| **N-13.** History's "happened" includes same-day Yes answers; Today's does not. | Left: the word "scored" carries it, as D53 does. Listed for HANDOFF. |
| Naming (D90). | Every "unlock your score" in this block becomes "unlock your rating". |
| Policy. | PASS: in-app, free, nothing leaves the phone, under-13 unaffected. |

## B2. The weekly recap announced

| Finding | Ruling |
|---|---|
| **S-2 (R8).** The digest's "This week: 5 scored, 3 happened." and the "Your week" row are the same bare hit count, weekly, on the lock screen. | **Owner's again. Recommended:** digest body "This week: 5 scored, 3 happened. You expected about 3." and the open-count sentence is dropped from a digest that carries the recap sentence (with it the body runs to 94 characters at large counts; the limit is 80). One scored: "This week: 1 prediction scored." Lock on: "Your week is ready. 3 predictions are open." (unchanged). Row detail: "5 scored, 3 happened. You expected about 3." |
| **N-14, N-15 (R11).** "The card can show more than the notification, never fewer" is false (a correction or deletion after it fires). `inWindow` includes both ends. The anchored week could run eight days plus the next day, so badge news could say "this week" of something eight days old, and the 20-answer verdict could be reached where seven days would not. | **Ruled (main session):** the announced week is a fixed, half-open seven days ending at the digest moment: `[moment − 7 days, moment)`. While the "Your week" row shows, the card it opens shows exactly that window (not extended to now); otherwise the card is the rolling seven days as today. The claim is removed. The plan is flushed when the app goes to the background (no debounce loss). A correction or deletion after the notification fired can make the card differ from the delivered text; accepted and listed. |
| **N-16.** Two phones plan from their own data and can send different counts. | Accepted and listed (HANDOFF "Known and left"). |
| **Policy FAIL: the digest sentence makes policy §5 and the switch's line false** (`PRIVACY_POLICY.md:271`; `youCopy.ts:199`); the reminder ask's "Plus a quiet weekly summary. Nothing else." stays true. | **In the same change:** §5 becomes "The weekly digest shows how many predictions are open. From version 1.3.0, in a week with a scored answer it shows instead how many were scored, how many of those happened and how many you expected; with the app lock on, only that your week is ready and how many are open." `DIGEST_LINE` becomes "How your week went or how many are open, never their words. Stops after four weeks away." (owner's words to approve). `APP_PRIVACY.md` §4 gains the digest (made on the phone, nothing to declare). The policy page is published with or after the build (owner). |
| **Policy: does the §5 change "matter" under §11?** | **Answered by the owner: no, see "The owner's answers" below; A4 is built as a mechanism and may be cut.** The recommendation had been: yes (on by default; outcome counts on the lock screen; a published "only" changes). So **A4 (the in-app notice) is built in 1.3.0 and leaves the cut list**, shown at first launch of 1.3.0 before the first counted digest. If the date is at risk: B2 ships as the row and the window only (policy §5 stays true) and the sentence waits for the build that carries A4. |
| Policy: when the lock turns on, delivered digests that carry counts. | Dismissed, as D87 does for words (`scheduler.ts:1121-1149`, filtered on `data.recap`). Added to B2's scope. |
| Policy: new usage events. | None in 1.3.0 (policy §2.3 is "the full list"). The digest tap, the rating row and the notice are not counted. C2's links are counted by Apple, not by an event. |
| Digests stop four weeks after the last open. | Kept (main session; the owner was told). |

## A3. The paywall's Trends line

Not a rejection risk under 3.1.2(c) or 2.3.1(a) (the sections exist and show counts by month from the first
answer); weak against the project's own paywall rule. Correction to the plan: a trial *usually* holds no
scored month, not never. **Owner's copy; recommended:** paywall "Trends: your answers by month and by
category, each scored once it holds 20"; Insights teaser "Trends: your answers month by month, and what your
80% really means once a range has 10."; store description (a version submission) "Trends: your predictions
month by month and category by category, each scored once it has 20 answers; what your 80% really means in
each area once a range has 10; and how you do by how far ahead you call it."

## A4, A5, C2, C3, C4: what the builders must hold to (policy audit, item 5)

- **A4, the notice.** Shown once, at the first launch of a build whose notice version is newer than the one
  acknowledged, after the lock and never over the Warm-up; two lines and a link; no consent wall; everyone
  sees it, guests and under-13 phones included (no age in the words); a fresh install records the current
  version without showing it. The app carries its own notice version; it does not read the web page's date.
  1.3.0's two lines: the digest change. "A change that matters": a new data type, recipient or purpose;
  longer retention; a default moved from more private to less; a weaker protection. Not: wording,
  clarifications, reductions.
- **A5, the manifest.** A ninth entry in `app.json` `ios.privacyManifests.NSPrivacyCollectedDataTypes`:
  `NSPrivacyCollectedDataTypeCoarseLocation`, Linked true, Tracking false, purposes
  `["NSPrivacyCollectedDataTypePurposeAnalytics"]`. The owner first confirms the live label shows Coarse
  Location as Linked with Analytics only. Policy §4 gains RevenueCat's use of the country ("and uses it in
  its subscription reports"), a clarification.
- **C2, counted links.** `ct` only from `shareCampaign(surface, form)` over the closed `SHARE_SURFACES`
  enum, at most 30 characters; never a date, category, count or id; nothing rewards sharing; no new event.
- **C3, "Rate Fairly Sure".** You → Help only; opens
  `https://apps.apple.com/app/id<APP_STORE_ID>?action=write-review` with `Linking.openURL`; never
  `requestReview` from a button; no pre-screen, no reward; hidden with no App Store id and on an under-13
  phone (the predicate the prompt uses, `uploadsMayStart()`).
- **C4, "What leaves this phone".** Sentences chosen from live state (local-only, signed in, Plus, Coach on,
  usage counts on), each citing its `APP_PRIVACY.md` row, in one copy file; the audit's sentence list is the
  source. Never: "anonymous", "nothing leaves your phone" for a guest, "no location", "we can't see your
  predictions", "end to end", any age, the AI provider's name, "health data".

## Review notes for 1.3.0

The policy audit drafted the paragraph (about 880 characters); the block is at 3,876 of 4,000, so about 330
characters come out of the usage-count, lock or age-range paragraphs. Written when the strings are final.

## The owner's answers (2026-12-10, after round 1)

- **The paywall's Trends wording (A3): approved** ("The wording changes for the paywall are fine"): the three
  lines under A3 above. The store description changes with the 1.3.0 submission.
- **Policy §11 and the notice (A4):** "The policy does not matter, I only have around 5 installs … the notice
  should not matter too much, if you want to test it for future changes then feel free"; "We can go ahead with
  adding it to the notice for now." So: the digest change is **not** ruled a change that matters; A4 is built
  anyway as the mechanism for later changes and its first notice carries the digest change; A4 **returns to the
  cut list** and no longer holds B2's sentence. The policy's §5 sentence and the switch's line are still
  corrected in the same change (an inaccurate policy is Apple's rule 5.1.1(i), whatever the install count),
  and he publishes the page with or after the build.
- **N-4, the server withholding close and no-lean wording from builds that send no `read`: yes** (the main
  session reads his "3. Yes" as this; it is checked with him before the deploy).
- **The "So far" and digest words (S-1, S-2): approved** ("The so far wording change is fine too"): nothing
  new from 1 to 4 scored; "So far: 6 scored, 4 happened. You expected about 5. Early days." from 5 to 9; the
  digest's "This week: 5 scored, 3 happened. You expected about 3."; the row's "5 scored, 3 happened. You
  expected about 3." The "Latest: …" line for 1 to 4 stays an option only if round 2 clears it and he asks.

## What is still the owner's

1. The "So far" words (S-1) and the digest and row words (S-2).
2. The Trends wording on the paywall, the teaser and the store description (A3).
3. Furthest off's two edited lines (S-3) and How scoring works' clause (S-5).
4. Whether the digest change "matters" under policy §11 (recommended yes: A4 ships in 1.3.0).
5. N-4: the server withholding close and no-lean wording for older builds (recommended yes).
6. In App Store Connect: Coarse Location is Linked, Analytics only.
7. One `coach` deploy after A1 and A2 merge; the policy page with or after the build.

## Not verified by either audit

Hermes against Deno arithmetic (reasoned); what the model writes with `read` or under the gate (no live
call); rendering at 320 wide and the largest text, VoiceOver, notification delivery, the lock screen, dated
triggers across time zones, two phones; the FTC reading (law-firm summaries only); every dashboard.
