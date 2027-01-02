# Fairly Sure — App Store Listing

**As of:** 2026-12-06 · The source for App Store Connect's fields, checked against
`builder/1.2.0` by its release gate. Limits in brackets are Apple's; counts are by script.
Older text and plans: `git show 7572efd:docs/APP_STORE_LISTING.md`.

---

## 0. The name: Fairly Sure

Chosen 2026-11-03; Apple ID `6831917395`. A US knockout screen found nothing for FAIRLY SURE;
for counsel: FAIRLY (Fairly AI Inc., same classes) and a "failure to function" refusal.
**Open:** clearance and filing (classes 9, 42); the `fairlysure.app` domain. **Permanent:**
bundle id `app.fairlysure`, scheme `fairlysure`; `calibrate_plus_*` and the Expo slug stay `calibrate`.

**Store name** [30]: `Fairly Sure: Calibration Log` (28). "Calibration" and
"Log" are indexed from the name, so the keywords below leave them out. Never put
"Calibrate" in the keywords: it is another company's registered mark
(Guideline 2.3.7).

---

## 1. Store fields

**Support URL** (required): https://tapjason.github.io/calibrate-app/support/
(`docs/SUPPORT.md`, live on GitHub Pages).
**Copyright:** 2026 Jason Zou.

**Subtitle** [30]

> Know when to trust your gut

**Open: which subtitle is live.** The owner's chosen line (D80) is **"Learn when to trust your
gut"** (28 of 30; the line above is 27). Whether it was pasted at 1.1.1 isn't recorded:
confirm at 1.2.0's submission.

**Promotional text** [170] (editable without review). **The line to paste** (OWNER_NOTES
#11b; 152 of 170, the line break included):

> Log a prediction, say how sure you are, and find out if you were right to be.
> Gold in health, Bronze with money? Your calibration score shows you where.

Until pasted, line 2 reads "Sharp in health, shaky with money?". The one alternative: his
slogan as line 2.

**What's New in 1.2.0** [4000] (a draft for the owner, 2026-12-06, checked against
`builder/1.2.0` at `fe56c49`: 853 characters, 869 bytes, counted by script, line breaks
included; not entered anywhere)

> • You has a new look: your summary on top, then a page each for Categories, Notifications, Appearance, Privacy, Help and Advanced.
> • Reminders can show your prediction: turn on "Show the prediction in reminders" in You, then Notifications. It's off unless you turn it on, and reminders never show it while the app lock is on.
> • Pick Light, Dark or System in You, then Appearance.
> • Each category has its own page, and you can delete one you added that has nothing filed under it.
> • Subscribers get a Fairly Sure Plus page in You, with Coach, Manage subscription and Restore purchases. Usage stats and Export are under Advanced.
> • Insights is simpler while your score gets started and has one Share button; the chart has axis titles and a line on how to read it.
> • Your category card now says its read in one sentence.
> • Better at the largest text sizes.

**What's New in 1.2.1** [4000] (never submitted: 1.2.1 is folded into 1.3.0; a draft for the owner, 2026-12-10, checked against `builder/1.2.1`: 89 characters,
93 bytes, counted by script; "Small fixes." removed at the release gate, nothing stood behind it; not entered
anywhere)

> • If a purchase doesn’t go through, the message now says what to do if Apple charged you.

**What's New in 1.3.0** [4000] (a draft for the owner, 2026-12-12, from the policy audit, checked against `builder/1.3.0`: 429 characters,
445 bytes, counted by script; no health or wellness claim (D88); not entered anywhere; the fifth line is 1.2.1's, which was never submitted (the owner, 2026-12-12), so its one visible change first ships here)

> • After a week with a scored answer, the weekly digest says how it went, and a “Your week” row on Today opens the recap.
> • Before your rating unlocks, Today shows your counts so far and what comes next.
> • See what stays on your phone and what is sent: You, then Privacy, then What leaves this phone.
> • Rate Fairly Sure from You, then Help.
> • If a purchase doesn’t go through, the message now says what to do if Apple charged you.

**Keywords** [100 bytes, comma-separated, no spaces, no words already in the name]

