# Handoff

What a new session needs to pick up the work. Overwritten each PR; the history is in git.

## Now (2026-12-06)

- Branch `builder/1.2.0`, committed, not merged or pushed.
- Live: 1.1.3 (build 22) passed App Review on 2026-12-06. `master` = `origin/master` = 1.1.3's
  branch tip (47f2c36); tags `submitted-1.1.2` and `submitted-1.1.3` (47824a4) are pushed.
- 1.2.0 is built: the You page with pages (D84, Appearance, Categories as an iOS list), Insights
  for a new user (D85), the card's one sentence (D86), reminders that can show the words (D87: a
  switch, off by default, never with the app lock on), the largest text sizes (#43), curly
  apostrophes. JS only, no migration. Its release gate ran 2026-12-06 (BUILT_LOG 221).
- Production build 1.2.0 (23) (EAS `c27062ad`, from be4a9ef) is uploaded to App Store Connect by
  the owner. Nothing in 1.2.0 has run on a phone or a simulator.
- After 1.2.0 is live: the campaign (#63; `GROWTH_AND_MONETIZATION.md` §0, §7). Then his calls:
  #49, #50, #52 (Coach personalisation, Coach cards, start survey; D81-D83), #17, #5 with #21, #53.

## The owner's next steps, in order

1. Confirm 1.1.3 is released (if Pending Developer Release, "Release This Version").
2. Once Apple has processed build 23: the three "1.2.0" sections at the end of
   `docs/HUMAN_VERIFICATION.md`, on TestFlight. Results come back through `/device-check`.
3. Publish the 1.2.0 privacy policy and support page: Pages serve `master`'s `docs/`, so they go
   to `master` in a commit that sets `docs/PRIVACY_POLICY.md`'s Effective date (now November 26)
   to the push day; he runs `git push origin master`. The live policy says reminders never show
   words.
4. Upload `01` to `06` from `screenshots/store/final-1206/` (git-ignored) on the 1.2.0 version
   page; `07-you` is optional, his call.
5. Paste from `docs/APP_STORE_LISTING.md`: What's New in 1.2.0, the review notes (§4), the new
   promotional line. Confirm the subtitle: the store has "Know when to trust your gut", his line
   is "Learn when to trust your gut".
6. Re-seed the demo account: `node scripts/seed-demo-sql.mjs <user-uuid>`, SQL into Supabase's
   SQL editor (same id replaces the demo rows; dates are relative to the run).
7. Add for Review with build 23 and the Plus products. Then the main session tags
   `submitted-1.2.0` on be4a9ef and merges into `master`; he pushes both.

## Not verified

1.2.0 has run only in Jest and the web build. Only the phone, or a simulator (his
`npx eas build --profile preview --platform ios`), can show the largest text sizes, Appearance's
override, "‹ You", swipes, the picture picker, the switch's trip to iOS Settings, reminders with
words, Manage subscription. Never run on any build: VoiceOver (not his priority), a cold-start
baseline. See `docs/HUMAN_VERIFICATION.md`.

## Known and left

Most consequential first.

- Remote migration history lists 001-009 though 010-012 are applied (SQL, 2026-11-20). No
  `supabase db push` until he repairs it (`supabase/README.md`, "Applying a new migration", 6).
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
- Reminders (gate 12-06): an edit while a reminder is being scheduled can leave the old one until
  the next launch (one check in `schedule()` closes it); `schedule()` checks the prediction is
  open only after iOS accepts; the digest's on/off copy has a two-call window at setup.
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
