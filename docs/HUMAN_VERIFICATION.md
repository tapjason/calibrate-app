# Fairly Sure — Human Verification Checklist

The owner's checks, in two parts. **This build**: replaced by `/device-check` with each build. **Standing**:
Batch C (every build), D (what changed), the runbook and E (each release), A and B (setup).
A box is ticked only when the owner reports it. Past results and retired sections cited elsewhere (C2, the old
D5–D9 steps) are in git history; results also in `docs/design/OWNER_NOTES.md`.

## Next: 1.3.0 (31), Insights' rows, counts and folds

**Build 31 does not exist yet**; nothing here has run on a phone or simulator (D96 to D99). To install over 30
**without deleting the app**.

- [ ] 1. **Update:** TestFlight says 1.3.0 (31); predictions, settings and Plus are there.
- [ ] 2. **Insights' first screen:** the rating, then a row for each range, 0–20% to 80–100%; above them, "What
  happened:" names the dot colours you see and no others.
- [ ] 3. **A tap on a row** opens History at that range.
- [ ] 4. **"How to read this chart":** the arrow turns and the text fades in; a second tap closes it at once.
- [ ] 5. **"Show the counts":** all dots or all bars; a range marked "too sure" or "too cautious" has a coloured
  stretch.
- [ ] 6. **Largest text:** the rows and the top line of each count are readable, nothing cut off or overlapping.
- [ ] 7. **Dark:** the rows, the legend and the counts read clearly.
- [ ] 8. **The Warm-up's result, and trivia's chart** (from 20 trivia answers): dots with no line joining them.
- [ ] 9. **"Saved, due …":** save a prediction from Log opened off Today (Resolve's "Log it again" from a reminder,
  with You open): the pill fades in, then out.
- [ ] 10. **Reduce Motion on**, app restarted: folds and the pill change with no turn or fade.

## Now: 1.3.0 (30)

From 17f6534, built 2026-12-18 (`111642c2-971c-48e9-8e7e-1ec84b9cfa82`); it replaces 29 as the build to submit.
Uploaded 2026-12-18 by his `eas submit` (submission `f4a4d296-b1c9-48f7-bf26-d3a7d5453c04`).
The one change since 29 is Insights' layout (D95), so only that and the update are checked. Installed over 29
**without deleting the app**.

- [ ] 1. **Update:** TestFlight says 1.3.0 (30); predictions, settings and Plus are there.
- [ ] 2. **Insights opens on the number and the whole chart**, nothing cut off at the bottom of the first screen.
- [ ] 3. **"On average you're about N points off."** has a small arrow; a tap opens How scoring works.
- [ ] 4. **"How to read this chart" and "Show the counts"** each have an arrow and open and close on a tap; a tap
  on a range box still opens History.
- [ ] 5. **The bottom of the record:** the scored count and "More about your record" sit just above Share; the
  fold opens; Share still opens.

Not asked (his minimal-list rule): the largest text on the lead line, VoiceOver's reading of it.

## Earlier: 1.3.0 (29), the short list

The owner asked for a minimal list (12-15), no edge cases. Installed over 28 **without deleting the app**.
**All seven passed, 2026-12-18** (his report: "1-6 pass. 7. Passes too"): the phone's part of the gate is met for
build 29. With it came a new note on Insights' layout (OWNER_NOTES #76).

