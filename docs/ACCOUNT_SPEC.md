# Fairly Sure — Account Spec: sign-in, sign-out, deletion

**Status:** built and live (1.2.0). Screens call stores, stores call services
(`src/supabase/auth.ts`, `account.ts`, `sync.ts`); nothing in the core loop waits on them. The
guest→account handoff is `authStore.handleSession` → `migrateGuestDataToUser`. How each rule was
reached is in `docs/design/BUILT_LOG.md` and the full earlier spec,
`git show 7572efd:docs/ACCOUNT_SPEC.md` (the tag `docs-full-2026-12-06` marks that commit); the
server side is `supabase/README.md`.

## Principles

1. **Signing in stays optional.** The core loop never asks for an account; sign-in buys backup
   and sync, the Coach, and Plus on a new phone.
2. **Offered in context, never as a gate:** You's account rows, the Coach panel for a Plus
   guest, the backup nudge.
3. **Delete means delete:** server, RevenueCat and device, no soft delete.

---

## 1. Sign-in

### Surfaces

- **You:** the summary card's account line says who is signed in ("Signed in with Apple" for a
  private-relay address). At the foot (`YouAccountGroups`): **Sign in** for a guest; **Sign
  out** for an account, over a footer saying the predictions leave this phone and come back with
  a sign-in; then, alone in red, **Delete account** or (a guest) **Erase your data on this
  phone**.
- **Sign-in screen** (`app/account/index.tsx`, `SignInView`): Apple's button, then "Continue
  with Google" (`GOOGLE_SIGN_IN_ENABLED`, on), then email. **Create account is hidden** (D69 (c),
  `EMAIL_SIGN_UP_ENABLED = false`) until a custom mail sender works: email only signs in to an
  existing account, and `newHereLine` points someone new at the buttons shown. With the flag on,
  Create account's password rules are 8+ characters, upper, lower, a number, ASCII
  (`HUMAN_VERIFICATION.md` A5). Under the buttons, the **Usage stats** switch (D71 (d); the same
  setting as You's and the Warm-up's) and `USAGE_NOTE`: counts, never words, sent with the
  account, including any queued on this phone (5.1.1(ii)). On success, `onAuthStateChange`
  migrates guest data (only on a sign-in the person started, §2), reloads and syncs.
- **Apple:** a fresh nonce per sign-in (`makeAppleNonce`, 32 random bytes from `expo-crypto`):
  its SHA-256 to Apple, the raw value to Supabase, which refuses a token whose nonce doesn't
  match. No nonce, no sign-in (`APPLE_UNAVAILABLE`). Email scope only. Deletion's
  re-authentication sends one when it can.
- **Google** (step 192): no SDK. `signInWithOAuth` (`skipBrowserRedirect`,
  `prompt=select_account`) → the system sheet (`openAuthSessionAsync`, not ephemeral) →
  `exchangeCodeForSession` (PKCE), redirect `fairlysure://google-auth` (`app/google-auth.tsx`, a
  blank route). Nothing logs the URL or code or reads Google's token. Migration 009 strips the
  name and picture Google sends from `auth.users` and `auth.identities`; the name still reaches
  Supabase's sign-in logs (1 day on Free, 7 on Pro) with the audit log off (policy §2.1).
- **`CoachPanel`:** a Plus guest is offered sign-in and no request is made (under the under-13
  rule, a Plus mirror sees `LOCAL_ONLY_COACH`, and no offer).
- **Under the under-13 rule (D70)** there is never a way to sign in. You shows a guest one static
  row, "Kept on this phone", with the lines in `src/components/age/localOnlyCopy.ts`; a frozen
  account keeps Sign out (with `LOCAL_ONLY_FROZEN_FOOTER`) and Delete account. The Plus row, the
  Usage stats switch and the Coach go (stored choices kept). The account route never mounts
  `SignInView` (a guest sees `LocalOnlyPage`, a frozen account the frozen footer), and a band
  arriving while it is open takes the form away.

### Store

