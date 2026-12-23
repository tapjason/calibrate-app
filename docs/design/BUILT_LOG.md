# Fairly Sure — UI build log

Compacted 2026-12-23; the full text is in git at 7bb80c9.

One line per step built, 0 to 236, by date. Step numbers are cited from code and
documents, so they stay. Decisions: `UI_ROADMAP.md` §2. Phone checks: `docs/HUMAN_VERIFICATION.md`. A new step
is one line: its number, what was built, the commit, what still needs the iPhone.

## Steps (dates in 2026)

**Before 10-04**
- 0 Correctness fixes from the redesign pass.
- 1 Colour and type tokens replace hex literals; cards and badges keep their own palettes.
- 2 SF Symbols (Ionicons fallback) and haptics (DESIGN_SYSTEM 6.1).
- 3 The big confidence control, detent haptic.
- 4 Provisional states: segmented bar, ghost chart.
- 5 Calibration chart redesigned.
- 6 Reanimated motion; Warmup count-up and landing haptic.
- 7 Warmup → verdict → share.
- 8 Lens emblem.
- 9 Share cards.
- 10 Paywall; store config matched in the Test Store.
- 11 Sheets; a typed reflection guarded on swipe-down.
- 12 Everyday surfaces, receipt-first Coach cards.
- 13 Notification copy, placeholders, passive digest.
- 14 D10 built.

**10-04**
- 15 Web run-through, six fixes.
- 16 Chart-label halo.
- 17 Tier-up flip and confetti; replay at /dev/celebrations.
- 18 Resolve several at once.
- 19 Track record on the Log slider.
- 20 Personal correction table.
- 21 Calibration by time horizon.
- 22 "Log it again" after resolving.
- 23 Web: Back keeps a typed reflection.
- 24 Wrapped reads through the store; a test guards the L6, L4, L3 arrow.
- 25 Web: explicit tab names.
- 26 Demo titles without weekdays.

**10-05**
- 27 History filter row fixed on web.
- 28 Identity line on Home.
- 29 How scoring works; a test holds its copy to the engine.
- 30 Paywall close control.
- 31 Reflections in History.
- 32 Next due date while calibrating.
- 33 History filters wait for a first resolution.
- 34 An empty week says what's on the way.
- 35 Stats' calibrating caption dated too.
- 36 Privacy policy and terms in Settings.
- 37 Reminders survive a relaunch.
- 38 Notification permission in context.
- 39 A skip can be answered later.
- 40 Starter ideas for a first prediction.
- 41 Settings' switches named.
- 42 Decorative pieces silent everywhere.
- 43 Rating and badge rows as one sentence.
- 44 Warmup questions as announced headings.
- 45 Share cards read as one summary each.
- 46 Log: Save waits for a title.
- 47 Badge hints name the score too.
- 48 Wrapped: expected vs happened.
- 49 Warmup verdict names a single number.
- 50 Paywall prices say their period.
- 51 A range opens its predictions.
- 52 Narrow screens: tick labels and card dates.
- 53 Identity card on one fixed canvas.
- 54 D13: confidence starts empty.
- 55 D14: the Warmup says its questions are tricky.
- 56 Empty states get a symbol and a primary way forward.
- 57 Every share card on the 360pt canvas.
- 58 Resolve: said against happened.
- 59 Launch splash holds until the first screen.
- 60 D9: reminders in the evening.
- 61 D2: a day counts with three.
- 62 D4: chance bars, give-or-take, counts as dots.
- 63 The streak on the Wrapped cards.

**10-06**
- 64 Streak checkpoints 7, 30, 100, 365, then yearly.
- 65 A run ends on what it came to.
- 66 Account matches the other headerless screens.
- 67 Home's middle group is "Next 7 days".
- 68 The ghost chart's key names only what's drawn.
- 69 An empty History has a way forward.
- 70 A 320pt pass: nothing that reads as one splits.
- 71 Warmup answer key says the answer and the pick.
- 72 Warmup verdict opens at its top.
- 73 Stats' badge rows keep one order.
- 74 Every range keeps its dash (word joiners).
- 75 A new Log form starts at the top.
- 76 A new History filter starts from the newest.
- 77 "1 of 2 has happened".
- 78 Restore purchases as a text button.

