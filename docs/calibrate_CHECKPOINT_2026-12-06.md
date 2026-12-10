# Fairly Sure: checkpoint, 2026-12-06

A snapshot of what the app does, what has been tested and how, and where the work stands.
The living sources are `HANDOFF.md` (branch state), `docs/design/OWNER_NOTES.md` (every owner
note), `docs/design/BUILT_LOG.md` (every step built) and `CLAUDE.md` (the spec). This file
doesn't replace them; it is a dated summary.

## 1. Where things stand

| | |
|---|---|
| On the App Store | 1.1.3 (build 22) passed review on 2026-12-06 ("ready for distribution", the owner's word). 1.1.2 (build 20) was live by 2026-12-04. |
| Store screenshots | Still the set from 2026-11-21: old badge names, no Warm-up intro, the old Sign in. 1.1.3 went to review without the retaken six. |
| Installs | None yet, and no impressions (the owner, 2026-12-04). No promotion has run. |
| In progress | 1.2.0 on `builder/1.2.0`: the You page redesign, Insights for a new user, the new category card, and today's additions (section 3). Nothing in 1.2.0 has run on a phone or a simulator. |
| `master` | At 1.1.3's branch tip (47f2c36), pushed 2026-12-06 with tags `submitted-1.1.2` and `submitted-1.1.3`. |
| Campaign | Waits for 1.2.0 to be live with retaken screenshots (owner note #63). |

**Releases so far:** 1.0.0, 1.1.1, 1.1.2, 1.1.3 (tags `submitted-1.0.0`, `-1.1.1`, `-1.1.2`, `-1.1.3`).
iOS only, iPhone only.

## 2. What the app does today (1.1.3, live)

**The core loop, all free**
- **Warm-up (first run):** an intro page, then ten two-choice questions with a 0–100% confidence
  control. The result reads those ten in counts, names a lean only beyond luck, and gives the first
  share card. Never mixed into the real record.
- **Log:** words, a confidence (starts empty), a due date (starts on Tomorrow), a category (starts
  empty). "Log it again", "Save and log another", a kept draft, the prediction's own past outcomes,
  the track record for the chosen range, "+ New category" in place.
- **Resolve:** Yes, No or Can't tell, with an optional note. Early answers in one step. An answer on
  the day a prediction was logged is saved but not scored. Corrections for 24 hours; a Can't tell
  can be answered for a week.
- **The record's guards:** deleted calls, late date moves, late rewordings and answers moved between
  categories are counted on Insights, on this phone only. New words make a new prediction.
- **Score:** a 0–100 calibration rating (count-weighted absolute error over five ranges), hidden until
  20 scored answers; its give-or-take; what perfect calibration would score on the same answers; a
  quiet Brier line from 50 answers.
- **Insights:** the calibration chart, the lean read (one rule everywhere: outside the middle 80% of
  luck and at least 5 points, never under 10 answers in a range), per-category scores and badges,
  "furthest off", since last week.
- **Badges per category:** Getting started, Bronze (20 answers), Silver, Gold, Platinum, each tier
  cleared at the score's low end, with a count minimum. A badge can fall, and the app says so.
- **Streak:** one prediction logged or answered keeps the day; three is the daily goal; rest days;
  checkpoints at 7, 30, 100, 365 days. It can be hidden.
- **Trivia:** three questions a day, the same for everyone, just for fun, never in the record.
- **Share and recaps:** the category identity card, weekly and yearly recaps, the Warm-up card, as a
  PNG or as text with the App Store link. Never paywalled.
- **Notifications:** a due-day reminder (7 PM or a chosen time), a weekly digest, a trial-ending
  notice. Local only, no server push.
- **History:** open predictions first, then every past one, filterable; CSV export.

**Accounts, privacy, safety**
- Sign in with Apple, Google, or email (existing accounts); sync to Supabase; sign-out removes the
  account's data from the phone; Erase and Delete account.
- App lock with Face ID, with a "Lock after" time.
- Under-13 phones are local-only: no sign-in, sync, usage counts, Coach or purchases.
- Usage counts wait for consent; off by default on a phone set to Canada.

**Plus (paid)**
- Coach: up to three short insight cards about the person's own numbers. No words the person typed
  reach the model. Since 1.1.3 it leads with the category furthest off and its suggestion holds no
  number.
- Trends and card themes.
- $4.99 a month, $34.99 a year with one free month, $79.99 lifetime. The owner saw all three prices
  on the live app (2026-12-05).

**Cut or dormant:** the AI "refine" button (built, flag off, not deployed).

## 3. What 1.2.0 adds

**Built before today, on the branch (web-checked only)**
- **The You page** as a profile and a map: a summary card (rating, streak, badges, who is signed in,
  Share), the Plus row, then pages for Categories, Notifications, Appearance, Privacy, Help,
  Advanced and Plus, with the account at the bottom. Owner notes #8–#10, #13–#16, #25–#27, #29,
  #31, #32, #34.
- **Appearance:** System, Light or Dark (D84).
- **Categories as an iOS list:** Edit, a page per category, swipe, a Hidden section, and Delete for
  an added category with nothing filed under it (#59).
- **Notifications as one switch** that shows what is true, and opens iOS Settings when iOS has said
  no (#54).
- **Insights for a new user** (D85, #2–#4): until the score unlocks, the progress block, one line
  and a fold over what's there so far; one Share button above the Plus card; axis titles on the
  chart, a line on how to read a dot, no "n=" labels.
- **The category card says its read in one sentence** in place of the strip of marks (D86, #61).

**Built today, 2026-12-06 (uncommitted, tests pass per builder, full check not yet run)**
- **Reminders can show the prediction's words** (D87, #64): a switch on You → Notifications, off by
  default. On, a reminder reads "{the words} · You said 70%". Never while the app lock is on. No
  Happened / Didn't buttons. The old pre-1.1.1 choice is not carried over. Editing a prediction's
  words redoes its reminder. The store and scheduler halves are done; **the switch itself is being
  built now.**
- **Largest text sizes** (#43): the tab title bars are capped so they no longer clip; "Calibrating"
  no longer breaks mid-word; a card's confidence drops to its own line instead of splitting. Log's
  title and Today's identity line are being fixed now.
- **Curly apostrophes** everywhere in the app's words (about 105 strings), on screens and in
  sign-in, sign-out and category messages.
- **Cleanups:** dead strip checks removed; one stale sentence in How scoring works being replaced.
- **Docs:** D87 in `CLAUDE.md`, the design system, the roadmap and the app profile; draft wording
  for the privacy policy §5 and the support page.

**Not in 1.2.0, by the owner's decision of 2026-12-06:** the start survey with a Coach focus (#52,
D83), richer Coach personalisation (#49, D81 b) and the Coach's cards (#50, D82). They wait for the
version after.

## 4. How it has been tested

| Kind | What has run | Latest |
|---|---|---|
| Automated | `scripts/check.sh`: strict types, then every Jest test | 272 suites, 6,323 tests, exit 0 on 2026-12-05. Today's work has passed its own suites and the quick type check; the full run is next. |
| Blind playtests (web, one persona per run) | Rounds 1 to 23, 2026-11-01 to 11-14, 23 written reports in `docs/design/research/playtest-*.md`, aggregated in `aggregate-2026-11-12.md` and `round-plans.md` | Round 23, appeal in matched pairs, on step 179. None since the voice rewrite, the medals or the You page. |
| Web functional passes | 13 dated passes since 2026-11-23 under `.tooling/web/` | 2026-12-05: You (402 and 320 wide, light and dark) and Insights for 1.2.0; no defects, no app console errors. |
| Cloud iOS Simulator | 3 runs: 2026-11-22, 2026-11-25 (1.1.1) and its second run | 1.1.1. Nothing from 1.1.2 on has been on a simulator. |
| The owner's iPhone | TestFlight builds, among them 2, 19, 20, 21 and 22 | Build 22 (1.1.3), 2026-12-03: "The fixes are all good". |
| Owner-called reviews and release gates | Code, record and policy audits at each gate | 1.1.3's gate, 2026-12-01, with fixes re-checked. 1.2.0 has had none. |

**What the blind rounds changed, in short:** the Warm-up reads counts and names a lean only beyond
luck; same-day answers aren't scored; the score holes are counted; the first badge and a category's
score both come at 20; plain counts on the chart; the fine print folded away; the voice rewritten
plainer with far less text; medals instead of invented tier names.

**Never verified on any device for 1.2.0:** everything in section 3. In particular the pushed pages
and back control inside the You tab, the appearance override, the Categories swipe and picture
picker, Manage subscription, the Notifications switch against real iOS permission, a reminder
with words on a real lock screen, and every large-text fix (web has no Dynamic Type).

**Not run by the owner's choice so far:** VoiceOver, and the largest text size on the phone.

## 5. Next steps to the campaign

1. **Finish today's build:** the #64 switch, the last two large-text fixes; then the full check and
   a web pass. Commit.
2. **The owner's look** at the You page, the new Insights and the category card (web shots, then the
   phone).
3. **Release gate for 1.2.0:** `check.sh --release`, the code, record and policy audits, the web
   playtest, the release audit, and any fixes. A simulator pass is recommended and needs a preview
   build the owner confirms.
4. **TestFlight:** `/build production` once the owner confirms the exact command; his `eas submit`;
   his phone checks (`docs/HUMAN_VERIFICATION.md`, the 1.2.0 sections).
5. **Retake the six screenshots** from the final 1.2.0 screens (shot list: `docs/APP_STORE_LISTING.md`
   §5) and **upload them on the 1.2.0 version page before Add for Review**, with the new subtitle
   and promotional text (#11b) and What's New.
6. **Publish the policy and support pages** (`git push origin master` after the merge), then tag
   `submitted-1.2.0`.
7. **Once 1.2.0 is live:** the campaign (`GROWTH_AND_MONETIZATION.md` §0 and §7).

## 6. Open decisions

| Item | State |
|---|---|
| Start survey and Coach focus (#52, D83) | Proposal: no survey; one optional "Focus" setting when Coach is first turned on. After 1.2.0. |
| Coach's richer numbers (#49, D81 b) | Needs new context fields, a privacy policy change and a redeploy. After 1.2.0. |
| Coach cards (#50, D82) | Waits for the owner's look at a mock. After 1.2.0. |
| A due date of today (#17) | Unchanged; a design pass on the same-day rule is the owner's to call. |
| Insights as a tab (#5, #21) | After 1.2.0, once Insights is slimmer. |
| Warm-up length (#53) | Decide from real install data. |
| The privacy policy's effective date | Set when the 1.2.0 wording is published. |
| Two old listing files uncommitted in the tree | `store-listing-draft-1.0.1.md` (a promo edit) and `store-listing-paste-1.1.0.txt`; left as found. |

## Addendum, later on 2026-12-06 (sections 3 and 5 predate this)

- **The 1.2.0 release gate ran** (`docs/design/BUILT_LOG.md` row 221). One blocker was fixed: allowing notifications
  in iOS Settings started no reminders until a restart. `check.sh` exit 0 after (275 suites); no simulator pass.
- **Build 1.2.0 (23)** was built by the owner from be4a9ef and uploaded to App Store Connect on 2026-12-06.
- **The six screenshots were retaken** from the 1.2.0 screens (`screenshots/store/final-1206/`).
- **What remains is the owner's:** the phone checks on build 23 (`docs/HUMAN_VERIFICATION.md`), publishing the
  policy and support pages, uploading the screenshots and store text, then Add for Review.