`authStore`: `signInWithEmail`, `signUpWithEmail`, `signInWithApple`, `signInWithGoogle`,
`signOut`, `deleteAccount`, `eraseDeviceData`, `pending` (also up while a sign-out the client is
still running settles), `hasAppleIdentity`, `hasGoogleIdentity`.

**The under-13 refusal (D70).** Every sign-in action goes through `accountSignIn`. On a launch
waiting for Apple's age answer it waits at most 5 s (`AGE_ANSWER_WAIT_MS`), then refuses with
`LOCAL_ONLY_SIGN_IN` while local-only, or **`AGE_PENDING_SIGN_IN` while the answer is still
pending** ("Sign-in isn't ready yet. Try again in a moment."), and checks again before the
service call. A launch waits only with no stored band, an under-13 band or an unreadable one;
with a stored 13+ band Apple is asked in the background and nothing waits. Each exported sign-in
function opens with `refuseWhenLocalOnly()`, and the rule is checked again around the native
sheets (Apple's before it opens and before the token reaches Supabase; Google's before the code
is exchanged). Residuals, only when the stored band was 13+ at the start: Google's server-side
user already exists when the sheet closes (the app refuses the session); an email sign-in sent
before a background under-13 answer goes through and is then frozen. An adult whose answer
never comes can't sign in that run. Guards: `src/age/egress.test.ts`,
`authStore.localOnly.test.ts`.

### The email-confirmation decision

Supabase's built-in sender reaches only members of the Supabase organization, 2 emails an hour;
with "Confirm email" on, a real email sign-up never gets its link.

- **Option A, turn off "Confirm email":** instant sessions, unverified addresses, still no
  password reset. **Never once another provider ships**: an address someone else registered first
  would be linked to its real owner's Google or Apple sign-in
  (`design/research/sign-in-providers-2026-11.md` §5).
- **Option B, custom SMTP:** real confirmation and reset; needs a domain, then
  `emailRedirectTo: 'fairlysure://auth-callback'` in `signUpWithEmail` and a route calling
  `exchangeCodeForSession`.

**Decided:** "Confirm email" stays on; B (`SHIP_READINESS.md` decision 6), not set up, and the
password reset waits on it (decision 12). Until then Create account is hidden; existing accounts
sign in by email and nobody can reset a password. `signUpWithEmail` returns
`needsConfirmation: !data?.session` for when it returns.

---

## 2. Sign-out

**Sign-out takes the account's rows off this phone** (D69 (a)), all but its integrity counts.
One more push first; anything that would be lost for good is asked about first; the rows go
before the session ends. Signing back in brings back what the server has.

`authStore.signOut(opts?)`, `pending` held throughout:

1. **One more push** (`pushNow`): unsent deletions, then dirty rows, after any running sweep; no
   pull. Each request checks the session is still the account's; at most 10 s, a straggler
   carrying on (step 3 waits). **Deletions are conditional:** a tombstone keeps the status and
   `resolved_at` this phone held (`deleted_status`, `deleted_resolved_at`, SQLite 021; an older
   one reads as "deleted open"), and the server row goes only while open, or holding the answer
   this phone deleted or last synced (`synced_status`, `synced_resolved_at`; `deletionMatch`,
   rule `tombstoneCovers`). When the server holds it answered
   differently, the phone restores the row and drops the tombstone
   (`reconcileTombstoneWithRemote`). A row refused alone at a cap (`PT429`) waits an hour unless
   it changes (`AT_CAP_RETRY_MS`), still dirty.
2. **What would be lost** (`readAtStake`, `src/supabase/signOutCheck.ts`): changes not on the
   server (`countUnsynced`: dirty predictions, answers the pull kept and must push back, unpushed
   deletions) and categories only this phone has (`countLocalOnlyCategories`: added, renamed,
   given an icon, hidden). Queued analytics don't count; an unpushed deletion isn't lost (its
   tombstone is kept and goes up at the next sync here).
   - Anything not agreed to: `{ ok: false, unsynced, localCategories }` and **nothing changes**.
     You asks "Sign out anyway?" in a system alert naming the counts (`unsyncedSignOutLine`);
     its Sign out (inert while the app is locked) calls `signOut({ discardUnsynced: true })`,
     which agrees only to what was told (`agreedCovers`: no count higher, no dirty row new or
     changed since; `askedAbout` per account and run) and, with nothing asked, to nothing.
   - The read fails: `SIGN_OUT_CHECK_FAILED`, nothing changed.
