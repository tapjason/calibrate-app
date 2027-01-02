# Fairly Sure — Human Verification Checklist

Compacted 2026-12-23; the full text is in git at 7bb80c9.

The owner's checks, in two parts. **This build** (the top lists): replaced by `/device-check` with each build. **Standing**:
Batch C (every build), D (what changed), the runbook and E (each release), A and B (setup).
A box is ticked only when the owner reports it. Retired sections cited elsewhere (C2, the old
D5–D9 steps) are in git history.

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
- [ ] 11. **"See what’s here so far"** (Insights under 20 scored answers): the chart and badges fade in; nothing
  above them jumps.
- [ ] 12. **Press and hold a chart row**, then let go: its range (like "80–100%") dims, and nothing else in the row;
  History opens at that range.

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

## Not run yet on 1.3.0

Left off the short lists at his request (12-15); none is a new failure.

- [ ] The largest text; VoiceOver (the So far line, the "Your week" row, the "What changed" notice).
- [ ] The offline launch, signed in (D8).
- [ ] The digest's tap from a cold start, with the lock on (the words and Unlock first), with Share open on Card;
  previews hidden.
- [ ] Purchases (D2), the interrupted purchase ("If Apple charged you, tap Restore purchases.") and the offline
  restore ("Restore didn’t go through. Try again in a moment.") included. No real purchase has run on these words.
- [ ] Batch C on a fresh install. Last: deleting the app ends the update checks.

## Past results

- **1.3.0 (29):** all seven checks passed, 2026-12-18 ("1-6 pass. 7. Passes too"): the update over 28 kept
  everything, You's labels and values, Insights' folds, the Badges sentence's last word ("category."), the digest's
  counts, tap and "Your week" row, a due-day reminder, the Coach's numbers.
- **1.3.0 (28), 2026-12-13:** failed on You's rows with no label (fixed in 5849c74); never to be submitted. Passed: icon
  to Today three times, What leaves this phone signed in and out, Rate Fairly Sure, Share as text, Save Image. The app
  opened empty because he had deleted and reinstalled it.
- **1.3.0 (27), 2026-12-12:** passed: the "What changed" sheet, the version, the digest on time.
- **1.2.1 (26):** "Approved phone checks", 2026-12-10, no per-check detail; never submitted.
- **1.2.0 (24):** all 29 checks passed, 2026-12-07 ("the fixes all pass"). The paywall offers Annual's free month only to
  an Apple ID Apple calls eligible (D62); to see it again: OWNER_NOTES #35.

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
7. **Check:** this build's list, Batch C, the Batch D rows that apply; the upload email for a privacy-manifest warning.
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
- **Store:** the optional seventh screenshot (`07-you`).
- **1.4.0:** the Coach's next step (D81–D83); Insights as a tab (#5, #21); a due-today prediction (#17).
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
