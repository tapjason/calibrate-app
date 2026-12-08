# Fairly Sure — Human Verification Checklist

The owner's checks, in two parts. **This build**: replaced by `/device-check` with each build. **Standing**:
Batch C (every build), D (what changed), the runbook and E (each release), A and B (setup).
A box is ticked only when the owner reports it. Past results and retired sections cited elsewhere (C2, the old
D5–D9 steps) are in git history; results also in `docs/design/OWNER_NOTES.md`.

## This build: 1.2.0 (25)

Build 24 passed checks 1–29 (2026-12-07; the list is in git). Build 25 changes only the paywall's plan cards
(note #65). Install it over build 24. Reply by number: pass, or fail with a screenshot.

- [ ] **1. Free month, your Apple ID.** You → Fairly Sure Plus: Annual reads "Includes 1 month free for new
  subscribers. This Apple ID has subscribed before." (or only the first sentence, if Apple can't tell); Monthly
  reads "No free trial"; the button doesn't offer a trial. Nothing clipped at the largest text.
- [ ] **2. Free month, a new Apple ID** (if you have a fresh sandbox account; skip otherwise): Annual has the "1
  month free" pill, the "How the free trial works" box and the trial button, as before.
- [ ] **3. A quick pass:** Today, Log, a resolve, Insights and You open as on build 24.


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
