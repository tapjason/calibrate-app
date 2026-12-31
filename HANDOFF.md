# Handoff

What a new session needs to pick up the work. Overwritten each PR; the history is in git. Compacted
2026-12-23: the long account of builds 27 to 30 is in git at 7bb80c9 (`git show 7bb80c9:HANDOFF.md`).

## Now (2026-12-23)

- Branch `claude/hopeful-fermat-x4fwpe` (pushed from a cloud session): `builder/1.3.0` plus D96 to D99 and a
  documentation and dead-code compaction. `builder/1.3.0` (8c21959) is build 30's code; `master` is 1.2.0.
- Live on the App Store: 1.2.0 (build 24). 1.2.1 was built (26) and never submitted; 1.3.0 carries it.
- **1.3.0 (30) is uploaded to App Store Connect** (his `eas submit`, 12-18), not added for review. Build 29
  passed his seven phone checks (12-18) and the gate was GO on it; build 30 added only D95 (Insights' chart
  under the rating) and has not been through a gate or his five Insights checks.
- **Built since, not in any build (web only, nothing native has seen it):**
  - **D96** Insights' chart is rows, one per range (`RangeRows.tsx`); the scatter stays on the Warm-up and
    trivia without its joining line.
  - **D97** a fold's chevron turns and what it opens fades in; the "Saved, due …" pill fades; no height
    animation; nothing under Reduce Motion.
  - **D98** "Show the counts" is one drawing per list (dots or bars), the gap to the expected mark in the
    lean's colour.
  - **D99** no palette for the ranges; the legend names the dot colours drawn.
  His words (12-22): "Build B to go into 1.3.0 ... i view poor UI choices as blocking at this point". D96 and
  D97 are his; D98 and D99 he confirmed on 12-24 ("keep the dot-colour legend and one drawing per list").
  Evidence: `docs/design/research/chart-ab-2026-12.md` (two mock A/B rounds) and
  `chart-ab-2026-12/review.html` (captures and recordings; the artifact "Insights chart: three designs and a
  mock A/B test").
- **A build 31 is needed** for any of it; it waits on his confirmation of the exact `eas build` command and is
  charged. No review was called on D96 to D99. His phone list: `docs/HUMAN_VERIFICATION.md`, "Next: 1.3.0 (31)".

## The owner's next steps, in order

1. Answer the open calls: a line per medal saying
   what it means (proposed, not built; wording to the record auditor first); category colours (recommended
   no); the later motion cues.
2. Confirm a build 31 (`/build production` runs the pre-flight), then his `eas submit --id <build id>`.
3. On the phone: the build 31 list, over build 30 (data, settings and Plus kept).
4. Before Add for Review: Apple's processing email (ITMS-91053 would mean `NSPrivacyAccessedAPITypes` and
   another build); watch the v2 review recording, then attach it (or its sentence leaves the notes); publish
   the policy page with Effective set to that day (the "What changed" sheet links to it; the main session sets
   the date and merges to `master` on his word, he pushes); re-seed the demo account that day and confirm its
   Lifetime grant; the version page: 1.2.1's page becomes 1.3.0 with the chosen build, What's New, the review
   notes (3,976 of 4,000 bytes), the App Privacy label's nine types, **new screenshots** (Today and Insights
   have changed since 12-06; Insights again with D96), subtitle and promotional text.
