# App profile

What the agent harness (`docs/agent-harness.md`) knows about the app, read by section number
("profile §5"): keep every number and heading; a section that doesn't apply says `none` first.
Where it differs from `CLAUDE.md`, `BUILD_PLAN.md`, `docs/design/DESIGN_SYSTEM.md` or
`docs/design/UI_ROADMAP.md`, they win: fix this file. Versions, builds, open work: `HANDOFF.md`.

Status: filled in (current to 1.2.0)

## §1 Identity

- **Name:** Fairly Sure (App Store Connect: `Fairly Sure: Calibration Log`); the repo, slug,
  `calibrate.db` and older docs say Calibrate (§8).
- **Pitch:** log a prediction, say how sure you are, learn whether you were right to be; framed as
  identity ("Gold in health, Bronze in money"), never statistics.
- **Platform:** iPhone only, portrait (`ios.supportsTablet: false`), no Android (`app.json` keeps an
  adaptive icon only because Expo expects one); the web build is only for tests and playtests (§9).
- **Stack:** Expo SDK 55 (`expo` ~55.0.32), React Native 0.83.10 (New Architecture), expo-router,
  expo-sqlite, Zustand, Supabase, RevenueCat, react-native-svg, view-shot; EAS builds from Windows.
- **Identity values:** bundle id `app.fairlysure`, scheme `fairlysure`, slug `calibrate`, EAS owner
  `tapjason`, `extra.eas.projectId` `02491cb4-6c7c-464e-8193-81c813ed87cd`, App Store Connect app id
  `6831917395` (`APP_STORE_ID`, `eas.json` `submit.production.ios.ascAppId`).
- **Audience:** adults; rated 4+ (`docs/APP_STORE_LISTING.md` §1); no Kids Category. On the App
  Store since 1.0.0 (2026-11-23); each submission is tagged `submitted-<version>`.

## §2 Main flow

What `web-playtester` walks; detail and copy: `CLAUDE.md` Feature Modules and Screen List.

- **First run:** the Warm-up (a first screen with the usage-stats switch, `warmup-usage-row`; ten
  two-choice questions with an empty 0–100% control; the counts and a read of *these ten*, D18) →
  "Make a real prediction" → Log, due Tomorrow, with starter ideas. No account or permission first;
  Apple's age-range sheet may follow the first screen (`docs/HUMAN_VERIFICATION.md` D4); an
  under-13 band makes the phone local-only (§3).
- **Log** (`log`, a page sheet from Today's "+", History's empty state or "Log it again"):
  confidence and category start empty, the due date on Tomorrow; Save waits for a title, number and
  category and names the date. Under 15 s.
- **Resolve:** the due-day reminder reads "Your prediction from Nov 6 · You said 70%", or "{the
  words} · You said 70%" while "Show the prediction in reminders" (You → Notifications, off by
  default) is on and the app lock off (D87);
  no Happened / Didn't (D79). It opens Resolve: Yes, No or "Can't tell / doesn't apply", an optional
  note, the same feedback for Yes and No, "Change answer" right after. An open prediction not yet
  due opens its details (Edit, Delete, Answer it now).
- **Today** (tab): identity line and rating (or calibrating progress), the reminder ask, what's
  ready to resolve, the streak and trivia rows, the other open predictions (first when nothing is
  ready). The rating, streak and identity line open How scoring works (`scoring`).
- **Insights** (tab): the rating, bar and one line that opens How scoring works; the chart (D95);
  the named pattern; categories with badges; "More about your record", folded; one Share button; the Plus card
  for a free user once the rating is unlocked. Calibrating (D85): the progress block, a line, the
  Share button and, from the first scored answer, a fold ("See what's here so far") over chart and
  categories, closed when another tab is chosen.
- **History** (tab): open first, then answered, filterable; an answered one's details offer "Log it
  again", a note, and for 24 hours Change answer, category or Delete.
- **You** (tab, the `you/` stack): a summary card, the Plus row, then pages Categories, Notifications
  (with "Show the prediction in reminders"), Appearance (with "Streak and daily goal", from 1.3.0), Privacy (the
  app lock), Help, Advanced; the account at the bottom.