**10-07**
- 79 A visible close on every sheet.
- 80 You: settings as a grouped list.
- 81 Erase is not a filled primary.
- 82 D3: four tabs, floating "+" (moved at 114).
- 83 D15: the rating prompt.
- 84 Trial-ending reminder (D16).
- 85 D1: Inter (replaced at 136).
- 86 D7: dark mode follows the phone.
- 87 Rest days.
- 88 Daily practice, kept apart from the score.
- 89 Practice reminder at a chosen time.
- 90 D17: one a day keeps the streak, three is the goal.
- 91 The chrome follows an appearance switch.
- 92 Date picker follows the appearance.
- 93 One due chip chosen at a time.
- 94 A starter idea brings its due date.
- 95 Streak and scoring copy.
- 96 Web: the chosen chip says so.

**10-08**
- 97 D18 (1): the Warmup's ten come from the practice tables.
- 98 Warmup result leads with counts, says "these ten" (D18 point 2).
- 99 D18 (4): a first prediction is due tomorrow.
- 100 D18 (3): a bridge from trivia to your own plans.
- 101 D18 (5): the Day-0 card shares counts as an invitation.

**10-09**
- 102 Warmup right answers balanced by position.
- 103 "n=" label stays on the chart; the Warmup count keeps its last words together.
- 104 Warmup names a lean only beyond luck.
- 105 D20: no warm-up score, one note.
- 106 Half the Warmup from the whole class.
- 107 The first answer ever says what the number means.
- 108 D19: a first "Not now" lasts until morning.
- 109 The Warmup's intro once, on the first question.
- 110 The ±5 buttons on the readout's row.
- 111 Log's Save pinned under the fields.
- 112 Share's buttons under the card.
- 113 "Make a real prediction".
- 114 D21: the "+" in the title bar.
- 115 D22: Ready to resolve before the daily rows.
- 116 Share sheet holds still on web.
- 117 Warmup's Next pinned.
- 118 The Warmup result's actions under the counts.
- 119 No place, mountain or person twice in the Warmup.
- 120 First ±5 sets the resting number (reversed by 141).
- 121 Copy the blind testers misread.
- 122 Chart ticks at narrow widths.

**10-10**
- 123 Integrity bonus dropped (D23).
- 124 Count-weighted rating and a quiet Brier score (D24).
- 125 D25: an open prediction's details; deletes sync (migration 008).
- 126 D26: History lists open predictions.
- 127 D27: only tiers past the count gate on Today and the card.
- 128 D28: each category's own score.
- 129 D29: no default category.
- 130 D30: the first answer leads.
- 131 Notification switches, any practice time, backup card, free CSV (D31).

**10-12**
- 132 Stats rebuilt at launch.
- 133 An open prediction once it's due.
- 134 Headings, chip groups and slider value for assistive tech.
- 135 D32: a prediction's own record on Log.

**11-01**
- 136 D33: the Instrument direction.
- 137 A screen check after D33.
- 138 Ten fixes from the November playtests.
- 139 D34: correcting a recorded answer.
- 140 D35: resistance to padding.
- 141 D36: first-run words.
- 142 D37: naming the pattern.
- 143 D38: reminder times.
- 144 D39: custom categories (migration 009).

**11-02**
- 145 D8: Happened / Didn't on the reminder.

**11-03**
- 146 D40: category icons (migration 010).
- 147 "Fairly Sure" working name; second November playtest's fixes.
- 148 D41: same-day answers aren't scored.
- 149 Pre-Apple polish from the 2026-11-03 playtest.
- 150 Recaps, share card and guest counts (D42, D43).

**11-04**
- 151 Fixes from the third blind round.
- 152 Fixes from the fourth blind round.

**11-05**
- 153 Fixes from the fifth blind round.
- 154 Fixes from the sixth blind round, randomised personas.

**11-06**
- 155 Build prep for the first iOS build (check.sh, eas.json, runbook).
- 156 The score holes (D45).