5. Add for Review; then the main session tags `submitted-1.3.0` and merges; he pushes `master` and the tag.
6. While the campaign is paused (#66): paid installs or not; counsel on the under-13 rule and Supabase Pro;
   storefronts matching "no EU or UK" and trader status; the OpenAI $20 limit.

## Not verified

- D96 to D99 on any native screen: the rows and legend at the largest text, VoiceOver on the rows, the fold
  cue's feel, the pill's fade, Reduce Motion (read at launch), the counts list's first frame.
- Build 30's five Insights checks. On 1.3.0, left off his minimal list: the largest text, VoiceOver, the
  offline launch, the digest from a cold start, with the lock on or over an open Share, purchases, a fresh
  install run-through.
- Nobody has watched the v2 recording play. No real purchase has run on 1.2.1's billing notices. A cold-start
  baseline was never taken.
- The mock A/B tests are simulated readers: hypotheses, not measurements.

## Known and left

Most consequential first.

- Counsel not yet asked, with the app live in the US: the under-13 rule (D70;
  `docs/design/research/under-13-2026-11.md`), Quebec by region, the frozen account's server data, the name
  (SHIP_READINESS 14, 24, 34); Texas SB 2420's "significant change"; the IDFV in RevenueCat's record from
  before an under-13 band. OpenAI's DPA is unsigned (his); once signed, policy §4 names OpenAI "on our behalf".
- Remote migration history lists 001-009 though 010-012 are applied. No `supabase db push` until he repairs
  it (`supabase/README.md`, "Applying a new migration", 6).
- The Coach ships in 1.3.0 as it is; its redesign (the app writes the words, the model only chooses) is the
  first work of 1.4.0. Its validators read word lists: other phrasings can pass.
- Paywall notices: "Plus isn’t available on this build yet." can show on a production build (RevenueCat's
  identity untrusted, or a package missing from the offering); "Try again in a moment." gives no next step
  when a retry can't help; Ask to Buy reads "That didn’t go through" while a parent may still approve.
- Billing: a read under way at sign-out can put the old account's Plus in the guest's mirror until the next
  refresh; Restore doesn't schedule the trial reminder (SHIP_READINESS 25, 30). His: RevenueCat's Restore
  behaviour setting (33); `docs/OWNER_MESSAGES.md` 4 and 5, unsent.
- Rounding (review round 2): printed "happened" figures now round from the counts, halves up; the chart
  title's "within 5 points" test in `src/engine/read.ts` still uses share × 100, so on ten shares up to 300
  answers (23/40, 46/80, …) a title can read "well calibrated" over figures printed 5 apart. Aligning them
  means `read.ts`, trivia's line, the Coach context and the server's `shownRate` together: 1.4.0.
- The digest's "1310 scored" is ungrouped where Today's row groups it (`services`).
- Insights: Trends' five fold titles are buttons, no longer headings; the Warm-up and trivia scatter's key
  names all three colours once a range has 10; a true gap of 5.0 to 5.1 points can still print as 5 under a
  lean word (under 0.1% of leaning ranges, from 57 answers); the same record can be dots on a wide phone and bars on
  a narrow one (his choice, 12-30).
- React Native 0.83 can leave a text's last line undrawn far down a long page; `lastLineSlack` covers the
  long screens, not every one. The cure is React Native 0.88 or a patch (1.4.0).
- Trends after unlock: the recent-versus-earlier line is removed until it has a give-or-take (D37).
- Reminders: a failed iOS cancel leaves an orphan reminder until the next launch; the digest's on/off copy
  has a two-call window at setup.
- Record: a leaning dot's rounded subtitle can show a gap under 5 (D57's rounding); a deleted category's id
  from another phone shows as "Other"; Log's own-record line counts a same-day Yes as happened (allowed by D32; History and the end-of-run line no longer do); the give-or-take depends on row order; `demoData.test.ts` doesn't pin low-end badges; a
  trivia headline naming one range can sit over a pooled line leaning the other way.
- No password reset or Create account until a custom mail sender works in Supabase (SHIP_READINESS 6, 12).
- Text left from D76 (`docs/design/research/voice-and-text-plan-2026-11-23.md`): the Warm-up's answer key,
  starter ideas, the Brier line, badge rows, practice record, paywall and account copy.
- Small UI: Log's Save footer is tall at the largest text; at 320 wide the Warm-up question needs a scroll to
  reach ±5; Resolve's before-answer line goes stale past midnight (safe side); "Nothing else." on the reminder
  ask isn't true in a Plus trial; the Post card's 13 pt lines can drop under 11 px when crowded.
- Code nits: the launch-error title has no colour token (`app/_layout.tsx`); no `+not-found` route; a comment
  in `src/engine/direction.ts` says "at least 5" where the rule is "more than 5"; `UTC_OFFSET_SYNC`'s comment
  says it waits for migration 011, which is applied; a new category with an icon and an emoji-led name takes
  three writes, a part-way failure unsaid.
- Flaky under full-suite load: `predictionStore.test.ts` "an answer from another phone moved here…",
  `LogPredictionForm` "clamps confidence steppers at 0 and 100".
- `scripts/web-serve.sh stop` leaves Expo running on Linux (`docs/tooling-notes.md`).
- Server: check 7f weekly (`supabase/README.md`); 7e, the purge's first run, was never recorded.
- His leftovers: `docs/design/research/store-listing-draft-1.0.1.md`, old draft, keep or drop;
  `.env.example`'s `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, read by nothing; simulator sessions may still be on
  expo.dev. Commits carry a `Claude-Session:` trailer; he may want it out.
- Unasked: what his 11-25 "due date centralized" meant.

## Standing facts

- `eas submit` is his: `npx eas submit --profile production --platform ios --id <build id> --non-interactive`.
  EAS build credits for the period are used up: every build is charged.
- `check.sh` runs in the foreground, one full run at a time; reviewers don't re-run the suite beside other
  agents.
- Screenshots, recordings and `.tooling/` are git-ignored and live on his PC; a cloud session cannot see
  them. Captures meant to be kept go under `docs/design/research/<name>/`.
