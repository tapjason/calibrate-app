# You page redesign (1.2.0)

**Status:** approved as a draft by the owner on 2026-11-25 ("The profile summary looks really good, and all
the refined pages look good as well"), queued for 1.2.0. He reviews the built page before any of it is
committed. Covers his notes #8, 9, 13–16, 25–27, 29, 31, 32 and 34 (`OWNER_NOTES.md`). Modelled on
WhatsApp's settings: a profile on top, then one row per category, each opening its own page.

## Profile summary (the top card)
- The rating in large type ("84"). While calibrating: "Calibrating · 12 of 20 scored answers".
- One line: "6-day streak · Silver in health". The streak only while its switch is on; a badge only once
  earned (the 20-answer gate, D27).
- "Guest on this phone" or "Signed in with Apple".
- One **Share** button (the owner, 2026-11-25: Share card and See your week open the same sheet, so one
  button). It opens Share; the week is its second slide. It replaces the "Your card" row.

## Fairly Sure Plus (one row under the summary)
- A free user sees "Try free"; the row opens the paywall.
- A subscriber sees "Active"; the row opens a Plus page: the Coach switch, Manage subscription, Restore
  purchases.

## Settings (icon, name and the current setting on each row; each opens its own page)

| Row | Shows | Its page holds |
|---|---|---|
| Categories | "7" | the current Categories screen |
| Notifications | "On" | the Notifications switch; due-day reminders and their time; the weekly digest and its day and time |
| Appearance | "System" | System / Light / Dark (new: a stored override; share cards keep their fixed palettes, "Share cards keep their own colours."); the streak and daily goal switch |
| Privacy | "Face ID on" | Lock with Face ID and Lock after |
| Help | | How scoring works, Help and support, Privacy policy, Terms of use |
| Advanced | | Usage stats ("A few counts, never your words."; here by the owner's call, 2026-11-25); Export predictions (CSV) |

## Account (the bottom)
- Guest: **Sign in** ("Back up and use on another phone."), then **Erase your data on this phone**.
- Signed in: "Signed in as …", **Sign out**, **Delete account**.
- Footer: the version and build ("Fairly Sure 1.2.0 (n)").

## Gone from You
The "Your card" row and the long explanations (Hide the words, the reminder-words switch and the practice
reminder already went in D79). Explanations move into each row's page, one line at most.

## Rules it keeps
- Delete account and Restore purchases stay easy to reach (Apple 5.1.1(v), 3.1.1).
- Under the under-13 rule (D70): no Plus row, no usage stats in Advanced, and one plain line in place of Sign in; the
  page explaining it keeps where an existing subscription is managed (D72 (c)).
- Sign-out's and Erase's confirmations and counts (D69, D71) unchanged.
- Usage stats keep their consent rules, the Canada default included (D71 (d), D72 (b)).
- The lock's "Lock after" (D75) and the reminder times (D38) move pages, not behaviour.

## Build order
1. The page map and the profile summary, with every existing setting moved into its row's page.
2. Appearance's System / Light / Dark (the only new behaviour).
3. Cut the copy to one line per row.

## Before building
A `/design` pass to turn this into a D number, a check that every setting on today's You has a home, and a
clickable web mock for the owner's review (his call, 2026-11-25), not committed, before any real build.

## Review, 2026-11-30 (the owner's call: "one more refinement and review pass"; `design-analyst` on Fable at high, read-only, not anchored on the mock's own inventory)

The owner on the mock: "I really like the new look." The structure holds and nothing is paywalled that shouldn't be.

**Corrected in the mock before anything is built (applied 2026-11-30):**
1. A row's value must be true in every state: Privacy reads "Lock off" or the phone's own method (never "Off", never a hard-coded "Face ID"); Notifications reads "Not allowed yet" until iOS has been asked (note #40's rule).
2. The Plus row has no "Try free": the app shows only the trial the store reports.
3. The Plus page has a state per entitlement source: the trial line, no "Manage subscription" for lifetime, and that Coach needs a sign-in for a guest subscriber.
4. Usage stats keeps its consent facts: Sign in's shorter, policy-checked line (#47), by sign-in state.
5. The under-13 text stays whole (`localOnlyCopy.ts`).
6. The Coach switch keeps its third-party-AI disclosure wherever it lives, free users included; strings elsewhere that say "in You" must name the new page when built (`paywallCopy.ts`, `CoachPanel.tsx`, `scoringCopy.ts`, `UsageStatsNotice.tsx`, `AppLockGate.tsx`, `localOnlyCopy.ts`).
Also: "Signed in with Apple" once per page; the summary's other states (several top badges, no streak, rated with no badge); Categories' count leaves out hidden ones.

**Categories, iOS-like (the owner, 2026-11-30):** Edit in the title bar, a page per category for its name and icon, swipe left, no Rename button. It must not lose: hide is not delete (nothing deletes a category today, D39), the last shown one can't be hidden, built-ins go back to their own name, the duplicate and length rules, D40's icon choices, hidden ones staying restorable, a non-swipe route for every swipe action.

**For the owner (the review's recommendations):**
- Appearance System / Light / Dark: Apple advises against an app's own setting; keep it since he asked, System first and the default, as D84.
- Fewer pages: Usage stats into Privacy and Export onto the root, dropping Advanced (his call of 11-25 put both under Advanced).
- The streak switch under Appearance won't be guessed; a better home.
- Category swipe: Hide; a real Delete only for an added category with no predictions, as its own decision.
- Coach's switch and disclosure in Insights' Coach panel, where feedback is asked for.

**Before the build brief:** `platform-api-checker` on a native stack inside one tab, `Appearance.setColorScheme`, and opening Manage subscriptions; `policy-auditor` on the short usage line, the Coach disclosure's place and the privacy policy two taps deep.

## Platform check, 2026-12-04 (`platform-api-checker` on Opus at xhigh; expo-router 55.0.18, RN 0.83.10, react-native-purchases 10.9.0)

All three are JS only: **no new development build.** Each is partly verified (some points rest on the installed code, not the docs); nothing has run on a device.

**1. Pushed pages inside the You tab.** The tabs are JS `Tabs`; every sheet is a screen on the root `Stack`.
- `app/(tabs)/you/_layout.tsx` returns a `Stack` with `unstable_settings = { anchor: 'index' }`; pages are `you/index.tsx`, `you/notifications.tsx`, `you/categories/[id].tsx` and so on. The tab's route name stays `you`; `/you` and `/(tabs)/you` still resolve. `headerShown: false` on `Tabs.Screen name="you"`, or there are two headers.
- The tab bar stays on pushed pages, the back swipe is on by default, and tapping You again pops to its root.
- Large titles: `headerLargeTitleEnabled`, and only with a ScrollView or FlatList as the screen's first child with `contentInsetAdjustmentBehavior="automatic"`.
- **Design point:** on iOS 26 a native header gets Liquid Glass and it can't be turned off per screen, while the other three tabs keep JS headers. Either You's pages use the app's own header, or You looks different from the rest.
- **Routes:** `/account`, `/account/delete`, `/categories`, `/scoring`, `/share` and `/paywall` are root-stack screens and still open above the tab bar. Moving one under `you/` changes its URL. Callers to settle in the brief: `app/(tabs)/you.tsx` 24–29; `app/(tabs)/index.tsx:245` and `app/(tabs)/insights.tsx:130` (push `/account`: a push to `/you/account` would switch tabs and Back would stay in You); `app/categories.tsx:17`; `app/account/index.tsx:36`; `app/account/delete.tsx:11`; `src/components/age/localOnlyRoutes.test.tsx:239`. Every href is cast `as never`, so types won't catch a broken one. Inside the app `anchor` doesn't apply: `router.push(href, { withAnchor: true })`.

**2. Appearance (System / Light / Dark).** `Appearance.setColorScheme('light' | 'dark' | 'unspecified')`; `'unspecified'` goes back to the system, never `null`.
- The override lives in memory only: re-apply it in `settingsStore.hydrate()`, which is awaited while the splash is held. The native splash follows the system, so one swap from the splash can remain.
- `useAppearance`, `navigationTheme` and the `DynamicColorIOS` tokens should follow with no change on iOS (read from the code, not documented).
- Web: react-native-web has no `setColorScheme` (guard the call), and `theme.ts` switches colours by media query there, so the override doesn't show in the web build or its playtests.
- Alerts follow the override; the keyboard, status bar, tab bar, date picker and share sheet aren't documented: phone checks.
- Apple's guidelines advise against an app's own appearance setting (the owner asked for it, #15; D84).

**3. Manage subscription.** `Purchases.showManageSubscriptions()` opens Apple's sheet inside the app; it rejects when the SDK isn't configured (no key, a Test Store key, under-13). Fall back to opening `https://apps.apple.com/account/subscriptions`. The call belongs in `BillingDeps` in `src/billing/revenuecat.ts`, exposed through the store. What the sheet shows with no subscription, with Lifetime only, or on TestFlight isn't documented.

**For the phone, once built:** Light, Dark and System, then force-quit and relaunch; Alerts, the date picker, the keyboard and Share under an override; pushed pages, the back swipe, titles, tapping You again; Manage subscription with a sandbox account, with and without a subscription.

## Decided, 2026-12-04 (the owner: "Looks good for now, I will take another look before release")

The main session's recommendations stand as the build's rules, for his look before 1.2.0 is released. Built on `builder/1.2.0`, from `builder/1.1.3`.

1. **Appearance** (D84, reversing D7's "no in-app toggle"): System / Light / Dark, System first and the default. Stored on the phone, re-applied at launch while the splash is held. Share cards keep their own palettes. Its page holds nothing else.
2. **Pages:** Advanced stays (Export predictions, Usage stats), as he decided 2026-11-25.
3. **The streak switch** moves off Appearance to the Notifications page, its own group at the foot.
4. **Categories:** swipe hides (or shows). Delete only for a category the person added with nothing filed under it, after an alert. No reorder.
5. **Headers:** You's pushed pages use the app's own header, like the other tabs, not iOS 26's glass one.
6. **One switch for notifications (#54):** the Notifications switch shows on only when the app's setting is on and iOS allows them. Turned on while iOS has said no, it opens iOS Settings at once; the line and "Open Settings" stay under it until iOS allows.

**The main session's smaller calls:** the footer reads "Fairly Sure 1.2.0" with no build number (reading it needs a native module); the development-only row sits at the foot of Advanced; the summary's account line shows nothing while the sign-in state is loading; a free user sees no Coach switch (it lives on the Plus page); the eight strings elsewhere that say "in You" name the page ("in You, under Privacy"); the signed-in footer about categories living only on this phone goes, since "Sign out anyway?" says it; AI Refine's dormant switch gets no home. The usage line is the one in `inventory.md` row 57, taken from Sign in's policy-checked line: for the policy audit at the release gate.
