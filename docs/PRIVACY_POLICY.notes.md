# Privacy policy: working notes

Not published (`docs/_config.yml` publishes only `index.md`, `PRIVACY_POLICY.md`, `SUPPORT.md`).
What the policy rests on in the code, what is open, and what to do when it changes. Not legal
advice. The evidence gathered 2026-11-18 to 11-20: git tag `docs-full-2026-12-06`.

## Where this stands

Published 2026-11-20 at https://tapjason.github.io/calibrate-app/privacy/ (`SUPPORT.md` at
`/support/`); the live version took effect November 26, 2026 (`master` pushed with 1.1.1).
Republished with 1.2.0's wording, Effective December 7, 2026 (committed to `master` 2026-12-07 for his push that day): You's menu paths; §5, D87's opt-in reminder words and the trial reminder; RevenueCat's IDFV and country (§1, §2, §4, §6, "What we never collect"; his RevenueCat answer, 2026-12-07); CalOPPA's cross-site line (§1); OpenAI's data controls re-read 2026-12-07. If the push slips a day, the Effective date moves with it.

## When the policy changes

1. Set **Effective:** at the top to the day `master` is pushed, in the commit that publishes it
   (step 5).
2. A change "that matters" needs the in-app notice §11 promises ("we'll say so in the app before
   it takes effect"). Built in 1.3.0 (note (b)): raise `PRIVACY_NOTICE_VERSION` (`src/constants/app.ts`) and add the
   notice's words (`src/components/settings/privacyNoticeCopy.ts`) in the build that carries the change.
3. Publishing is pushing `master` (the owner's push): GitHub Pages serves `docs/` from `master`.
4. To hold a rewrite while the live page stays: copy the published file to a `.live.md` name,
   list that under `include` in `docs/_config.yml` instead, and switch back in one commit (the
   comment there).
5. HTML comments are in the published page's source: keep the header comment short, and resolve
   and delete any OWNER comment before publishing (step 6).
6. A sentence true only of a given build goes live with, or after, that build (step 7), unless it is
   version-qualified ("From version 1.3.0"): then it may go live before, and must be live by the day the
   build is released when the app links to it (1.3.0's "What changed" sheet does).
7. Bring `docs/APP_PRIVACY.md`, `docs/SUPPORT.md` and the review notes in
   `docs/APP_STORE_LISTING.md` to the same facts; `/release-gate`'s policy audit reads them.

## Open points (counsel or the owner)

- **Counsel** (step 10; `docs/SHIP_READINESS.md`, "Counsel"): the nine points under "For
  counsel" in `docs/design/research/under-13-2026-11.md` (among them whether a frozen account's
  server data must be deleted, and §9's sign-in renewals), and whether the phone's region is an
  acceptable proxy for Quebec. If counsel changes the under-13 rule, §2 and §9 change with it.
- OpenAI's DPA (note (a)); the UK or an EU storefront (step 11); `UTC_OFFSET_SYNC` on (step 3a); a
  Supabase plan above Pro, or PITR (step 4).

## The numbered steps

Numbers kept: other docs cite them. Done by 2026-11-20 unless marked open.

1. Supabase → Authentication → Configuration → Audit Logs: "Write audit logs to the database"
   off. While on, each sign-in writes the email, IP address and Google name to
   `auth.audit_log_entries`, and nothing deletes them.
2. Purge: `delete from auth.audit_log_entries;`, then `select count(*) from
   auth.audit_log_entries;` must return 0 (it did, 2026-11-20).
3. Migration 010: guest event ids hashed, guest times cut to the UTC day (§2).
3a. Migration 011 (the two offset columns, §2.2) is applied; the app sends offsets only once
   `UTC_OFFSET_SYNC` (`src/constants/app.ts`, `false`) is on. **Open: when a build with it on
   ships**, the "if your version of the app backs … up" clauses in §2.2 and "What we never
   collect" become plain statements; the App Privacy form gains the offsets row
   (`docs/APP_PRIVACY.md` §1); and §7's clause needs new words, since `backfillOffsets`
   (`src/supabase/sync.ts`) fills in only offsets a phone still holds, so a prediction pulled
   from the server, or signed out of before that build's backfill, has none on the server.
3b. pg_cron and migration 012: §6's "13 months" holds only while 012's daily
   `purge-old-usage-counts` job runs (nothing else deletes usage counts), so the README's weekly
   check goes on, and pg_cron stays enabled (disabling it deletes every job).
4. **Open while the plan can change:** "within 7 days" for logs and backups (§6, §7) is true on
   Free and on Pro without PITR. On Team (14-day backups, 28-day logs) or with PITR, change those
   numbers first.
5. The Effective date (above).
6. OWNER comments resolved and deleted before publishing (above).
7. Publish with, or after, the build a sentence describes; a version-qualified one on or before the
   release day (above).
8. The warm-up notice is a saved stamp (`usageNoticeShownAt`, written when the notice is drawn);
   `usageCountsMayGoUp` (`src/components/warmup/usageNotice.ts`) lets a guest's counts go up only
   once it is set, so a phone without it sends nothing until it signs in. Erase clears it.
9. Rows an account left by signing out on a build before round 5 (2026-11-19) stay on that phone,
   out of view, until it signs in and out again, Erase runs, or the app is deleted. With no
   outside testers (the owner, 2026-11-20), only his phone.
10. The under-13 rule (§9, D70): the sandbox "Under 13" check passed (`docs/HUMAN_VERIFICATION.md`
   D4); counsel is **open** (above).
11. **Open:** §8 is written for the four launch storefronts (the US, Canada, Australia, New
   Zealand). Before the UK or any EU storefront: appoint the representative (UK GDPR Art 27,
   GDPR Art 27), and add the legal basis for each purpose, the legitimate interests behind usage
   counts, the transfer to the United States, and the right to complain to the ICO or an EU
   supervisory authority (UK GDPR Art 13 and its EU twin).
12. Canada: Usage stats start off on a phone set to Canada (D72 (b), `src/engine/usageStats.ts`);
   §1, §2 and §2.3 say so. Device check D6 passed.
13. D73: the on-device check before a Coach request is gone, and so is the policy's mention.

## Notes (a) and (b)

(a) **OpenAI's DPA** (§4). The text says only what OpenAI's public data-controls page says, and
names Supabase and RevenueCat alone as handling data on our behalf: accurate with or without the
addendum. Once the owner has executed it from the platform account holding the Coach's key
(`docs/OWNER_MESSAGES.md`), add OpenAI to §4's "on our behalf" sentence (Guideline 5.1.1(i) asks
the policy to confirm third parties give equal protection).

(b) **§11's in-app notice.** Built in 1.3.0 (the paragraph at the end of this file); until then nothing in the app said a policy change happened. The rewrite of
2026-11-20 needed none (no store users, no testers). 1.1.1's change (reminders never show the
words; live 2026-11-26) went out without one, and 1.2.0's (menu paths, D87's opt-in) is set to;
nothing records whether either "matters". 2026-12-07 (policy audit; his to overrule): no notice for 1.2.0's publish either, since the IDFV and country clauses describe what RevenueCat has received since 1.0.0 and nothing collected, used or shared changes. A practice change needs the notice built first.

