# Fairly Sure — ship readiness

**As of 2026-12-06.** Written before the first release to say what stood between the code and
the store. The app is live (1.1.3 passed review 2026-12-06; 1.2.0 build 23 is on TestFlight),
so only what is still ahead stays here. Each release's state: `HANDOFF.md`; phone checks:
`docs/HUMAN_VERIFICATION.md` (Build day runbook, Batch E); store fields:
`docs/APP_STORE_LISTING.md`; the plan after 1.2.0: `GROWTH_AND_MONETIZATION.md` §0 and §7;
the owner's notes: `docs/design/OWNER_NOTES.md`.

**Old numbers.** Decisions 1–13, the owner's list items 1–36 and the sections "The call",
"Open decisions for the owner", "The owner's list" and "What stands between here and the
store", cited in older docs, are in `git show 7572efd:docs/SHIP_READINESS.md`. Live items keep
their numbers below.

## Open work

**The owner's, outside the code**
- **Counsel** (decision 2; items 6, 14, 24, 26, 34): the points in
  `docs/design/research/under-13-2026-11.md` (a frozen under-13 account's server data first;
  Utah and Louisiana may already apply; Quebec judged by the phone's region), planned before
  the public US release and not yet recorded; and the name's clearance (`APP_STORE_LISTING.md`
  §0).
- **Mail sender** (decisions 6, 12): a domain (`fairlysure.app` once the name is cleared), a
  transactional mail service and its SMTP in Supabase; then the agent builds the
  password reset and turns Create account back on (`EMAIL_SIGN_UP_ENABLED`,
  `docs/ACCOUNT_SPEC.md` §1). Until then a forgotten password goes through the support page.
- **Supabase Pro** (item 5): recommended before the public release, since Free keeps no
  automatic backups. Not recorded as done.
- **OpenAI's Data Processing Addendum** (item 9) and **RevenueCat's sandbox question** (item
  12): `docs/OWNER_MESSAGES.md`. **RevenueCat's Restore behaviour** (item 33): tell the agent
  its setting.
- **App Store Connect** (item 22): trader status "not a trader", and where App Store server
  notifications go. Not recorded as done.
- **Migration history:** 010–012 were applied by SQL, so the remote history lists 001–009;
  repair it before any `supabase db push` (`docs/app-profile.md` §4).

**The agent's, when its turn comes**
- **The in-app notice** the privacy policy's §11 promises before a change that matters: not
  built (`docs/PRIVACY_POLICY.notes.md`, note (b)). 1.2.0 rewords §5 (reminders may show a
  prediction's words, opt-in); whether that needs the notice isn't settled.
- **Pins** (item 18, on the owner's yes): `jose` (`npm:jose@5` in the Edge Functions),
  `decode-uri-component`, `supabase/config.toml`. None exploitable.
- **Known and left** (items 25, 30): Restore doesn't call `refreshTrialReminder`; `app/paywall.tsx` imports
  `@/billing/init`; a note saved mid-sync joins the transaction; Erase doesn't await the
  lock-screen dismissal; after a guest Erase the Warm-up returns only at the next launch; the
  paywall doesn't reload when billing starts while open; You shows no build number.
- **Fixed in 1.2.1 (2026-12-09; not verified on a phone):** "Nothing was charged." now shows only when the store
  certainly took no payment; any other failed purchase says "If Apple charged you, tap Restore purchases."
  (`purchaseFailureFor`, `failed_maybe_charged`). No real purchase has run: the phone shows which codes real
  StoreKit failures carry and that Restore recovers a charged-but-failed purchase.

## Standing rules

- **No EU or UK** (decision 5; items 7, 19). The EU needs trader status (an address and phone
  published), usage counts off until chosen and a look at under-16 consent; the UK a UK
  representative (Art 27) and policy content (Art 13). Revisit at the six-week gates.
- **`UTC_OFFSET_SYNC` stays off** (item 11): on, it adds a location line to App Privacy.
- **Before each review:** the demo account (`APP_STORE_LISTING.md` §4), and
  `REVENUECAT_IGNORE_SANDBOX` unset (reviewers buy in sandbox).
- **AI-companion laws** (items 31, 32, closed 2026-11-20): the Coach is outside them while it
  takes no words; a text box, a follow-up question or a chat reopens it.

## After launch

- **Badge bars and the 20-answer gates** (item 16, D62): leave until the six-week read.
- **Head-to-head, a plain share card, a headline choice:** wait on the share gate (GROWTH §0
  step 6). **Other languages:** Spanish and Portuguese asked most.
- **Guidance while logging** (item 36, the owner's idea): starts with `/design`; the Coach on
  Log would send typed words (D73) and put Plus in the core loop, and an app-written lean line
  breaks D57.
- **Expo SDK 55 → 58** (UI_ROADMAP D5): after the release is stable, by Q1 2027 (Apple wants
  the iOS 27 SDK from April 2027); breaking changes in `expo-router`, `expo-sqlite`,
  `expo-file-system`.
