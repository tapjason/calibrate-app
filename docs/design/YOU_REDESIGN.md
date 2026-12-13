# You page redesign (1.2.0)

**Status:** built on `builder/1.2.0` (2026-12-05) and in build 1.2.0 (23); seen on the web build only, nothing
yet on a phone. The owner on the mock, 2026-12-04: "Looks good for now, I will take another look before release"
(that look is still his). Covers his notes #8, 9, 10, 13–16, 25–27, 29, 31, 32, 34, #59 and the rest of #54
(`OWNER_NOTES.md`). Modelled on WhatsApp's settings: a profile on top, one row per kind of setting, each opening
its own page, the account last. Code: `app/(tabs)/you/` and `src/components/settings/` (the words in `youCopy.ts`
and `lockCopy.ts`, taken row by row from `.tooling/mocks/you-1.2.0/inventory.md`). The mock's history, the review
of 2026-11-30 and the platform check of 2026-12-04 are in git.

## The page as built

**Profile summary** (`YouSummary`): the rating in large type, or while calibrating Today's bar over "12 of 20
scored answers", never a number; one line, "6-day streak, Silver in health" (the streak only while one runs and
its switch is on; badges only as Today names them, D27, D54); the account line ("Guest on this phone", "Signed in
with Apple" for a relay address, "Signed in as …", nothing while loading), said once on the page; one **Share**
button (the Share sheet; the week is its second slide).

**Fairly Sure Plus** (one row): no value for a free user, opening the paywall, which carries Restore; "Active"
for any source the store reports, opening the Plus page. No "Try free": the app shows only the trial the store
reports. No row under the under-13 rule.

**Settings** (symbol, name and the current setting; each pushes its page):

| Row | Value | Its page |
|---|---|---|
| Categories | none | The list (below) |
| Notifications | Off · Not allowed yet · Off in iOS Settings · On | The one switch (#54); Due-day reminders, Reminder time, "Show the prediction in reminders" (D87); Weekly digest with its day and time |
| Appearance | System · Light · Dark | The three choices only (D84), over "Share cards keep their own colours." |
| Privacy | "Lock off", or the phone's method ("Face ID on", "Passcode on") | The lock, named for what the phone has, and Lock after; then What leaves this phone (1.3.0). The row shows on every phone since 1.3.0, with no value where the phone can't lock |
| Help | none | How scoring works, Help and support, Rate Fairly Sure (1.3.0; opens the App Store's review page; absent under 13), Privacy policy, Terms of use |
| Advanced | none | Usage stats (its line by sign-in state; gone under 13); Export predictions (CSV); in a development build, the test-data button at the foot |

**The Plus page:** the trial or active line; Coach (AI) with its third-party-AI disclosure, and "Sign in to use
Coach" for a guest subscriber; Manage subscription (not for Lifetime; Apple's sheet, or the App Store's
subscriptions page when the SDK isn't configured); Restore purchases. A free user sees no Coach switch.

**Account, at the bottom:** a guest gets Sign in ("Back up and use on another phone."; hidden on a build with no
accounts); signed in, Sign out over what it does. Then, alone in red, "Erase your data on this phone" or Delete
account (hidden while the sign-in state loads). Under 13: one "Kept on this phone" row with the full text, never a
way to sign in; an account signed in before is frozen and keeps Sign out. Footer: "Fairly Sure 1.2.0", with no
build number (reading it needs a native module).

**Categories** (`categories/index`, `categories/[id]`, `categories/new`): an iOS list with Edit in the bar, a page
per category for its name and icon, and a Hidden section; swipe (or Edit's minus) to Hide or Show, and Delete only
for a category the person added with nothing filed under it, after an alert. No reorder. `/categories` redirects
here.

## Decided, 2026-12-04

The main session's recommendations (its answer to the review's "For the owner" list), the build's rules until his
look before release:

1. **Appearance** (D84, reversing D7's "no in-app toggle"): System / Light / Dark, System first and the default.
   Stored on the phone, re-applied at launch while the splash is held. Share cards keep their own palettes. Its
   page holds nothing else.
2. **Pages:** Advanced stays (Export predictions, Usage stats), as he decided 2026-11-25.
3. **The streak switch** sits on the Appearance page, its own group under the choice (moved from the foot of
   Notifications in 1.3.0; the owner, 2026-12-12: "I also don’t think the streak should be a setting under
   notifications").
4. **Categories:** swipe hides (or shows). Delete only for a category the person added with nothing filed under
   it, after an alert. No reorder.
5. **Headers:** You's pushed pages use the app's own header (`YouHeader`), like the other tabs, not iOS 26's
   glass one.
6. **One switch for notifications (#54):** it shows on only when the app's setting is on and iOS allows them.
   Turned on while iOS has said no, it opens iOS Settings at once; the line and "Open Settings" stay under it
   until iOS allows.

**Smaller calls:** nothing in the account line while it loads; no Coach switch for a free user (it lives on the
Plus page); strings elsewhere that said "in You" name the page ("in You, under Privacy"); the signed-in footer
about categories living only on this phone went ("Sign out anyway?" says it); AI Refine's dormant switch has no
home.

## Rules any change to You keeps (with the corrections of the review, 2026-11-30)

- Delete account and Restore purchases stay easy to reach (Guidelines 5.1.1(v), 3.1.1).
- A row's value is true in every state: never a hard-coded "Face ID", and "Not allowed yet" until iOS has been
  asked (#40's rule).
- Under the under-13 rule (D70): no Plus row, no usage stats, one plain row in place of Sign in; the local-only
  text stays whole (`localOnlyCopy.ts`), the Plus page's included (where a subscription is managed, D72 (c)).
- Sign-out's and Erase's confirmations and counts (D69, D71) don't change.
- Usage stats keep their consent facts, the Canada default included (D71 (d), D72 (b)); the line is Sign in's
  policy-checked one (#47), by sign-in state.
- The Coach switch keeps its third-party-AI disclosure wherever it lives (Guideline 5.1.2(i)).
- The lock's "Lock after" (D75) and the reminder times (D38) moved pages, not behaviour.
- Strings elsewhere that name a You page follow it if it moves (`paywallCopy.ts`, `CoachPanel.tsx`,
  `scoringCopy.ts`, `UsageStatsNotice.tsx`, `AppLockGate.tsx`, `localOnlyCopy.ts`).

## Platform check, 2026-12-04: all JS only, no new development build

- You is a `Stack` in `app/(tabs)/you/` with `unstable_settings = { anchor: 'index' }`: the tab's route stays
  `you`, the tab bar stays on pushed pages, the back swipe works, and tapping You again returns to the top. Share,
  the paywall, `/account`, `/account/delete` and How scoring works stay sheets on the root stack; moving one under
  `you/` changes its URL and every caller (hrefs are cast `as never`, so types won't catch a broken one).
- `Appearance.setColorScheme('light' | 'dark' | 'unspecified')`, `'unspecified'` for System, never `null`. It
  lives in memory only, hence the re-apply at launch; the native splash follows the system. react-native-web has
  no `setColorScheme` (the call is guarded), so the override doesn't show on the web build.
- Manage subscription: `Purchases.showManageSubscriptions()` behind the billing deps
  (`src/billing/revenuecat.ts`), falling back to `https://apps.apple.com/account/subscriptions`.
- **For the phone:** Light, Dark and System across a relaunch; Alerts, the date picker, the keyboard and Share
  under an override; pushed pages, the back swipe and "‹ You", tapping You again; Manage subscription with a
  sandbox account, with and without a subscription.