## Promises the code must keep

| § | Promise | Where the code keeps it |
|---|---|---|
| 1, 3 | The Coach gets numbers, never words; added categories unnamed; no account id or email | `buildCoachContext` (`src/ai/coachContext.ts`); `CoachContext` (`src/types/index.ts`); `parseContext` (`supabase/functions/coach/contract.ts`); the `messages` in its `index.ts` |
| 3 | Off until switched on; the server checks Plus | `coachEnabled: false` (`src/store/settingsStore.ts`); `supabase/functions/coach/plusGate.ts` |
| 2 | Guest counts wait for the notice, carry no id, are hashed and day-only; off on a Canada phone until turned on; turning off deletes the queue | `usageCountsMayGoUp`; `src/analytics/flush.ts`; migrations 007 and 010; `usageStatsOn`, `phoneRegions` (`src/store/settingsStore.ts`); `clearEvents` (`src/db/analytics.ts`) |
| 2 | RevenueCat waits for Apple, never starts under 13, drops a stale account before reading Plus | `startBilling`, `ensureBillingStarted` (`src/billing/init.ts`); `apiKeyForPlatform`, `dropCachedAccount` (`src/billing/revenuecat.ts`) |
| 2, 4, 6 | RevenueCat gets the IDFV (its SDK, every request) and an IP from which it keeps a country; never the IDFA | purchases-ios `HTTPClient.swift`; the app calls no `collectDeviceIdentifiers`, `setAttributes` or attribution setter (`src/billing/revenuecat.ts`) |
| 2, 9 | The band asked each launch, kept on the phone, unreadable means under 13; sign-in waits 5 s; under 13 no sign-in, backup, counts, Coach or Plus; the renewals and sign-in gaps disclosed | `src/age/ageRange.ts`; `isUnder13Band`; `useAgeStore.localOnly`; `refuseWhenLocalOnly` (`src/supabase/auth.ts`); `src/supabase/client.ts`; `src/age/egress.test.ts` |
| 2.1 | Google's name and picture removed as they arrive | `supabase/migrations/009_strip_provider_profile.sql`; steps 1–2 for the audit log |
| 2.2 | A category goes as an id, never its name; offsets stay on the phone until backed up; Warm-up and trivia answers stay, tallies go | `PredictionWireRow`; `UTC_OFFSET_SYNC`; `warmup_completed` (`src/store/warmupStore.ts`), `practice_completed` (`src/store/practiceStore.ts`) |
| 2.3 | The 16 events, numbers and fixed labels only; the sign-in screen says so, with a switch; You → Advanced → Usage stats | `EVENT_NAMES`, `EVENT_PROPS`, `sanitizeProps` (`src/analytics/events.ts`); `USAGE_NOTE`, `USAGE_OFF_NOTE` (`src/components/account/SignInView.tsx`); `src/components/settings/AdvancedPage.tsx` |
| Never collect | A category's picture and names stay on the phone | `src/media/iconImage.ts`; the local `categories` table |
| 5 | Local notifications only; words only with the opt-in and the lock off; the digest a count, and from 1.3.0 the week's counts in place of it (only "your week is ready" and the open count under the lock), stopping after four weeks away | `remindersShowWords` (`src/notifications/scheduler.ts`); `reminderBody`, `reminderBodyWithoutWords`, `digestBody`, `digestContent` (`src/notifications/copy.ts`); `planDigest` (`src/notifications/digest.ts`) |
| 6 | Usage events kept 13 months | migration 012's daily job (step 3b) |
| 7 | Delete account clears server and phone, RevenueCat best effort; sign-out asks first, removes the account's rows, keeps this phone's counts, says if the session can't end; Erase keeps only settings, the Plus mirror, signed-out account ids and RevenueCat's install id | `supabase/functions/delete-account/`; `src/supabase/account.ts`; `authStore` (`deleteAccount`, `signOut`, `eraseDeviceData`); `readAtStake` (`src/supabase/signOutCheck.ts`); `unsyncedSignOutLine` (`src/components/settings/youCopy.ts`, shown by `YouAccountGroups.tsx`); `wipeEverythingOnDevice`, `INTEGRITY_COUNT_TABLES` (`src/db/account.ts`); `DeleteAccountView.tsx` |
| 7 | Deleted text overwritten in the phone's database | `secure_delete` (`src/db/client.ts`) |
| 10 | The session in the Keychain, this device only, an earlier install's copy cleared | `src/supabase/sessionStorage.ts` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`, the install marker) |
| 10 | The lock: the iPhone checks; the app learns pass or fail | `src/lock/appLock.ts` |
| 11 | A change that matters is said in the app before it takes effect | `PRIVACY_NOTICE_VERSION` (`src/constants/app.ts`); `selectPrivacyNoticeDue`, `acknowledgePrivacyNotice` (`src/store/settingsStore.ts`); `usePrivacyNoticeOpener`, `privacyNoticeCopy.ts` (`src/components/settings/`) |