**11-08 to 11-10**
- 157 A category's score at 20 (D46).
- 158 Marks you can tell apart, and no lean mark under 10 (D47, D58).
- 159 Today on a small phone (D48).
- 160 Fixes from the seventh blind round, UI at its limits.
- 161 Fixes from the eighth blind round.
- 162 Tenth blind round's fixes; the Warm-up keeps its answers (migration 013).
- 163 After a miss, and coming back (D49, D50, D51).
- 164 Something about me before the score (D53).
- 165 Two words, labelled marks, headlines that agree (D54).
- 166 No way back to open; the clock; deletion clears the device.
- 167 The headline names a lean first; eleventh round's fixes.
- 168 Where Log's due date starts, and Save says it (D55).
- 169 Repeating a habit, and the same-day rule said once (D56).
- 170 Plain counts where people looked for them (D57).

**11-12**
- 171 Playtest rounds 12–15, no-decision fixes.
- 172 Round 16's no-decision fixes, two bugs from round 17.
- 173 The owner's picks after round 17 (D59).

**11-13**
- 174 Round 18's no-decision fixes.
- 175 Round 19's no-decision fixes.
- 176 The owner's picks after round 19 (D60).
- 177 Round 20's fixes and the calls after it (D61).
- 178 The calls after round 21 (D62).

**11-14 and 11-15**
- 179 Round 22's ten fixes.
- 180 Native batch: the app lock, the phone's Region for units (D64).
- 181 Release candidate: round 23's fixes and calls (D63).
- 182 TestFlight hardening from the release and policy audits.
- 183 Loose ends from the reviews of steps 180 and 182.
- 184 Answers moved between categories are counted (migration 017, D65).

**11-16**
- 185 The phone's 24-Hour Time switch.
- 186 Guest usage counts and the reworded date's sync, on (D43, D45).
- 187 The launch page, and the paywall under the clock (D66).

**11-17**
- 188 The owner's TestFlight requests, round 1.
- 189 The Coach asks RevenueCat when the server has no Plus row.

**11-18**
- 190 Stronger password rules for Create account.
- 191 Deleting a linked account revokes Sign in with Apple.
- 192 Google sign-in through the system sheet, behind a flag (on; migration 009).
- 193 A clearer streak row (D67).
- 194 The streak checkpoint moment (D67).
- 195 Contrast on the sunken and tinted fills.
- 196 Hierarchy on Insights and Today (D68).

**11-19**
- 197 The security and code review of 2026-11-18/19 (D69).
- 198 The under-13 rule (D70).
- 199 Four smaller calls (D71 a–d).
- 200 The D70/D71 review.
- 201 The D70/D71 review, round three.

**11-20**
- 202 Deleting a "Can't tell" is counted (D72 a).
- 203 Usage stats start off in Canada (D72 b).
- 204 The local-only Plus page says where a subscription is managed (D72 c).
- 205 988 on the US support card (D72 d); removed at 206.
- 206 The Coach's distress check and support card removed (D73).
- 207 Review of 202–206, with the billing fix (item 30).
- 208 Release gate before the first submission: NO-GO until the owner's list was done.
- 209 The gate's code fixes: an offline launch opens as the account; headings.

**11-21**
- 210 Device report on 1.0.0 (8): practice sheet, lock on a tap (D74), paywall line.

**11-23**
- 211 "Lock after" for the app lock (D75).
- 212 The voice and text pass (D76).
- 213 The two-choice control runs 0–100 (D77).

**12-01**
- 214 1.1.3's release gate: GO for TestFlight only.

**12-02**
- 215 Build 21's notes: Coach suggestion without a number (#60), recap cards in dark (#62).

