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
