# Plan for the next version (1.3.0), December 2026

A design plan, asked for by the owner on 2026-12-10, from `feature-levels-2026-12.md`. It orders the eight
Necessary and fourteen Important items, says which belong in 1.3.0, and gives each a direction and the
questions `/design` must settle before `/step` builds it. Nothing here is decided: no D number is assigned, and
every "direction" is a proposal. The evidence caveat of the feature map applies throughout (AI-run playtests,
no real-user data).

## Is the app ready for a campaign?

Not for a push. It is close, and most of what stands in the way is not code.

- **Before any link is posted** (Track 0 below): the privacy label is wrong, the live listing differs from the
  decided copy and from the screenshots and preview, two untested platforms are on sale, there are no ratings
  where every link lands, and the counsel questions are open with the app live in the US.
- **Before campaign results can be read**: only one form of one share carries a counted link, so the share gate
  in `GROWTH_AND_MONETIZATION.md` §7 cannot be read; and the weeks between the first answer and the score are
  where the playtests lost most people, so installs bought now with effort are mostly spent there.
- **What can start anyway**: the X account, its first posts and the daily questions cost no installs and need
  none of the above. The seasonal moment is New Year's resolutions (28 December to 10 January); 1.3.0 is scoped
  below so its core can be live by then, and anything that threatens the date is cut rather than the date.

## Priority order (all 22)