**1.3.0 (owner, 2026-12-10).** Three edits ship with 1.3.0, each version-qualified so the page may go live
before the build (and must be live by its release day, since the sheet links to it): §3's clause on what "neither" means (a clarification: no new type, recipient or
purpose); §5's digest sentence (the digest shows the week's counts in place of the open count); §4's line on
RevenueCat's use of the country (a clarification). The owner ruled that none of them is a change "that
matters" under §11 ("The policy does not matter, I only have around 5 installs … the notice should not
matter too much"); the policy auditor had recommended treating the digest change as one. The in-app notice
is being built in 1.3.0 anyway as the mechanism for later changes, and its first notice carries the digest
change. Set **Effective:** on the day `master` is pushed (step 1).

**1.3.0, the line-by-line audit (policy-auditor, 2026-12-13; build 28, 8584344).** No must-fix: every claim
held against the code. Made on the branch, each a clarification (no new type, recipient or purpose, so no new
notice): §3 says where the Coach switch is and that it can be turned off (5.1.1(i): how to revoke consent),
and "mixed across confidence levels" for `mixed` (a range that leans while the pooled answers don't is also
`mixed`, `src/engine/read.ts`); §5's digest sentence covers the one-scored wording (`copy.ts`) and the lock
clearing a delivered recap digest; §7's sign-out sentence covers the same clearing (`scheduler.ts`,
`wordsOrWeekRecap`); the opening points to What leaves this phone; §2 says what the text share's App Store
link carries (`src/share/link.ts`: `pt`, `ct`, `mt` only). Still open, the owner's: OpenAI's DPA (note (a));
until it is signed §4 cannot say OpenAI handles data "on our behalf", which 5.1.1(i) asks a policy to
confirm of every third party.

**The notice exists from 1.3.0 (2026-12-12).** A one-time "What changed" sheet on Today when
`PRIVACY_NOTICE_VERSION` is above the phone's acknowledged version (`selectPrivacyNoticeDue`,
`src/store/settingsStore.ts`; `usePrivacyNoticeOpener`); a fresh install and an Erase record the current
version without a sheet. It says what changed; it does not hold the change back: 1.3.0's counted digest is
planned at launch, so a person who never reaches Today can get one before seeing the sheet (policy audit,
2026-12-12; acceptable under the owner's ruling above). **For a later change that matters, gate the new
practice itself on the acknowledged version**, not only on the build.
