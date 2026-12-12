# Fairly Sure — App Privacy declarations

**As of:** 2026-12-12 (1.3.0 on `builder/1.3.0`: Coarse Location declared, the digest's weekly counts, the Coach's `read`, the in-app notice; before that 2026-12-07, 1.2.0, RevenueCat's answer on stored identifiers) · Derived from
the code, not from intent. The full earlier text: git tag `docs-full-2026-12-06`.

This is the answer sheet for App Store Connect → App Privacy, and the source for the privacy
policy text. Every row cites the file that proves it. If a claim here stops matching the code,
the code is right and this file is a bug: re-derive it rather than patching the prose.

**1.2.0's features change no answer on the form.** D87's words go only into a local notification the
phone schedules for itself (§4); a category's picture stays on the phone (§1, Photos or Videos,
as since D40); the You tab's new pages only move switches (Usage stats to You → Advanced, the
Coach to the Plus page, the app lock to You → Privacy). Nothing new leaves the phone. **D70 and
D71 change no answer either**: the under-13 rule only stops collection on a phone it applies to.
**D73** removed an on-device check that sent nothing: nothing to declare. **Changed 2026-12-07, for every build (no build needed):** Device ID is Yes (§1): RevenueCat told the owner it stores the device identifiers its SDK sends, and the SDK sends the IDFV on every request. Coarse Location from RevenueCat's last-seen IP country: **Yes, decided by the owner 2026-12-10** (Linked, not tracking, Analytics; the live label already showed it that day; the manifest follows in 1.3.0). Before that: the owner's call (recommended Yes: Linked, not tracking, Analytics; RevenueCat's own App Privacy page says it collects no location, so a No needs RevenueCat's word in writing).

**The server.** Migrations 010–012 are applied live (2026-11-20): guest counts carry a hashed id
and day-only times (010); the offset columns exist (011), unused while `UTC_OFFSET_SYNC` is off;
usage counts are deleted after 13 months only while 012's pg_cron job runs (the weekly check in
`supabase/README.md`; the owner steps: `PRIVACY_POLICY.notes.md`).

**The owner's decisions of 2026-11-19** (the IP row and the storefronts as corrected by the
D70/D71 review's policy audit, which he agreed to):

- **IP address:** Diagnostics → Other Diagnostic Data, Collected, Linked, App Functionality (§1).
- **Name:** Yes (§1).
- **Location:** No for the offsets while `UTC_OFFSET_SYNC` stays off (§1, the offsets row); RevenueCat's IP country is **Yes** (owner, 2026-12-10: Coarse Location, Linked, Analytics).
- **Launch storefronts:** the United States, Canada, Australia and New Zealand. The EU and UK are
  left out (a representative under GDPR / UK GDPR Art 27 and Art 13 content would be needed); the
  policy's §8 is written for those four, and its working notes (`PRIVACY_POLICY.notes.md`, step
  11) say what to add first. The form's answers don't depend on the storefront.
- **Canada:** Usage stats start off until chosen on a phone set to Canada (Quebec's s. 9.1),
  unless counsel says otherwise. D72 (b): until the person turns the switch on, nothing is queued
  or sent (`usageStatsOn`, `src/engine/usageStats.ts`, read through `selectUsageStatsOn`), and
  counts queued before the phone was set to Canada are cleared at the next launch
  (`dropQueueIfOffByRegion`); Canada is the Region or the language's region being CA
  (`phoneRegions`; both in `src/store/settingsStore.ts`). The form's answers don't change: the
  type is still collected elsewhere, and in Canada once turned on.
- **Age assurance on the age-rating form:** Yes (D70; `docs/APP_STORE_LISTING.md` §1).
- **The Coach's summary:** counted as collected, under Other User Content (§1, the note under
  the table).

The short version:

- **Nothing is used for tracking.** No ad networks, no IDFA, no analytics SDK, no crash reporter
  of the app's own, no cross-app linkage; `package.json` has no analytics or attribution
  dependency. **No ATT prompt.** Apple's own crash reports reach App Store Connect, and Apple:
  "You are not responsible for disclosing data collected by Apple."