- [x] 1. **Update kept everything** (D13): TestFlight says 1.3.0 (29); predictions, settings and Plus are there.
- [x] 2. **You:** Notifications, Appearance and Privacy each show a label and a value (default text size).
- [x] 3. **Insights:** scrolls normally; a category row and a Trends list open and close on a tap.
- [x] 4. **Last line of text:** You → Help → How scoring works → Badges: the opening sentence ends in "category."
- [x] 5. **Your week:** answer Yes or No to a prediction logged on an earlier day; then You → Notifications, the
  digest to today, a few minutes ahead; close the app. The digest gives the week's counts, its tap opens Share on
  This week, and Today has a "Your week" row. (No scored answer before the digest's moment: no row, by design.)
- [x] 6. **Due-day reminder** (D1): with a prediction due today and the reminder time a few minutes ahead, it
  arrives, and its tap opens the question.

- [x] 7. **Coach** (Plus, signed in; the new `coach` was deployed 12-16): Get feedback gives cards whose numbers
  match Insights, or says there is nothing to add (D7).
Left off this list on purpose, not run on 1.3.0: the largest text, VoiceOver, the offline launch, the digest from
a cold start, with the lock on or over an open Share, purchases, and Batch C's fresh-install run-through.

## Earlier: 1.3.0 (27), (28), and what was open on them

TestFlight, from 9dc7231, installed over the earlier app. His report of 2026-12-12 (checks 1 to 4 of the
session's list; 5 to 13 not reported yet):

- [x] The "What changed" sheet on updating: pass (12-12). His note: "the paragraph should be more organized,
  right now it just looks like a flood of text."
- [x] You says "Fairly Sure 1.3.0": pass (12-12).
- [x] The digest arrives at its set time (12-12). With no scored answer in the week it was the plain digest
  ("3 predictions are open."), and its tap opened the app on Today, as designed. After he answered an open
  prediction early, the next digest's tap opened Share on This week (his screenshot, 19:51: "1 scored", "You
  said 80–100% once. It happened."). The Privacy row read "Passcode on" at 19:42; he did not say whether
  Unlock came first.
- [ ] The "Your week" row on Today and its tap: not reported (his streak row was off).
- [ ] The digest's tap with Share open on Card; from a cold start; with the lock on (the words and Unlock
  first); previews hidden.
- [ ] What leaves this phone, signed in and out; Rate Fairly Sure; Share as text; the largest text; VoiceOver
  on the row.
- **A bug he found** (screenshot, 19:42, dark): on You, the values "On", "System" and "Passcode on" are not
  against the chevron. Fixed in 7121294.
- **On the development build, 7121294's JS (2026-12-12):** the values against the arrows: pass ("Alignment
  against arrows passes"). The "What changed" sheet as a lead line, three points and two short lines: "a
  little more organized than before, so pass for now". "Streak and daily goal" on Appearance: seen; he asked
  whether it belongs there or in a new category of feature settings. None of this is in a TestFlight build
  yet.

**Build 28** (from 8584344, uploaded 2026-12-12) replaces 27 and is the one to check and submit. Still open on
it: the unticked boxes above; the three fixes in the real build (values against the arrows on You; the streak
switch under "Today" on Appearance and gone from Notifications); D13 (data, settings and Plus kept over 27);
D8 (icon to Today three times; signed in and offline, his own Today in about 2 s); D1 (a due-day reminder on
time, its tap opens the question); D11 (Save Image is a crisp picture); D7 once `coach` is deployed; Batch C
last, since deleting the app ends the update checks.

**Build 29** (from 4d8ff4e, built 2026-12-13, `5ae9c614-654c-49fa-95d8-d805c901f54c`) replaces 28, which
must not be submitted. He uploaded it (12-13) and installs it **over 28 without deleting** (D13).
First on it: You's labels beside their values (default and an accessibility text size); Insights' folds (a
row tap doesn't fight scrolling; closed on return, no gap); How scoring works → Badges, the opening sentence
ends in "category." (the last-line fix, never yet seen native); then the open items listed for build 28.

**His report on build 28 (2026-12-13; the session's list, A to G):**

- **Opening it: empty until he signed in** ("opening the app shows a completely empty dialogue, so I have to
  log in for the data to load"). His screenshot (13:55) shows Notifications "Not allowed yet" and "Lock off":
  iOS had forgotten the notification permission and the app its settings, which is what a deleted and
  reinstalled app looks like, not an update. **He confirmed it (12-13): "I deleted and reinstalled build 28, so
  that’s probably why the data was completely fresh."** So this was a fresh install working as designed, and
  **D13 (data kept over an update) is still to be run**, on build 29 over 28.
- **FAIL: You's rows with a value have no label** (Notifications, Appearance, Privacy; Fairly Sure Plus once
  it has a value). The values sit against the chevrons. 7121294's fix; see `app-profile.md` §18.
- Pass: no streak switch on Notifications; icon to Today three times; What leaves this phone signed in and
  out; Rate Fairly Sure; Share as text; Save Image.
- **No "Your week" row** on Today. "The digests look fine but I was unable to test every edge case." Which
  digest he got (the week's counts or the open count) is not known yet (asked); the row follows only a digest
  with the week's counts.
- Assumed, not run: the largest text, VoiceOver, a due-day reminder, the offline launch. Not reported: the
  Coach's numbers against Insights, the fresh-install run-through.
- His notes: badge colours (#74); Insights has far too much text (#75).
- **Cloud simulator, the fixed code (3f426b4), 12-13:** labels on You's rows with a value, light, dark and at
  an accessibility text size; Insights' folds. Layout only; the phone is still to confirm both on build 29.
  One defect seen: the last word of the Badges section's opening sentence in How scoring works is not drawn.

## Earlier: 1.2.1 (26)

**Approved, 2026-12-10** (his report: "Approved phone checks"; no per-check detail). Asked of this build: Batch
C; D2 with an interrupted purchase ("If Apple charged you, tap Restore purchases."), a restore while offline
("Restore didn’t go through. Try again in a moment.") and a restore online; D13 over 1.2.0; D8. The list below
is 1.2.0's and stands for what 1.2.1 did not change.

## This build: 1.2.0 (24)

**Passed, 2026-12-07** (his report; boxes below left as written). Note for later builds: the paywall offers
Annual's free month only to an Apple ID Apple calls eligible (D62); an ID that has subscribed before sees
no trial at all. To see it again: OWNER_NOTES #35.

### If you only have ten minutes

- [ ] **1. You's pages.** Every row opens a page with "‹ You" ("‹ Categories" on a category); swipe back works;
  the tab bar stays; the You tab returns to the top.
- [ ] **2. Categories.** Swipe left: Hide. Edit: a minus per row; Hidden's plus restores; the last shown can't
  hide. Add "Test", open it: "Delete category", "Nothing is filed under it.", an alert, gone.
- [ ] **3. Appearance.** Dark on a light iPhone: all dark at once, and after a force-quit (a light splash is fine),
  alerts, pickers, keyboard and share sheet too. Light, the same. System follows the iPhone.
- [ ] **4. Manage subscription** (Plus, not Lifetime) opens Apple's sheet in the app; Restore answers under it.
- [ ] **5. Allowed later.** Notifications off in iOS Settings. Tap You → Notifications' switch: iOS Settings
  opens. Allow, come back (no restart): switch on, rows shown, a reminder set a few minutes ahead arrives.
- [ ] **6. Words in reminders.** "Show the prediction in reminders" starts off: "Its words will be on your lock
  screen." On: "Each shows your prediction and your number." A reminder: "Did it happen", your words, "· You said
  70%", no Happened / Didn't; a tap opens it.
- [ ] **7. Words and the lock.** Lock with Face ID on: "Not while the app lock is on."; the next reminder has no
  words; a delivered one is gone. Privacy says reminders never show words while the lock is on.
- [ ] **8. Category card.** One sentence under "Calibration …/100" ("I’m overconfident at 80–100%." on the demo),
  no marks. Post, Story, every theme: nothing clipped; Save Image matches.
- [ ] **9. Largest text** (Settings → Accessibility → Display & Text Size → Larger Text, all the way): tabs whole;
  "Calibrating" and "New prediction" unbroken; "70%" on one line; "Gold in health" wraps between words; You and
  Notifications unclipped.

### Notifications

- [ ] **10. Never asked** (fresh install): the switch shows iOS's alert.
- [ ] **11. Off and on.** Due today: off in iOS Settings, back, move the time, on, back: one reminder, at the new
  time.
- [ ] **12. No doubles.** Words on, force-quit and reopen twice before the time: one reminder, with words.
- [ ] **13. Words off, new words.** Off while one shows: it leaves the lock screen and Notification Centre; the next
  reads "Your prediction from <day> · You said 70%". Reworded (words on): new words show.
- [ ] **14. Hidden previews** (Show Previews: Never): iOS's generic text only.

### Insights and Share

- [ ] **15. New user.** Fresh install, not signed in, Warm-up, one prediction: "Calibrating", the bar, "Your chart
  and badges show up here once your score unlocks.", Share; no chart, no Plus card.
- [ ] **16. The fold.** After a scored answer, "See what’s here so far" opens, "Hide what’s here so far" closes. Share opened and
  closed (or swiped down) leaves it open; Today and back closes it.
- [ ] **17. The chart.** "What happened" above the left edge, clear of "100"; "What you said" below; "Each dot is
  one range…" under it; no "n=". Warm-up result too.
- [ ] **18. Share.** One Share button, above the Plus card; This week second; Share as text keeps the squares.

### You

- [ ] **19. Summary.** Rating or "Calibrating", streak, badges and who's signed in match Today. Row values
  follow changes. "Streak and daily goal" (last on Notifications) hides Today's streak row.
- [ ] **20. Pages.** Lock and Lock after; Help rows; Export; Usage stats; the Plus page's Coach (AI) with "a
  third-party AI service" under it.
- [ ] **21. A category.** Rename on Return; grid emoji at once; a typed emoji; Choose a picture crops square; Use
  the default. Log under "Test", come back: only Hide.
- [ ] **22. Account.** Sign in, Sign out (confirmed), Delete account or Erase work. Footer "Fairly Sure 1.2.0".
  Curly apostrophes in "Can’t tell", "Didn’t happen".
- [ ] **23. Under 13** (if there's time): D4 on the new You.

### Build 24's fixes

- [ ] **24. Emoji edges.** On a category's page, tap the right edge of an emoji cell, then the gap between two:
  the edge picks that cell, the gap picks nothing. The grid sits centred in its card.
- [ ] **25. Back controls.** You's top page has no "‹" at the top left. A pushed page's "‹ You" is easy to hit and
  swipe-back still works.
- [ ] **26. Sheets.** Log, Share, trivia and the paywall: the × sits on the title's line; Resolve, details and How
  scoring works: the × at the same height as on Log. Largest text: titles clear of the ×.
- [ ] **27. Small layout.** Categories → Edit: no "New category" row. "Hidden" and "Icon" headings line up with the
  text under the cards. Notifications' time rows even, labels like the switches'. Resolve's "Can’t tell" note
  centred under it. Today's "Today’s goal" on one line.
- [ ] **28. Reminder rewording** (words on): reword a prediction due today and wait for its reminder without
  force-quitting: the new words, once.
- [ ] **29. Trends** (Plus, on a record still calibrating): counts only, "Scores by month show up here once your
  score unlocks and a month holds 20."; no score, no "better calibrated" line. On the demo: rows like "84, give
  or take 7, overconfident at 80–100%".

Optional: VoiceOver on Categories' actions (D14).

## Batch C — App run-through (every build)

Fresh TestFlight install (delete the app first), about 20 minutes.

- [ ] The Warm-up: ten questions, a result with counts and a chart; its card shares and Save Image works.
- [ ] "Make a real prediction": saved in under 15 seconds, due tomorrow.
- [ ] Today shows it; iOS's alert comes only on "Turn on reminders".
- [ ] Answer it now: the heads-up says it won't be scored; History marks it "not scored".
- [ ] Insights shows progress toward 20 scored answers, never a score.
- [ ] History filters by category; every page on You opens.
- [ ] Share: the category card and This week render and export.
- [ ] Sign in with Apple: predictions stay. Sign out and back in: they return from the server.
- [ ] Fairly Sure Plus: three plans at store prices, Annual first, the 24-hour cancel line. Nothing in Log,
  Resolve, Insights or Share hits a paywall.
- [ ] Force-quit and reopen: all kept. Back from the Home Screen: no launch page.
- [ ] Signed out, Erase your data on this phone: Today empties; the next launch opens the Warm-up.

## Batch D — Physical device (only what changed)

Run a row when its "When" applies; a simulator covers layout only.

| | Area | Check on the phone | When |
|---|---|---|---|
| D1 | Notifications | iOS's alert only after the first log; a reminder on time, its tap opens the question (from a force-quit too); the switch off cancels all | Reminders, permissions |
| D2 | Purchases (sandbox) | Annual's free month if eligible; buy: Plus; offline relaunch: still Plus; Restore; offline: "Plans didn't load.", Try again loads them online; a lapsed plan drops to free | Billing, paywall |
| D3 | App lock | Face ID before the switch moves; locks after Lock after; Unlock only on a tap; passcode works; the switcher shows the launch page | Lock, new sheets |
| D4 | Age range | Below | Age range, sign-in, uploads, a new iOS |
| D5 | Accounts | Apple and Google sign-in; sign out and in: all back; Delete account on a throwaway clears its `auth.users` row | Sign-in, sync, deletion |
| D6 | Region, clock | Canada: usage stats start off; United States: feet and miles; 24-Hour Time: "19:00" | Locale, consent |
| D7 | Coach | On Plus: Get feedback's numbers match Insights | Coach, its deploys |
| D8 | Launch | Icon to Today, three times; signed in and offline after an hour: the account's Today in about 2 s | Launch, session; each release |
| D9 | Layout | Sheet titles and × clear of the grabber; safe areas; SF Symbols; light and dark | New screens (simulator OK) |
| D10 | Text size | Largest text: Today, Log, Resolve, paywall usable | Layout there |
| D11 | Share sheet | It opens; Save Image is a crisp PNG | Cards, export |
| D12 | Native | Same haptic for Yes and No; switches, pickers; keyboard clear of the field; real font weights (D33) | Native packages, fonts |
| D13 | Update | Over the last version: data, settings, Plus kept; reminders come once | Every build |
| D14 | VoiceOver | Optional for now: one log and one answer by ear | Labels, screen order |

### D4. Age range and under 13

Needs Developer Mode, a Sandbox Apple Account, iOS 26.2+.
1. **Adult.** Fresh install or Erase; share 13+ if Apple asks: nothing locked. Relaunch: no sheet, nothing waits.
2. **Decline,** relaunch, decline again if asked: not stuck; Sign in works; plans load.
3. **Under 13.** iPhone Settings → Developer → Sandbox Apple Account → Manage → Age Assurance → "Under 13".
   Signed out, Erase, relaunch, share if asked. Pass: You shows "Kept on this phone", no Plus, sign-in or Usage stats;
   `fairlysure://paywall` in Safari shows "Plus isn’t offered on this phone"; logging and Share work.
4. **Signed in** (optional): decline, sign in, then "Under 13", relaunch: Sign out stays, with "Backup is off on
   this phone…"; Delete account works.
5. **Back:** an adult range, Erase, relaunch, share: Plus and Sign in return.

## Build day runbook

Agents run `eas build` only on the owner's yes to the exact command, never `eas submit`.

1. **`/release-gate`** (clean tree): it lists what's left.
2. **Provisioning fails?** `app.fairlysure` needs Sign in with Apple and Declared Age Range (developer.apple.com).
3. **Public values** (EAS never sees `.env.local`; agents never read values). If one is missing:
   ```
   npx eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value <from .env.local>
   npx eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value <from .env.local>
   npx eas env:create --environment production --visibility plaintext --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value <the appl_ key>
   ```
   Development: the same with `--environment development` and the `test_` key. Never a secret key.
4. **Build** (you confirm): `npx eas build --profile production --platform ios`.
5. **Submit** (you): `npx eas submit --profile production --platform ios --id <build id> --non-interactive`.
6. **TestFlight:** install once processed; delete a development build first (same bundle id, same data).
7. **Check:** This build, Batch C, the Batch D rows that apply; the upload email for a privacy-manifest warning.
8. **Ship:** Batch E.

## Batch E — Ship

Each release, in App Store Connect:
- [ ] + Version (the number in `app.json`); choose the build.
- [ ] Screenshots uploaded **before** Add for Review when screens changed (`APP_STORE_LISTING.md` §5).
- [ ] What's New, review notes, promotional text (`APP_STORE_LISTING.md` §1, §4).
- [ ] Re-seed the demo account (`node scripts/seed-demo-sql.mjs <user-uuid>`); keep its Lifetime Plus grant.
- [ ] A new or changed product: attach it (the group, Monthly, Annual, `calibrate_plus_lifetime_once`); after any
  "Remove from Review", attach them again.
- [ ] App Privacy and age rating, if what the app collects or does changed (`APP_PRIVACY.md`).
- [ ] Privacy policy changed: set its Effective date (`docs/PRIVACY_POLICY.md`), push `master` before Add for
  Review. GitHub Pages serves `master` / `/docs`; if `/privacy/` or `/support/` stops loading, GitHub → Settings →
  Pages → Deploy from a branch → `master` → `/docs`.
- [ ] Add for Review; once approved, "Release This Version".
- [ ] The main session tags `submitted-<version>` on the build's commit; you push it.

## Batch A — Backend

Done once: Supabase project `calibrate` (CLI linked), migrations 001–012, Edge Functions `coach`, `delete-account`
and `revenuecat-webhook` (`--no-verify-jwt`); `refine` isn't deployed. Paused despite the keep-alive?
Restore it in the dashboard. 010–012 went in by SQL editor: `supabase migration repair` them before the next
`db push`.
- **A4.** `COACH_ALLOW_UNENTITLED` stays unset (it skips the Plus check); if set to test, unset, redeploy `coach`.
- **A5.** When Create account returns: Email provider, minimum 8, "Lowercase, uppercase letters and digits". It and
  a password reset wait on a custom mail sender.
- **A6.** Google sign-in is set up. Left: after one Google sign-in, query 2 at the end of
  `supabase/migrations/009_strip_provider_profile.sql` shows no `name`, `full_name`, `picture` or `avatar_url`.

Redo: a new migration, `supabase/README.md`; a changed function, `npx supabase functions deploy <name>`; a new
secret, `npx supabase secrets set` and redeploy.

## Batch B — Store and billing setup

Done once:
- **B0.** Paid Applications Agreement; bundle id `app.fairlysure`; `APP_STORE_ID`; the IAP key in RevenueCat.
- **B1.** RevenueCat: entitlement `plus`, current offering `default`, the three products; its `appl_` key is the
  EAS `production` value.
- **B2.** `calibrate_plus_monthly` $4.99, `calibrate_plus_annual` $34.99 with one free month (Annual only),
  `calibrate_plus_lifetime_once` $79.99; `APP_STORE_PROVIDER_TOKEN` set.
- **B3.** The webhook is registered; `REVENUECAT_IGNORE_SANDBOX` stays unset (App Review buys in the sandbox).
- **B4.** `REVENUECAT_READ_KEY` (read-only) lets `coach` and the webhook ask RevenueCat.

Redo: a new product in App Store Connect, `plus`, `default` and `PRODUCT_IDS` (a mismatch hides it), then Batch E;
a price, App Store Connect only. Optional: Sandbox Testing Access (`supabase/README.md` step 11; ask RevenueCat
first).

## Decisions only you can make

Open; the rest are decided (`docs/design/OWNER_NOTES.md`):
- **1.2.0:** the optional seventh screenshot (`07-you`).
- **After 1.2.0:** the Coach's next step (D81–D83); Insights as a tab (#5, #21); a due-today prediction (#17).
- **From data:** the Warm-up's length (#53). **To revisit:** the badge bars' difficulty (D62).
- **Legal:** counsel on the under-13 rule (D70). **Markets:** the EU and UK stay off (`SHIP_READINESS.md`
  decision 5).
- **Later:** the Apple link-out commission, still in court; IAP only until then.

## Validation questions

After launch, in the Supabase SQL editor:

```sql
-- D0 aha completion
select count(*) filter (where name = 'warmup_completed')::float
     / nullif(count(*) filter (where name = 'warmup_started'), 0) as aha_rate
  from public.analytics_events;

-- Share rate: shares per user who did anything at all
select count(*) filter (where name = 'share_completed')::float
     / nullif(count(distinct user_id), 0) as shares_per_active_user
  from public.analytics_events;
```

Add guests' `warmup_*` counts from `public.guest_analytics_events` to the aha rate (a reinstall counts twice).
