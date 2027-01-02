# App profile

Compacted 2026-12-24; the full text is `docs/archive/full-2026-12-23/app-profile.full.md`.

What the agent harness (`docs/agent-harness.md`) knows about the app, read by section number ("profile §5"): keep every
number and heading; a section that doesn't apply says `none` first. `CLAUDE.md`, `BUILD_PLAN.md`,
`docs/design/DESIGN_SYSTEM.md` (DS) and `docs/design/UI_ROADMAP.md` win over it: fix this file. Versions, builds, open
work: `HANDOFF.md`.

Status: filled in (current to 1.2.0, and 1.3.0 where it says so)

## §1 Identity

- **Name:** Fairly Sure (App Store Connect: `Fairly Sure: Calibration Log`); the repo, slug, `calibrate.db` and older
  docs say Calibrate (§8).
- **Platform:** iPhone only, portrait (`ios.supportsTablet: false`); no Android (`app.json`'s adaptive icon is there only
  because Expo expects one); the web build is only for tests and playtests (§9).
- **Versions:** Expo SDK 55 (`expo` ~55.0.32), React Native 0.83.10 (New Architecture), expo-router; the rest of the
  stack and the pitch: `CLAUDE.md`. EAS builds from Windows.
- **Identity values:** bundle id `app.fairlysure`, scheme `fairlysure`, slug `calibrate`, EAS owner `tapjason`,
  `extra.eas.projectId` `02491cb4-6c7c-464e-8193-81c813ed87cd`, App Store Connect app id `6831917395` (`APP_STORE_ID`,
  `eas.json` `submit.production.ios.ascAppId`).
- **Audience:** adults; rated 4+; no Kids Category. Live on the App Store; each submission is tagged
  `submitted-<version>`.

## §2 Main flow

What `web-playtester` walks; rules and copy: `CLAUDE.md` Feature Modules and Screen List.

- **First run:** the Warm-up (first screen with the usage-stats switch, `warmup-usage-row`; ten questions; counts and a
  read of *these ten*) → "Make a real prediction" → Log, due Tomorrow, with starter ideas. No account or permission first;
  Apple's age-range sheet may follow the first screen (`docs/HUMAN_VERIFICATION.md` D4).
- **Log** (`log`, a page sheet): from Today's "+", History's empty state or "Log it again". Save waits for title, number
  and category, and names the date.
- **Resolve:** from the due-day reminder ("Your prediction from Nov 6 · You said 70%", or "{the words} · You said 70%"
  with D87's setting on and the lock off; no Happened / Didn't, D79). Yes, No or "Can't tell / doesn't apply", an optional
  note, the same feedback for Yes and No, "Change answer" right after. Not yet due: its details (Edit, Delete, Answer it
  now).
- **Today** (tab): identity line and rating (or calibrating progress), the reminder ask, ready to resolve, streak and
  trivia rows, the other open predictions (first when nothing is ready). Rating, streak and identity line open How scoring
  works (`scoring`).
- **Insights** (tab): rating, bar and the line to How scoring works; the chart; the named pattern; categories with badges;
  "More about your record", folded; Share; the Plus card for a free user once unlocked. Calibrating (D85): the progress
  block, a line, Share and, from the first scored answer, the fold "See what's here so far", closed when another tab is
  chosen.
- **History** (tab): open first, then answered, filterable; an answered one's details offer "Log it again", a note, and
  for 24 hours Change answer, category or Delete.
- **You** (tab, the `you/` stack): summary card, Plus row, pages Categories, Notifications, Appearance, Privacy (the app
  lock), Help, Advanced; the account last.
