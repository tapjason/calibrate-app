# Fairly Sure — UI build log

One line per roadmap step built, 0 to 236. Step numbers (and the "D" decision numbers they cite)
are referenced from code comments, tests and `CLAUDE.md`, so they stay. The full account of any
step (who built it, tests, reviews, what was left) is in git history: `git log -S "| <step number> "
-- docs/design/BUILT_LOG.md`, or the commit that built it. Decisions are in `docs/design/UI_ROADMAP.md`
section 2; the owner's phone checks are in `docs/HUMAN_VERIFICATION.md`. New steps are appended as one line.

## Steps and batches

| Step | What it did |
|---|---|
| 0 Correctness fixes | Correctness fixes from the redesign pass. |
| 1 Tokens | Colour and type tokens replace hex literals; cards and badges keep own palettes. |
| 2 Icons and haptics | SF Symbols (Ionicons fallback) and the haptics of DESIGN_SYSTEM 6.1. |
| 3 Confidence control | The big confidence control with a detent haptic. |
| 4 Provisional states | Provisional states as a segmented bar and ghost chart. |
| 5 Chart redesign | Calibration chart redesigned. |
| 6 Reanimated | Reanimated motion, tier-up flip and confetti (step 17), Warmup count-up and landing haptic. |
| 7 Warmup → verdict → share | Warmup, then verdict, then share card. |
| 8 Lens emblem | Lens emblem for badges. |
| 9 Share cards | Share cards. |
| 10 Paywall | Paywall UI built; store config matched in the Test Store. |
| 11 Sheets | Sheets; a typed reflection is guarded on swipe-down (web Back: step 23). |
| 12 Everyday surfaces | Everyday surfaces, incl. receipt-first Coach cards. |
| 13 Notifications | Notification copy, placeholders, passive digest (timing D9 step 60; actions D8 step 145). |
| 14 Decisions | D10 built; the other decisions wait on UI_ROADMAP 2. |
| 15 Web run-through | Web run-through of Batch C boxes, six fixes. 2026-10-04 |
| 16 Chart-label halo | Halo behind chart labels. 2026-10-04 |
| 17 Tier-up flip and confetti | Tier-up flip and confetti; replay at /dev/celebrations. 2026-10-04 |
| 18 Resolve several at once | One sheet resolves several predictions, per-card haptic, swipe-down guard. 2026-10-04 |
| 19 Track record on the Log slider | Track record shown on the Log slider (free). 2026-10-04 |
| 20 Personal correction table | Personal correction table (Plus). 2026-10-04 |
| 21 Calibration by time horizon | Calibration by time horizon (Plus). 2026-10-04 |
| 22 "Log it again" after resolving | "Log it again" offered after resolving. 2026-10-04 |
| 23 Web: Back keeps a typed reflection | Web: Back keeps a typed reflection; a reload asks first. 2026-10-04 |
| 24 Wrapped through the store | Wrapped reads through the store; a test guards the L6, L4, L3 arrow. 2026-10-04 |
| 25 Web: explicit tab names | Explicit tab names on web. 2026-10-04 |
| 26 Demo titles without weekdays | Demo titles carry no weekdays; a test keeps it so. 2026-10-04 |
| 27 History filter row on web | History filter row fixed on web. 2026-10-05 |
| 28 Identity line on Home | Identity line on Home. 2026-10-05 |
| 29 How scoring works | How scoring works sheet; a test holds its copy to the engine. 2026-10-05 |
| 30 Paywall close control | Paywall close control; the screen insets its top edge. 2026-10-05 |
| 31 Reflections in History | Reflections shown in History. 2026-10-05 |
| 32 Next due date while calibrating | Next due date shown while calibrating. 2026-10-05 |
| 33 History filters wait for a first resolution | History filters wait for a first resolution. 2026-10-05 |
| 34 An empty week says what's on the way | An empty week says what is on the way. 2026-10-05 |
| 35 Stats' calibrating caption dated too | Stats' calibrating caption dated too. 2026-10-05 |
| 36 Privacy policy and terms in Settings | Privacy policy and terms links in Settings. 2026-10-05 |
| 37 Reminders survive a relaunch | Reminders survive a relaunch. 2026-10-05 |
| 38 Notification permission in context | Notification permission asked in context. 2026-10-05 |
| 39 A skip can be answered later | A skipped prediction can be answered later. 2026-10-05 |
| 40 Starter ideas for a first prediction | Starter ideas for a first prediction. 2026-10-05 |
| 41 Settings' switches named | Settings switches named for assistive tech. 2026-10-05 |
| 42 Decorative pieces silent everywhere | Decorative pieces silent for VoiceOver. 2026-10-05 |
| 43 Rating and badge rows as one sentence | Rating and badge rows read as one sentence. 2026-10-05 |
| 44 Warmup questions as announced headings | Warmup questions announced as headings. 2026-10-05 |
| 45 Share cards read as one summary each | Each share card reads as one spoken summary. 2026-10-05 |
| 46 Log: Save waits for a title | Log: Save waits for a title. 2026-10-05 |
| 47 Badge hints name the score too | Badge hints name the score too. 2026-10-05 |
| 48 Wrapped: expected vs happened | Wrapped says expected against happened. 2026-10-05 |
| 49 Warmup verdict names a single number | Warmup verdict names a single number. 2026-10-05 |
| 50 Paywall prices say their period | Paywall prices say their period. 2026-10-05 |
| 51 A range opens its predictions | A chart range opens its predictions in History. 2026-10-05 |
| 52 Narrow screens: tick labels and card dates | Narrow screens: tick labels and card dates. 2026-10-05 |
| 53 Identity card on one fixed canvas | Identity card on one fixed canvas. 2026-10-05 |
| 54 D13: confidence starts empty | Confidence starts empty (D13). 2026-10-05 |
| 55 D14: the Warmup says its questions are tricky | Warmup says its questions are tricky, under an overconfident verdict (D14). 2026-10-05 |
| 56 Empty states get their symbol and a primary way forward | Empty states get a symbol and a primary way forward. 2026-10-05 |
| 57 Every share card on the 360pt canvas | Every share card on the 360pt canvas. 2026-10-05 |
| 58 Resolve: said against happened | Resolve says the range's rate against what was said. 2026-10-05 |
| 59 Launch: the splash holds until the first screen | Launch splash holds until the first screen. 2026-10-05 |
| 60 D9: reminders in the evening | Reminders at 19:00 local (D9). 2026-10-05 |
| 61 D2: a day counts with three | A day counts with three (D2). 2026-10-05 |
| 62 D4: chance bars, give-or-take, counts as dots | Chance bars, give-or-take, counts as dots (D4). 2026-10-05 |
| 63 The streak on the Wrapped cards | Streak shown on the Wrapped cards. 2026-10-05 |
| 64 Streak checkpoints at 7, 30, 100, 365, then yearly | Streak checkpoints at 7, 30, 100, 365, then yearly; celebration built at step 194. 2026-10-06 |
| 65 A run ends on what it came to | A run ends on what it came to. 2026-10-06 |
| 66 Account matches the other headerless screens | Account matches the other headerless screens; one CloseButton. 2026-10-06 |
| 67 Home's middle group is "Next 7 days" | Home's middle group is "Next 7 days". 2026-10-06 |
| 68 The ghost chart's key names only what's drawn | The ghost chart's key names only what is drawn. 2026-10-06 |
| 69 An empty History has a way forward | An empty History has a way forward. 2026-10-06 |
| 70 A 320pt pass: nothing that reads as one splits | A 320pt pass: nothing that reads as one splits. 2026-10-06 |
| 71 The Warmup's answer key says the answer and the pick | Warmup answer key says the answer and the pick. 2026-10-06 |
| 72 The Warmup verdict opens at its top | Warmup verdict opens at its top. 2026-10-06 |
| 73 Stats' badge rows keep one order | Stats' badge rows keep one order. 2026-10-06 |
| 74 Every range on screen keeps its dash | Every range on screen keeps its dash (word joiners). 2026-10-06 |
| 75 A new Log form starts at the top | A new Log form starts at the top. 2026-10-06 |
| 76 A new History filter starts from the newest | A new History filter starts from the newest. 2026-10-06 |
| 77 "1 of 2 has happened" | "1 of 2 has happened" wording. 2026-10-06 |
| 78 Restore purchases as a text button | Restore purchases as a text button. 2026-10-06 |
| 79 A visible close on every sheet | A visible close on every sheet. 2026-10-07 |
| 80 You: settings as a grouped list | You as a grouped list (DESIGN_SYSTEM 7.21). 2026-10-07 |
| 81 Erase is not a filled primary | Erase is outlined, not a filled primary. 2026-10-07 |
| 82 D3: four tabs and the floating "+" | Four tabs and a floating "+" (D3); the "+" moved at step 114. 2026-10-07 |
| 83 D15: the rating prompt | Rating prompt via expo-store-review (D15). 2026-10-07 |
| 84 D16: the trial-ending reminder | Trial-ending reminder (D16). 2026-10-07 |
| 85 D1: Inter everywhere | Inter everywhere (D1); replaced by Instrument Sans at step 136. 2026-10-07 |
| 86 D7: dark mode follows the phone | Dark mode follows the phone (D7). 2026-10-07 |
| 87 Rest days | Rest days. 2026-10-07 |
| 88 Daily practice | Daily practice: three questions a day, kept apart from the score. 2026-10-07 |
| 89 Practice reminder at a chosen moment | Practice reminder at a chosen time. 2026-10-07 |
| 90 D17: one a day keeps the streak, three is the goal | One a day keeps the streak, three is the goal (D17). 2026-10-07 |
| 91 The chrome follows an appearance switch | Header and tab bar follow an appearance switch. 2026-10-07 |
| 92 The date picker follows the appearance | Date picker follows the appearance. 2026-10-07 |
| 93 One due chip chosen at a time | One due chip chosen at a time. 2026-10-07 |
| 94 A starter idea brings its due date | A starter idea brings its due date. 2026-10-07 |
| 95 Streak and scoring copy | Streak and scoring copy. 2026-10-07 |
| 96 Web: the chosen chip says so | Web: the chosen chip says so (aria state). 2026-10-07 |
| 97 D18 (1): the Warmup's ten come from the practice tables | Warmup's ten come from the practice tables (D18 point 1). 2026-10-08 |
| 98 D18 (2): the Warmup result leads with counts and says "these ten" | Warmup result leads with counts, says "these ten" (D18 point 2). 2026-10-08 |
| 99 D18 (4): a first prediction is due tomorrow | A first prediction is due tomorrow (D18 point 4). 2026-10-08 |
| 100 D18 (3): a bridge from trivia to your own plans | A bridge from the warm-up to the person's own plans (D18 point 3). 2026-10-08 |
| 101 D18 (5): the Day-0 card shares counts as an invitation | Day-0 card shares counts as an invitation (D18 point 5). 2026-10-08 |
| 102 The Warmup's right answers are balanced by position | Warmup right answers balanced by position. 2026-10-09 |
| 103 A 100%-stated dot's "n=" label stays on the chart; the Warmup count keeps its last words together | "n=" label stays on the chart; Warmup count keeps its last words together. 2026-10-09 |
| 104 The Warmup names a lean only beyond luck | Warmup names a lean only beyond luck. 2026-10-09 |
| 105 D20: no warm-up score, one note | No warm-up score, one note (D20). 2026-10-09 |
| 106 Half the Warmup from the whole class | Half the Warmup drawn from the whole class. 2026-10-09 |
| 107 The first answer ever says what the number means | The first answer ever says what the number means. 2026-10-09 |
| 108 D19: a first "Not now" lasts until morning | A first "Not now" lasts until morning (D19). 2026-10-09 |
| 109 The Warmup's intro once, on the first question | Warmup intro shown once, on the first question. 2026-10-09 |
| 110 The ±5 buttons on the readout's row | The +/-5 buttons sit on the readout's row. 2026-10-09 |
| 111 Log's Save pinned under the fields | Log's Save pinned under the fields. 2026-10-09 |
| 112 Share's buttons under the card | Share's buttons under the card. 2026-10-09 |
| 113 "Make a real prediction" | "Make a real prediction" button. 2026-10-09 |
| 114 D21: the "+" in the title bar | The "+" moves to the title bar (D21). 2026-10-09 |
| 115 D22: Ready to resolve before the daily rows | Ready to resolve before the daily rows (D22). 2026-10-09 |
| 116 The Share sheet holds still on web | Share sheet holds still on web. 2026-10-09 |
| 117 The Warmup's Next pinned | Warmup's Next pinned. 2026-10-09 |
| 118 The Warmup result's actions under the counts | Warmup result's actions placed under the counts. 2026-10-09 |
| 119 No place, mountain or person twice in the Warmup | No place, mountain or person twice in the Warmup. 2026-10-09 |
| 120 The first ±5 sets the resting number | First +/-5 sets the resting number (reversed by step 141). 2026-10-09 |
| 121 Copy the blind testers misread | Copy the blind testers misread. 2026-10-09 |
| 122 Chart ticks at narrow widths | Chart ticks at narrow widths. 2026-10-09 |
| 123 D23: the integrity bonus dropped | Integrity bonus dropped (D23). 2026-10-10 |
| 124 D24: a count-weighted rating and a quiet Brier score | Count-weighted rating and a quiet Brier score (D24). 2026-10-10 |
| 125 D25: an open prediction's details | An open prediction's details: Edit, Answer it now, Delete; deletes sync (D25, migration 008). 2026-10-10 |
| 126 D26: History lists open predictions | History lists open predictions (D26). 2026-10-10 |
| 127 D27: only tiers past the count gate on Today and the card | Only tiers past the count gate named on Today and the card (D27). 2026-10-10 |
| 128 D28: each category's own score | Each category's own score (D28). 2026-10-10 |
| 129 D29: no default category | No default category (D29). 2026-10-10 |
| 130 D30: the first answer leads | The first answer leads (D30). 2026-10-10 |
| 131 D31: notification switches, any practice time, a backup card, free CSV | Notification switches, any practice time, backup card, free CSV (D31). 2026-10-10 |
| 132 Stats rebuilt at launch | Stats rebuilt at launch. 2026-10-12 |
| 133 An open prediction once it's due | An open prediction once it is due. 2026-10-12 |
| 134 Headings, chip groups and the slider's value for assistive tech | Headings, chip groups and slider value for assistive tech. 2026-10-12 |
| 135 D32: a prediction's own record on Log | A prediction's own record shown on Log (D32). 2026-10-12 |
| 136 D33: the Instrument direction | Instrument Sans type, hueless brand (D33). 2026-11-01 |
| 137 A screen check after D33 | Screen check at 320pt after D33. 2026-11-01 |
| 138 Ten fixes from the November playtests | Ten fixes from the six blind runs of 2026-11-01. 2026-11-01 |
| 139 D34: correcting a recorded answer | Correcting a recorded answer, 24-hour window (D34). 2026-11-01 |
| 140 D35: resistance to padding | Badges need the score's low end over the bar (D35). 2026-11-01 |
| 141 D36: first-run words | First-run words: "Getting started"; reverses step 120 (D36). 2026-11-01 |
| 142 D37: naming the pattern | Naming the pattern: furthest off, both chart sides, since last week (D37). 2026-11-01 |
| 143 D38: reminder times | Reminder times chosen in You (D38). 2026-11-01 |
| 144 D39: custom categories | Custom categories, migration 009 (D39). 2026-11-01 |
| 145 D8: Happened / Didn't on the reminder | Happened / Didn't buttons on the reminder (D8). 2026-11-02 |
| 146 D40: category icons | Category icons, migration 010 (D40). 2026-11-03 |
| 147 Fairly Sure and the second November playtest | "Fairly Sure" working name; second November playtest fixes. 2026-11-03 |
| 148 D41: same-day answers aren't scored | Same-day answers are not scored (D41). 2026-11-03 |
| 149 Pre-Apple polish from the 2026-11-03 playtest | Pre-Apple polish from the 2026-11-03 playtest (large text, focus ring). 2026-11-03 |
| 150 The owner's calls on recaps, the share card and guest counts | Recaps, share card and guest counts (D42, D43). 2026-11-03 |
| 151 Fixes from the third blind playtest round | Fixes from the third blind round. 2026-11-04 |
| 152 Fixes from the fourth blind playtest round | Fixes from the fourth blind round. 2026-11-04 |
| 153 Fixes from the fifth blind playtest round | Fixes from the fifth blind round. 2026-11-05 |
| 154 Fixes from the sixth blind playtest round, randomised personas | Fixes from the sixth blind round, randomised personas. 2026-11-05 |
| 155 Build prep for the first iOS build | Build prep for the first iOS build (check.sh, eas.json, runbook). 2026-11-06 |
| 156 The score holes | The score holes closed (D45). 2026-11-06 |
| 157 A category's score at 20 | A category's score at 20; MIN_N_CATEGORY 15 to 20 (D46). 2026-11-10 |
| 158 Marks you can tell apart, and no lean mark under 10 | Marks you can tell apart; no lean mark under 10 (D47, D58). 2026-11-10 |
| 159 Today on a small phone | Today on a small phone (D48). 2026-11-10 |
| 160 Fixes from the seventh blind playtest round, the UI at its limits | Fixes from the seventh blind round, UI at its limits. 2026-11-08 |
| 161 Fixes from the eighth blind playtest round, the UI at its limits | Fixes from the eighth blind round. 2026-11-09 |
| 162 Fixes from the tenth blind playtest round, a wider cast | Fixes from the tenth blind round; Warm-up keeps its answers (migration 013). 2026-11-09 |
| 163 After a miss, and coming back | After a miss, and coming back (D49, D50, D51). 2026-11-09 |
| 164 Something about me before the score | Something about me before the score (D53). 2026-11-09 |
| 165 Two words, labelled marks, headlines that agree | Two words, labelled marks, headlines that agree (D54). 2026-11-09 |
| 166 No way back to open, the clock, and deletion clears the device | No way back to open; the clock; deletion clears the device (owner decisions 11-13). 2026-11-09 |
| 167 The headline names a lean first, and the eleventh round's no-decision fixes | Headline names a lean first; eleventh round fixes. 2026-11-10 |
| 168 Where Log's due date starts, and Save says it | Log's due date starts Tomorrow; Save names the date (D55). 2026-11-10 |
| 169 Repeating a habit, and the same-day rule said once | Repeating a habit; the same-day rule said once (D56). 2026-11-10 |
| 170 Plain counts where people looked for them | Plain counts where people looked for them (D57). 2026-11-10 |
| 171 The playtest rounds 12–15 no-decision fixes | No-decision fixes from playtest rounds 12 to 15. 2026-11-12 |
| 172 The playtest round 16 no-decision fixes, and two bugs from round 17 | No-decision fixes from round 16 and two bugs from round 17. 2026-11-12 |
| 173 The owner's picks after round 17 | The owner's picks after round 17 (D59). 2026-11-12 |
| 174 Round 18's no-decision fixes | Round 18's no-decision fixes. 2026-11-13 |
| 175 Round 19's no-decision fixes | Round 19's no-decision fixes. 2026-11-13 |
| 176 The owner's picks after round 19 | The owner's picks after round 19 (D60). 2026-11-13 |
| 177 Round 20's fixes and the calls after it | Round 20's fixes and the calls after it (D61). 2026-11-13 |
| 178 The calls after round 21 | The calls after round 21 (D62). 2026-11-13 |
| 179 Round 22's ten fixes | Round 22's ten fixes. 2026-11-14 |
| 180 The native batch: the app lock and the phone's Region for units | Native batch: the app lock and the phone's Region for units (D64). 2026-11-15 |
| 181 The release candidate: round 23's fixes and calls (research/playtest-2026-11-14.md; D63). Step 180, the native batch, waits on the owner's yes to install its two packages | Release candidate: round 23's fixes and calls (D63). 2026-11-14 |
| 182 TestFlight hardening: what the release and policy audits left for the repo (docs/SHIP_READINESS.md, docs/TESTFLIGHT_PLAN.md). Nothing here waits on the Face ID lock | TestFlight hardening from the release and policy audits. 2026-11-15 |
| 183 Loose ends from the reviews of steps 180 and 182 | Loose ends from the reviews of steps 180 and 182. 2026-11-15 |
| 184 Answers moved between categories are counted | Answers moved between categories are counted, migration 017 (D65). 2026-11-15 |
| 185 The phone's 24-Hour Time switch | The phone's 24-Hour Time switch followed. 2026-11-16 |
| 186 Guest usage counts and the reworded date's sync, on | Guest usage counts and the reworded date's sync switched on (D43, D45). 2026-11-16 |
| 187 The launch page, and the paywall under the clock | The launch page; the paywall under the clock (D66). 2026-11-16 |
| 188 The owner's TestFlight requests, round 1 | The owner's TestFlight requests, round 1. 2026-11-17 |
| 189 The Coach asks RevenueCat when the server has no Plus row | The Coach asks RevenueCat when the server has no Plus row. 2026-11-17 |
| 190 Stronger password rules for Create account | Stronger password rules for Create account. 2026-11-18 |
| 191 Deleting a linked account revokes Sign in with Apple | Deleting a linked account revokes Sign in with Apple. 2026-11-18 |
| 192 Google sign-in through the system sheet, behind a flag | Google sign-in through the system sheet, behind a flag (on; migration 009). 2026-11-18 |
| 193 A clearer streak row, still ink | A clearer streak row (D67). 2026-11-18 |
| 194 The streak checkpoint moment | The streak checkpoint moment (D67). 2026-11-18 |
| 195 Contrast on the sunken and tinted fills | Contrast on the sunken and tinted fills. 2026-11-18 |
| 196 Hierarchy on Insights and Today | Hierarchy on Insights and Today (D68). 2026-11-18 |
| 197 The security and code review of 2026-11-18/19 | The security and code review of 2026-11-18/19 (D69). 2026-11-19 |
| 198 The under-13 rule | The under-13 rule, local-only (D70). 2026-11-19 |
| 199 Four smaller calls | Four smaller calls (D71 a-d). 2026-11-19 |
| 200 The D70/D71 review | The D70/D71 review, fixes. 2026-11-19 |
| 201 The D70/D71 review, round three | The D70/D71 review, round three. 2026-11-19 |
| 202 Deleting a "Can't tell" is counted | Deleting a "Can't tell" is counted (D72 a). 2026-11-20 |
| 203 Usage stats start off on a phone set to Canada | Usage stats start off on a phone set to Canada (D72 b). 2026-11-20 |
| 204 The local-only Plus page says where a subscription is managed | Local-only Plus page says where a subscription is managed (D72 c). 2026-11-20 |
| 205 A US phone's support card names 988 on every topic | US support card names 988 on every topic (D72 d); removed at step 206. 2026-11-20 |
| 206 The Coach's distress check and support card removed | The Coach's distress check and support card removed (D73). 2026-11-20 |
| 207 The review of steps 202 to 206 (the owner called it 2026-11-20), with the billing fix of the owner's list item 30 inside it | The review of steps 202 to 206, with the billing fix of the owner's list item 30. 2026-11-20 |
| 208 The release gate before the first submission | The release gate before the first submission: NO-GO until the owner's list is done. 2026-11-20 |
| 209 The release gate's two code fixes | The release gate's two code fixes: offline launch opens as the account; headings. 2026-11-20 |
| 210 The owner's device report on build 1.0.0 (8): the practice sheet, the lock on a tap, the paywall's line | The owner's device report on build 1.0.0 (8): practice sheet, lock on a tap, paywall line. 2026-11-21 |
| 211 "Lock after" for the app lock | "Lock after" for the app lock (D75). 2026-11-23 |
| 212 The voice and text pass | The voice and text pass (D76). 2026-11-23 |
| 213 The two-choice control runs 0–100 | The two-choice control runs 0 to 100 (D77). 2026-11-23 |
| 214 The release gate for 1.1.3 | The release gate for 1.1.3: NO-GO for the App Store, GO for TestFlight to the owner. 2026-12-01 |
| 215 His notes on build 21: the Coach's suggestion without a number (#60), the recap cards in dark mode | Coach suggestion without a number (#60); recap cards in dark mode (#62). 2026-12-02 |
| 216 The You page as a profile and a page map | You as a profile and page map (1.2.0; notes #8-#34, #54, #59; D84). 2026-12-05 |
| 217 Insights for a new user; chart axes and dots | Insights for a new user; chart axes and dots (1.2.0; notes #2-#4, #9, #10; D85). 2026-12-05 |
| 218 The category card's read in one sentence | The category card's read in one sentence (1.2.0; note #61; D86). 2026-12-05 |
| 219 A reminder can show the prediction's words | A reminder can show the prediction's words (1.2.0; note #64; D87). 2026-12-06 |
| 220 1.2.0's leftovers: the largest text sizes, curly apostrophes, cleanups | 1.2.0's leftovers: largest text sizes, curly apostrophes, cleanups (note #43). 2026-12-06 |
| 221 The 1.2.0 release gate and its fixes | The 1.2.0 release gate (check passed, audits run) and its fixes. 2026-12-06 |
| 222 1.2.1: a failed purchase no longer says nothing was charged unless that is certain; the privacy manifest declares Device ID; a simulator profile | A failed purchase says "That didn’t go through. Nothing was charged." only when the store certainly took no payment (offering unreadable, identity changed before the sheet, RevenueCat codes 3, 5, 42); every other failure is the new notice `failed_maybe_charged`, "That didn’t go through. If Apple charged you, tap Restore purchases." (cancel silent; a failed restore keeps "Nothing was charged."; `purchaseFailureFor`, `NOT_CHARGED_CODES`, `PaywallNotice`, `noticeText`). `app.json`: version 1.2.1 and `NSPrivacyCollectedDataTypes` declares Device ID (linked, not tracking, App Functionality); Coarse Location not declared, his call. `eas.json`: a `dev-simulator` profile for the app preview. Opus at xhigh for the billing fix and the `app.json` edit; Sonnet for the documents; no review called. `check.sh` passed (276 suites, 6593 tests). Not verified: no real purchase has run (the phone shows which codes real StoreKit failures carry and whether Restore recovers a charged-but-failed purchase); the manifest inside a built `.ipa` and Apple’s privacy report. 2026-12-09 |
| 223 1.2.1's release gate (NO-GO on build 25) and its fixes, for build 26 | `/release-gate`, called by the owner on build 25's code (d275fe1; he had waived it for the build): `check.sh --release` passed, the §8 checks against `submitted-1.2.0` passed, record auditor holds, web playtester works, release auditor no blocking flag; NO-GO on a failed restore still saying "Nothing was charged." (code reviewer, policy auditor), review notes still 1.2.0's and "Small fixes." with nothing behind it (policy auditor), and no phone check on a 1.2.1 build. Fixes: a failed restore is its own notice `restore_failed`, "Restore didn’t go through. Try again in a moment." (`RESTORE_NOTICE`; paywall and Plus page); `isCancelledError` exported, cancel by `userCancelled` or code 1; `app.json`'s manifest declares the label's eight collected types (Apple's strings from its two JSON documents); review notes and What's New corrected. Opus at xhigh for the fixes and both reviewers. Round 2: code reviewer clean, policy auditor failed one sentence of the notes; round 3 passed. `check.sh` passed (276 suites, 6611 tests). No simulator pass. Left: `unavailable`'s wording on a production build, "Try again in a moment." when a retry can't help, Ask to Buy's wording, two 320-wide layout notes. Not verified: any purchase or restore on the phone; the manifest in a built `.ipa`. 2026-12-10 |
| 224 1.3.0: one name per idea; the paywall says what Trends shows; a Rate Fairly Sure row | D90: the overall number is "your rating" on every screen and label, the chart is "chart", cards and share text say "Calibration rating"; How scoring works follows; `naming.test.ts` scans copy. The paywall, the Insights teaser and the store description say Trends shows answers by month and category, each scored once it holds 20 (owner-approved; a policy-audit finding). You → Help → Rate Fairly Sure opens the App Store's write-review page, absent under 13. Commits eacdb9e, 4575760, 211df3a. Opus at xhigh. |
| 225 1.3.0: range by range decides a lean (D89), and the Coach clears luck (D93) | One read in `src/engine/read.ts` words the chart, Today, cards, recaps, Trends, Furthest off and the Coach's `read`; "well calibrated" needs the pooled answers within 5; a pooled lean says "on average". Furthest off and Trends' lead name the same category, a leaning range first. The Coach sends drift and weekday patterns only beyond luck (`patternLuck.ts`, a mix-adjusted drift on the phone); both validators and the server drop change, day, close and match wording the figures don't support; the server gates older builds. Designed, then audited three times before any code (`research/design-1.3.0-leans-coach-2026-12.md`, `design-1.3.0-audit-rulings-2026-12.md`). Commits dcac86b, 96592f5, d6a9724, 532faa5, 9c0ebf1. **Not deployed:** the owner's `coach` deploy. |
| 226 1.3.0: the first three weeks: "So far" on Today (D91) and the week announced (D92) | Today's calibrating block says "So far: 6 scored, 4 happened. You expected about 5. Early days." from 5 to 9 scored answers and the first look from 10, both opening Insights' early fold. The weekly digest is four dated notifications planned from the phone's answers; the next one says how the week went ("Your week is ready." under the app lock) and opens the week's recap; Today shows a "Your week" row to the end of the next day, and every route to the week card shows that fixed, half-open week. Reminders keep priority under iOS's 64 pending. Commits 845c5ae, 5f7b91a, d95cc73. Policy §5 changes with it. |
| 227 1.3.0: counted links on every text share; what leaves this phone; the privacy notice; the manifest | Each text share (the category card, the Warm-up card, both recaps; "Share as text" added where there was only an image) is made from the card's own lines and ends on an App Store link Apple counts per surface (`share-<surface>-text`). You → Privacy → What leaves this phone states what stays and what is sent for the phone's own state. A one-time "What changed" sheet shows when a build carries a privacy change (policy §11's promise; the owner ruled the digest change needn't have one and the sheet is built as the mechanism). Version 1.3.0; Coarse Location is the manifest's ninth type. A dev seed profile `so-far`. Commits 211df3a, 04372f8, 9c0ebf1, d126d37. Web playtests: one passed with five small findings (fixed), a second on the last screens. |
| 228 1.3.0: the owner-called review of the built code (2026-12-12) | Code, record and policy reviewers, three rounds and one narrow confirmation. Code: Share is no longer a singular route (a focused Share switches tab; a recap digest's tap navigates), one share at a time per panel, the digest re-plans on a reminder-time or due-date change, sign-out clears a delivered recap digest, You counts scored answers as Today does. Policy: the notice and two privacy-page sentences say exactly what the code does; APP_PRIVACY, the policy notes and ACCOUNT_SPEC corrected; review notes and What's New written and counted by script. Record: every number, lean and count held on every screen; the Coach's validators were at risk in every round. Added there: an allow-list of sentence shapes for categories with no single lean, praise wording refused for a category that leans, no ranking over categories (added categories never reach the context, so none can be proved), one category per card, no comparison with the overall rating, and the reported paraphrases. The deny-lists cannot be closed (round 3: 10 of 20 change idioms, 6 of 10 praise wordings, 21 of 78 ranking wordings on fresh phrasings); the last four fixes were not re-audited; the Coach's direction (ship, off, or app-written cards) is the owner's. `check.sh` at 6e19a04: 296 suites, 7,806 tests. Nothing seen on a simulator or the phone. |
| 229 1.3.0: the App Review recording and the release gate (2026-12-12) | The owner's answers on the review: the Coach ships as it is, its redesign first in 1.4.0; a scripted recording for App Review; the local commits rebuilt without his two drafts (21 commits, the tree byte-identical). The recording: script and research in `research/review-recording-script-2026-12.md` (14 comparable previews measured; 85 of 99 comparables ship none); a development-only button makes the "What changed" notice due again (4741a25); one take on the cloud simulator with the 9 December `dev-simulator` build and this commit's JS (17 min 9 s), cut to 43.5 s (`screenshots/store/preview/fairly-sure-review-1.3.0-v1.mp4`, git-ignored). First native sight of 1.3.0: the notice, the So far line and its tap, the Your week row at the digest's minute, the digest delivered with the right words, the row opening the week's card; a tap on the digest was not possible there. The gate: `check.sh --release` passes at 68f8f49 (296 suites, 7,847 tests; bundle 7.47 MB); code review CLEAN; policy no FAIL; release audit no blocker in code, config or bundle; web playtest works, no app-code bug; record audit: every rule holds bar R12, and it found the "no comparison with the overall rating" rule leaking ("above your calibration rating"), fixed with two neighbours in 68f8f49 (any word for the whole record beside a comparative; "best" always a ranking; "kind, type or sort of prediction"; the prompt's score and rating words) and re-reviewed clean. | **NO-GO for the App Store, GO for a production build to the owner's TestFlight.** Open: nothing in 1.3.0 has run on the iPhone (the digest's tap above all: the review notes assert it); his viewing of the recording; his `coach` deploy; the policy page published before submission (the notice links to the live page, which still says the digest shows only how many are open); 1.2.1's review state and the build counter. Left as they are: the notice sheet about 40% empty under OK; the Your week row arriving in one frame; History's "happened" counting a same-day answer where Today's does not; "80–100%" wrapping in a chip at 320. |
| 230 1.3.0: build 28's phone report (2026-12-13) | His report on build 28: every You row with a value had lost its label (7121294's alignment fix: on native `flexBasis: 'auto'` does not undo `flex: 1`, so the label box was 0 wide; web and Jest hide it). Fixed (5849c74): the shorthand only on a label alone, longhands beside a value; `src/components/nativeFlex.test.ts` fails on any `flexBasis: 'auto'`; a trap line in `app-profile.md` §18. **D94** (89672e3, his note #75): Insights folds its long parts with no word changed (the chart caption, the badges intro as a link, each category's next-badge line, Trends' five lists), 740 to 393 words on Plus. The privacy policy read line by line: no must-fix, six clarifications (9e68a3f). The owner-called review of the diff since the gate (code-reviewer four rounds, record-auditor two): no blocker; fixes in 3f426b4 (a category under 20 keeps its count to go in view; touch targets). A cloud simulator session (12 min) saw the labels and the folds native, and found a dropped last line in How scoring works → Badges: React Native 0.83 draws text into a frame Yoga can leave a float step short at 3x; `lastLineSlack` (c40325a, 0647f93) on the long pages, the paywall, the Warm-up result and buttons. Full check passing, 299 suites, 7,911 tests. Build 28 is not to be submitted. |
| 231 1.3.0: build 29 and the gate (2026-12-18) | Build 29 (from 4d8ff4e; app code 0647f93) carries the label fix, Insights' folds (D94) and the last-line slack. The owner uploaded it (12-13), deployed `coach` (12-16) and ran a short list of seven phone checks over build 28 (12-18): all pass. The gate is GO for the App Store on build 29. Not run on 1.3.0 at his request: the largest text, VoiceOver, the offline launch, the digest's edge cases, purchases, the fresh-install run-through. |
| 232 1.3.0: Insights' chart under the rating, chosen by a mock A/B test (2026-12-18) | The owner's note #76 and his call for 2 to 3 designs and a mock A/B test. Three layouts on three branches (`proto/insights-a`, `-b`, `-c`), two new playtest profiles (`two-sided`, `no-lean`), 24 web captures, nine simulated users: A first for 6, B last for 8, C calmest for 7 but hiding the categories. A adopted as D95 (c6fa21c; profiles 6952e04) with the chart's two folds on `FoldToggle`. Full check passing (299 suites, 7,932 tests). Web only: nothing native has seen it; it needs build 30. Research: `research/insights-layout-ab-2026-12.md`. |
| 233 1.3.0: Insights' chart is rows (2026-12-23) | D96, chosen by the owner after a mock A/B test (three designs and the old chart, nine simulated users; `research/chart-ab-2026-12.md`). `RangeRows` and `RangeTrack` draw a row per range on Insights in place of the scatter and the coverage chips (`CoverageRow` removed; its two lines in `coverageCopy.ts`); the key is shared (`ChartKey`, `chartKeyCopy.ts`), worded per chart; the lean's colour and words in one place (`rangeLean.ts`). The scatter keeps the Warm-up and trivia, without its joining line. Commit 195bf3d, then refined with 235 and 236. Web only: nothing native has seen it; it needs build 31. Check: see HANDOFF. |
| 234 1.3.0: folds turn and fade (2026-12-23) | D97: `FoldChevron` turns, the new `FoldBody` fades in what a fold opens, closing at once; the "Saved, due …" pill fades in and out within its time; nothing under Reduce Motion. No height animates. Commit 195bf3d. Web only: nothing native has seen it; it needs build 31. Check: see HANDOFF. |
| 235 1.3.0: the counts list, one drawing (2026-12-23) | D98, on the second mock test: dots while every range fits a row, else bars for all (`countsForm`), the gap to the expected mark in the lean's colour, the lean's words by the range, the figures on their own line. Web only: nothing native has seen it; it needs build 31. Check: see HANDOFF. |
| 236 1.3.0: the legend names the dot colours; no range palette (2026-12-23) | D99, on the same test: three ramps measured and shown, none adopted; "What happened:" lists only the colours drawn, once the rating is unlocked. The prototypes and their switch (`protoVariant`, `protoRangePalette`) are removed. The trimmed legend was not itself shown to a panel. Web only: nothing native has seen it; it needs build 31. Check: see HANDOFF. |
### 1.1 The batches of 2026-10-04 to 10-06 (steps 16–78)

Steps 16–63 were built on 10-04 and 10-05, 64–78 on 10-06, from web playthroughs as a new user and from `research/confidence-2026-10.md`. D13 (54), D14 (55), D9 (60), D2 (61), D4 (62) and the streak checkpoints (64) came with them.

### 1.2 From the element research (2026-10-06; built 2026-10-07)

`research/elements-2026-10.md` led to steps 79–81 and to D3 (82), D15 (83), D16 (84), D1 (85) and D7 (86).

### 1.3 From the retention research (2026-10-07; built the same day)

`research/retention-2026-10.md` led to rest days (87), daily practice (88), the practice reminder (89) and D17 (90). Step 88's tables are the bank D14 (c) waited on, built with D18 (97, 106).

### 1.4 A pass over the day's batch (2026-10-07, evening)

Steps 79–90 re-checked at 375 × 667 and 320pt in both appearances: six fixes, steps 91–96.

### 1.5 A pass over D23–D31 (2026-10-12)

Steps 123–131 re-checked on the web build at 375 × 667 and 320pt: two fixes, steps 132 and 133.

## Still open or to verify

- Step 170 (D57): no line for a range under 10 answers; iPhone check of the two-sided and lean subtitles and Today's dot beside a wrapped read at AX5 (`HUMAN_VERIFICATION.md` Batch C).
- Step 183: a "Change answer" within 600 ms of an answer can speak the first answer's badge line under VoiceOver; the version shown in You has no build number (TestFlight feedback carries it).
- Step 191: whether the account is an Apple one comes from this phone's session, so a link made on another phone is known after the next token refresh; not verified: the hosted project keeps `provider` as the first provider, nor the Apple revocation on a device.
- Step 198: the sandbox "Under 13" check (`HUMAN_VERIFICATION.md` D4) and counsel on the research doc's seven points (`research/under-13-2026-11.md`, which also lists the residuals disclosed at step 200).
- Step 201: a customer-info read under way at sign-out can write the old account's Plus into the guest's mirror until the next foreground refresh; a paywall opened right after sign-out on a slow network waits for the SDK (`SHIP_READINESS.md` item 30).
- Step 202: a same-day Yes or No deleted inside its window is still uncounted (never scored); in the sheet route the count falls again at the next pull, when the other phone's "Can't tell" is restored.
- Step 221, left by the reviewers' word (not blockers):
  - an old copy of a prediction can replace its right reminder until the next launch when it is edited while being scheduled (one check in `schedule()` closes it);
  - the digest's on/off copy has a two-call window at setup, and `schedule()` checks open only after iOS accepts;
  - code comments on the 5-point rule in the engine, `coachValidate` and the server contract;
  - a leaning dot whose rounded subtitle shows a gap under 5 (D57's rounding, about 130 answers in one range);
  - a deleted category's id coming back from another phone shows as "Other".
- Step 221 also: no simulator pass (needs a preview build the owner confirms) and nothing run on a phone.

## Verifying a new step

Device checks run on the owner's iPhone: a development build since 2026-11-07, and TestFlight 1.0.0 build 2 since 2026-11-16 (steps through 186); they are listed in `docs/HUMAN_VERIFICATION.md`. For any new UI step: `bash scripts/check.sh`, a web-build screenshot at phone width, and an iPhone run for anything with haptics, symbols, sheets or glass (web shows none of them).