**1.2.0, 12-05**
- 216 You as a profile and page map (#8–#34, #54, #59; D84).
- 217 Insights for a new user; chart axes and dots (#2–#4, #9, #10; D85).
- 218 The category card's read in one sentence (#61; D86).

**1.2.0, 12-06**
- 219 A reminder can show the prediction's words (#64; D87).
- 220 1.2.0's leftovers: largest text sizes (#43), curly apostrophes, cleanups.
- 221 The 1.2.0 release gate and its fixes.

**12-09**
- 222 1.2.1: "Nothing was charged." only when the store certainly took no payment (`purchaseFailureFor`, `NOT_CHARGED_CODES`); the privacy manifest declares Device ID; a `dev-simulator` profile.

**12-10**
- 223 1.2.1's release gate: NO-GO on build 25 (d275fe1), fixed for build 26: a failed restore has its own notice (`restore_failed`), the manifest declares the label's eight types. No real purchase or restore has run on the phone.

**1.3.0, 12-10 to 12-12**
- 224 one name per idea (D90; `naming.test.ts`); the paywall says what Trends shows; Rate Fairly Sure. eacdb9e, 4575760, 211df3a.
- 225 range by range decides a lean (D89, `src/engine/read.ts`); the Coach clears luck (D93, `patternLuck.ts`), `coach` deployed by the owner 12-16. dcac86b, 96592f5, d6a9724, 532faa5, 9c0ebf1.
- 226 "So far" on Today (D91) and the week announced (D92). 845c5ae, 5f7b91a, d95cc73.
- 227 a counted App Store link on every text share; What leaves this phone; the "What changed" privacy notice; the manifest's ninth type, Coarse Location; the `so-far` seed. 211df3a, 04372f8, 9c0ebf1, d126d37.

**1.3.0, 12-12**
- 228 the owner-called review (code, record, policy; 6e19a04). Every number, lean and count held. The Coach's validators gained structural rules (sentence shapes, no ranking, one category per card, no comparison with the overall rating); their deny-lists still leak on paraphrases (accepted; the redesign is first in 1.4.0).
- 229 the App Review recording and the release gate at 68f8f49: GO for TestFlight, NO-GO for the App Store until run on the iPhone.

**1.3.0, 12-13**
- 230 build 28's phone report: You rows had lost their labels (5849c74, `nativeFlex.test.ts`); Insights' folds (D94, 89672e3); `lastLineSlack` for a dropped last line on React Native 0.83 (c40325a, 0647f93). Build 28 is not to be submitted.

**1.3.0, 12-18**
- 231 build 29 (4d8ff4e; app code 0647f93): seven phone checks pass, the gate is GO for the App Store.
- 232 Insights' chart under the rating, by a mock A/B test (D95, c6fa21c; test profiles `two-sided`, `no-lean`, 6952e04); in build 30 (17f6534).

**1.3.0, 12-23**
- 233 Insights' chart is rows (D96; `RangeRows`, `RangeTrack`, `ChartKey`, `rangeLean.ts`; `CoverageRow` removed). 195bf3d.
- 234 folds turn and fade (D97; `FoldChevron`, `FoldBody`); the "Saved, due …" pill fades. 195bf3d.
- 235 the counts list, one drawing per list (D98, `countsForm`). 7bb80c9.
- 236 the legend names the dot colours; no range palette (D99); the prototypes and their switch removed. 7bb80c9. Steps 233–236: web only, nothing native has seen them; they need build 31.

## Still open or to verify

- 183: a "Change answer" within 600 ms of an answer can speak the first answer's badge line under VoiceOver; You
  shows no build number (TestFlight feedback carries it).
- 191: whether the account is an Apple one comes from this phone's session, so a link made on another phone is
  known after the next token refresh. Not verified: that the hosted project keeps `provider` as the first
  provider, and the Apple revocation on a device.
- 198: counsel on the under-13 rule (`research/under-13-2026-11.md`, with the residuals of step 200).
- 201: a customer-info read under way at sign-out can put the old account's Plus in the guest's mirror until the
  next foreground refresh; a paywall opened right after sign-out on a slow network waits for the SDK
  (SHIP_READINESS item 30).
- 202: a same-day Yes or No deleted inside its window isn't counted (it was never scored); in the sheet route the
  count falls again at the next pull, when the other phone's "Can't tell" comes back.
- 221, not blockers: an old copy of a prediction can replace its right reminder until the next launch when edited
  while being scheduled (one check in `schedule()` closes it; it checks open only after iOS accepts); the digest's
  on/off copy has a two-call window at setup; comments on the 5-point rule in the engine, `coachValidate` and the
  server contract; a leaning dot's rounded subtitle can show a gap under 5 (D57, about 130 answers in one range);
  a deleted category's id from another phone shows as "Other".