- A cloud session's branch is `claude/…`; it is pushed there because the container is temporary. `master`,
  `builder/*`, tags, builds and deploys stay his.
- Live database: agents may run `npx supabase db query --remote --read-only`; migrations, writes and function
  deploys are his. `coach` (deployed 12-16, `WITHHOLD_UNREAD_CALIBRATED` on), `revenuecat-webhook` and
  `delete-account` match the repo; `refine` isn't deployed. Coach validators change in lockstep with the app.
- Never "Remove from Review" without re-attaching the Plus products (OWNER_NOTES #7).
- The paywall shows the free month only to an eligible account (OWNER_NOTES #35, #56).
- Development and TestFlight builds share a bundle id: installing one replaces the other, data included.
- The `preview` EAS environment has no Supabase or RevenueCat values; the cloud simulator has no test bridge.
- OpenAI's spend limit is $20; the Coach caps each user (4 a minute, 25 a day).
- Expo SDK 55 to 58 is due in Q1 2027 (iOS 27 SDK required from April 2027): its own iteration.
- UI design work gets a mock A/B test (his rule, 12-18); the method is in `chart-ab-2026-12.md`.

## Checks

`bash scripts/check.sh` must end in `CHECK PASSED` before a task is done; test its own exit code, never a
pipe's. Last full run: see the newest line here.

- 2026-12-23, compaction commit: `CHECK PASSED`, 303 suites, 8,040 tests; harness check passed. The
  intermittent failure in `src/supabase/auth.localOnly.test.ts` is fixed (its wait polls real time up to 5 s;
  72 of 72 runs under load). Web captures of D96 to D99 were taken at 7bb80c9, before the dead-code removal
  (about 200 lines, no behaviour change); nothing has been re-captured since.
- 2026-12-24: `docs/app-profile.md` (49 to 41 KB) and `docs/agent-harness.md` (18 to 11 KB) condensed on
  his word; harness check passed. Not condensed: `docs/tooling-notes.md`, `docs/personas.md`.
- The full earlier texts (CLAUDE, DESIGN_SYSTEM, UI_ROADMAP, BUILT_LOG, HANDOFF, app-profile,
  agent-harness) are in `docs/archive/full-2026-12-23/`: read them when a build needs the detail.
- His decision page for D98 and D99: `docs/design/research/chart-ab-2026-12/decision.html` (the artifact
  "Range palette and counts list decision").
- Left open in `docs/app-profile.md`: §9's "Suits" lists disagree with `src/dev/playtestProfiles.ts`; §18 and
  `sim-playtester.md` disagree on the simulator's passcode.

- 2026-12-24, `/build production` pre-flight at d8226cb, from a cloud session: tree clean; types and all
  8,040 tests pass; `expo config` resolves; version 1.3.0; no change to `package.json`, `app.json`, `eas.json`
  or any migration since build 30 (8c21959). **Not run:** `expo-doctor`'s two online checks, dependency
  drift, the iOS export, the page checks, `eas whoami`, `eas env:list`: the cloud session cannot reach Expo's
  servers. No gate has run on this commit. The build itself has to start from his PC.

- 2026-12-24 to 12-30, an owner-called review (code-reviewer, record-auditor) of everything since build 30:
  code clean; the record audit's one blocker (a chart row and the History list it opens disagreed on
  "happened") fixed on his word: History leaves same-day answers out everywhere. Also built: the five Insights
  leftovers, the review's findings, and his 12-30 calls ("at least 8 times in 10"; one decimal where whole
  percents hide a lean; dots or bars per phone again). Full suite: 304 suites, 8,093 tests. Round 2 of the
  review is the next step, then a PR against `builder/1.3.0` if he asks for it.

- 2026-12-30, review round 2 (no blocker) and its fixes, then his two calls: History drops "N happened"
  when nothing in the list is scored; the end-of-run line leaves same-day answers out of happened and
  expected and says how many weren't scored. `CHECK PASSED` on the PR's head: see the PR. No reviewer has
  read the last two commits (round 2's fixes and these two calls).

## Where to look

- `docs/design/OWNER_NOTES.md`: every owner note, its status, the release plan.
- `docs/design/UI_ROADMAP.md` §2: decisions. `docs/design/BUILT_LOG.md`: what was built.
- `docs/HUMAN_VERIFICATION.md`: phone checks. `docs/APP_STORE_LISTING.md`: store text.
- `docs/app-profile.md`: the agents' reference; `docs/tooling-notes.md`: machine quirks.
- `docs/personas.md`: the playtest personas. `docs/SHIP_READINESS.md`: pre-launch decisions and open work.
- Full earlier text of compacted documents: `git show 7bb80c9:<path>`; before the 12-06 compaction, the tag
  `docs-full-2026-12-06` (7572efd), on his PC.