- **From someone who never signs in: a few usage counts with no id, and RevenueCat's launch
  check** (its anonymous id and the vendor identifier, which RevenueCat keeps, and the IP address, from which RevenueCat keeps a country, §2). The core loop runs
  offline against SQLite. Eight funnel events (`GUEST_EVENT_NAMES`, `src/analytics/events.ts`,
  sent by `flush.ts`) go to `guest_analytics_events` with no user, install or device id (D43),
  and only after the Warm-up's first screen has shown the line about them and the Usage stats
  switch (D69 (b): `UsageStatsNotice` saves `usageNoticeShownAt` when drawn;
  `usageCountsMayGoUp`, `src/components/warmup/usageNotice.ts`, checked before every flush in
  `app/_layout.tsx`). The server hashes each event id and keeps the UTC day only (010), and
  deletes them 13 months after receipt (012). Not "unlinkable": requests arrive with an IP address
  (the host's logs), and Postgres internals can group one batch's rows (§3).
- **A phone whose age range can include under 13 is local-only** (D70;
  `docs/design/research/under-13-2026-11.md`). `isUnder13Band` (`src/engine/ageBand.ts`: an upper
  bound is set and the lower bound is open or below 13, so (none, 15) and (none, 17) count) sets
  `useAgeStore.localOnly` (`src/store/ageStore.ts`): no sign-in, sync, usage counts (the queue
  cleared), Coach or RevenueCat, and Plus isn't offered. `src/age/egress.test.ts` pins every file
  that can send over the network and fails if one doesn't check the rule first; account deletion
  and sign-out stay open because they remove data. On a launch that waits for Apple's answer (§4a):
  RevenueCat is never configured before it; a sign-in waits up to 5 s, then is refused
  (`AGE_PENDING_SIGN_IN`); the guest flush, rating prompt, Coach and trial reminder's RevenueCat
  read wait (`uploadsMayStart()`); a sync waits at most 60 s. **What still leaves the phone under
  the rule, or just before it** (the residuals; the policy's §2 and §9 say each):
  - A frozen account's sign-in is renewed **each time the app starts with the stored session
    expired or within 90 s of expiry** (refresh token and IP address, no predictions), whatever `autoRefreshToken` says
    (`src/supabase/client.ts`; pinned in `src/supabase/auth.localOnly.test.ts`); likewise before
    Apple answers.
  - After a background under-13 answer, a request in flight completes, and RevenueCat stays
    configured for that run, refreshing on its own; never from the next launch.
  - With Google, Supabase has made or found the user before the app re-checks the rule; an email
    sign-in sent before a background under-13 answer goes through, then is frozen.
  - On a waiting launch, a signed-in sync goes ahead after 60 s (`AGE_SYNC_WAIT_MS`), sign-out's
    last push after 5 s (`AGE_ANSWER_WAIT_MS`); the per-request check stops them.
  - A sign-out while RevenueCat isn't running leaves that account's id and purchase status in
    RevenueCat's cache on the phone until it next starts (`dropCachedAccount`); Erase doesn't clear
    it. Nothing leaves the phone.
- **Freetext never reaches the AI.** Refine, the one feature that would send it, is cut from v1.
  The Coach sends numbers only.

---

## 1. What Apple asks, and the answer

| Apple data type | Collected | Linked to identity | Tracking | Purpose | Evidence |
|---|---|---|---|---|---|
| Contact Info → **Email address** | Yes | Yes | No | App Functionality (account + sync) | `src/supabase/auth.ts`: email and password, Sign in with Apple (email scope only), Continue with Google (the system sign-in sheet, no Google SDK) |
| Contact Info → **Name** | **Yes** (owner, 2026-11-19; his to enter) | Yes | No | App Functionality | Google sends a name and picture URL; triggers strip them from `auth.users` and `auth.identities` (`supabase/migrations/009_strip_provider_profile.sql`; confirmed live 2026-11-18). **Yes anyway:** Supabase Auth's audit log keeps each sign-in's `actor_name` (from `full_name`) in Supabase's log storage even with database audit logs off (24 hours on Free, 7 days on Pro), longer than "necessary to service the transmitted request in real time" ([App privacy details](https://developer.apple.com/app-store/app-privacy-details/)). Linked (email and id); nothing reads it. The database setting off and the table purged still matter for the policy (notes, steps 1–2) |
| User Content → **Other User Content** (prediction titles, reflections) | Yes | Yes | No | App Functionality | `PredictionWireRow` (`src/types/index.ts`); `src/supabase/sync.ts`; and the Coach's statistics summary, which OpenAI may keep up to 30 days, or longer if the law requires it or to protect against harm (`supabase/functions/coach/index.ts`; the note below) |
| Location → **Coarse Location**: the two **UTC offsets** stored with each prediction (when logged, when reworded; D69 (f)) | **No while `UTC_OFFSET_SYNC` is off** (owner, 2026-11-19; still off in 1.2.0). **Yes from the build that turns it on** (his to enter then). RevenueCat's last-seen IP country: **Yes** (owner, 2026-12-10: Linked, not tracking, Analytics; on the live label; in the app's manifest from 1.3.0). | Yes | No | **Analytics** now (RevenueCat's IP country; the live label and `app.json`'s manifest entry from 1.3.0); App Functionality joins when the offsets are sent | Stored on the phone (SQLite `018_utc_offsets`: `created_utc_offset_min`, `title_edited_utc_offset_min`; `resolved_utc_offset_min` is unused and never sent). Sent only once `UTC_OFFSET_SYNC` (`src/constants/app.ts`, `false`) is on, in `PredictionWireRow` (`src/db/predictions.ts`; server columns from migration 011). Used only by the same-day rule (`src/engine/sameDay.ts`) and the day-made exemptions (`src/engine/corrections.ts`); nothing derives a place. **Why Coarse Location:** some offsets are used by one country only (UTC+05:45, Nepal), and Apple's definition covers anything coarser than a three-decimal latitude and longitude; folding them into Other User Content was set aside. The policy says so under "What we never collect" |
| Identifiers → **User ID** | Yes | Yes | No | App Functionality, Analytics | The Supabase auth user id; Apple's user identifier (the identity token's `sub`, `auth.identities.provider_id`, compared at deletion by `appleSubjectsFromIdentities`, `supabase/functions/delete-account/deletionPlan.ts`); Google's account id; RevenueCat's `appUserID` (`configureBilling`, `src/billing/revenuecat.ts`); RevenueCat keeps App User IDs (its answer to the owner, 2026-12-07): the Supabase user id once signed in (`appUserIdFor`, `src/billing/init.ts`; `logIn`), the SDK's `$RCAnonymousID` before |
| Usage Data → **Product Interaction** | Yes | Yes | No | Analytics, App Functionality (the Coach's daily request count, `supabase/migrations/002_coach_usage.sql`) | `src/analytics/events.ts`: a closed catalogue of numbers, yes/no values and fixed labels (§3); `warmup_completed` carries the Warm-up's 0–100 score and `practice_completed` the number right, guests included. Guests: the short version and §3. The sign-in screen says what goes up and carries the same switch (D71 (d); `USAGE_NOTE` in `src/components/account/SignInView.tsx`). Nothing is queued or sent while local-only; on a launch that waits for Apple's answer nothing is sent before it, and what is recorded meanwhile waits in the phone's queue, which an under-13 answer clears (D70; `track.ts`, `flush.ts`; `src/age/localOnly.ts`). Before reading its queue and before every request the flush checks again that uploads may start, Usage stats is on and, for a guest, that the notice was shown (`maySend`). Linked: a signed-in person's are. Kept 13 months (D69; `supabase/migrations/012_usage_counts_retention.sql`: a daily `pg_cron` job by `received_at`, at most 100,000 rows per account, and a 400 MB storage ceiling; a refused insert, `PT429`, stays queued on the phone) |
| **IP address** (declared as Diagnostics → **Other Diagnostic Data**) | **Yes** (owner, 2026-11-19, as corrected) | Yes | No | App Functionality (security, keeping the service running) | Supabase's request and sign-in logs (1 day on Free, 7 on Pro); `auth.sessions.ip` with `user_agent`, written on every token refresh and kept while the session lasts, which by default is until a sign-out with a connection or the account's deletion ([Supabase sessions](https://supabase.com/docs/guides/auth/sessions): "By default, it lasts indefinitely"); the gateway's `edge_logs` can record the country (`cf_ipcountry`, [Log fields](https://supabase.com/docs/guides/observability/log-field-reference)), which nothing reads. Apple: declare IP address "based on how you use" it. Nothing of ours derives a location or uses it for ads. RevenueCat's requests also carry one; RevenueCat works out a country from it and drops the address (its customer profile docs: "After the country is determined, the IP address is dropped"); that country is declared as Coarse Location (owner, 2026-12-10; the top of this file) |
| Purchases → **Purchase History** | Yes | Yes | No | App Functionality, Analytics (`purchase_completed` carries the plan and trial flags) | Apple IAP via RevenueCat; `supabase/functions/revenuecat-webhook/` |
| Identifiers → **Device ID** | **Yes** (RevenueCat's answer to the owner, 2026-12-07) | Yes | No | App Functionality | RevenueCat's SDK sends the IDFV as `X-Apple-Device-Identifier` on every request, signed in or out (purchases-ios 5.87.1 `HTTPClient.swift`; `SystemInfo.identifierForVendor` = `UIDevice.current.identifierForVendor`), kept with the App User ID, which is the Supabase user id once signed in. Never the IDFA: the app calls no `collectDeviceIdentifiers`, `setAttributes` or attribution setter (the only paths that read it or set `$idfa`/`$idfv`/`$ip`), links no AdSupport or AppTrackingTransparency package, and has no `NSUserTrackingUsageDescription` |
| Diagnostics (crash, performance) | **No** | — | — | — | no crash reporter in `package.json`. Apple's crash reports from TestFlight testers and customers who share analytics are Apple's collection ([Acquiring crash reports](https://developer.apple.com/documentation/xcode/acquiring-crash-reports-and-diagnostic-logs)); the policy's §2 says Apple may share them |
| Health, Financial Info, Location, Contacts, Browsing History, Sensitive Info | **No** (Location: Coarse Location above is Yes for RevenueCat's IP country, owner 2026-12-10, and for the offsets once they are sent; Precise stays No) | — | — | — | never requested; the app asks for no location permission |
| User Content → **Photos or Videos** (a category's picture, D40) | **No** | — | — | — | `src/media/iconImage.ts`: the system picker (`launchImageLibraryAsync`, images only, square crop), cropped and shrunk to 120 px on the phone (`ICON_IMAGE_PX`, `squarePng`), kept only as a PNG data URI in the local `categories` table (`icon_image`, SQLite `011_category_icons`); `pickIconImage` deletes the picker's and manipulator's cache files. Nothing in `src/supabase/`, `src/export/`, `src/share/`, `src/analytics/` or `src/ai/` reads it, and no share card shows it. iOS's line: "…It stays on this phone." (`photosPermission`, `app.json`; camera and microphone off). The label counts only data that leaves the device |
| Other Data → age range | **No** | — | — | — | Asked of Apple on iOS 26+; only the band is stored, on the device, never sent (`src/age/ageRange.ts`; §4a). Read for the under-13 rule alone, which only stops collection |

"Finance" and "health" are category labels, not financial or health data in Apple's sense.

**The Coach's summary.** Our server stores none of it (only the daily count, `coach_usage`), and
OpenAI receives no account id (`supabase/functions/coach/index.ts`, the `messages` it sends). But
OpenAI keeps abuse-monitoring logs of API use "for up to 30 days" ([Data controls in the OpenAI
platform](https://developers.openai.com/api/docs/guides/your-data)), longer than serving the
request. Decided by the owner 2026-11-19: counted as collected, under the Other User Content row
(Linked, the stricter answer), so no row of its own.

---

## 2. Data sent off the device, and when

### Supabase (Postgres + Auth) — the backend of record
Only after sign-in, and never while the phone is local-only (D70): sign-in is refused
(`refuseWhenLocalOnly`, `src/supabase/auth.ts`), and a signed-in account is frozen (`syncNow`,
`pushNow` and `backfillOffsets` send nothing, a running sweep stops before its next request;
`src/supabase/sync.ts`). The session's background refresh is off then and on a waiting launch
(`autoRefreshToken` in `src/supabase/client.ts`; `pauseSessionRefresh` and
`resumeSessionRefresh`, `src/age/localOnly.ts`), though a stored session that has expired, or is within 90 s of expiring, is still renewed
(the residuals). Predictions sync as `PredictionWireRow`, **including the title and the
reflection** (the person's own record, which has to survive a reinstall), and the two UTC offsets
once `UTC_OFFSET_SYNC` is on. Local SQLite is the source of truth; sync is last-write-wins, except
that an answered prediction never goes back to open (`src/db/predictions.ts`; a trigger in
migration 011), and a deletion removes from the server only what the deleting phone saw
(`deletionMatch`, `sync.ts`; `tombstoneCovers`, `predictions.ts`). Every failure is swallowed.

Signing out (D69 (a); `authStore.signOut`, `docs/ACCOUNT_SPEC.md` §2) pushes once more, asks
first if anything would be lost (`readAtStake`, `src/supabase/signOutCheck.ts`; its words,
`unsyncedSignOutLine`, `src/components/settings/youCopy.ts`), deletes the account's rows except
this phone's integrity counts and one-time sync markers (`SIGN_OUT_KEPT_TABLES`,
`src/db/account.ts`: ids, statuses, dates, category ids, job names; never synced), then ends the
session (or stays signed in and says so, `SIGN_OUT_FAILED_AFTER_WIPE`). The session is in the
Keychain (`src/supabase/sessionStorage.ts`, `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`), AsyncStorage on
web or when the Keychain can't be used (`src/supabase/client.ts`). None of that changes what is
sent.

Analytics events go to `public.analytics_events`, scoped to the user id, kept 13 months (§1).

### OpenAI — two features, both optional, both off the critical path

| Feature | What is sent | Trigger |
|---|---|---|
| ✨ **Refine**: not shipped (`REFINE_ENABLED = false`, the function not deployed). Declare nothing. | If it ever returns: the title just typed, nothing else. | An explicit tap. |
| **Coach** (Plus) | **Aggregated numbers only**: `CoachContext` holds the rating, per-category counts, scores and rates, and pattern values. Its only strings are a built-in category id, each category's `direction` (one of three values) and, from 1.3.0, its optional `read` (`close`, `no_lean` or `mixed`, beside `calibrated` only, from 20 answers; policy §3's clause), and one of five pattern keys: an added category (`c-…`, named in the person's words) is left out (`src/ai/coachContext.ts`), and the server rejects anything else (`parseContext`, `supabase/functions/coach/contract.ts`). Answers in an added category still count in `overall` and the weekday pattern. No account id or email (`index.ts`). | An explicit "Get feedback" tap. **Off by default** (`coachEnabled: false`, `src/store/settingsStore.ts`). |

Both go through Supabase Edge Functions that verify the caller's JWT; the API key is server-side
only (`supabase/functions/refine/`, `supabase/functions/coach/`). **The Coach cannot send a
prediction's text: the payload it is built from has nowhere to put one** (`CoachContext`,
`src/types/index.ts`; built from numbers and built-in ids only in `src/ai/coachContext.ts`, and
anything else refused by `parseContext`, `supabase/functions/coach/contract.ts`), a structural
property, not a policy. Nothing on the phone scans titles or
notes for it (D73). It makes no request on a local-only phone (`src/ai/coach.ts`).

### RevenueCat — subscriptions
Receives the Supabase user id as `appUserID` (a guest: the SDK's `$RCAnonymousID`), the vendor identifier, the storefront country and the purchase Apple reports, and keeps them (the identifiers: its answer to the owner, 2026-12-07; the country: its customer profile docs); a country from the IP address, not the address; no prediction data,
no email. **Never on a local-only phone**: `apiKeyForPlatform` returns no key. On a waiting launch
it is configured only once Apple has answered and the rule doesn't apply (`startBilling`,
`src/billing/init.ts`; the paywall waits at most 5 s, then says the plans didn't load). With a
stored band of 13 or over it is configured at launch (a later under-13 answer: the residuals). After a sign-out RevenueCat never saw, its next start with nobody signed in logs that
account out before reading any entitlement (`dropCachedAccount`). Guest Erase doesn't reset
RevenueCat, so its anonymous install id stays (the policy's §7). **Signed
out**, it is still configured at launch to read the entitlement (`appUserIdFor`): the SDK mints a
random per-install `$RCAnonymousID` and sends it with the usual request details (app version,
locale; RevenueCat's App Privacy page says no location, [RevenueCat](https://www.revenuecat.com/docs/platform-resources/apple-platform-resources/apple-app-privacy), but it keeps a country, above).
**Every request, signed in or out, also carries the vendor identifier**: `react-native-purchases`
10.9.0 pins `PurchasesHybridCommon` 18.33.1 (`node_modules/react-native-purchases/RNPurchases.podspec`),
which pins RevenueCat (purchases-ios) 5.87.1, whose `HTTPClient.swift` sets
`X-Apple-Device-Identifier` to `UIDevice.current.identifierForVendor` (`SystemInfo.swift`). The pods
are fetched at build time, so this was read from purchases-ios 5.87.1's public source by the
policy audit of 2026-12-06. Not tracking; collected (§1, Device ID, 2026-12-07). Its
webhook writes the entitlement to `public.entitlements`, so the server gates Plus without
trusting the client.

### Apple
IAP and, if chosen, Sign in with Apple (a private relay address is treated as any other email).

---

## 3. Why the analytics claim is defensible

`src/analytics/events.ts` is a whitelist, not a convention:

- Every event name is in `EVENT_NAMES` (16 events); an undeclared name won't compile.
- Every property is declared per event in `EVENT_PROPS`, and `sanitizeProps()` drops anything
  else, the last point before data leaves the device.
- `EventPropValue` is `number | boolean | PaywallSource | ShareSurface`: **no open string type**,
  so a title can't be put into an event.
- The queue is local (SQLite `006_analytics`), capped, push-then-delete. A guest event carries
  an event id (`track.ts`), the name, its props and the time, and no user, install or device id
  (D43); migration 010 replaces the id with a SHA-256 hash and cuts the times to the UTC day.
  **Don't claim the rows can't be linked to each other**: Postgres internals can group one
  insert's rows, and requests reach the host with an IP address. True: no account, device or
  install id, nothing finer than the day. Other events, and ones queued before the notice, move to
  the account at sign-in (`migrateGuestDataToUser`, `src/db/migrateGuestData.ts`). Turning usage
  stats off clears the queue (`clearEvents`, `src/db/analytics.ts`).
- **Nothing a guest records is sent before the notice** (D69 (b); guideline 5.1.1(ii) asks for
  consent "even if … anonymous"). The Warm-up's first screen carries `WARMUP_USAGE_NOTE` ("Fairly
  Sure sends a few usage counts, with no account or device id, to see how the app is used. You
  can turn this off here or in You, under Advanced."; `WARMUP_USAGE_OFF_NOTE` on a Canada phone;
  `src/components/warmup/UsageStatsNotice.tsx`) with the switch, and the root layout flushes only
  when `usageCountsMayGoUp()` says so: signed in, or the notice seen (`usageNoticeShownAt`, saved
  when drawn). A phone that finished the Warm-up on TestFlight build 2 has no stamp and sends
  nothing until it signs in. Erase and account deletion clear the stamp.
- **It can be turned off**: You → Advanced → Usage stats (`src/components/settings/AdvancedPage.tsx`;
  on by default, off until chosen on a Canada phone), on the Warm-up screen, and on the sign-in
  screen (D71 (d); "Off. No usage counts are sent." while off): one setting, `analyticsEnabled`,
  one `UsageStatsSwitch`. Not called "anonymous": signed-in events are linked.
- **Share links change nothing** (`src/share/link.ts`): the App Store link's only parameters are
  the provider token and a campaign name, the same for everyone.

---

## 4. Notifications — local only

The app schedules **local** notifications (due-day reminders, the weekly digest, the
trial-ending notice) and never requests a push token: no `getExpoPushTokenAsync`, nothing
server-side that sends a push (across `src/`, `app/`, `supabase/`). **No push token is collected
or transmitted**, and no APNs key is needed.

**Reminders that show the words (D87, 1.2.0).** With "Show the prediction in reminders" on (You →
Notifications; `REMINDER_WORDS_LABEL`, `src/components/settings/youCopy.ts`; off by default,
`reminderShowsWords: false`, `src/store/settingsStore.ts`) and the app lock off, a due-day
reminder reads "{the words} · You said 70%" (`reminderBody`, `src/notifications/copy.ts`);
otherwise "Your prediction from Nov 6 · You said 70%" (`reminderBodyWithoutWords`). One rule
decides: `remindersShowWords` in `src/notifications/scheduler.ts`. The words go only into a local
notification the phone schedules for itself: nothing is sent to us or anyone, so nothing is
collected. Nothing to declare.

**The weekly digest's recap sentence (1.3.0).** In a week with a scored answer the digest reads
"This week: 5 scored, 3 happened. You expected about 3." in place of the open count; with the app
lock on, "Your week is ready." and the open count (`src/notifications/copy.ts`, `digest.ts`). Counts
only: never a rating, lean, badge, category or a prediction's words. It is made on the phone from
the phone's own answers, as dated local notifications set four weeks ahead; nothing is sent to us or
anyone. Nothing to declare. Policy §5 says so from version 1.3.0.

---

## 4a. Age range — on the device only

On iOS 26+ the app may call Apple's Declared Age Range API (`expo-age-range`, entitlement
`com.apple.developer.declared-age-range`; gates 13, 16 and 18). SQLite stores only `lower_bound`
and `upper_bound` (migration `010_age_bucket`), nothing else. Web, Android, older iOS, a decline
and any error store nothing.

The band is not synced, not sent to analytics and not sent to the Coach. One thing reads it, on
the phone: a band that can include someone under 13 (`isUnder13Band`) makes the phone local-only
(the short version); any other band, or none, changes nothing. The app asks at every launch where
the API can run, whatever is stored, and again on a return 24 hours after the last ask while the
rule applies or a 13-or-over band is known (`ensureAgeBucket`, `recheckAgeBucketIfDue`,
`src/age/ageRange.ts`): the band belongs to the install, not the Apple Account. With a stored
13-or-over band the ask runs in the background; otherwise uploads wait for it. An under-13 answer
closes the gate at once; a different 13-or-over band is saved; a decline or an error keeps the
stored band. A band that can't be read closes the gate for the run unless Apple answers 13 or over
(`readStoredBand`, `closeGateForUnknownBand`). Erase and account deletion delete the row, and no
answer is saved for the rest of that run. Apple enforces a revoked consent by refusing to launch
the app: no server-side rescind path.

## 4b. The app lock and the Region setting — on the device only

The optional lock (D64, `src/lock/appLock.ts`) asks iOS to check Face ID, Touch ID or the
passcode; the app gets pass or fail with its reason, and which of these the phone has, to name the
switch: no face, fingerprint or passcode data. Its settings are device-local, never sent. The
Face ID line comes from `faceIDPermission` in `app.json`. Nothing to declare.

`expo-localization` reads the measurement system and Region (feet and miles in the Warm-up's
answer key; whether Usage stats start off in Canada). Read on the phone, sent and stored nowhere.

## 5. Policy text this implies

The privacy policy must at minimum say:

1. Predictions, with their text, are stored in Supabase (US region), tied to the account.
2. AI is optional: the Coach sends aggregated statistics only, never text (Refine, not shipped,
   would send the typed text).
3. Usage analytics are numbers, yes/no values and fixed labels, tied to the account, switchable
   off in You and at sign-in; a guest's few counts go with no id, only after the Warm-up's notice;
   the Warm-up's score and trivia's tally are sent, not the answers; kept 13 months.
4. Subscriptions are processed by Apple and managed via RevenueCat.
5. How to delete an account and its data.
6. On iOS 26+ an age band may be kept on the device, never sent; under 13 the app is local-only,
   with the residuals (the policy's §2 and §9).
7. The time-zone offsets go to the server once backed up and can say roughly where the person is
   ("What we never collect", conditionally).
8. The rights of people in the four launch storefronts, a reply within 20 working days, where to
   complain (§8; no EU or UK wording while those are left out).

**Item 5 is built.** You → Delete account calls the `delete-account` Edge Function, which revokes
Sign in with Apple (when its key is configured, and only when the code's Apple ID is the
account's own; `supabase/functions/delete-account/deletionPlan.ts`), deletes the RevenueCat
customer (best effort, `REVENUECAT_DELETE_KEY`; the account is deleted even if it fails, and the
policy says so) and deletes the auth user, whose rows cascade (`docs/ACCOUNT_SPEC.md` §3.3; last
redeployed 2026-11-20). The phone is wiped only after the server confirms; a call that doesn't
confirm is followed by a check whether the user still exists (`src/supabase/account.ts`). Guests
get "Erase your data on this phone", which since D71 (a) removes every account id's rows on the
phone, the age band, the Warm-up and practice (`wipeEverythingOnDevice`, `src/db/account.ts`;
settings, the entitlement mirror and the ids of accounts signed out here stay).

**In-app disclosure for the Coach (Guideline 5.1.2(i)**: disclose sharing "with third-party AI,
and obtain explicit permission"). The Coach switch is the permission (off by default, nothing
sent before it). The disclosure says a third-party AI writes the feedback where a person meets
it: the Coach (AI) switch on the Plus page (`PlusPage.tsx`, its line
`COACH_DISCLOSURE` in `src/components/settings/youCopy.ts`: "…go through our server to a
third-party AI service, which writes it"), and the Coach panel above *Get feedback* until the
first answer (`src/components/stats/CoachPanel.tsx`, testID `coach-disclosure`). The app's words
don't name the company (owner, 2026-11-17); the policy's §3 names OpenAI.

---

## 6. iOS privacy manifests

What the packages' own `PrivacyInfo.xcprivacy` files declare (in `node_modules`; none declares
collected data):
- React Native (`React/Resources`): FileTimestamp C617.1, UserDefaults CA92.1.
- AsyncStorage and `expo-application`: FileTimestamp C617.1.
- `expo-constants`, `expo-notifications`, `expo-localization`: UserDefaults CA92.1.
- `expo-file-system`: FileTimestamp 0A2A.1, 3B52.1; DiskSpace E174.1, 85F4.1.

`react-native-purchases` ships none in `node_modules`; its native pods, fetched at build time, do
(read from their public sources by the policy audit of 2026-12-06): `PurchasesHybridCommon`
18.33.1, UserDefaults CA92.1, no data, no tracking; RevenueCat 5.87.1, UserDefaults CA92.1 and
Purchase History, not linked, App Functionality, no tracking. `expo-age-range`,
`expo-local-authentication`, `expo-secure-store` and `expo-crypto` ship none and need none: the
Keychain, LocalAuthentication, the age-range API, random bytes and SHA-256 aren't required-reason
types.
The app's own manifest (`app.json`, `ios.privacyManifests.NSPrivacyCollectedDataTypes`) declares, from 1.2.1 (build 26; build 25 held Device ID alone), the eight collected types of the label in §1, each linked and not tracking, with the label's purposes: Email Address, Name, Other User Content, User ID, Product Interaction, Other Diagnostic Data (the IP address), Purchase History and Device ID (Apple's strings read from its two JSON documents, 2026-12-10; RevenueCat's own pod lists Purchase History as not linked, ours as linked, as the label does). Expo's config plugin writes these into the app's own `PrivacyInfo.xcprivacy` only; React Native's pod install then adds the pods' required-reason APIs to it and keeps our collected types (`privacy_manifest_utils.rb`), and each pod keeps its own manifest. Coarse Location is on the label (owner, 2026-12-10: Linked, not tracking, Analytics) and joins the manifest in 1.3.0; builds 25 and 26 do not carry it. Not verified: the manifest inside a built `.ipa`, and Apple's privacy report.
The app adds no native code of its own. A missing manifest surfaces as an App Store Connect email
after upload, not a build failure: check that email on each upload.