> forecast,prediction,confidence,journal,decision,goal,self,insight,bias,overconfidence,tracker

93 bytes. "Prediction" draws betting searches too (GROWTH §2.6), hence §2's "No betting".

**Primary category:** Productivity · **Secondary:** Lifestyle

**Age rating:** target **4+**. Read the questions as worded on the day; ask rather than guess
(a wrong rating is a rejection; under Texas SB 2420 a change can need parents' re-approval).
App Privacy: `docs/APP_PRIVACY.md`.

| Question group | Answer | Why |
|---|---|---|
| Content (violence, mature themes, profanity, gambling, …) | None | |
| Medical or wellness topics | None | "Health" is only a label; no advice from the Coach. |
| AI assistant / chatbot | Count the Coach in | Numbers in; each card’s cited number is checked, its wording only by rules that can miss. |
| User-generated content, messaging, chat | No | Cards leave by the share sheet. |
| Unrestricted web access | No | Fixed pages only. |
| Mature or suggestive themes | None | |
| Advertising | No | |
| In-app controls (parental controls, age assurance) | **Yes** for age assurance. No parental controls. | Declared Age Range at each launch; a band that can include under-13s makes it local-only (D70). |
| Social media; social media disabled under 13 | No | |
| Shared location; dating and relationships | No | |
| Gambling; simulated gambling; contests; loot boxes | None | A friend comparison would change contests. |
| Medical or treatment information | None | |

Not recorded as checked: whether an answer or note about the Coach's removed support card
(D73) was ever entered. If so, correct it.

---

## 2. Description [4000]

> Most people are overconfident about some things and underconfident about
> others, and never find out which. Fairly Sure shows you.
>
> **HOW IT WORKS**
> Write a prediction ("I'll finish the report by Friday"), set how confident you
> are, from 0 to 100%, and pick a due date. As you set it, you see how your past
> calls at that confidence turned out. When it comes due, Fairly Sure reminds you.
> Tap yes or no. That's it.
>
> Over time, Fairly Sure compares what you said against what happened. If you're
> 80% sure of things, about 80% of them should come true. Your calibration curve
> shows where you're on target, where you're overconfident, and where you sell
> yourself short.
>
> **YOUR RESULT IN 60 SECONDS**
> Don't want to wait weeks? The warmup quiz gives you a first read on day one:
> ten quick either-or questions, each with how sure you are, and how your
> confidence compared with how many you got right.
>
> **THREE QUESTIONS A DAY**
> On days when nothing comes due, there's daily trivia: three quick
> either-or questions, the same for everyone that day, each with how sure you
> are. Trivia is just for fun and stays apart from your real score.
>
> **GOLD IN HEALTH, BRONZE IN MONEY**
> Calibration isn't one number. Fairly Sure scores you separately for work,
> health, finance, social life, personal goals and any category you add, and
> each earns a badge from Bronze to Platinum. Badges need a real track record, so
> a lucky run is unlikely to earn one.
>
> **HONEST BY DESIGN**
> • Fairly Sure rewards calibration, not correctness. A miss at 60% confidence is
> exactly what 60% means.
> • Your score stays hidden until you have enough resolved predictions for it to
> mean something.
> • A second measure, the Brier score, shows once you have 50 answers whether
> your numbers also tell apart what will happen from what won't.
> • An answer given the day you logged the prediction isn't scored, so the
> score is harder to pad with sure things.
> • No money, no odds, no betting. Just your own track record.
>
> **SHARE YOUR RESULTS**
> Turn your per-category results into a card, or get a weekly and yearly recap
> of your forecasting. Sharing is always free.
>
> **PRIVATE BY DESIGN**
> The whole free app works offline, without an account. Sign in only if you
> want a backup or the Coach. No ads, no tracking. Lock the app with Face ID or
> your passcode if you share your phone.
>
> **FAIRLY SURE PLUS**
> Optional, for going deeper:
> • Coach: short AI feedback grounded in your own numbers. It sees your
> statistics, never your predictions' text.
> • Trends: your predictions month by month and category by category, each scored
> once it has 20 answers; what your 80% really means in each area once a range has
> 10; and how you do by how far ahead you call it.
> • Extra card themes.
> (Exporting your own predictions as CSV is free.)
>
> Plus is available monthly, annually (with a one-month free trial), or as a
> one-time lifetime purchase. The trial converts to a paid annual subscription
> unless you cancel at least 24 hours before it ends. Subscriptions renew
> automatically unless cancelled at least 24 hours before the end of the
> current period, and you can manage them in your App Store account settings.
>
> Privacy policy: https://tapjason.github.io/calibrate-app/privacy/
> Terms of use: https://www.apple.com/legal/internet-services/itunes/dev/stdeula/

The last two lines are required (Guideline 3.1.2).

---

## 3. In-app purchase metadata

| Product id | Display name [30] | Description [45] |
|---|---|---|
| `calibrate_plus_monthly` | Fairly Sure Plus Monthly | Coach, trends and card themes |
| `calibrate_plus_annual` | Fairly Sure Plus Annual | Coach, trends and card themes |
| `calibrate_plus_lifetime_once` | Fairly Sure Plus Lifetime | Every Plus feature, one payment, forever |

Lifetime is a **Non-Consumable**; `_once` because `calibrate_plus_lifetime` was made a
Non-Renewing Subscription by mistake. Group **Fairly Sure Plus**: annual level 1, monthly 2.

---

## 4. App Review notes

Paste-ready for 1.3.0 (the second paragraph and four trims from the policy audit of 2026-12-12; added the same day by the main session and not re-audited: the recording sentence, straight quotes in that paragraph, ">" for the arrows, and three shorter phrasings (notifications, the demo login, the app lock); every quoted string checked against `builder/1.3.0`): Apple’s limit is 4,000 **bytes** (App Store Connect Help, "Platform version information", read 2026-12-12), so the byte count is the one that matters: 3,974
characters, 3,976 bytes as UTF-8, counted by script, the block between the fences, line breaks included. The recording is `screenshots/store/preview/fairly-sure-review-1.3.0-v2.mp4` (v1 without the "What changed" sheet, whose text changed on 2026-12-12; silent; git-ignored), for the Attachment field under App Review Information; if it is not attached, its sentence comes out. The demo login goes in
**Sign-In Information**, never here.

```text
Fairly Sure works fully without an account. To try the core loop on a fresh install: log a prediction with + on Today, then tap it and choose Answer it now. A new prediction is due tomorrow at the earliest, and an answer given the day it was logged is kept but not scored, by design.

New in 1.3.0: after a week with a scored answer, the weekly digest (Sunday 6 PM by default; You > Notifications) says "This week: 5 scored, 3 happened. You expected about 3." (app lock on: "Your week is ready. 3 predictions are open."). Its tap, and a "Your week" row on Today until the next day ends, open Share > This week. From 5 to 9 scored answers Today says "So far: 6 scored, 4 happened. You expected about 5. Early days." New: You > Privacy > What leaves this phone; You > Help > Rate Fairly Sure. After an update, Today shows a one-time "What changed" sheet. A recording of the digest, the row and the So far line is attached (iOS Simulator, test data).

Fairly Sure Plus: before signing in, open You > Fairly Sure Plus and buy any plan with your sandbox account (Annual offers new subscribers a free month; Restore purchases is on the same screen). The demo account already has Plus, so signed in to it that row opens the Plus page instead (Coach switch, Restore purchases).

Coach: sign in with the demo account (You > Sign in; the login is under Sign-In Information). It holds 153 answered predictions. Turn on You > Fairly Sure Plus > Coach (AI), then Insights > Get feedback. Creating an account by email is off for now, so the email form signs in to existing accounts only; Sign in with Apple and Continue with Google also work.

Account deletion: You > Delete account (at the bottom, once signed in). Please test it with an account you create with Sign in with Apple, so the demo account stays available.

Notifications are local only; no push server.

The Coach sends only computed statistics (counts, scores and percentages), never the user's text or account id, to OpenAI through our server, and only after the user turns on Coach (AI), whose line says a third-party AI service writes the feedback (the privacy policy names OpenAI). Sign in with Apple asks for the email only. Continue with Google sits below Sign in with Apple; it opens Google in the system sign-in sheet (no Google SDK is in the app), and our database removes the name and picture Google sends as they arrive.

At each launch, after the first screen appears, the app asks Apple's Declared Age Range API for an age band. Declining changes nothing. If the band includes ages under 13, the app keeps everything on the phone: no sign-in, backup, usage counts or Coach, and Plus isn't offered; You explains it under "Kept on this phone". Until Apple has answered at a launch with no band stored, sign-in ("Sign-in isn’t ready yet. Try again in a moment.") and the Plus plans wait. To see it, set the device's Sandbox Apple Account to Under 13 (Settings > Developer > Sandbox Apple Account > Manage > Age Assurance), then, signed out, You > Erase your data on this phone if a band was already shared, and relaunch.

Usage counts: before any is sent from a phone without an account, the Warm-up's first screen says "Fairly Sure sends a few usage counts, with no account or device id, to see how the app is used. You can turn this off here or in You, under Advanced." with a switch (also You > Advanced > Usage stats). On a phone set to Canada the switch starts off and the line says so. The sign-in screen says what goes with an account, with the same switch.

App lock: You > Privacy > Lock with Face ID (off by default). "Lock after", under it, is 5 minutes by default; set it to Immediately to see the lock at once. The passcode is always offered as the alternative. The app never receives biometric data or the passcode, only whether the check passed and which unlock methods the phone has set up.

There is no gambling, no stakes and no currency. Predictions are private notes about the user's own life.
```

**What the lines rest on.** From 1.2.0 the paths follow You's pages (`YouView.tsx` and
the routes in `app/(tabs)/you/index.tsx`): the Plus row opens the paywall for a free user and
the Plus page for a subscriber, where Coach (AI) carries `COACH_DISCLOSURE` (`PlusPage.tsx`,
`youCopy.ts`); Usage stats is on Advanced (`AdvancedPage.tsx`); the lock and "Lock after"
(5 minutes by default, `DEFAULT_LOCK_GRACE_MINUTES`) are on Privacy (`PrivacyPage.tsx`, all in
`src/components/settings/`); D87's switch is on Notifications, shown once the Notifications switch reads On (the app's
setting on and iOS allowing them, so a fresh review phone has to allow notifications first)
and Due-day reminders is on, and `remindersShowWords` (`src/notifications/scheduler.ts`) keeps
the words out while the lock is on; a category the person added with nothing filed under it
offers Delete category on its page (`CategoryPage.tsx`); the Plus card on Insights waits for the score to unlock
(`app/(tabs)/insights.tsx`). The Google sentence holds: `auth.audit_log_entries` read 0
rows on the live database on 2026-11-20 (read-only), consistent with the audit-log setting
off and the table purged. As written 2026-11-18: "our database removes the name and
picture Google sends as they arrive" is true only once the owner has turned off Supabase's
Authentication → Configuration → Audit Logs → "Write audit logs to the database" and
purged `auth.audit_log_entries`; until then each sign-in keeps the Google name there
(`docs/APP_PRIVACY.md`, the Name row). If those steps aren't done, end the sentence at "(no
Google SDK is in the app)." The age-range lines follow `src/age/ageRange.ts` (one ask per
process, whatever band is stored, since the D70/D71 review of 2026-11-19; nothing stored
on a decline); whether iOS shows its sheet again, after a decline or for a band already
shared, is iOS's decision, so say "asks", not "shows". The under-13 lines hold only for a
build that carries D70 and the D70/D71 review's fixes (2026-11-19) and quote
`LOCAL_ONLY_GUEST_ROW` ("Kept on this phone", `src/components/age/localOnlyCopy.ts`),
`AGE_PENDING_SIGN_IN` (`src/supabase/auth.ts`) and the paywall's no-plans line
(`noPlansText`, `src/components/paywall/paywallCopy.ts`: "Plans didn't load.", over a Try
again button since 1.1.1). The wait matters to a reviewer: on a fresh
install a sign-in tapped while Apple's sheet is still unanswered is refused for the
moment, and works once the sheet is answered or declined. If a request to Apple can stay
unresolved on a review device, sign-in and the plans stay unavailable for that run
(`docs/design/research/under-13-2026-11.md`, "What only the iPhone can show"); check D4 on
the owner's iPhone before submitting. The sandbox path is from
`docs/design/research/under-13-2026-11.md` ("What only the iPhone can show": it needs
Developer Mode, a Sandbox Apple Account and iOS 26.2 or later); confirm it on the owner's
iPhone (`HUMAN_VERIFICATION.md` D4) before pasting, and leave the last sentence out if it
doesn't hold. Erase clears the stored band, so the relaunch asks Apple again. The usage-count lines (2026-11-19) quote
`WARMUP_USAGE_NOTE` (`src/components/warmup/UsageStatsNotice.tsx`) and hold only for a
build that carries round 5 (commit `7b5b0ea`, which saves the "notice shown" stamp; the
privacy policy's working notes, `PRIVACY_POLICY.notes.md`, step 8); the words "to see how the app is used" only for one that
carries round 7 (2026-11-19, the policy re-audit's L1); check the quote against that build. The sign-in and sign-out lines hold from the
same build (`EMAIL_SIGN_UP_ENABLED = false`, D69 (a) and (c)); "with the same switch" only
from the build that carries D71 (d) (`UsageStatsSwitch` on the sign-in screen).

**Before every review:** create the demo user email-confirmed; seed it shortly before
(`node scripts/seed-demo-sql.mjs <user-uuid>`, in the SQL editor); sign in once on a phone;
grant a **Lifetime** promotional entitlement (a timed one could lapse); make one Coach request.

---

## 5. Screenshots

**Spec:** iPhone with Dynamic Island (medium display), **1206 × 2622**, 1–10 portrait images;
no iPad set; iPhone Duo not required until April 2027.

**Retaken 2026-12-06 from 1.2.0 (done):** `screenshots/store/final-1206/` (git-ignored), in
store order; most people see only the first three.

| File | Caption |
|---|---|
| `01-today.png` | Learn when to trust your gut |
| `02-curve.png` | See exactly where you’re overconfident |
| `03-log.png` | Say how sure you are. Find out later. |
| `04-badges.png` | Badges need a real track record |
| `05-card.png` | Gold in health. Bronze in finance. |
| `06-year.png` | Your year in predictions |
| `07-you.png` (optional, his call) | Your record in one place |

**To retake for 1.3.0:** `02-curve.png` shows the old scatter; Insights' chart now sits under the rating (D95) as rows
(D96).

**For the owner:** upload them on the 1.2.0 version page before Add for Review.

**Method:** web captures of the demo data (`/dev/seed`) at 440 × 860 CSS, 3×, light, framed by
`screenshots/store/frame/` (`shots.js` holds the captions; `?shot=<name>&size=1206`). Not
"Badges you can’t luck into": luck clears a bar about 1 time in 10. Mocks (the stageshow skill)
may frame a capture, never replace one (Guideline 2.3.3).

**App preview** (made 2026-12-09, for the 1.2.1 version page; his to upload; `screenshots/store/preview/`,
git-ignored): upload `fairly-sure-preview-v4.mp4` once the main session has checked it, else
`fairly-sure-preview-v3.mp4`.
Real iOS footage from the Expo cloud simulator (Guideline 2.3.4), 886 × 1920, 28.27 s, silent, on a plain canvas.
Slot: "iPhone with Dynamic Island (medium display)". Poster frame: 1.5 s (the full chart under the first caption;
the default, 5 s, lands mid-typing); set it after processing, before submitting. Captions, in order:

1. How sure are you, really?
2. Say how sure you are.
3. Find out later.
4. See exactly where you’re overconfident
5. Gold in health. Bronze in finance.
6. Learn when to trust your gut

End line: v3 "Free to use. Plus is an optional subscription."; v4 "Plus is an optional subscription." (larger).
Apple asks for a disclosure when an app uses a subscription model; it may sit in the footage or the end frame
(app previews page). No prices or terms (Guideline 2.3.7). The end line’s wording is his to approve.
Not confirmed: whether uploading a preview or setting its poster frame works from a Windows browser, or whether a
custom product page takes a preview.