| # | Item (feature-map row) | Where | Why here |
|---|---|---|---|
| 1 | App Privacy label matches the app (N1) | Track 0, owner, today | Apple's rule; no build; before 1.2.1 is reviewed |
| 2 | Live listing matches the decided copy (I14) | Track 0, owner | Subtitle, promotional text and description disagree with the screenshots and preview |
| 3 | Mac and Apple Vision availability (I13) | Track 0, owner | On sale, never run |
| 4 | Coarse Location: yes or no (N2's decision) | Track 0, owner | Label, policy and manifest all wait on it |
| 5 | Washington's health-data law, with the under-13 question (N3) | Track 0, counsel | Before growth work |
| 6 | Ratings: ask the people who tested it (I9) | Track 0, owner | Zero ratings where every link lands |
| 7 | VoiceOver pass, then the accessibility labels (I12) | Track 0, owner's phone | Built, unclaimed; a label may be claimed only after a pass |
| 8 | Time one entry on the phone (I7) | Track 0, owner's phone | "Under 15 seconds" has never been timed |
| 9 | One lean rule on every surface (N6) | 1.3.0, A1 | Two screens can contradict each other |
| 10 | The Coach's drift and weekday cards get a luck gate (N8) | 1.3.0, A2 | Can cite noise at 20 answers |
| 11 | The paywall names what a new subscriber gets (N7) | 1.3.0, A3 | "Month by month" cannot be seen in the free month |
| 12 | The in-app notice the policy promises (N4) | 1.3.0, A4 | A written promise, and due before any policy change |
| 13 | Manifest follows the label (N2) | 1.3.0, A5 | Only if Coarse Location is yes |
| 14 | Something of yours before the score, and on a quiet day (N5, I4) | 1.3.0, B1 | The empty middle: the highest-ranked product gap in every pass |
| 15 | The weekly recap is announced (I1) | 1.3.0, B2 | The named retention hook; the cheapest gap |
| 16 | Starter ideas after the first prediction (I5) | 1.3.0, B3 | A blank title is the hard part |
| 17 | One name per idea (I2) | 1.3.0, C1 | Three names for one number |
| 18 | A counted link on every share that can carry one (I8) | 1.3.0, C2 | The share gate cannot be read without it |
| 19 | A way to leave a rating from inside the app (I9) | 1.3.0, C3 | No link exists in You |
| 20 | What leaves this phone, said in one place (I10) | 1.3.0, C4, and store copy | The trust advantages are scattered and below the fold |
| 21 | "Am I getting better?" (I3) | 1.4.0 | Needs a give-or-take on a difference: engine work |
| 22 | Repeating entries (I6); no-account data loss (I11) | 1.4.0 or later | A record ruling first; a sync mechanism first |

## Track 0: the owner's, no build

1. App Store Connect → App Privacy: bring the answers to `docs/APP_PRIVACY.md` §1 (eight types), and decide
   Coarse Location. The live page shows it as collected for Analytics; the docs call it open.
2. Version page: the subtitle, promotional text and description as `docs/APP_STORE_LISTING.md` has them (or
   tell the main session the live ones are the intended ones, and the docs, screenshots and preview follow).
   Add the trust lines to the promotional text, which needs no review: no account needed, works offline, no
   ads or tracking.
3. Pricing and Availability: untick Mac and Apple Vision unless he wants them tested and supported.
4. Counsel: one message covering the under-13 rule (already drafted points in
   `docs/design/research/under-13-2026-11.md`) and Washington's My Health My Data Act.
5. Ask the 1.0 to 1.2 testers for a rating once 1.2.1 is live.
6. On the phone: a VoiceOver pass of one log and one answer; time one entry from "+" to saved.

## 1.3.0: "the first three weeks"

One idea: a new person should never open the app to nothing of their own, and what the app says should be the
same everywhere it says it. JavaScript only apart from A5; no SDK upgrade, no new native package, no migration
expected (to confirm per step).

### A. Promises kept (Necessary)

**A1. One lean rule on every surface.** Today the chart, recaps and Trends read range by range; Furthest off
and the Coach context read pooled. *Direction:* range by range decides everywhere, because the chart is what
the person can check a sentence against; a pooled read is used only when no range has 10, and says so (the
trivia headline already works this way). *Design questions:* what Furthest off and the Coach say for a category
whose ranges lean both ways; whether the yearly recap may still say "well calibrated" from pooled numbers; the
Coach validator and server contract change in lockstep. *Needs:* the owner's ruling on the level; the record
auditor inside `/design`; a Coach deploy by the owner if the context changes.

**A2. A luck gate on the Coach's drift and weekday cards** (D81 a, proposed). *Direction:* the same `chanceRange`
test the leans use; a card that does not clear it is not shown, and nothing replaces it. *Design questions:*
reproduce `coach-next-2026-11.md`'s simulation first; what a Plus subscriber sees when no card clears.

**A3. The paywall names what a new subscriber gets.** "Trends: month by month" needs 20 answers in a month.
*Direction:* change the words, not the gate: say what Trends shows from the first day (counts by month, and
scores by month once a month holds 20). *Needs:* the policy auditor's ruling on the current line; decided
paywall copy is the owner's.

**A4. The in-app notice before a privacy change** (policy §11). *Direction:* one plain sheet, shown once at
launch when the policy's effective date is newer than the one last acknowledged, with the change in two lines
and a link; no consent wall. *Design questions:* what counts as "a change that matters"; guests and under-13
phones see it too.

**A5. The manifest follows the label**: add Coarse Location only if his answer is yes.

### B. The first three weeks (the empty middle)

**B1. Something of yours, every day, before the score.** Much of this exists and is folded away: counts per
category (D53), the first look at 10 (D62), "See what's here so far" (D85), the track record on Log from 5
(D57). The gap is that nothing brings them to the person. *Direction:* a "So far" row on Today from the first
answer to the unlock: what you have answered and what happened, in counts, with the next thing it will show and
when ("at 10 answers: your first look"). On a day with nothing due it is the reason to look. After the unlock
its place is taken by the rating. *Hard limits:* counts only; never a lean under 10 in a range, never a score
under 20 (R2, R4); nothing that rewards a stated confidence (D23). *Design questions:* whether steps at 5, 10
and 15 are worth naming; how it sits with the existing provisional bar and its one line (D76) without becoming
a second progress bar; whether the week-one share card should carry these counts (the Day-0 card does).
*Needs:* the record auditor inside `/design`.

**B2. The weekly recap is announced.** *Direction:* no new notification. The Sunday digest that already goes
out gains one sentence when the week has at least one answer, and its tap opens the recap; Today shows "Your
week" for that day. The recap's window becomes the seven days ending at the digest, so "ready" means something.
*Design questions:* a week with nothing answered says nothing (never "0 answered"); the words with the app lock
on and with "Show the prediction in reminders" off; the digest switch already governs it.

**B3. Starter ideas after the first prediction.** *Direction:* ideas stay available on an empty title in Log,
by the chosen category, from the same content type `/new-content` maintains; never a prefilled confidence.

### C. One voice, counted and trusted

**C1. One name per idea.** *Direction:* "rating" for the overall number and "chart" for the chart on every
screen, notification, card and share; "score" only for a category's score. The seven copy areas that predate
the D76 voice (the answer key, starter ideas, the Brier line, badge rows, the practice record, the paywall,
account copy) go in the same pass. *Needs:* the owner's word on "rating", and on the card's decided line
"Calibration 87/100".

**C2. A counted link on every share that can carry one.** *Direction:* each text share (Warm-up result, weekly
and yearly recap) ends on the store link with its own `ct=share-…` value; images cannot carry a link and keep
the name. *Design questions:* a text form for the Warm-up card and the recaps where none exists.

**C3. A way to rate the app**: a "Rate Fairly Sure" row in You → Help that opens the store's review page. D15's
prompt is unchanged.

**C4. What leaves this phone, in one place.** *Direction:* one page under You → Privacy, in the app's plain
voice, drawn from the policy's short version: with no account, nothing leaves but anonymous usage counts you can
turn off; signed in, your predictions sync; the Coach gets numbers, never your words. The store description
moves its privacy paragraph up. *Needs:* the policy auditor, since each sentence is a claim.

### Order of work and what gets cut first

1. A3, C1, C3, B3 (copy and content; low risk; Sonnet).
2. A1, A2 (the record and the Coach; `/design` with the record auditor first; Opus).
3. B2, C2 (notifications and sharing; Opus for the scheduler).
4. B1 (the largest design question; `/design` first).
5. A4, C4, A5.
If the date is at risk, cut in this order: C4, A4 (not yet due), B3, then B1's named steps (keep the row).
A1, A2, A3, B2 and C2 are the version.

A review (code, record, policy) is the owner's to call once the steps are in; then `/release-gate`.

## Not in 1.3.0, and why

- **"Am I getting better?"** (1.4.0): needs a give-or-take on the difference between two periods, which is
  engine work, and Trends' removed line waits on the same thing.
- **Repeating entries**: a daily habit at 90% would buy badges by repetition; `/design` with the record auditor
  decides whether and how before anything is planned.
- **No-account data loss and what sync leaves behind**: needs a mechanism (CloudKit, or a restore from the
  export) and, for backups, the Supabase plan.
- **Widgets and Siri**: Expo no longer blocks them (SDK 58 shipped 2026-10-15); they wait on his SDK upgrade
  (D5), are a native release of their own, and their effect is unmeasured.
- **The Coach's larger changes** (#49, #50, #52; D81 b, D82, D83), **Day 0** (#53) and **Insights' place** (#5,
  #21): his calls, and Day 0 waits on install data.
- Everything under Disregard in the feature map.

## What the owner decides before this starts

Answered by the owner on 2026-12-10:

1. Coarse Location: **yes** (RevenueCat's IP country: Linked, Analytics; `docs/APP_PRIVACY.md` §1). The label
   already shows it; A5 adds it to the manifest. It discloses what RevenueCat already stores and adds no
   analytics. The UTC offsets stay unsent (`UTC_OFFSET_SYNC` off), a separate call.
2. Range by range decides a lean: **yes** (D89).
3. "Rating" as the one word: **yes** (D90, 2026-12-10; he finds it a little formal, so it is always "your
   rating" in plain sentences). As recommended: "rating" for the overall
   number on every screen, "score" only for a category's score, and on cards "Calibration rating 87/100"
   (a stranger needs the word "calibration"; the noun stays the app's).
4. 1.3.0 aims at the New Year window: **yes**; the cut order above holds.
5. Positioning stays Productivity and self-knowledge: **yes** (D88).

## Not verified

That any of this moves retention: there is no baseline. 1.3.0 should ship with the day-7 and day-30 queries
written (the usage counts already exist), so the next plan can be made from the app's own numbers.
