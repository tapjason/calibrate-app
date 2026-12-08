# Handoff

What a new session needs to pick up the work. Overwritten each PR; the history is in git.

## Now (2026-12-07)

- Branch `builder/1.2.0`, committed, not merged or pushed.
- Live: 1.1.3 (build 22). `master` = `origin/master` = 47f2c36; tags `submitted-1.1.2`, `submitted-1.1.3`
  (47824a4) pushed. Local tag `docs-full-2026-12-06` (7572efd) holds every document in full before the
  compaction.
- 1.2.0 is built: the You page with pages (D84, Appearance, Categories as an iOS list), Insights for a new user
  (D85), the card's one sentence (D86), reminders that can show the words (D87), the largest text sizes (#43).
  JS only, no migration.
- **Build 24 passed his phone checks (2026-12-07)** and is the one to submit (not 23). His note #65 (the
  paywall shows no free month to an Apple ID that has subscribed before) stays as D62 has it, his call.
- After 1.2.0 is live: the campaign (#63; `GROWTH_AND_MONETIZATION.md` §0, §7), once his campaign decisions
  below are made. Then his calls: #49, #50, #52 (D81-D83), #17, #5 with #21, #53, and the lean-level question
  under "Known and left".

## The owner's next steps, in order

1. Build 24 (EAS `1f5a2033`, from 905dbe4) is uploaded to App Store Connect (submission `ecbc64aa`,
   2026-12-07); Apple's processing email comes next. Choose build 24, not 23, on the version page.
2. Phone checks: passed on build 24 (12-07). Check Apple's email for build 24 for any ITMS-91xxx warning.
3. Publish the policy and support page: `git push origin master` **today** (master holds them with
   "Effective: December 7, 2026"; reviewed 12-07: 1.2.0's paths, D87, RevenueCat's IDFV and country). On a
   later day, tell the main session first so it moves the date.
4. App Privacy, the same day (no build): Identifiers → Device ID: Collected, Linked, not Tracking, App
   Functionality (RevenueCat keeps the IDFV, his answer 12-07). Coarse Location (RevenueCat keeps a country from
   the IP): his call, recommended Yes, Linked, not Tracking, Analytics (`docs/APP_PRIVACY.md` §1).
5. On the 1.2.0 version page: upload `01` to `06` from `screenshots/store/final-1206/` into "iPhone with
   Dynamic Island (medium display)", replacing the old six (not `screenshots/store/final/`, the stale 11-20 set;
   leave out `07-you`, a web capture without the Privacy row).
6. Paste from `docs/APP_STORE_LISTING.md`, from a rendered view: the **description (§2)** (the live one still
   says "SHARP IN HEALTH" and "practice questions"), What's New in 1.2.0, the promo line, keywords, the review
   notes (§4). Subtitle (App Information): "Learn when to trust your gut" (recommended; it matches the
   screenshots and cards).
7. Walk the age-rating questionnaire against the draft (4+; Apple's list now has about ten questions the
   listing's table lacks). Confirm in Supabase that `COACH_ALLOW_UNENTITLED` and `REVENUECAT_IGNORE_SANDBOX` are
   absent and the delete-account secrets are set.
8. Re-seed the demo account (`node scripts/seed-demo-sql.mjs <user-uuid>`, SQL editor), confirm its Lifetime
   grant in RevenueCat, sign in once and tap Insights → Get feedback.
9. Add for Review with build 24 and the Plus products. Then the main session tags `submitted-1.2.0` and merges
   into `master`; he pushes both.
10. Before the campaign: decide paid installs or not (GROWTH §0 says none while revenue per install is below
    cost); counsel on the under-13 rule and Supabase Pro (both "before the public release": do or waive);
    storefront availability matching "no EU or UK" and trader status; the OpenAI $20 limit (the Coach fails
    silently for paying users if hit).

## Not verified

Build 24 passed his phone checks 1–29 (12-07). Never run on any build: VoiceOver (not his priority), a
cold-start baseline.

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
- Next build: declare Device ID (and Coarse Location if chosen) in `app.json`'s
  `ios.privacyManifests.NSPrivacyCollectedDataTypes` so the privacy report matches the label (RevenueCat's manifest
  lists only Purchase History). Once OpenAI's DPA is signed: policy §4 names OpenAI "on our behalf".
  For counsel too: Texas SB 2420's "significant change" (in force; the app has no PermissionKit), and the IDFV in
  RevenueCat's record from before an under-13 band (COPPA).
- Counsel not yet asked, with the app live in the US: the under-13 rule (D70;
  `docs/design/research/under-13-2026-11.md`, "For counsel", "Residuals"), Quebec by region, the
  frozen account's server data, the name (SHIP_READINESS 14, 24, 34).
- PRIVACY_POLICY §11 promises an in-app notice before a change that matters; none is built
  (`docs/PRIVACY_POLICY.notes.md`). Needed before D81 (b) or `UTC_OFFSET_SYNC` change the policy.
- Billing: "Nothing was charged." shows whenever the purchase call throws, false if Apple
  charged; a read under way at sign-out can put the old account's Plus in the guest's mirror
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