3. **Mark, then stop syncing:** `addOwedWipe(account, 'signOut')` (`authMarkers.ts`,
   AsyncStorage); `stopSyncFor` waits at most 10 s for the sweep and any `pushNow` (a straggler
   writes nothing more but its sent marks); the account joins `wipesInHand`, so a client
   `SIGNED_OUT` meanwhile starts no second wipe.
4. **Read again just before the wipe:** a change since step 2 keeps the account (`keepAccount`:
   sync resumes, this mark dropped) and asks again; a failed read does the same with
   `SIGN_OUT_CHECK_FAILED`.
5. **Wipe:** `eraseAccountHere(account, 'signOut')` → `wipeLocalUserData(account,
   { deviceData: false, keepIntegrityCounts: true })` (§3.4); the sync cursor cleared and caches
   swept either way. A wipe that went settles this mark (an earlier deletion's waits for the
   session to end); a failed one stays owed and `initialize()` retries it. Then
   `rememberSignedOutHere`, before the session ends.
6. **End the session** (`endSession('global')`):
   - Online: `supabase.auth.signOut()`, scope `global` (every session of the account, every
     device), 10 s (`SIGN_OUT_TIMEOUT_MS`).
   - Offline, refused or timed out: `clearStoredSession` removes auth-js's keys (the storage
     key, `-code-verifier`, `-user`) and reads back; `{ ok: true, localOnly: true }`. The server
     session stays valid and never expires on its own; the next connected sign-out, or the
     account's deletion, ends it.
   - Even this phone's copy couldn't go: still signed in (the "signed out here" mark taken back,
     sync resumed, the owed wipe this sign-out added dropped; one a deletion marked earlier
     stays: `keepAccount`). After a wipe: `SIGN_OUT_FAILED_AFTER_WIPE` (backed-up rows come back
     with a full pull; what was agreed lost is gone), or `…_LOCAL_ONLY` for a frozen account. No
     wipe: `SIGN_OUT_FAILED`. You shows and announces it; delivered reminders that may show
     words are dismissed anyway.
   - Ended after the wipe went: nothing is owed for the account any more, an earlier
     unconfirmed deletion's mark included.
7. **To the guest:** `handleSession('APP_SIGN_OUT', null)`: the Coach's cards cleared; billing
   logs out to free (before RevenueCat has started, local-only, or with no SDK or key, only the
   mirror drops; its next start with nobody signed in logs the old account out before reading
   any entitlement, reads saying "couldn't find out" and purchases "unavailable" until it can
   tell: `dropCachedAccount`); reminders to come cancelled; Log's draft and the answer run
   cleared; delivered reminders that may show words, and from 1.3.0 delivered weekly digests that carry the week's counts, dismissed (`dismissDeliveredReminderWords`,
   also when a session ends by itself).