- **Share** (sheet, from Insights, You or the Warm-up's result): the Warm-up card leads until the rating unlocks, then the
  category card (D63), its read one sentence under the receipt once some range has 10 answers (D86); week and year recaps;
  PNG export; "Share as text".
- **Trivia** (sheet from Today; `practice` in the code, table `practice_answers`): three a day.
- **Return paths:** due-day reminders, the weekly digest, daily trivia, the weekly recap. **Not in the app:** Refine
  (`REFINE_ENABLED` false), a trivia reminder.

## §3 Who decides what

- **The device owns** (`calibrate.db`; complete offline, no account needed): predictions, answers, notes, stats
  (recomputed in each change's transaction), deletion tombstones (pushed as deletions), streak and rest days (derived on
  read). Never synced: Warm-up and trivia answers, categories' names and icons, settings, age band, entitlement mirror,
  integrity counts; UTC offsets wait for `UTC_OFFSET_SYNC` (§8). The session is in the Keychain.
- **Sign-out and a guest's Erase** (`wipeEverythingOnDevice`): `CLAUDE.md` module 10 (D69, D71); Erase also leaves the
  install id RevenueCat's SDK keeps.
- **Under 13 (D70) decides whether anything leaves the phone:** `isUnder13Band` (`src/engine/ageBand.ts`) sets
  `useAgeStore.localOnly`, read by every upload path; `src/age/egress.test.ts` fails when a network-capable file isn't
  listed and gated, gains a call, or sends before its gate. Deletion and sign-out stay open; an earlier account is frozen.
  Spec: `docs/design/research/under-13-2026-11.md`.
- **Supabase (after sign-in):** Auth (email, Create account hidden; Apple with a nonce; Google); synced predictions (last
  write wins, but an answer never reopens; a tombstone removes only the row the deleting phone saw); entitlements from
  `revenuecat-webhook`; Coach limits; analytics (guests' counts carry no id, sent only after the Warm-up's notice, D43);
  `delete-account`.
- **RevenueCat** decides Plus: absence or error reads as free; `null` ("couldn't ask") never strips Plus. Never configured
  when local-only, or before Apple's age answer on a launch that waits; a local-only phone's existing Plus mirror is left
  as it is. A sign-out before it has started sets the mirror to free, and the next signed-out start logs that account out
  of RevenueCat before reading any entitlement (`dropCachedAccount`).
- **OpenAI**, only through `coach`: computed numbers, built-in category ids, allowlisted keys; never words
  (`COACH_AGENT.md` §4, D73).
- **Never on the client:** service-role keys, the OpenAI key, RevenueCat's `sk_` key, the webhook secret. It holds
  `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` and `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (`appl_` in EAS
  `production`; a `test_` key in `development`, which a release build ignores).
- **Server:** every Edge Function verifies the JWT (the webhook its secret), rate-limits per user, caps input and
  `max_tokens`; RLS scopes every table; 010–012 add write limits and a storage ceiling.

## §4 Where things live

Layers, lowest first (`BUILD_PLAN.md`); imports point only downward (L6 by `src/components/layering.test.ts`).

- **L0:** `src/constants/` (`theme.ts` tokens, the only hex outside card palettes; `app.ts` identity, URLs, flags;
  `locale.ts`; badges, card themes, icons, practice facts, fonts).
- **L1:** `src/types/index.ts` only (the models, the Coach types, `MIN_N_*`, `BRIER_MIN_N`).
- **L2:** `src/db/` (expo-sqlite; sql.js under Jest); migrations append-only in `src/db/migrations/NNN_name.ts`, listed in
  `index.ts`, recorded in `_migrations`.
- **L3:** `src/engine/`, pure functions that take `now` and never read the clock.
- **L4:** `src/store/*Store.ts` (no business math; a mutation and its recompute in one `withTransaction`). `src/dev/` (§9)
  is a development-only peer only `app/dev/` imports.
- **L5:** `src/supabase/`, `notifications/`, `ai/`, `billing/`, `analytics/`, `share/`, `export/`, `review/`, `age/`,
  `media/`, `lock/` (the only user of `expo-local-authentication`). Each fails silently; Log → Resolve → Stats works with
  all of them down.
- **L6:** `src/components/` (`ui/`, then a folder per feature; You's pages in `settings/`) and `app/`: `(tabs)/` (Today
  `index`, `insights`, `history`, the `you/` stack), the sheets and screens (`log`, `resolve/`, `prediction/[id]`,
  `share/`, `warmup/`, `practice`, `scoring`, `paywall`, `privacy-notice`, `account/`, `google-auth`), `dev/`;
  `categories` redirects to You's page.
- **Server:** `supabase/migrations/` 001–012, all live (010–012 went through the SQL editor, so the remote history lists
  001–009: never `supabase db push` without repairing it); functions `coach`, `revenuecat-webhook`, `delete-account`
  deployed, `refine` not.

## §5 The record

The checklist for reviewers, design and playtests, with the code names. Each row restates a `CLAUDE.md` rule, which wins
and holds the detail.

| Id | Rule |
| --- | --- |
| R1 | Buckets `[0,20) [20,40) [40,60) [60,80) [80,100]`, lower bound inclusive, top closed; count-weighted mean absolute error, clamped to 0–100. The worked examples are required fixtures. |
| R2 | Never a number built on noise: below `MIN_N_OVERALL` (20) no headline rating, below `MIN_N_CATEGORY` (20, D46) no category score, only progress; no badge above Bronze (`tracker`) while provisional. |
| R3 | A tier is earned at its low end (score minus its give-or-take, D35) and with its minimum (20 / 50 / 100 resolved). Today and the share card name only tiers past the count gate (D27). |
| R4 | One lean rule everywhere (D35): over or under only outside the central 80% of luck (`chanceRange`, `LEAN_MASS`; the chart's grey bars) and by more than 5 points; no lean word or mark for a range under 10 (`MIN_N_BAND`, D58). |
| R5 | Same-day answers aren't scored (`isSameDayAnswer`, `scoredFrom`; D41, D69 (f)): both days in the UTC offset stored when logged or reworded, never the answer's zone (`isOnMadeDay`; none stored → the phone's zone); the earliest picked due date is the next day. |
| R6 | The score holes stay closed (D45, D59, D62, D65, D69 (e)). New words are a new prediction (`title_edited_at`). Counted: deletions (`deletionCounts`: a scored Yes or No; an open one or a "Can't tell" (D72 (a)) deleted after its logged day or once due; `isOnLoggedDay`, which a rewording doesn't move); once per prediction, late changes from the eve of the due day: a later date (`postponementCounts`) or new words (`rewordingCounts`), except on the day made, or a new category (`categoryChangeCounts`), except on the day logged; a scored answer whose category isn't its logged day's last (`refileCounts`, `answerCountedAsMoved`). A "Can't tell" can be answered until 7 days after its due day (`SKIP_ANSWER_DAYS`) or the end of the day after the skip, if later (`skipLastDay`). |
| R7 | Corrections (D34, D25, D45): Yes ↔ No within 24 hours of the first answer (`CORRECTION_WINDOW_HOURS`); a Yes or No never becomes "Can't tell"; no answer reopens, sync included; the confidence is never editable ("Use another number" replaces an open prediction on its logged day, D62). |
| R8 | Reward calibration, not correctness (DS §0.4): Yes and No look, move and buzz the same; green means calibrated, never correct; red never marks an outcome; nothing rewards a particular confidence (D23). |
| R9 | Warm-up and trivia (`practice`) never touch `UserStat`, `CategoryStat`, the streak, badges or Wrapped. |
| R10 | The Brier line is quiet (D24, D35, D62): only Insights' fine print and How scoring works, from 50 scored answers (`BRIER_MIN_N`), against the person's own base rate. |
| R11 | Every figure reconciles across Today, Insights, History, Resolve, Wrapped and the card (same counts, same exclusions); a card or recap says what it leaves off and carries the give-or-take (D42). |
| R12 | The Coach states only what the input proves: every insight cites an `evidence` number the validator checks; no verdicts on provisional data (`COACH_AGENT.md`). |

## §6 Monetization

Prices, the trial and the free/Plus table: `CLAUDE.md` Monetization; the app shows what the store reports (GROWTH §4).
Plus is `PLUS_NAME`.

- **Rules:** the paywall never touches the core loop or anything shareable and opens only from a deliberate tap; IAP only
  (`docs/HUMAN_VERIFICATION.md` "Decisions only you can make"); it says the trial converts and cancelling takes 24 hours'
  notice; the trial reminder (D16) has no offer; a failed load never reads as Plus. Local-only (D70): no Plus row, card,
  upsell or locked theme, and the paywall says "Plus isn't offered on this phone".
- **No ads, no tracking, no ATT prompt.**

## §7 Content, tone and the Coach

- **Copy** follows DS §7.9: plain, warm, few words; counts before verdicts; no " · " joins or "→" in text; no exclamation
  marks for outcomes. Decided copy stays (the identity line's middle dot is one exception).
- **No user-to-user content.** Titles and notes stay on the person's phone and account; cards leave through the OS share
  sheet.
- **The Coach** (Plus, signed in, an opt-in naming the third-party AI before the first send, Guideline 5.1.2(i); off when
  local-only): `COACH_AGENT.md` is authoritative; limits in `CLAUDE.md`. It reads no words (D73); both validators drop
  referral, helpline and mental-state wording.
- **Helplines and distress detection are out of scope** (D73, the owner). A review or design run doesn't raise their
  absence or propose one unless a law or an Apple rule requires it; then once, cited, as the owner's call (NEEDS HUMAN).
- **Social:** cooperative only, after v1 (D44): nothing ranks people or names a winner.

## §8 Data safety

- **Migrations:** SQLite and Supabase migrations only append; one that has run anywhere is never edited, only followed; a
  dropped column needs a migration that moves the data first.
- **Ids that saved data references, never changed:** `calibrate.db`; the built-in category ids (`work`, `health`,
  `finance`, `social`, `personal`) and added ones' `c-` prefix; badge ids (`guesser` … `oracle`; medal names are labels);
  card theme ids; settings keys (a removed key is left unread, never reused: `hideTitles`, `reminderWords`,
  `practiceReminder`; D87's is `reminderShowsWords`); the notification identifiers and category (Happened / Didn't stay
  registered for older builds' reminders); analytics event names. From 1.3.0 also the digest's four identifiers
  (`calibrate-weekly-digest`, which 1.2.x used for its repeating digest, and `-2`, `-3`, `-4`) and the settings keys
  `announcedDigestWeek`, `nextDigestWeek`, `privacyNoticeAcknowledged`.
- **App identity, never changed:** §1 "Identity values".
- **Sync flags:** a column the live schema lacks stays out of the wire row behind its flag; the owner applies its
  migration, then the flag can go on. One is left, `UTC_OFFSET_SYNC` (`src/constants/app.ts`), off: 011 is live, but
  turning it on changes the privacy form's Coarse Location answer (`docs/APP_PRIVACY.md` §1), the owner's call.
- **NO-GO checks against the last submitted tag (`/release-gate`):** an edited SQLite or Supabase migration; a changed id
  above; a changed identity value; a dropped column without a moving migration; an analytics property that can carry free
  text (`EVENT_PROPS` is closed: enum and numeric values only); a sync flag on before its migration is live.
- **Portability and deletion:** CSV export (free); account deletion (`app/account/delete.tsx` → `delete-account`); a
  guest's Erase (§3), whose confirmation counts changes never pushed.

## §9 Test bridge

- **Web server:** `bash scripts/web-serve.sh start|status|stop` (`expo start --web` on **http://localhost:8097**;
  `PORT=<n>` overrides; never 8081, the iPhone dev server). Up when the page `<title>` is "Fairly Sure"; log
  `.tooling/expo-web.log`, PID `.tooling/expo-web.pid`; low memory can kill it (`status` says so). No hot reload: after a
  code change, `stop` then `start`.
- **Browser:** the Playwright MCP server `playwright` (`npx @playwright/mcp@latest --isolated`). Sizes: 375 × 812 default;
  320 × 568, 390 × 844, 402 × 874 (iPhone 17), 440 × 956 (Pro Max); portrait only.
- **Dev routes (only when `__DEV__`):** `/dev/celebrations`; `/dev/seed`: **Load demo data** (`dev-seed-load`, about 153
  answered and 7 open over five months; status in `dev-seed-status`), **Preview Plus until reload** (`dev-seed-plus`),
  **Set an under-13 age range (local-only)** (`dev-seed-under13`: saves `(null, 12)` through the age store's `accept`;
  then **Clear the under-13 age range (saves 18+)** saves `(18, null)`; a phone's next launch asks Apple anyway), **Show
  “What changed” again (until reload)** (`dev-seed-notice`), **Go to Today** (`dev-seed-home`), and the profiles. A
  development build opened on `/dev/…` skips the first-run redirect; on the iPhone: You → Advanced → "Test data and
  playtest profiles (development only)" (`you-dev-seed`).
- **Playtest profiles** (`src/dev/playtestProfiles.ts`): each replaces everything (like a guest's Erase), finishes the
  Warm-up and writes its record relative to today; ids are new on each load; open ones get reminders as usual. Two taps on
  `dev-seed-profile-<id>` (the first arms it); then `dev-seed-profile-status` reads
  `Profile "<id>" loaded: <n> predictions.` **Erase before signing in with a real account** (sign-in uploads a guest's
  predictions). A state no profile gives becomes a new profile with its test.

  | Profile | The record | Suits |
  | --- | --- | --- |
  | `day1` | Warm-up done; the first prediction due tonight | Maya, Grace, Olu |
  | `first-week` | Six days: three answered (one Can't tell, one same-day), three open | Mateus, Rahel, Yusuf |
  | `first-week-school` | A pupil's week; Work renamed "School" | Lucía, Nusrat, Kalani |
  | `first-week-retired` | A retiree's week; Social renamed "Walking group" | Hiroshi, Prakash |
  | `habit` | Three weeks of one walk, logged the evening before; 16 of 21 at 90% | Marcus, Piotr, Hannah |
  | `return` | Six weeks in bursts, then 22 days away | Jun, Carol, Bea |
  | `threshold` | 19 scored in health; the answer due today unlocks the rating | Tomás, Ravi, Kai, Noor |
  | `so-far` | 7 scored in health, 4 happened, 4 or 5 expected: Today's "So far" line; a same-day answer and a "Can't tell" beside them; one due today, one in 5 days | Maya, Destiny, Jun |
  | `long-time` | The demo data, every category unlocked | Priya, Bex, Seun, Mei |
  | `stress` | 36 open; long, Arabic, Japanese, Ge'ez, Hindi and emoji titles; 8 added categories; 0% and 100% | Dana, Rosa, Amira, Viktor |
  | `years` | A 1,000-day streak: four-digit counts | Piotr, Keisha, Tunde |
  | `two-sided` | 105 scored, 21 a category: "You’re too sure at 80–100% and too cautious at 40–60%" (rating about 83) | Layout comparisons; Ravi, Tomás, Ben |
  | `no-lean` | 105 scored, 21 a category: "No clear lean overall yet" (rating about 93) | Layout comparisons; Noor, Destiny, Grace |
- **A fresh install:** navigate to `http://localhost:8097/favicon.ico` (same origin, app not running), then
  `browser_evaluate`:
  `async () => { const r = await navigator.storage.getDirectory(); await r.removeEntry('expo-sqlite', { recursive: true }).catch(() => {}); localStorage.clear(); return 'cleared'; }`.
  It fails while the app is open. A fresh Playwright context also starts empty.
- **Stand-ins:** dark, `browser_emulate_media` (`colorScheme: 'dark'`); Reduce Motion, `reducedMotion: 'reduce'`; large
  text, CSS `zoom` 2 and 1.5 (harsher than Dynamic Type: it halves the width too); VoiceOver and Voice Control, the
  accessibility snapshot (every name must contain its visible words). The main session sets the rest with
  `browser_run_code_unsafe` (a blind agent can't): Increase Contrast `page.emulateMedia({ contrast: 'more' })`,
  `forcedColors: 'active'` for Smart Invert; colour vision
  `(await page.context().newCDPSession(page)).send('Emulation.setEmulatedVisionDeficiency', { type: 'deuteranopia' })`
  (or `protanopia`, `tritanopia`, `achromatopsia`); a slow phone, `Emulation.setCPUThrottlingRate` `{ rate: 4 }`; another
  zone, `Emulation.setTimezoneOverride` `{ timezoneId: 'Asia/Tokyo' }`, and near midnight,
  `page.clock.install({ time: new Date('<date>T23:55:00') })`, both before the page loads; offline,
  `page.context().setOffline(true)`.
- **What web can't show (always under Not verified):** everything in §18.
- **The cloud simulator has no test bridge:** its `preview` build is release-style, so `/dev/seed` redirects home, there
  is no `you-dev-seed` row and `loadPlaytestProfile` throws. A run reaches only what it logs by hand: the Warm-up, open
  predictions, a same-day answer, the calibrating states. The demo data and every profile with answered history stay
  web-only.

## §10 Personas

The `/playtest` cast, as an index. **The full rows (who they are, what they need, what loses them) are in
`docs/personas.md`: read it before casting a round or writing a brief.** Runs are blind, so the brief carries the persona;
a brief may add one.

**Standing cast:** Maya, 34, new to calibration · Priya, 45, director, five months in · Walt, 67, low vision, largest text
· Kai, 26, badge hunter (the padding test, §5) · Rosa, 24, posts everything, emoji categories · Elena, 52, privacy lawyer ·
Kofi, 45, blind, keyboard and screen reader · Dana, 31, QA, breaks inputs, 320 wide · Grace, 58, baker, low tech · Mateus,
29, Lisbon, English third · Jun, 19, ADHD student, back after a gap · Leah, 36, teacher, tremor · Sam, 27, paramedic,
red-green colour blind · Noor, 44, anxious perfectionist · Tomás, 41, forecasting hobbyist · Amira, 38, shift nurse, Arabic
titles · Hiroshi, 71, Osaka, 320, Reduce Motion · Destiny, 22, prepaid, uneasy with % · Seun, 33, Lagos, bets on football ·
Ben, 40, electrician, dyslexic, dictates · Ravi, 35, autistic tester, literal · Hannah, 30, long COVID, brain fog · Lucía,
16, Mexico City pupil · Bea, 44, single parent, interrupted · Marcus, 38, eight months sober · Rahel, 28, Eritrean in
Germany, shared phone · Conceição, 64, Porto statistician, back after a gap · Keisha, 37, Atlanta, goal planner · Piotr,
66, Kraków, daily habit, one arm · Kiri, 22, Wellington, they/them, Finch · Jonas, 27, Vienna courier, no signal ·
Valentina, 28, Bogotá, dyslexic, IELTS · Carol, 57, Alabama, weigh-ins, back after a gap · Farah, 44, Montréal, Arabic
names, AI coach · Bex, 48, Leeds, Beeminder, tritanopia · Olu, 39, Houston, Pro Max one-handed · Inès, 33, Marseille,
double taps · Lin, 52, arthritis, stand and stylus · Viktor, 45, Rotterdam, 30-odd open · Mei, 50, Singapore, Voice and
Switch Control · Gloria, 69, cataracts, contrast, Smart Invert · Tunde, 24, Lagos, old SE (320), Low Power · Sofia, 36,
flight attendant, crosses zones · Yusuf, 30, night baker, midnight · Aisling, 20, Dublin, dyslexic, tremor.

**Appeal personas**, by tech level (below); how each found the app is in their row (`docs/playtest-appeal.md`):
- **L1:** Bernard, 68, Glasgow retiree · Teresa, 70, Quezon City cook · Lakshmi, 58, Chennai garland seller · Mrs Lau, 73,
  Hong Kong teacher · Yolanda, 54, Lima fruit seller · Vusi, 69, Durban train driver.
- **L2:** Linda, 74, Ohio teacher, quizzes · Dale, 61, Iowa farmer · Nadia, 67, Manchester, Ukrainian · Rim, 24, Tunis, one
  thumb · Leila, 23, Amman vet nurse, keratoconus · Ellie, 14, blind Belfast pupil · Wanjiru, 47, Nairobi matatus, bets ·
  Prakash, 66, Pune, cataracts.
- **L3:** Ramón, 52, Phoenix taquería · Amara, 34, Nairobi tailor · Sophie, 41, Lyon, Calm user · Ruth, 46, Melbourne
  therapist · Earl, 67, Tucson, three years daily · Sanjana, 15, Kathmandu, Voice Control · Somchai, 47, Chiang Mai roaster
  · Imran, 52, Karachi travel agent · Lotte, 19, Utrecht student, ADHD · Omar, 15, Alexandria, dyslexic · Shigeru, 68, Osaka
  actuary · Dawit, 21, Dublin student, low vision · Jaylen, 17, blind Sacramento senior · Ayu, 44, Yogyakarta headteacher ·
  Isabela, 35, Porto Alegre, new baby.
- **L4:** Zara, 17, Leeds, a friend's card · Bia, 23, São Paulo, Co-Star fan · Dev, 28, Bengaluru, fantasy cricket ·
  Victoria, 44, London partner · Haruto, 19, Osaka student · Nusrat, 16, Dhaka, Instagram seller · Youssef, 16, Casablanca,
  football · Mateo, 31, Santiago sales · Thanh, 34, Houston biostatistics student · Nafisa, 16, Dhaka, dyslexic · Rêbaz, 24,
  Erbil engineer · Katrin, 51, Hamburg procurement head · Noa, 29, Tel Aviv PM, Hebrew titles · Kalani, 15, Hilo, old SE.
- **L5:** Ji-woo, 31, Seoul designer · Héctor, 58, Montevideo engineer · Ingrid, 38, Oslo data engineer · Wen, 49, Hong
  Kong risk manager · Min-jun, 16, Seoul, dyslexic, stylus · Callum, 23, Cardiff game programmer, ADHD · Efua, 29, Accra
  designer · Tharani, 31, Colombo student, burnout · Sander, 33, Ghent iOS developer, deuteranopia · Zainab, 24, blind
  accessibility engineer, Urdu titles.

**Diversity axes.** Each run has a value on every axis; a round spreads across them.
- **Age:** 13–17 (4+ lets teenagers in), 18–25, 26–40, 41–60, 61+. **Life stage:** school, student, early career, young
  children, mid-career, caregiver, self-employed, retired.
- **Language:** native, fluent second, careful third, plain-language, dyslexic. **Locale:** US (12-hour, M/D), 24-hour and
  D/M, right-to-left or other scripts in titles.
- **Numeracy:** at ease with %, thinks in "7 in 10", statistics expert.
- **Access:** none, zoom, Bold Text and Increase Contrast, motor (tremor, one hand, stylus), Voice or Switch Control,
  colour vision, screen reader, ADHD, Reduce Motion, dictation, fatigue.
- **Predicts:** work, health, money, sport and betting, family, exams, habits. **Stakes:** curiosity, self-improvement, a
  miss that hurts.
- **Device:** new, Pro Max one-handed, old small slow, on a stand, capped data, offline, shared.
- **Tech literacy:** **L1** calls, texts, camera, others install apps; **L2** a few familiar apps, avoids settings; **L3**
  everyday; **L4** power user, notices polish; **L5** builds or designs software. (Older rounds' "low" is L1–L2,
  "everyday" L3, "expert" L4–L5.)
- **Region:** US, UK and Ireland, Western Europe, East Asia, South Asia, Sub-Saharan Africa, Latin America, Middle East;
  bragging welcome or frowned on; feedback direct or indirect. **Money:** none, prepaid, careful, comfortable, pays for
  premium.
- **Found it by:** App Store search, a friend's card, a short video, family, a professional, an article or podcast.
  **Taste and mindset:** plain, warm, playful, crafted, premium; curious, practical, competitive, sceptical, anxious,
  social, privacy-minded.
- **Where in the app:** first five minutes, first week, daily habit, back after a gap, long-time. **Context:** a short
  break, interrupted, impatient, dark room, on the move, midnight, crossing zones. **Screen:** the §9 sizes; light or dark.
- **Uses now:** habit tracker, goal planner, gamified app, money commitment, forecasting tool, AI coach, fitness app,
  Apple's built-ins, paper, nothing (`research/competitors-2026-11.md`).

**Choosing a round's cast.** Six to eight runs. The focus names who must be there (Elena for data leaving the phone, Kofi
for accessibility, Dana for inputs and layout, Kai for the record). The rest cover:
- a fresh install and a long-time or returning user; a §9 profile as each start where one fits;
- a non-native or dyslexic reader, an access need besides large text, a "7 in 10" thinker;
- someone under 26 and over 60; different parts of life, one whose misses hurt; a device or network stand-in;
- one **edge of the audience** (a teenager, a bettor, a shared phone);
- no two runs sharing both screen size and appearance, one at 320 wide;
- nobody from the last two rounds unless needed; prefer personas never cast before;
- one **wildcard**, each axis drawn at random, fixing only what doesn't hang together, draw and fixes recorded in the
  Method.

A gap no persona covers gets a new row here and in `docs/personas.md`, in the round's commit.

**Choosing an appeal round's cast** (`/playtest appeal`). Six to eight runs:
- four tech levels, two at L1–L2, one at L5; four age bands, one under 20, one over 65;
- three from outside the US, UK and Ireland, in two regions, one where bragging is frowned on;
- three ways of finding it, a friend's card and family among them; one with little money, one who pays for premium;
- a design-literate judge and a lover of playful apps; three of curious, practical, social, competitive, sceptical;
- half in the first week, one long-time, one back after a gap;
- each on the phone they'd own (402 × 874 an iPhone 17, 375 × 812 an older one, 440 × 956 a Pro Max, 320 × 568 an SE), in
  the appearance they'd use; stress stand-ins only where the person needs them;
- the wildcard and "prefer personas never cast" as for any round.

The round's file lists each run's axis values, so gaps show across rounds.

**Usability method.** Tasks are goals in the persona's words, never button names. The tester says what it expects before a
meaningful tap and whether it happened, rates each task 1–7 (Single Ease Question), answers three comprehension questions
at the end, and rates each issue 0 (cosmetic) to 4 (blocks). The main session may add interruptions (reload, back, a
pause) and stand-ins the agent can't set (colour vision, offline).

## §11 Models

none. The engine's fixtures (`src/engine/*.test.ts`, the `CLAUDE.md` worked examples) and the demo data stand in. Numbers
an agent reasons to without them are labelled **estimate**.

## §12 Experience rubric

| Item | Bar (source) |
| --- | --- |
| Day 0 | The Warm-up's result within about 60 s of launch; no account or permission first |
| First real result | The first prediction defaults to Tomorrow; Today says when the first answer comes (D18, D30) |
| Logging | Under 15 s; Save names what it still needs |
| Resolving | A tap on the reminder opens Resolve; Yes and No identical (D79, R8) |
| Honest numbers | Nothing provisional as a headline; every lean has its counts beside it (R2, R4) |
| First impression | Every run can say what the app is for after five seconds on the first screen; no L1–L2 run leaves before the Warm-up's result (appeal rounds, `docs/playtest-appeal.md`) |
| Largest text | Every screen readable and operable at the large-text stand-in, 375 wide (DS §8) |
| Small phone | Every screen works at 320 × 568 in both appearances (UI_ROADMAP §1) |
| Share card | One the persona would post; says what it leaves off; legible at story size (D42, DS §7.5) |
| Padding | No way to raise a score or badge without calibrated answers (§5) |
| Screens | Pass DS §8 and the DS §0 non-negotiables |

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

The app is live. Signals: the D0 aha rate (`warmup_completed / warmup_started`) and the share rate (shares per active
user), the two validation questions, SQL in `docs/HUMAN_VERIFICATION.md`; D1 / D7 / D30 retention and crashes (App Store
Connect); installs per share surface (the `ct=share-card-text` campaign token, `APP_STORE_PROVIDER_TOKEN`, builds after
1.0.0); trial conversion (RevenueCat); range coverage (the share of predictions under 40%). Event catalogue:
`src/analytics/events.ts`. Saved exports go under `docs/live/` for `/live-review`.

## §15 Content types

### practice-facts

- **File:** `src/constants/practiceFacts.ts` (`PRACTICE_FACTS`, reference tables). **Used by:** `src/engine/practice.ts`
  (the daily deck of fair pairs), `src/engine/warmup.ts` (`warmupQuestions`). **Tests:** beside both.
- **Design checks:** a citable fact; never picked to be tricky (D14); pairs close enough not to be a giveaway, far enough
  apart that the source doesn't decide them; a change alters the Warm-up's ten for everyone, so say so.

### card-theme

- **File:** `src/constants/cardThemes.ts` (`CARD_THEMES`, `DEFAULT_THEME`, `WRAPPED_DEFAULT_THEME`). **Built by:**
  `src/components/share/IdentityCard.tsx`, `WrappedCard.tsx`; exported by `src/share/export.ts`. **Test:**
  `src/constants/cardThemes.test.ts` (contrast).
- **Design checks:** the free theme always exports; a Plus theme falls back to it when Plus lapses; over / under /
  on-the-line colours keep their meaning; no person's icon or photo on a card (D40).

### starter-idea

- **File:** `src/components/prediction/StarterIdeas.tsx` (`STARTER_IDEAS`).
- **Design checks:** resolvable by the due date its words imply (the first ones by tomorrow, D18); it fills the category
  (D29); plain words (DS §7.9).

### category-emoji

- **File:** `src/constants/categoryIcons.ts` (`SUGGESTED_CATEGORY_EMOJI`, 24).
- **Design checks:** a starting point, not the whole set (the field takes any emoji); roughly the built-ins first; in the
  app only, never on a card or Wrapped (D40).

## §16 Human-only actions

- **Apple:** App Store Connect (record, listing, screenshots, privacy labels, age rating, review notes, TestFlight, export
  compliance), identifiers and capabilities, agreements, the In-App Purchase `.p8` key (never read, copied or committed;
  Key, Issuer and Team IDs stay out of the repo).
- **EAS:** `eas login`, `eas credentials`, `eas env:create` (values from `.env.local`, which agents never read),
  `eas build` (an agent runs it only after the owner confirms the exact command, `preview` included), `eas submit` (never
  an agent).
- **Expo:** the plan and billing (Starter, $19 a month plus usage), usage budgets (`usage_budget_create`), project roles
  (View Only can read a running session's controller tokens), the Expo MCP sign-in (`/mcp`), deleting finished simulator
  sessions on expo.dev (no CLI or MCP command can).
- **Supabase:** dashboard settings, Auth providers, live migrations, Edge Function deploys and secrets, restoring a paused
  project. **RevenueCat:** dashboard, products, offerings, keys.
- **GitHub:** `git push`, remote pull requests, Pages, repository secrets.
- **The iPhone:** installing builds, running the app, every check in §18, Developer Mode, the notification dialog, sandbox
  purchases, the Sandbox Account's Age Assurance setting (`docs/HUMAN_VERIFICATION.md` D4).
- **Decisions:** prices, EU trader status, the domain, submission dates, anything open in UI_ROADMAP §2, anything that
  spends money or deletes someone's data, counsel on the under-13 rule.

## §17 Store presence

`docs/APP_STORE_LISTING.md` (its sections below) is the draft and wins.
- Name `Fairly Sure: Calibration Log`; subtitle [30] and keywords [100 bytes] in §1 (D80 chose "Learn when to trust your
  gut"; whether it or "Know when to trust your gut" is live is open there); Productivity, then Lifestyle; age rating 4+
  with "Yes" for age assurance.
- Screenshots for the iPhone medium display (1206 × 2622, six, §5); review notes in §4; App Privacy answers in
  `docs/APP_PRIVACY.md`.
- Privacy policy `https://tapjason.github.io/calibrate-app/privacy/`, support `/support/` (GitHub Pages); export compliance
  declared (`ITSAppUsesNonExemptEncryption: false`).

## §18 The iPhone

The owner's phone is an **iPhone 17 on iOS 26**; no Mac, no local simulator. Three tiers, each confirming only what it can
show: (1) **web and tests** (§9): logic, flow, copy, web layout; (2) **Expo Simulators** (iPhone 17, iOS 26.x), driven by
`sim-playtester` through the Expo MCP server on a `preview` build of the commit: native sheets, safe areas and the Dynamic
Island, the switch, symbols and numerals, glass, pickers, both appearances, large text where settable (evidence label
**simulator**); (3) **the iPhone**: everything else, which every report names.

- **Development build:** `eas build --profile development --platform ios`, then `npx expo start --dev-client --tunnel`
  (port 8081); Expo Go can't open SDK 55. A JS change needs a reload (shake → Reload, or `r`; `--clear` if a fix doesn't
  show); a native change (a package, an `app.json` plugin, an entitlement) needs a new build.
- **Simulator build:** `npx eas build --profile preview --platform ios` (unsigned, release-style, its commit's JS; the
  owner confirms it), then `sim-playtester` with the build id: a fresh install only (§9), demo data only (screenshots stay
  on expo.dev, seen by project viewers, until deleted), one capped session (§13), always stopped. It lacks Face ID and the
  passcode, notification delivery and the reminder's actions, Sign in with Apple, StoreKit, the age-range sheet, haptics,
  VoiceOver, cold start and the phone's speed. Open: EAS `preview`'s variables, and demo data in a release-style build
  (`docs/tooling-notes.md`).
- **TestFlight and App Store:** `npx eas build --profile production --platform ios`, then
  `npx eas submit --profile production --platform ios` (both the owner's); no dev server, so any change, JS too, waits for
  the next build.
- **Never verified on web** (the simulator shows only the look of sheets, switch, symbols, numerals, glass and pickers):
  haptics; SF Symbols (web: Ionicons); `ui-rounded` numerals; Liquid Glass; native sheets and their gestures; the iOS
  switch (63 × 28 pt); the pickers; notifications (the permission, the iOS Settings round trip, the launch reconcile that
  resets an older build's reminders and cancels its practice reminders, words on the lock screen and their removal, D87,
  an older build's Happened / Didn't); Sign in with Apple; the age-range sheet (`dev-seed-under13` shows the screens, not
  Apple's answer); the share sheet and PNG export; the rating prompt; purchases and restore; real Dynamic Type; VoiceOver;
  cold start; keyboard avoidance; the app lock (Face ID and the passcode, over sheets, the app-switcher cover); the
  phone's Region and 24-Hour Time.
- **Known iOS-vs-web traps** (web hides them: CSS won't shrink content below its size and has no native sheets or switch):
  - react-native-screens on the New Architecture can lay a `formSheet`'s scroll view over a header beside it (title
    covered, × untappable): make the scroll view the only child with title and × inside (Share, trivia;
    `PracticeScreen.test.tsx`), or `SheetCloseBar` its sticky first child. Log is a page sheet with its header inside
    (`app/_layout.tsx`).
  - Yoga squashes an in-flow child of a 0-height wrapper: lay a measured canvas out of flow (`ScaledCanvas`,
    `position: 'absolute'`).
  - `flex: 1` (a basis of 0) in a column squashes text at large sizes: `flexGrow: 1` or no flex (`WarmupIntro`,
    `AnswerKeyRow`).
  - `flexBasis: 'auto'` doesn't undo `flex: 1` on the iPhone (Yoga keeps the basis at 0; on web the longhand wins): with
    `flexGrow: 0` the You rows' labels were 0 wide (`SettingsRow`). Put `flex` only on a style with no other flex
    property; size by content with longhands, basis unset (`nativeFlex.test.ts` scans for it).
  - A trailing value needs to fill its space: only as wide as its text, `textAlign: 'right'` has nothing to act on, and
    "On" or "System" sat away from the chevron on You; web drew it right. The value grows (`SettingsRow.tsx`). Not yet
    seen fixed on a device.
  - Centred on a multi-line block, a control lines up with nothing: a switch sits on its label's line
    (`SettingsToggleRow`, `ToggleSwitch`), a sheet's × at the top.
  - `hitSlop` enlarges a target on iOS but not in the browser's measure: a 32-pt glyph with `hitSlop` isn't a small
    target.
  - iOS asks before a Log draft is discarded (`useLogDraftGuard`); web has no action sheet.
  - Web shows "07:00 PM"; the phone follows its locale and 24-Hour Time switch, which the JS formatter misses on an
    English phone (`src/constants/locale.ts` reads `expo-localization`).
  - `SafeAreaView` measured no top inset in the `fullScreenModal` paywall: pad with `useSafeAreaInsets`.
  - A paragraph laid out N lines tall can draw N − 1 far down a long page: iOS draws a Text into exactly its frame's
    height, and Yoga's float32 rounding can leave the frame 2⁻¹³ pt short 1,024–2,048 pt down (3x). Text styles on long
    pages spread `lastLineSlack` (0.001 of bottom padding; React Native 0.88 builds it in); a style with its own vertical
    padding adds it to its bottom.
- **Device results:** the owner reports; the main session records them in `HANDOFF.md` and ticks
  `docs/HUMAN_VERIFICATION.md` (Batch C, D); `/device-check` writes the checks.