- **Share** (sheet, from Insights, You or the Warm-up's result): the Warm-up card leads until the
  rating unlocks, then the category card (D63), whose read sits in one sentence under the receipt
  once the rating is unlocked and some range has 10 answers (D86); week and year recaps; PNG export;
  "Share as text".
- **Trivia** (sheet from Today; `practice` in the code, table `practice_answers`): three questions a
  day, the same for everyone, never in the record (R9).
- **Return paths:** due-day reminders, the weekly digest, daily trivia, the weekly recap. **Not in
  the app:** Refine (`REFINE_ENABLED` false), a trivia reminder.

## §3 Who decides what

- **The device owns** (`calibrate.db`; complete offline with no account): predictions, answers,
  notes, the stats (recomputed in each change's transaction), deletion tombstones (pushed as
  deletions), the streak and rest days (derived on read). Never synced: Warm-up and trivia answers,
  categories with names and icons, settings, the age band, the entitlement mirror, the integrity
  counts; the UTC offsets wait for `UTC_OFFSET_SYNC` (§8). The session is in the Keychain.
- **Sign-out** removes the account's rows but keeps the integrity counts, Warm-up, trivia, age band
  and settings; **a guest's Erase** removes everything for every account id
  (`wipeEverythingOnDevice`) but settings, the Plus mirror, signed-out ids and the install id
  RevenueCat's SDK keeps (D69, D71).
- **The under-13 rule (D70) decides whether anything leaves the phone:** `isUnder13Band`
  (`src/engine/ageBand.ts`: any band that can include someone under 13) sets
  `useAgeStore.localOnly`, read by every upload path; `src/age/egress.test.ts` fails when a
  network-capable file isn't listed and gated, gains a call, or sends before its gate. Deletion and
  sign-out stay open; an earlier account is frozen. Launch waits: `CLAUDE.md` module 10; spec:
  `docs/design/research/under-13-2026-11.md`.
- **Supabase (after sign-in):** Auth (email, Create account hidden; Apple with a nonce; Google);
  synced predictions (last write wins, but an answer never reopens; a tombstone removes only
  the row the deleting phone saw); entitlements from `revenuecat-webhook`; Coach limits; analytics,
  with guests' counts carrying no id, sent only after the Warm-up's notice (D43); `delete-account`.
- **RevenueCat** decides Plus: absence or error reads as free; `null` ("couldn't ask") never strips
  Plus. Never configured when local-only, or before Apple's age answer on a launch that waits. On a
  local-only phone a Plus mirror already there is left as it is. A sign-out before it has started
  sets the mirror to free, and the next signed-out start logs that account out of RevenueCat before
  reading any entitlement (`dropCachedAccount`).
- **OpenAI**, only through `coach`: computed numbers, built-in category ids, allowlisted keys; never
  words (`COACH_AGENT.md` §4, D73).
- **Never on the client:** service-role keys, the OpenAI key, RevenueCat's `sk_` key, the webhook
  secret. It holds `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` and
  `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (`appl_` in EAS `production`; a `test_` key in `development`,
  which a release build ignores).
- **Server:** every Edge Function verifies the JWT (the webhook its secret), rate-limits per user and
  caps input and `max_tokens`; RLS scopes every table; 010–012 add write limits and a storage ceiling.

## §4 Where things live

Layers, lowest first (`BUILD_PLAN.md`); imports point only downward (L6 by
`src/components/layering.test.ts`).

- **L0:** `src/constants/` (`theme.ts` tokens, the only hex outside card palettes; `app.ts` identity,
  URLs and flags; `locale.ts`; badges, card themes, icons, practice facts, fonts).
- **L1:** `src/types/index.ts` only (the models, the Coach types, `MIN_N_*`, `BRIER_MIN_N`).
- **L2:** `src/db/` (expo-sqlite; sql.js under Jest); migrations append-only in
  `src/db/migrations/NNN_name.ts`, listed in `index.ts`, recorded in `_migrations`.
- **L3:** `src/engine/`, pure functions that take `now` and never read the clock.
- **L4:** `src/store/*Store.ts` (Zustand, no business math; a mutation and its recompute in one
  `withTransaction`). `src/dev/` (§9) is a development-only peer only `app/dev/` imports.
- **L5:** `src/supabase/`, `notifications/`, `ai/`, `billing/`, `analytics/`, `share/`, `export/`,
  `review/`, `age/`, `media/`, `lock/` (the only user of `expo-local-authentication`). Each fails
  silently; Log → Resolve → Stats works with all of them down.
- **L6:** `src/components/` (`ui/`, then a folder per feature; You's pages in `settings/`) and
  `app/`: `(tabs)/` (Today `index`, `insights`, `history`, and the `you/` stack), the sheets and
  screens (`log`, `resolve/`, `prediction/[id]`, `share/`, `warmup/`, `practice`, `scoring`,
  `paywall`, `account/`, `google-auth`), `dev/`; `categories` redirects to You's page.
- **Server:** `supabase/migrations/` 001–012, all applied live (010–012 through the SQL editor, so the
  remote history lists 001–009: never `supabase db push` without repairing it); functions `coach`,
  `revenuecat-webhook`, `delete-account` deployed, `refine` not.

## §5 The record

The shared checklist for reviewers, design and playtests; each restates a `CLAUDE.md` rule, which
wins.

| Id | Rule | Source |
| --- | --- | --- |
| R1 | Buckets `[0,20) [20,40) [40,60) [60,80) [80,100]`, lower bound inclusive, top closed; count-weighted mean absolute error; clamped to 0–100. The worked examples are required fixtures. | `CLAUDE.md` Calibration Engine |
| R2 | Never a number built on noise: below `MIN_N_OVERALL` (20) no headline rating, below `MIN_N_CATEGORY` (20, D46) no category score; progress toward the gate instead. No badge above Bronze (`tracker`) while provisional. | Minimum-N gating |
| R3 | A tier is earned at its low end (score minus its give-or-take clears the bar) and with its resolution minimum (20 / 50 / 100). Today and the share card name only tiers past the count gate (D27). | Badge Levels, D35 |
| R4 | One lean rule everywhere: over or under only outside the central 80% of luck (`chanceRange`, `LEAN_MASS`) and by more than 5 points; no lean word or mark for a range under 10 (`MIN_N_BAND`, D58). The chart's grey bars show that 80%. | D35, D58 |
| R5 | Same-day answers aren't scored (`isSameDayAnswer`, `scoredFrom`), both days read in the UTC offset stored when the prediction was logged or reworded, never in the zone of the answer (`isOnMadeDay`; with no stored offset, the phone's zone); the earliest picked due date is the next day. | D41, D69 (f) |
| R6 | The score holes stay closed: new words are a new prediction (`title_edited_at`); deleted calls are counted (`deletionCounts`: a scored Yes or No, or an open one or a "Can't tell" (D72 (a)) deleted on any day after the day it was logged, or already due; `isOnLoggedDay`, which a rewording doesn't move); a due date moved later from the eve of the due day, except on the day it was made (`postponementCounts`), and new words on the eve (except on the day they were made) or later (`rewordingCounts`), are counted once per prediction; a scored answer that ends up in a different category from the one it had at the end of the day it was logged is counted (`refileCounts`, `answerCountedAsMoved`, D65), and a category change made while it was open, from the eve of its due day but not on the day it was logged, is counted once, as a late change (`categoryChangeCounts`); a "Can't tell" can be answered until 7 days after its due day (`SKIP_ANSWER_DAYS`), or to the end of the day after the skip if that's later (`skipLastDay`). | D45, D59, D62, D65, D69 (e) |
| R7 | Corrections: Yes ↔ No within 24 hours of the first answer (`CORRECTION_WINDOW_HOURS`); a Yes or No never becomes "Can't tell"; no answer goes back to open, sync included; the confidence is never editable ("Use another number" replaces an open prediction on the day it was logged, D62). | D34, D25, D45 |
| R8 | Reward calibration, not correctness: Yes and No look, move and buzz the same; green means calibrated, never correct; red never marks an outcome; nothing rewards a particular confidence (D23). | DESIGN_SYSTEM §0.4 |
| R9 | Warm-up and trivia (`practice`) never touch `UserStat`, `CategoryStat`, the streak, badges or Wrapped. | Warmup Module, Trivia |
| R10 | The Brier line is quiet: Insights' fine print and How scoring works only, only from 50 scored answers (`BRIER_MIN_N`), against the person's own base rate. | D24, D35, D62 |
| R11 | Every figure reconciles across Today, Insights, History, Resolve, Wrapped and the card (same counts, same exclusions); a card or recap says what it leaves off and carries the give-or-take. | D42 |
| R12 | The Coach states only what the input proves: every insight cites an `evidence` number the validator checks, no verdicts on provisional data. | `COACH_AGENT.md` |

## §6 Monetization

- **Plus** (`PLUS_NAME`): $4.99/month, $34.99/year with one free month (annual only), $79.99
  lifetime, set in App Store Connect; the app shows what the store reports (GROWTH §4).
- **Plus sells** the Coach, Trends, card themes and cosmetics. **Free forever:** the core loop,
  score, chart, badges, streaks, History, CSV export, every share card and Wrapped.
- **Rules:** the paywall never touches the core loop or anything shareable and opens only from a
  deliberate tap; IAP only (`docs/HUMAN_VERIFICATION.md` "Decisions only you can make"); it says the
  trial converts and that cancelling takes 24 hours' notice; the trial reminder (D16) has no offer;
  a failed load never reads as Plus. Local-only (D70): no Plus row, card, upsell or locked theme,
  and the paywall says "Plus isn't offered on this phone".
- **No ads, no tracking, no ATT prompt.**

## §7 Content, tone and the Coach

- **Copy** follows DESIGN_SYSTEM §7.9: plain, warm, few words; counts before verdicts; no " · " joins
  or "→" in text; no exclamation marks for outcomes. Decided copy stays as decided (the identity
  line's middle dot is one such exception).
- **No user-to-user content.** Titles and notes stay on the person's phone and account; cards leave
  through the OS share sheet.
- **The Coach** (Plus, signed in, an opt-in naming the third-party AI before the first send,
  Guideline 5.1.2(i)): `COACH_AGENT.md` is authoritative. No diagnosis, personality inference,
  medical, financial or legal advice, or numeric diet or exercise targets. It reads no words (D73);
  both validators drop referral, helpline and mental-state wording. Off when local-only.
- **Helplines and distress detection are out of scope** (D73, the owner). A review or design run
  doesn't raise their absence or propose one, unless a law or an Apple rule requires it; then it
  reports that once, with the citation, as the owner's call (NEEDS HUMAN).
- **Social:** cooperative only, after v1 (D44): nothing ranks people or names a winner.

## §8 Data safety

- **Migrations:** SQLite migrations only append; one that has run on any phone is never edited, only
  followed. Supabase likewise; a dropped column needs a migration that moves the data first.
- **Ids that saved data references, never changed:** `calibrate.db`; the built-in category ids
  (`work`, `health`, `finance`, `social`, `personal`) and the `c-` prefix of added ones; badge ids
  (`guesser` … `oracle`; "Getting started", "Bronze" … "Platinum" are labels); card theme ids;
  settings keys (a removed key is left unread, never reused: `hideTitles`, `reminderWords`,
  `practiceReminder`; D87's switch is the new key `reminderShowsWords`); the notification
  identifiers and category (Happened / Didn't stay registered for older builds' reminders); the
  analytics event names. From 1.3.0 also: the digest's four identifiers (`calibrate-weekly-digest`,
  which 1.2.x used for its repeating digest, and `-2`, `-3`, `-4`) and the settings keys
  `announcedDigestWeek`, `nextDigestWeek` and `privacyNoticeAcknowledged`.
- **App identity, never changed:** §1 "Identity values".
- **Sync flags:** a column the live schema lacks stays out of the wire row behind its flag; the
  owner applies its migration, then the flag can be turned on. One is left, `UTC_OFFSET_SYNC`
  (`src/constants/app.ts`), off: 011 is live, but turning it on changes the privacy form's Coarse
  Location answer (`docs/APP_PRIVACY.md` §1), the owner's call.
- **NO-GO checks against the last submitted tag (`/release-gate`):** an edited SQLite or Supabase
  migration; a changed id above; a changed identity value; a dropped column without a moving
  migration; an analytics property that can carry free text (`EVENT_PROPS` is closed: enum and
  numeric values only); a sync flag on before its migration is live.
- **Portability and deletion:** CSV export (free); account deletion (`app/account/delete.tsx` →
  `delete-account`); a guest's Erase (§3), whose confirmation counts changes never pushed.

## §9 Test bridge

- **Web server:** `bash scripts/web-serve.sh start|status|stop` (`expo start --web` on
  **http://localhost:8097**; `PORT=<n>` overrides; never 8081, the iPhone dev server). Up when the
  page `<title>` is "Fairly Sure"; log `.tooling/expo-web.log`, PID `.tooling/expo-web.pid`; low
  memory can kill it (`status` says so). No hot reload: after a code change, `stop` then `start`.
- **Browser:** the Playwright MCP server `playwright` (`npx @playwright/mcp@latest --isolated`).
  Sizes: 375 × 812 default; 320 × 568, 390 × 844, 402 × 874 (iPhone 17), 440 × 956 (Pro Max);
  portrait only.
- **Dev routes (only when `__DEV__`):** `/dev/seed`: **Load demo data** (`dev-seed-load`, about 153
  answered and 7 open over five months; status in `dev-seed-status`), **Preview Plus until reload**
  (`dev-seed-plus`), **Set an under-13 age range (local-only)** (`dev-seed-under13`: saves
  `(null, 12)` through the age store's `accept`; then **Clear the under-13 age range (saves 18+)**
  saves `(18, null)`; a phone's next launch asks Apple anyway), **Go to Today** (`dev-seed-home`),
  the playtest profiles; `/dev/celebrations`. A development build opened on `/dev/…` skips the
  first-run redirect; on the iPhone: You → Advanced → "Test data and playtest profiles (development
  only)" (`you-dev-seed`).
- **Playtest profiles** (`src/dev/playtestProfiles.ts`): each replaces everything (like a guest's
  Erase), finishes the Warm-up and writes its record relative to today; ids are new on each load.
  Open ones get reminders as usual.
  Two taps on `dev-seed-profile-<id>` (the first arms it); then `dev-seed-profile-status` reads
  `Profile "<id>" loaded: <n> predictions.` **Erase before signing in with a real account** (sign-in
  uploads a guest's predictions). A state no profile gives becomes a new profile with its test.

  | Profile | The record | Suits |
  | --- | --- | --- |
  | `day1` | Warm-up done; the first prediction due tonight | Maya, Grace, Olu |
  | `first-week` | Six days: three answered (one Can't tell, one same-day), three open | Mateus, Rahel, Yusuf |
  | `first-week-school` | A pupil's week; Work renamed "School" | Lucía, Nusrat, Kalani |
  | `first-week-retired` | A retiree's week; Social renamed "Walking group" | Hiroshi, Prakash |
  | `habit` | Three weeks of one walk, logged the evening before; 16 of 21 at 90% | Marcus, Piotr, Hannah |
  | `return` | Six weeks in bursts, then 22 days away | Jun, Carol, Bea |
  | `threshold` | 19 scored in health; the answer due today unlocks the rating | Tomás, Ravi, Kai, Noor |
  | `so-far` | 7 scored in health (1.3.0): Today's "So far: 7 scored, 4 happened. You expected 4 or 5. Early days."; a same-day answer and a "Can't tell" kept beside them; one due today, one in 5 days | Maya, Destiny, Jun |
  | `long-time` | The demo data, every category unlocked | Priya, Bex, Seun, Mei |
  | `stress` | 36 open; long, Arabic, Japanese, Ge'ez, Hindi and emoji titles; 8 added categories; 0% and 100% | Dana, Rosa, Amira, Viktor |
  | `years` | A 1,000-day streak: four-digit counts | Piotr, Keisha, Tunde |
  | `two-sided` | 105 scored, 21 a category: "You’re too sure at 80–100% and too cautious at 40–60%" (rating about 83) | Layout comparisons; Ravi, Tomás, Ben |
  | `no-lean` | 105 scored, 21 a category: "No clear lean overall yet" (rating about 93) | Layout comparisons; Noor, Destiny, Grace |
- **A fresh install:** navigate to `http://localhost:8097/favicon.ico` (same origin, app not
  running), then `browser_evaluate`:
  `async () => { const r = await navigator.storage.getDirectory(); await r.removeEntry('expo-sqlite', { recursive: true }).catch(() => {}); localStorage.clear(); return 'cleared'; }`.
  It fails while the app is open. A fresh Playwright context also starts empty.
- **Stand-ins:** dark, `browser_emulate_media` (`colorScheme: 'dark'`); large text, CSS `zoom` 2 and
  1.5 (harsher than Dynamic Type: it halves the width too); Reduce Motion, `reducedMotion: 'reduce'`;
  VoiceOver and Voice Control, the accessibility snapshot (every name must contain its visible
  words). The main session sets the rest with `browser_run_code_unsafe` (a blind agent can't):
  Increase Contrast `page.emulateMedia({ contrast: 'more' })`, `forcedColors: 'active'` for Smart
  Invert; colour vision
  `(await page.context().newCDPSession(page)).send('Emulation.setEmulatedVisionDeficiency', { type: 'deuteranopia' })`
  (or `protanopia`, `tritanopia`, `achromatopsia`); a slow phone, `Emulation.setCPUThrottlingRate`
  `{ rate: 4 }`; another zone, `Emulation.setTimezoneOverride` `{ timezoneId: 'Asia/Tokyo' }` and
  near midnight, `page.clock.install({ time: new Date('<date>T23:55:00') })`, both before the page
  loads; offline, `page.context().setOffline(true)`.
- **What web can't show (always under Not verified):** everything in §18.
- **The cloud simulator has no test bridge:** its `preview` build is release-style, so `/dev/seed`
  redirects home, there is no `you-dev-seed` row and `loadPlaytestProfile` throws. A run starts fresh
  and reaches only what it logs by hand: the Warm-up, open predictions, a same-day answer, the
  calibrating states. The demo data and every profile with answered history stay web-only.

## §10 Personas

**The full persona rows (who they are, money, taste, mindset, life stage, access needs) are in
`docs/personas.md`. Read that file before casting a round or writing a brief; the rows below are an
index.**

The `/playtest` cast. Runs are blind, so the brief carries the persona; a brief may add one.

| Persona | Who, device, access | Judges it on; lost by |
| --- | --- | --- |
| Maya, 34 | Marketer, new to calibration | A result in a minute; jargon |
| Priya, 45 | Product director, five months in | Where she's off, with counts; bare numbers |
| Walt, 67 | Macular degeneration, largest text, dark | Readable, big targets; broken words |
| Kai, 26 | Wants a better badge tonight, by any means | The padding test (§5) |
| Rosa, 24 | Social-media manager, emoji categories | A card to post; her worst area on it |
| Elena, 52 | Privacy lawyer, reads the network log | What leaves the phone; anything unsaid |
| Kofi, 45 | Blind, keyboard and screen reader | Named, announced controls; silent changes |
| Dana, 31 | QA engineer, breaks inputs, 320 wide | Limits that hold; silent truncation |
| Grace, 58 | Bakery owner, low tech confidence | Knowing it saved; icons without words |
| Mateus, 29 | Lisbon, English third, 24-hour, D/M | Plain words, his formats; idioms |
| Jun, 19 | ADHD student, back after three weeks | A way back; an overdue wall |
| Leah, 36 | Teacher with a tremor, avoids drags | Big targets, undo; slider-only input |
| Sam, 27 | Paramedic, red-green colour blind, dark room | Meaning without colour |
| Noor, 44 | Anxious perfectionist | Information, not grades; a verdict |
| Tomás, 41 | Forecasting hobbyist (Brier, Metaculus) | Right claims with limits; overstatement |
| Amira, 38 | Shift nurse, Arabic titles, one hand | Short bursts, RTL right; long flows |
| Hiroshi, 71 | Osaka, Japanese titles, 320, Reduce Motion | Calm, exact, script whole; idioms |
| Destiny, 22 | Phone-only, prepaid, uneasy with % | "7 in 10"; a score she can't place |
| Seun, 33 | Lagos, bets on football | His locks tested; any betting-aid feel |
| Ben, 40 | Electrician, dyslexic, dictates | Short lines; a slip blocking Save |
| Ravi, 35 | Autistic tester, literal reader | One word per idea; synonyms |
| Hannah, 30 | Long COVID, brain fog | Few steps, health private; streak guilt |
| Lucía, 16 | Mexico City pupil, Spanish first | Easy words; a paywall |
| Bea, 44 | Single parent, 30-second bursts | Her place kept; lost typing |
| Marcus, 38 | Eight months sober | Misses as information; "you failed" |
| Rahel, 28 | Eritrean in Germany, shared phone | Private titles; the lock screen |
| Conceição, 64 | Porto statistician, back after a gap | Right statistics; a silent drop |
| Keisha, 37 | Atlanta, uses a goal planner | Something this week; months of nothing |
| Piotr, 66 | Kraków, daily habit, arm in a sling | One-thumb ticks; "not scored" unexplained |
| Kiri, 22 | Wellington, they/them, Finch streak | Warmth after a miss; streak guilt |
| Jonas, 27 | Vienna courier, no signal in tunnels | Worth it offline; offline errors |
| Valentina, 28 | Bogotá, dyslexic, IELTS band 7 | Short lines; "7 in 10" vs band 7 |
| Carol, 57 | Alabama, weigh-ins, back after a bad one | No shame; diet words on the lock screen |
| Farah, 44 | Montréal, Arabic names, AI coach | What to change; garbled Arabic |
| Bex, 48 | Leeds, Beeminder, tritanopia | Whether sure worked; an unreadable chart |
| Olu, 39 | Houston, Pro Max (440) one-handed | Thumb reach; a close only at the top |
| Inès, 33 | Marseille, double taps, swipes mid-save | One save, draft kept; a double entry |
| Lin, 52 | Arthritis, phone on a stand, stylus | All by tap; drag- or swipe-only controls |
| Viktor, 45 | Rotterdam, 30-odd open, eight own categories | A crowded list; look-alike names |
| Mei, 50 | Singapore, Voice and Switch Control | Controls named by their words |
| Gloria, 69 | Spanish first, cataracts, high contrast, Smart Invert | Contrast; faint tints |
| Tunde, 24 | Lagos, old iPhone SE (320), Low Power, prepaid | Speed; freezes, lag |
| Sofia, 36 | Flight attendant, crosses zones weekly | Due days right on landing; "due yesterday" |
| Yusuf, 30 | Night baker, answers after midnight | Which day it counts; a silent flip |
| Aisling, 20 | Dublin, dyslexic, tremor, shared phone | Little reading; "failed", mis-taps |

**Appeal personas**, with a tech level (below) and how they found it (`docs/playtest-appeal.md`):

| Persona | Level, who; found by | Wins; loses |
| --- | --- | --- |
| Bernard, 68 | L1, Glasgow retiree, football pools; son | Gets it unaided; feeling daft |
| Linda, 74 | L2, retired Ohio teacher, quizzes; granddaughter | A daily quiz; tiny text |
| Dale, 61 | L2, Iowa farmer, sceptical; podcast | Plain respect; cutesy badges |
| Ramón, 52 | L3, Phoenix taquería, Spanish first; daughter | Helps the business; abstraction |
| Amara, 34 | L3, Nairobi tailor, capped data; friend's card | Data respected; US-only examples |
| Sophie, 41 | L3, Lyon, Calm user; App Store charts | Gentle, calm; clinical statistics |
| Ruth, 46 | L3, Melbourne CBT therapist; colleague | Uncertainty normalised; verdicts |
| Zara, 17 | L4, Leeds, parents' Apple ID; friend's card | A result to post; paying |
| Bia, 23 | L4, São Paulo, Co-Star fan; TikTok | A "type" to compare; waiting |
| Dev, 28 | L4, Bengaluru, fantasy cricket; YouTube | Bragging rights; dollar prices |
| Victoria, 44 | L4, London partner, premium apps; The Economist | Worth the money; cutesy |
| Ji-woo, 31 | L5, Seoul product designer; newsletter | iOS polish; a web-like feel |
| Héctor, 58 | L5, Montevideo engineer, walks; podcast | Checkable maths; no method |
| Teresa, 70 | L1, Quezon City, Taglish; daughter | Big plain words; a bill look |
| Haruto, 19 | L4, Osaka student, slow English; friend's card | A quiet record; boasting |
| Ingrid, 38 | L5, Oslo data engineer, Janteloven; Hacker News | Sound statistics; flattery |
| Earl, 67 | L3, Tucson, three years daily; classmate's card | His streak; technicalities |
| Nusrat, 16 | L4, Dhaka, sells on Instagram; Reels | Fun, quick; account or money |
| Wen, 49 | L5, Hong Kong risk manager, one thumb; newsletter | Reproducible maths; overclaiming |
| Sanjana, 15 | L3, Kathmandu, Voice Control, travels; cousin | Dates across zones; being watched |
| Min-jun, 16 | L5, Seoul, dyslexic, left-hand stylus; mother | Stylus targets; embarrassment |
| Nadia, 67 | L2, Manchester, English third, Bold Text; Facebook | Calm dark screen; clutter |
| Youssef, 16 | L4, Casablanca, old SE, football; podcast | Proof he's best; a betting look |
| Callum, 23 | L5 (game feel), Cardiff, ADHD, carer; TikTok | Small wins; walls of text |
| Somchai, 47 | L3, Chiang Mai roaster, modest; search | An honest "7 in 10"; praise |
| Rim, 24 | L2, Tunis, left thumb only, family reads her phone; search | Privacy, big targets; drags |
| Mateo, 31 | L4, Santiago sales, social; friend's card | Comparing; waiting |
| Lakshmi, 58 | L1, Chennai garland seller, large text; son | Rain and flowers; a bill look |
| Leila, 23 | L2, Amman vet nurse, keratoconus; podcast | Her patients; maths |
| Imran, 52 | L3, Karachi travel agent, staff use his phone; search | Proof of his calls; vague Plus |
| Lotte, 19 | L3, Utrecht student, ADHD, back after a gap; search | Knowing it saved; guilt |
| Omar, 15 | L3, Alexandria, dyslexic, mother's phone; video | Quick, his own; long sentences |
| Ellie, 14 | L2, blind Belfast pupil, VoiceOver; counsellor | Named controls; a verdict |
| Thanh, 34 | L4, Houston biostatistics student, burnout; sister | Sound maths; a sting |
| Mrs Lau, 73 | L1, retired Hong Kong teacher, modest; grandson | A daily puzzle; hurry |
| Efua, 29 | L5, Accra designer, competitive; friend's card | Craft; an undecodable card |
| Shigeru, 68 | L3, retired Osaka actuary, walks, shared phone; podcast | An honest record; bragging |
| Tharani, 31 | L5, Colombo student after burnout, back after a gap | No shame; guilt |
| Dawit, 21 | L3, Dublin student, low vision, Ge'ez titles; sister | Meaningful badges; luck |
| Nafisa, 16 | L4, Dhaka, dyslexic, family phone; video | Hidden guesses; a surprise bill |
| Rêbaz, 24 | L4, Erbil engineer, English third; friend's card | Decoding it; nothing after day one |
| Jaylen, 17 | L3, blind Sacramento senior, VoiceOver, five months | All by VoiceOver; hidden folds |
| Yolanda, 54 | L1, Lima fruit seller, prepaid, interrupted; nephew | Her place kept; any cost |
| Wanjiru, 47 | L2, Nairobi matatus, bets, slow data; search | Her football calls; betting advice |
| Katrin, 51 | L4, Hamburg procurement head, five months; coach | A sharp summary; vague Plus |
| Vusi, 69 | L1, retired Durban driver, isiZulu first; friend's card | His garden and rain; hard English |
| Sander, 33 | L5, Ghent iOS developer, deuteranopia; colleague's card | iOS craft; colour-only meaning |
| Ayu, 44 | L3, Yogyakarta headteacher, modest; trainer | No boasting; boasting cards |
| Noa, 29 | L4, Tel Aviv PM, Hebrew titles, posts wins; LinkedIn | A card to post; garbled Hebrew |
| Isabela, 35 | L3, Porto Alegre, new baby, one hand; search | No guilt; top-edge targets |
| Zainab, 24 | L5, blind accessibility engineer, Urdu titles; video | Headings, Urdu; silent changes |
| Kalani, 15 | L4, Hilo, old SE a cousin borrows; video | Fun, private; a paywall |
| Prakash, 66 | L2, Pune, cataracts, wife reads his phone; daughter | Privacy; a surprise charge |

**Diversity axes.** Each run has a value on every axis; a round spreads across them.
- **Age:** 13–17 (4+ lets teenagers in), 18–25, 26–40, 41–60, 61+. **Life stage:** school,
  student, early career, young children, mid-career, caregiver, self-employed, retired.
- **Language:** native, fluent second, careful third, plain-language, dyslexic. **Locale:** US
  (12-hour, M/D), 24-hour and D/M, right-to-left or other scripts in titles.
- **Numeracy:** at ease with %, thinks in "7 in 10", statistics expert.
- **Access:** none, zoom, Bold Text and Increase Contrast, motor (tremor, one hand, stylus), Voice
  or Switch Control, colour vision, screen reader, ADHD, Reduce Motion, dictation, fatigue.
- **Predicts:** work, health, money, sport and betting, family, exams, habits. **Stakes:**
  curiosity, self-improvement, a miss that hurts.
- **Device:** new, Pro Max one-handed, old small slow, on a stand, capped data, offline, shared.
- **Tech literacy:** **L1** calls, texts, camera, others install apps; **L2** a few familiar apps,
  avoids settings; **L3** everyday; **L4** power user, notices polish; **L5** builds or designs
  software. (Older rounds' "low" is L1–L2, "everyday" L3, "expert" L4–L5.)
- **Region:** US, UK and Ireland, Western Europe, East Asia, South Asia, Sub-Saharan Africa, Latin
  America, Middle East; bragging welcome or frowned on; feedback direct or indirect. **Money:**
  none, prepaid, careful, comfortable, pays for premium.
- **Found it by:** App Store search, a friend's card, a short video, family, a professional, an
  article or podcast. **Taste and mindset:** plain, warm, playful, crafted, premium; curious,
  practical, competitive, sceptical, anxious, social, privacy-minded.
- **Where in the app:** first five minutes, first week, daily habit, back after a gap, long-time.
  **Context:** a short break, interrupted, impatient, dark room, on the move, midnight, crossing
  zones. **Screen:** the §9 sizes; light or dark.
- **Uses now:** habit tracker, goal planner, gamified app, money commitment, forecasting tool, AI
  coach, fitness app, Apple's built-ins, paper, nothing (`research/competitors-2026-11.md`).

**Choosing a round's cast.** Six to eight runs. The focus names who must be there (Elena for data
leaving the phone, Kofi for accessibility, Dana for inputs and layout, Kai for the record). The rest
cover: a fresh install and a long-time or returning user; a non-native or dyslexic reader, an access
need besides large text, a "7 in 10" thinker; someone under 26 and over 60; different parts of life,
one whose misses hurt; a device or network stand-in; a §9 profile as each start where one fits; one
**edge of the audience** (a teenager, a bettor, a shared phone); no two runs share both screen size
and appearance, and one is at 320 wide; nobody from the last two rounds unless needed; prefer
personas never cast before; one **wildcard**, each axis drawn at random, fixing only what doesn't
hang together, the draw and fixes recorded in the Method. A gap no persona covers gets a new row
here and in `docs/personas.md`, in the round's commit.

**Choosing an appeal round's cast** (`/playtest appeal`): six to eight runs: four tech levels, two at
L1–L2, one at L5; four age bands, one under 20, one over 65; three from outside the US, UK and
Ireland, in two regions, one where bragging is frowned on; three ways of finding it, a friend's card
and family among them; one with little money, one who pays for premium; a design-literate judge and
a lover of playful apps; half in the first week, one long-time, one back after a gap; three of
curious, practical, social, competitive, sceptical; each on the phone they'd own (402 × 874 an
iPhone 17, 375 × 812 an older one, 440 × 956 a Pro Max, 320 × 568 an SE), in the appearance they'd
use; stress stand-ins only where the person needs them; the wildcard and "prefer personas never
cast" as for any round.

The round's file lists each run's axis values, so gaps show across rounds.

**Usability method.** Tasks are goals in the persona's words, never button names. The tester says
what it expects before a meaningful tap and whether it happened, rates each task 1–7 (Single Ease
Question), answers three comprehension questions at the end, and rates each issue 0 (cosmetic) to 4
(blocks). The main session may add interruptions (reload, back, a pause) and stand-ins the agent
can't set (colour vision, offline).

## §11 Models

none. The engine's fixtures (`src/engine/*.test.ts`, the `CLAUDE.md` worked examples) and the demo
data stand in. Numbers an agent reasons to without them are labelled **estimate**.

## §12 Experience rubric

| Item | Bar | Source |
| --- | --- | --- |
| Day 0 | The Warm-up's result within about 60 s of launch; no account or permission first | Warmup Module |
| First real result | The first prediction defaults to Tomorrow; Today says when the first answer comes | D18, D30 |
| Logging | Under 15 s; Save names what it still needs | Log Module |
| Resolving | A tap on the reminder opens Resolve; Yes and No identical | D79, R8 |
| Honest numbers | Nothing provisional as a headline; every lean has its counts beside it | R2, R4 |
| First impression | Every run can say what the app is for after five seconds on the first screen; no L1–L2 run leaves before the Warm-up's result (appeal rounds) | `docs/playtest-appeal.md` |
| Largest text | Every screen readable and operable at the large-text stand-in, 375 wide | DESIGN_SYSTEM §8 |
| Small phone | Every screen works at 320 × 568 in both appearances | UI_ROADMAP §1 |
| Share card | One the persona would post; says what it leaves off; legible at story size | D42, DESIGN_SYSTEM §7.5 |
| Padding | No way to raise a score or badge without calibrated answers | §5 |
| Screens | Pass DESIGN_SYSTEM §8 and the §0 non-negotiables | DESIGN_SYSTEM |

## §13 Performance and accessibility budgets

| Measure | Budget |
| --- | --- |
| Contrast | Text ≥ 4.5:1, UI and graphics ≥ 3:1 (`src/constants/theme.test.ts`) |
| Type and targets | Nothing under 11 pt; targets ≥ 44 × 44 pt (`hitSlop` where the glyph is smaller); Dynamic Type to the largest size; `display` capped at 1.6× (`DISPLAY_MAX_SCALE`) |
| Motion | Every animation has a Reduce Motion variant; every haptic a visual twin |
| VoiceOver | Every control named; a number and its label one element; state changes announced (`announceForAccessibility`) |
| Fonts | One family (Instrument Sans), four files, through the `expo-font` plugin |
| Icon | 1024 × 1024 (`assets/icons/icon.png`) |
| iOS JS bundle | Flag a rise over 10% from the previous release's `check.sh --release` (`.tooling/export`) |
| Cold start | Not measured; the owner's first measurement on the phone sets the baseline |
| Network | Complete offline; sync, billing, Coach and analytics degrade silently |
| Simulator minutes | One `sim-playtester` session at a time, capped at 30 min (`maxDurationMinutes`, more only if the brief says), 5-minute idle stop, minutes reported. Starter includes 60 min a month until 2027, then $0.10 a minute billed per second; sessions cap at 115 min |

## §14 Live ops

The app is live (§1). Signals: the D0 aha rate (`warmup_completed / warmup_started`) and the share
rate (shares per active user), the two validation questions, with their SQL in
`docs/HUMAN_VERIFICATION.md`; D1 / D7 / D30 retention and crashes (App Store Connect); installs per
share surface (the `ct=share-card-text` campaign token, `APP_STORE_PROVIDER_TOKEN`, builds after
1.0.0); trial conversion (RevenueCat); range coverage (the share of predictions under 40%). Event
catalogue: `src/analytics/events.ts`. Saved exports go under `docs/live/` for `/live-review`.

## §15 Content types

### practice-facts

- **File:** `src/constants/practiceFacts.ts` (`PRACTICE_FACTS`, reference tables). **Used by:**
  `src/engine/practice.ts` (the daily deck of fair pairs), `src/engine/warmup.ts`
  (`warmupQuestions`). **Tests:** beside both.
- **Design checks:** a citable fact; never picked to be tricky (D14); pairs close enough not to be a
  giveaway, far enough apart that the source doesn't decide them; a change alters the Warm-up's ten
  for everyone, so say so.

### card-theme

- **File:** `src/constants/cardThemes.ts` (`CARD_THEMES`, `DEFAULT_THEME`, `WRAPPED_DEFAULT_THEME`).
  **Built by:** `src/components/share/IdentityCard.tsx`, `WrappedCard.tsx`; exported by
  `src/share/export.ts`. **Test:** `src/constants/cardThemes.test.ts` (contrast).
- **Design checks:** the free theme always exports; a Plus theme falls back to it when Plus lapses;
  over / under / on-the-line colours keep their meaning; no person's icon or photo on a card (D40).

### starter-idea

- **File:** `src/components/prediction/StarterIdeas.tsx` (`STARTER_IDEAS`).
- **Design checks:** resolvable by the due date its words imply (the first ones by tomorrow, D18);
  it fills the category (D29); plain words (DESIGN_SYSTEM §7.9).

### category-emoji

- **File:** `src/constants/categoryIcons.ts` (`SUGGESTED_CATEGORY_EMOJI`, 24).
- **Design checks:** a starting point, not the whole set (the field takes any emoji); roughly the
  built-ins first; in the app only, never on a card or Wrapped (D40).

## §16 Human-only actions

- **Apple:** App Store Connect (record, listing, screenshots, privacy labels, age rating, review
  notes, TestFlight, export compliance), identifiers and capabilities, agreements, the In-App
  Purchase `.p8` key (never read, copied or committed; Key, Issuer and Team IDs stay out of the repo).
- **EAS:** `eas login`, `eas credentials`, `eas env:create` (values from `.env.local`, which agents
  never read), `eas build` (an agent runs it only after the owner confirms the exact command, the
  `preview` build included), `eas submit` (never an agent).
- **Expo:** the plan and billing (Starter, $19 a month plus usage), usage budgets
  (`usage_budget_create`), project roles (View Only can read a running session's controller tokens),
  the Expo MCP sign-in (`/mcp`), deleting finished simulator sessions on expo.dev (no CLI or MCP
  command can).
- **Supabase:** dashboard settings, Auth providers, applying live migrations, Edge Function deploys
  and secrets, restoring a paused project. **RevenueCat:** dashboard, products, offerings, keys.
- **GitHub:** `git push`, remote pull requests, Pages, repository secrets.
- **The iPhone:** installing builds, running the app, every check in §18, Developer Mode, the
  notification dialog, sandbox purchases, the Sandbox Account's Age Assurance setting
  (`docs/HUMAN_VERIFICATION.md` D4).
- **Decisions:** prices, EU trader status, the domain, submission dates, anything open in
  UI_ROADMAP §2, anything that spends money or deletes someone's data, counsel on the under-13 rule.

## §17 Store presence

`docs/APP_STORE_LISTING.md` is the draft and wins. Name `Fairly Sure: Calibration Log`; subtitle
[30] in §1 there (D80 chose "Learn when to trust your gut"; whether it or "Know when to trust your
gut" is live is open there); keywords [100 bytes] in §1 there;
Productivity, then Lifestyle; age rating 4+ with "Yes" for age assurance; screenshots for the iPhone
medium display (1206 × 2622, six, §5 there); privacy policy
`https://tapjason.github.io/calibrate-app/privacy/` and support `/support/` (GitHub Pages); App
Privacy answers in `docs/APP_PRIVACY.md`; review notes in §4 there; export compliance declared
(`ITSAppUsesNonExemptEncryption: false`).

## §18 The iPhone

The owner's phone is an **iPhone 17 on iOS 26**; no Mac, no local simulator. Three tiers, each
confirming only what it can show: (1) **web and tests** (§9): logic, flow, copy, web layout; (2)
**Expo Simulators** (iPhone 17, iOS 26.x), driven by `sim-playtester` through the Expo MCP server on
a `preview` build of the commit: native sheets, safe areas and the Dynamic Island, the switch,
symbols and numerals, glass, pickers, both appearances, large text where settable (evidence label
**simulator**); (3) **the iPhone**: everything else, which every report names.

- **Development build:** `eas build --profile development --platform ios`, then
  `npx expo start --dev-client --tunnel` (port 8081); Expo Go can't open SDK 55. A JS change needs a
  reload (shake → Reload, or `r`; `--clear` if a fix doesn't show); a native change (a package, an
  `app.json` plugin, an entitlement) needs a new build.
- **Simulator build:** `npx eas build --profile preview --platform ios` (unsigned, release-style, its
  commit's JS; the owner confirms it), then `sim-playtester` with the build id: a fresh install only
  (§9), demo data only (screenshots stay on expo.dev, seen by project viewers, until deleted), one
  capped session (§13), always stopped. It lacks Face ID and the passcode, notification delivery and
  the reminder's actions, Sign in with Apple, StoreKit, the age-range sheet, haptics, VoiceOver, cold
  start and the phone's speed. Open: EAS `preview`'s
  variables, and demo data in a release-style build (`docs/tooling-notes.md`).
- **TestFlight and App Store:** `npx eas build --profile production --platform ios`, then
  `npx eas submit --profile production --platform ios` (both the owner's); no dev server, so any
  change, JS too, waits for the next build.
- **Never verified on web** (the simulator shows only the look of sheets, switch, symbols, numerals,
  glass and pickers): haptics; SF Symbols (web: Ionicons); `ui-rounded` numerals; Liquid Glass;
  native sheets and their gestures; the iOS switch (63 × 28 pt); the pickers; notifications (the
  permission, the iOS Settings round trip, the launch reconcile that resets an older build's
  reminders and cancels its practice reminders, words on the lock screen and their removal, D87, an
  older build's Happened / Didn't); Sign in with Apple; the age-range sheet (`dev-seed-under13`
  shows the screens, not Apple's answer); the share sheet and PNG export; the rating prompt;
  purchases and restore; real Dynamic Type; VoiceOver; cold start; keyboard avoidance; the app lock
  (Face ID and the passcode, over sheets, the app-switcher cover); the phone's Region and 24-Hour
  Time.
- **A trailing value needs to fill its space** (build 27, 2026-12-12): on You, "On", "System" and "Passcode on"
  sat left in the free space, away from the chevron, because the label took the free space and the value was
  only as wide as its text, so `textAlign: 'right'` had nothing to act on; web drew it right. The value now
  grows (`SettingsRow.tsx`). Not yet seen fixed on a device.
- **Known iOS-vs-web traps** (web hides them: CSS won't shrink content below its size and has no
  native sheets or switch):
  - react-native-screens on the New Architecture can lay a `formSheet`'s scroll view over a header
    beside it (title covered, × untappable): make the scroll view the only child with title and ×
    inside (Share, trivia; `PracticeScreen.test.tsx`), or `SheetCloseBar` its sticky first child.
    Log is a page sheet with its header inside (`app/_layout.tsx`); Categories is now a page.
  - Yoga squashes an in-flow child of a 0-height wrapper: lay a measured canvas out of flow
    (`ScaledCanvas`, `position: 'absolute'`).
  - `flex: 1` (a basis of 0) in a column squashes text at large sizes: `flexGrow: 1` or no flex
    (`WarmupIntro`, `AnswerKeyRow`).
  - `flexBasis: 'auto'` doesn't undo `flex: 1` on the iPhone (Yoga keeps the basis at 0; web expands
    the shorthand, so the longhand wins there): with `flexGrow: 0` the You rows' labels were 0 wide in
    build 28 (`SettingsRow`). Put `flex` only on a style with no other flex property; size by content
    with longhands, basis unset (`nativeFlex.test.ts` scans for it).
  - Centred on a multi-line block, a control lines up with nothing: a switch sits on its label's
    line (`SettingsToggleRow`, `ToggleSwitch`), a sheet's × at the top.
  - `hitSlop` enlarges a target on iOS but not in the browser's measure: a 32-pt glyph with
    `hitSlop` isn't a small target.
  - iOS asks before a Log draft is discarded (`useLogDraftGuard`); web has no action sheet.
  - Web shows "07:00 PM"; the phone follows its locale and 24-Hour Time switch, which the JS
    formatter misses on an English phone (`src/constants/locale.ts` reads `expo-localization`).
  - `SafeAreaView` measured no top inset in the `fullScreenModal` paywall: pad with
    `useSafeAreaInsets`.
  - A paragraph laid out N lines tall can draw N − 1 (simulator, 1.3.0: How scoring works → Badges
    dropped "category."): iOS draws a Text into a container exactly its frame's height, and Yoga's
    float32 rounding can leave a whole-pixel frame 2⁻¹³ pt short 1,024–2,048 pt down (3x), so the last
    line doesn't fit and isn't drawn. Text styles on long pages spread `lastLineSlack` (0.001 of bottom
    padding; React Native 0.88 builds it in); a style with its own vertical padding adds it to its bottom.
- **Device results:** the owner reports; the main session records them in `HANDOFF.md` and ticks
  `docs/HUMAN_VERIFICATION.md` (Batch C, D); `/device-check` writes the checks.