**What stays:** the Warm-up, age band and practice (the phone's), settings (sign-out writes
none), guest rows, and the account's `SIGN_OUT_KEPT_TABLES` (`src/db/account.ts`): the integrity
counts (`prediction_deletions`, `prediction_postponements`, `prediction_refiles`,
`prediction_category_origins`) and `sync_markers`; ids, dates, category ids, no words; they
count again when it signs in here (D45). A guest's Erase and a confirmed deletion remove them.
**What doesn't come back:** the account's categories (an added one shows "Other" until named
again, D39), queued analytics, and while `UTC_OFFSET_SYNC` is off the UTC offsets (pulled rows
are read in the phone's zone).

**Signing back in** (`asPersonSignIn`) clears the "signed out here" mark, any owed wipe and the
sync cursor: the first sync pulls everything, and a kept unpushed tombstone goes up.

**A session that ends by itself** (a global sign-out elsewhere, revoked, expired) wipes nothing,
except with a `'deletion'` owed mark (§3.2 step 8): then `handleSession` wipes the account's rows
(`'accountRows'`, counts included; not the Warm-up, band or practice) and settles the mark if
the wipe went. Otherwise the rows stay
under the account's id, out of view, until it signs in and out here, a guest's Erase, or the app
is deleted (privacy policy §7).

**At launch** (`initialize()`): markers loaded (unreadable means none). **A stored session opens
as its account, online or not** (step 209): the client's read gets 2 s
(`LAUNCH_SESSION_WAIT_MS`); past that, or on a retryable fetch error, the session record on the
phone opens the account (`readStoredSessionUser`), not the guest. Nothing is sent until the
client holds the session; a later definite refusal signs the phone out (`followLateLaunchRead`).
A stored session for an account marked signed out here is discarded. Owed wipes for accounts not
signed in run (`eraseKindFor`: a sign-out's keeps the counts), each settled if the wipe went; an
owed `'signOut'` for the
signed-in account is dropped; an owed `'deletion'` waits for the session to end.

**Races:** a late token refresh that writes a signed-out account's session back is ignored and
removed unless it comes from a sign-in the person started (ten accounts remembered; the app
follows it out if it was the shown account's); auth-js's own sign-out still running after 10 s
is reported by `signOutStillSettling()` for up to 60 s (`LATE_SIGN_OUT_WAIT_MS`), holding
`pending` and `asPersonSignIn`; only a person-started sign-in moves guest rows; no sync writes
after the wipe.

**What sync keeps** (`src/supabase/sync.ts`). Last write wins by `updated_at`, except that **no
answer goes back to open**: if this phone's row is answered and the pulled copy open, or a Yes or
No against a pulled "Can't tell", this phone's whole row stands and goes back up with a later
`updated_at` (D34, D45; migration 011 does the same on the server). Deletions go first,
conditionally; pull skips tombstoned ids; another phone keeps its copy until deleted there. A
sweep checks the session before each request; pushes at most 100 rows a request
(`PUSH_BATCH_SIZE`), pulls at most 500 (`MAX_PULL_BATCH`); failures are logged
(code and message only) and swallowed.

**Under the under-13 rule (D70)** a signed-in account is **frozen**, not signed out or deleted
(it may be an adult's): rows stay; nothing uploads (`syncForUser`, `syncNow`, `pushNow`,
`backfillOffsets` no-op; a sweep stops before its next request); no Coach request; queued usage
events cleared. **Sign out and Delete account work**: sign-out's push sends nothing, so it asks
about every change; deletion still calls `delete-account` and Apple's re-auth, the one upload
left open. The client's `autoRefreshToken` is on only when uploads may start
(`uploadsMayStart()`; `pauseSessionRefresh` / `resumeSessionRefresh`). **Residual, disclosed**
(privacy policy §9): supabase-js still renews an expired (or within-90-s) session when the client
is made and at any `getSession()`, so a frozen sign-in is renewed whenever the app starts with it
expired (refresh token, IP and user agent to `auth.sessions`; no predictions), and on a launch
that waits, before Apple's answer; pinned in `src/supabase/auth.localOnly.test.ts`. Sign out and
Delete account rely on that refresh.

**Apple is asked at every launch** (`src/age/ageRange.ts`; the band belongs to the install). A
stored 13+ band: asked in the background; an under-13 answer closes the gate mid-run and stops a
sweep or flush before its next request (one in flight completes; a sweep stopped after a
deletion's read-back restored a row rebuilds the stats locally). **A launch that waits** (no
band, under-13, unreadable; the gate shut until Apple answers 13+; a throwing read is tried once
more): a sweep waits at most 60 s (`AGE_SYNC_WAIT_MS`), sign-out's push 5 s, a sign-in is refused
after 5 s, RevenueCat isn't configured until the answer, and the Coach, Refine and the trial
reminder's read wait. **If the rule lifts**, refresh resumes and the account syncs.

### 2.1 Where the session is kept (D69 (d))

On iOS, the **Keychain** (`createSessionStorage`, `src/supabase/sessionStorage.ts`, over
`expo-secure-store`), every item `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`: readable after the first
unlock, never migrated to another device or restored from another device's backup. Key
`sb-<project ref>-auth-token`, passed explicitly. Web uses AsyncStorage.

- Chunks of at most 2,000 bytes, two slots with the header written last; a missing chunk reads as
  no value.
- A marker in AsyncStorage (`calibrate:session-in-keychain`) ties the Keychain's copy to this
  install; without it, launch clears those Keychain keys first, so a reinstall never signs back in.
- An AsyncStorage session from an older build is moved into the Keychain. With both present,
  `decideMode` keeps the later-expiring (`storedSessionExpiry`; unreadable loses, a tie keeps the
  Keychain's); an unreadable Keychain that run means no session, never the AsyncStorage copy.
- Deletes are read back (`expo-secure-store` drops the Keychain's answer): a copy still there, or
  a failed read-back, throws; a launch clear that didn't take keeps that run on AsyncStorage with
  the marker unwritten.
- Falling back: any failure to set the Keychain up keeps that run on AsyncStorage; the next launch
  decides again. Reads never throw; a refused write throws, so a sign-in that can't keep its
  session fails.

The account markers (`calibrate:auth-markers`) and the sync cursor stay in AsyncStorage (no
tokens).

---

## 3. Account deletion

### 3.1 Requirements (Apple)

[Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
(Guideline 5.1.1(v)): started in the app and easy to find (a link out to a website isn't
acceptable as the main path); deletes the account record and its personal data; Sign in with
Apple tokens revoked through the REST API; auto-renewing subscribers told billing continues and
asked to cancel first (scheduling deletion at expiry only alongside an immediate option); a
confirmation allowed, "unnecessarily difficult" not; if not instant, say how long; confirm when
done; guests deletable too (§3.5).

### 3.2 Flow

`app/account/delete.tsx`, from You → Delete account:

1. **Explain** what goes (account, predictions, reflections and history from the server and this
   phone; Warm-up and trivia answers from this phone), at once, for good.
2. **A renewing subscriber** (`isPlus`, source `trial`, `monthly` or `annual`) is told billing
   won't stop and offered **Manage subscription** (`Purchases.showManageSubscriptions()`, with
   `https://apps.apple.com/account/subscriptions` as a fallback). Lifetime needs no warning.
3. **Confirm:** **Delete my account**, then a system alert ("Delete your account for good?"; a
   renewing subscription adds that it keeps billing). No typed word.
4. **Identities.** A Google identity (`hasGoogleIdentity`) gets a note on removing the app in the
   Google Account (no token to revoke). An Apple identity (`hasAppleIdentity`:
   `app_metadata.provider`, `providers` or `user.identities` names Apple; `provider` alone names
   only the first way in) calls `AppleAuthentication.signInAsync()` again for a fresh
   `authorizationCode` (10 minutes) for the revoke.
5. **The Apple sheet cancelled:** delete anyway, unrevoked. Whenever an Apple account's revoke
   isn't confirmed (cancelled, skipped, failed, a different Apple ID, or confirmed only by the
   "already deleted" check), the finished screen says how to remove Fairly Sure under Settings →
   your name → Sign in with Apple.
6. **Call** `POST /functions/v1/delete-account` `{ apple_authorization_code? }`
   (`deleteAccountOnServer`): the token and user id read first (10 s), sent only for this account
   (`expectedUserId`), waiting up to 45 s. **Before it**, `addOwedWipe(userId, 'deletion')`,
   stamped with each request's time (`deletionAskedAt`), so the rows leave the phone even if the
   server deletes it unheard.
7. **Done means gone:** `200 { ok: true }`, or after any unconfirmed call **the "already deleted"
   check** (`auth.getUser(token)`, no refresh, 10 s; only `AuthApiError` 403 `user_not_found`
   counts). Then `eraseAccountHere(userId, 'confirmedDeletion')`: the Coach's cards, the card's
   left-off categories, the streak moment day and the usage line's stamp cleared; sync stopped;
   the device wiped with device data (§3.4; if the wipe went, `forgetBand`, the under-13 gate
   staying on for the run); Warm-up and practice reset; cursor cleared and caches swept either way; Log's draft
   and the answer run cleared; the mark settled if the wipe went (else retried at launch, account
   rows only). `auth.signOutLocal()`, `handleSession('APP_SIGN_OUT', null)` (fresh guest, billing
   free), notifications dismissed. Nothing after the server's confirmation reports failure.
8. **Not done:** nothing deleted locally. `DELETE_FAILED_MESSAGE` (the account certainly exists,
   or no request was made) drops this attempt's mark; `DELETE_UNCONFIRMED_MESSAGE` (every other
   case: a timeout, any 5xx, no connection, or a check that couldn't say) keeps it, so the rows go once the session
   ends by itself. After an unconfirmed request, a later "still exists" (`stillExistsAt`) settles
   the mark only if asked over 10 minutes after it (`deletionCanNoLongerLand`,
   `DELETION_CAN_LAND_WITHIN_MS`), since the function's last step has no deadline and a worker
   can run to the platform's wall-clock limit (400 s paid, 150 s free); otherwise the mark keeps
   the earlier time (one with none keeps the new stamp as a later bound).

**A half-deleted state (server gone and device intact, or the reverse) must not happen.**

### 3.3 Edge Function `supabase/functions/delete-account/`

JWT verified (`auth.getUser`), 3 calls a minute, body at most 4,000 bytes, a generic `internal` on
failure. **The auth user goes last**, so an earlier failure leaves an account the user can retry.
Legs 1 and 2 run together, each cut off at 20 s (`LEG_DEADLINE_MS`; each upstream call 8 s):

1. **Apple revoke** (with a code only): an ES256 client secret (`iss` team id, `sub` bundle id,
   `aud` `https://appleid.apple.com`), `POST /auth/token`, then `POST /auth/revoke`. **Only the
   account's own grant**: the `sub` in Apple's id_token must match the account's Apple identity,
   else nothing is revoked and `skipped` says so; an account with no Apple identity never sends
   the code to Apple. Best effort.
2. **RevenueCat:** `DELETE /v2/projects/{project_id}/customers/{user_id}`; best effort, 404 is
   done. It doesn't cancel an App Store subscription (flow step 2 does).
3. **`auth.admin.deleteUser`**: a hard delete; `predictions`, `coach_usage`, `entitlements` and
   `analytics_events` cascade.
4. `200 { ok: true, skipped }`.

Secrets by name: `APPLE_TEAM_ID`, `APPLE_SIWA_KEY_ID`, `APPLE_SIWA_PRIVATE_KEY` (a Sign in with
Apple key, not the In-App Purchase key), `APPLE_CLIENT_ID` (the bundle id),
`REVENUECAT_DELETE_KEY` (v2, customers write), `REVENUECAT_PROJECT_ID`. Missing ones skip their
leg, logged. Decisions are in `deletionPlan.ts` (no Deno imports; Jest-tested).

**What outlasts it** (privacy policy §6–7): Supabase's logs (user id; auth logs the email; 1 day
Free, 7 Pro), backups (7 days on Pro), OpenAI's abuse logs of earlier Coach summaries (up to 30
days, no id), guest usage counts (no id; purged at 13 months), copies on other phones the account
was signed in on, and integrity counts on phones it signed out of, until the app is deleted or a
guest's Erase runs there. The database audit log is off and purged (2026-11-20).

### 3.4 Device wipe

`wipeLocalUserData(userId, { deviceData = true, keepIntegrityCounts = false })`
(`src/db/account.ts`), one transaction:

- Deletes the user's rows in every `PER_USER_TABLES` table: `predictions`, `user_stats`,
  `category_stats`, `analytics_events`, `prediction_deletions` (tombstones),
  `prediction_postponements` (late changes, D69 (e)), `prediction_refiles` (moved answers, D65),
  `prediction_category_origins`, `categories` (with icons) and `sync_markers`. A new table with a
  `user_id` belongs here; a test checks the list against the schema.
- `keepIntegrityCounts` (sign-out and its owed wipe only) keeps `SIGN_OUT_KEPT_TABLES`: the four
  `INTEGRITY_COUNT_TABLES` (tombstones with `counted`, `pushed_at`, `deleted_status`,
  `deleted_resolved_at`) and `sync_markers`. A kept tombstone waits under its own account and
  removes only what it saw.
- `deviceData` also clears the Warm-up (`warmup_results`, `warmup_progress`) and the age band;
  deletion then resets the Warm-up store and practice. **Sign-out and every owed wipe pass
  `false`.** The entitlement mirror, practice rows and settings aren't touched.
- **Guest Erase uses `wipeEverythingOnDevice()`** (D71 (a)): every row of every `PER_USER_TABLES`
  table, whoever's, then the device data and `practice_answers`; returns the `user_id`s it found
  (for their cursors). The entitlement mirror, migration log and settings stay.
- **No deleted words left in the file** (either wipe): `secure_delete` on every connection
  (`enableSecureDelete`, `src/db/client.ts`), then `vacuumAfterWipe` and `checkpointAfterWipe`
  after the commit (outside the transaction, never throwing). The file goes into backups.

Then, either way (`eraseAccountHere`): the sync cursor cleared (`clearSyncCursor`,
`calibrate:sync_cursor:<user id>`) and the caches swept, not awaited: CSV exports, share-card
images, the icon picker's pictures (`sweepCachedCopies`). CSV exports are also swept at launch and
before each export.

### 3.5 Guests: "Erase your data on this phone"

**Erase means everything** (D71 (a)). `authStore.eraseDeviceData`, one-tap confirm, only while
signed out, refused while a sign-in is under way:

1. Log's kept draft cleared first, in its own try.
2. `wipeEverythingOnDevice()` (§3.4); a failure leaves everything and stops.
3. Then each step in its own try; one that fails, or a cleanup write that didn't land
   (`eraseStep`), makes Erase report "Couldn't finish erasing your data. Try again." (safe to
   rerun): `forgetBand` (the under-13 gate stays on, and nothing Apple answers is saved, that
   run; an under-13 answer still closes the gate in memory); owed wipes settled and every affected sync cursor cleared (`forgetAccountsAfterErase`);
   the Warm-up and practice stores, answer run, card's left-off categories, streak moment day
   and usage-line stamp cleared (`forgetUsageNoticeShown`; an unreadable settings record isn't
   replaced, the resets wait in memory); stores reloaded; notifications dismissed and Coach
   cards cleared; the caches swept, waited for.

**What stays:** settings, the entitlement mirror, the "signed out here" list (ids only), and
RevenueCat's install id (Erase changes no user id; privacy policy §7). An account's unpushed
deletion goes with its tombstone, so that prediction comes back at its next sign-in.

**The alert counts what would be lost for good**, at the tap: `countUnsyncedAccountChanges`
(`countUnsyncedForAccounts`: dirty rows and unpushed deletions under every account id but the
guest's), the button disabled while it reads, giving up after 3 s (`ERASE_COUNT_WAIT_MS`). Three
messages: nothing to lose, a count, or a count that couldn't be read (never read as "nothing").
Why everything: only this phone keeps the counts sign-out leaves, a reinstall clears them anyway,
and words left under another account are what Erase promises to remove.

### 3.6 Webhook and deleted users

A RevenueCat event for a deleted id is safe: `apply_entitlement_event` (migration 004) returns
normally on the foreign-key violation, the webhook answers 200, no retry.

### 3.7 Tests

The function: `deletionPlan.test.ts`. Both wipes: `src/db/account.test.ts`. Sign-out, in
`src/store/`: `authStore.signOut.test.ts`, `authStore.races.test.ts`; in `src/supabase/`:
`signOutCheck`, `sessionStorage`, `authMarkers`, `account`, `auth.nonce`, `sync.tombstones`
(`.test.ts`); and `src/db/predictions.sync.test.ts`. Erase: `authStore.erase.test.ts`. The
under-13 rule: `authStore.localOnly`, `auth.localOnly`, `sync.localOnly`,
`src/age/backgroundAsk` and the structural guard `src/age/egress.test.ts`. The delete screen:
`DeleteAccountView.test.tsx`.
