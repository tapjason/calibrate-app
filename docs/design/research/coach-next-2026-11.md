# Coach context, Coach cards and a Coach focus: design pass (2026-11-29)

Compacted 2026-12-23; the full text is in git at 7bb80c9.

> **Status:** for owner notes #49, #50, #52. D81 (a), the luck gate, was built in 1.3.0 as D93, with the simulation redone on the
> engine's code (`design-1.3.0-leans-coach-2026-12.md`, A2). **D81 (b), D82 and D83 are still proposals**, not in UI_ROADMAP §2
> until the owner decides. Costs are estimates.

## The short version

1. **Q1:** give the Coach the chart's five overall ranges with their counts, each category's "happened" count, an app-chosen lead and a number to try in steps of 5. Before adding anything, gate the two patterns it already has: a simulation says the drift and the weakest weekday are mostly luck at their current floor of 20.
2. **Q2:** make the card stand out by drawing its receipt as a small picture of said against happened, in the lean colours the design system already allows. No new hue. The louder treatment belongs to the share card and the You profile card.
3. **Q3:** don't build a start-of-app survey. Build the focus as one optional setting on the Plus page, asked in context, sent to the Coach as a built-in category id. Park the self-assessment.

Three things I found that the brief didn't ask about:

- **The drift and weekday patterns are noisy (record risk today, R2 and R12).** For a perfectly calibrated person, the score difference between two halves of 20 answers has a middle 80% of about −10 to +10, and is 5 points or more about half the time. The weakest of seven weekdays with 20 answers each sits a median 15 points under the overall rating. Insights would call the same movement "About the same as last week."; the Coach can say "improved 6 points". Source: my own scratch simulation, a re-implementation of the formula on a uniform 55–95% mix, not the engine's code and not a repo test.
- **The free sample card promises what the real Coach can't say.** `coachSample` in `src/components/stats/patternCopy.ts` writes "Your 60–80% calls came true less often than you said: 12 of 21." The real context has no ranges and no happened counts, and both validators drop a count beside "came true".
- **The 1.1.3 suggestion names a number the slider can't give.** "Try a number closer to 48%" uses the whole-percent rate; Log moves in steps of 5, and Insights says "About 45% would have matched." (`matchedPercent`).

## Q1. What more of the person's numbers should the Coach get?

### Candidates, ranked

| # | Candidate | Record conditions | Validator and compatibility cost (estimate) | Privacy | Verdict |
|---|---|---|---|---|---|
| 1 | **Overall ranges** (the chart's five: answers, happened, stated mean, direction) | The chart's own buckets from scored answers (R5), the one lean rule (R4). Send a range only at the Coach's floor of 20, so no gated figure sits in the context to collide with. Reconciles with Insights' chart title (R11). | High: a range label ("80–100%") must be read as a label, not two numbers; new evidence kind. | Finer aggregates, still numbers. Policy §3's list no longer holds. | **Build first** |
| 2 | **Happened counts per category** ("9 of 21") | Same counts Insights' furthest-off line shows. Only past `MIN_N_CATEGORY`. | Medium: reverses the "a count is never what came true" rule in both validators; "N of M" must be one scope's pair. | As 1. | **Build first** (with 1) |
| 3 | **App-chosen lead and the number to try** (`lead` = what Insights calls furthest off; `would_have_matched` rounded to 5) | Send `lead` only when Insights' furthest-off is a built-in. If it's an added category, omit it, and the Coach must not claim "furthest off". | Low to medium: two fields, a prompt line, one suggestion rule. | An id and a number already implied. | **Build first** |
| 4 | **Luck gates on drift and weekday** | Re-opens the 2026-11-19 floor of 20 (the main session's call under D69), for the simulation above. Cite a drift only beyond its give-or-take; drop the weekday or gate it the same way. | Low, and server-only: tightening the server validator covers every live build, as #44 did. | None. | **Do first**, before 1–3 |
| 5 | Per-category ranges (Trends' correction rows) | Floor 20 per cell, not Trends' 10. Up to 25 cells: with 5 cells of 20, luck names at least one lean in about half of perfectly calibrated records (same simulation). Send at most the top one or two rows, in Trends' order. | High, on top of 1. | The most specific behavioural figure so far. | Later, after 1 is live |
| 6 | Time horizon (`horizonTrends`, already on Trends) | Floor 20 per horizon; lean rule as is. | Medium: a new scope word. | Low. | Later; my addition, genuinely non-category |
| 7 | Since-last-week with give-or-take | Insights already shows it free; the prompt says not to repeat the rating. Useful only as a guard against trend talk. | Low. | Low. | Don't send as a card |
| 8 | Base rate and Brier edge | **Weakens R10** (Brier is quiet: fine print and How scoring works only, from 50). Out unless the owner changes that rule. | Medium. | Low. | Out |
| 9 | Repeat-prediction outcomes (D32) | Counts are honest, but the card is about one prediction the Coach can't name, derived from the title. Strains "Coach reads your numbers, not your predictions." Log already shows it free at the moment the evidence says it works. | Medium. | **Closer to identifying an item than anything today.** | Don't build |
| 10 | Streak or pace | Not calibration. The streak can be hidden (D59); a Coach card would break that switch, and invites cheer or guilt. | Low. | Usage behaviour, not a statistic. | Don't build |

### How to add them without another seven review rounds

`supabase/functions/coach/contract.ts` is 2,092 lines and `src/ai/coachValidate.ts` 1,776, in lockstep; rounds 5 to 7 were all about attributing free-text numbers. Two ways to add fact kinds:

- **Free text, as now.** Each new kind adds attribution rules in both validators.
- **Evidence by reference.** The model returns which fact it is citing (an enum such as `range:overall:80`) and writes around named slots; the app fills the figures. Grounding becomes structural, and the rule is "no digits outside slots". This is my judgment, not a measured saving; it needs a `Plan` or `services` estimate before anyone commits.

Compatibility either way: new data goes in new optional fields, never new pattern kinds (an old server answers 400 to an unknown kind; it silently ignores unknown fields). Deploy the function first. Older builds send the old context, so the model never sees the new facts for them.

**Recommendation.** Gate the drift and weekday on the server first; it needs only the owner's deploy. Then build 1, 2 and 3 together as "context v2", after the privacy policy's §3 is rewritten, because its enumerated list stops being true the moment a range is sent. I'd change this if the live call on 1.1.3 shows the cards already read as personal (then stop at the gate), or if a builder's estimate shows evidence-by-reference costs more than free text.

| D81 | What the Coach is given | (a) A drift is cited only beyond its give-or-take, and the weakest weekday only when it is beyond what the worst of seven would be by luck, or not at all; server validator first. Re-opens the 2026-11-19 floor of 20. (b) The context gains the chart's overall ranges with their counts (each from 20 answers), each category's happened count, `lead` (Insights' furthest-off, built-ins only) and `would_have_matched` in steps of 5. Not adopted: Brier (R10), repeat outcomes, streak. Later: category ranges, time horizon. | Changes what leaves the phone, so the privacy policy §3, `APP_PRIVACY.md` and the Coach's disclosure change first; (a) removes cards people see today. |

## Q2. How should Coach cards look?

Today's card (`src/components/stats/CoachPanel.tsx`): white surface, hairline, 16 pt radius; category in small grey, the evidence figure in `title2` with its label, the message, the suggestion in grey. What transfers from Airbnb is the grammar, not the photos: a picture on top, one bold line, quiet lines under it, one small badge, soft depth instead of a border.

| Option | What changes | Record (R ids) | Persona served / risked | iOS fit | Cost (estimate) | Downside | Your call? |
|---|---|---|---|---|---|---|---|
| Keep §7.13 | Nothing | Holds | Risks Victoria, Ji-woo (plain) | Fine | 0 | The note stays open | — |
| **A. The picture is the receipt** | Top of the card: a small drawn mark of said against happened on a 0–100 scale, the gap in the lean colour with its word. Then an app-written headline in counts ("9 of 21 happened"), the message, and "Next time" as its own row. 24 pt radius, `e1` depth, no hairline. The lead card is full size; cards 2 and 3 are compact. | Holds R4, R8, R11: the picture and headline are app-drawn from local data, so "9 of 21" needs no context change. A range under 10 draws grey. | Serves Priya, Destiny, Sam (shape and word, not colour alone); risks Walt at the largest text if the mark doesn't stack | Inside the system: §7.13 already allows "calibration hues only for the direction the card describes". HIG Color: "provide the same information in alternative ways". No glass on content (HIG Materials: "Don't use Liquid Glass in the content layer."). | M, `mobile-ui` | Taller cards; lean colours must sit on `surface`, never on a sunken fill (§2.3) | Yes, on a mock |
| B. The ink card | The card inverts: ink fill, light text, like the Midnight share card | Holds | Serves Victoria; risks Sam and Nadia (in dark it flips to a bright slab, or doesn't stand out at all) | Needs a §2.1 line: `action` fill is for the one primary action and selection. HIG Color: "Refrain from adding color to the background of multiple controls." | S | Three dark slabs beside "Get feedback" read as buttons or as a promo block | No |
| C. A Coach hue | A tint or gradient meaning "written by AI" | Holds | Serves Bia, Zara; risks Ingrid, Sander, Ji-woo | **Changes rule 0.6 and D33**, needs a §2 line and a `theme.test.ts` exemption. D67 found raspberry the only spare hue family, by a small margin, and held it for "what the person did". HIG Color: "Avoid using the same color to mean different things." | M | Spends the one spare hue on the paid feature; colour becomes "paid" | No |

**Recommendation: A.** It stands out through content, a picture of the person's own number, which is what makes an Airbnb card work, and it changes no rule. It also closes the promise gap with the sample card, since the sample and the real card can share one component. I'd move to B for the lead card only if the mock of A reads as too quiet on his iPhone in dark.

**Where "standing out" belongs: the share card and the You profile card, not the Coach card.** The share card is free, leaves the app, is the growth engine, and already keeps its own fixed palette (§2.5), so it can be expressive without touching D33. The Coach card is seen by Plus, signed-in, opted-in people only; a loud paid card beside quiet free numbers reads as an ad. For 1.2.0's You page, the profile summary can be the identity card itself, drawn in its Midnight palette, with the one Share button under it. Check it in dark: Midnight on the dark canvas is about 1.1:1 and needs its hairline.

| D82 | How a Coach card looks | Direction A: an app-drawn mark of said against happened as the card's top, an app-written headline in counts, the message, "Next time" as its own row; the lead card full, the rest compact; lean colours on `surface` only, each with its word; the AI chip and the "It can be wrong." line stay. The sample card in the Plus teaser uses the same component, still labelled a sample. The share card and the You profile card carry the expressive treatment in their own palettes. Not adopted: an ink-filled card, a hue for AI. | The owner reviews a mock first (#50); it replaces §7.13's layout; the sample card's look is store-adjacent. |

## Q3. The start survey and Coach focus

**What the evidence says.**

- **Apple's onboarding guidance** points the other way: "Postpone nonessential setup flows or customization steps. Provide reasonable default settings so most people can immediately start".
- **Onboarding questions lift paywall conversion, in vendor write-ups.** Adapty reports trial starts +8.5% and paying conversions +17% for one unnamed app with personalization questions; no sample sizes, no retention measured (vendor blog). Fairly Sure has no Day-0 paywall, so that mechanism isn't present.
- **I found no published result for Duolingo's "why are you learning" question.** Its published tests favour fewer asks: moving sign-up later gave about 20% more daily users (already in `docs/design/research/day0-2026-10.md` §4).
- **Self-ratings track measured ability only moderately:** mean r = .29 across 22 meta-analyses (Zell and Krizan 2014). From that I reason, without direct evidence on calibration, that "how well do you know yourself" will mostly return "quite well" and tell the Coach little.
- **Asking about an intention nudges the behaviour slightly:** g = 0.14 (Wilding et al. 2016). Small, and not measured on app retention.

The Warm-up already is the self-assessment: it shows said against right on ten questions instead of asking.

| Option | What changes | Record (R ids) | Persona served / risked | iOS fit | Cost (estimate) | Downside | Your call? |
|---|---|---|---|---|---|---|---|
| Don't build | Nothing | Holds | — | Matches HIG | 0 | The Coach can't be pointed | — |
| **Focus as a setting, asked in context** | One optional row, "Focus", on the Plus page (None by default), and the same chips the first time Coach is turned on. Day 0: nothing. Day 30: the Coach leads with that category when it has something citable, else says how many scored answers it still needs; the furthest-off, if different, comes second. | Holds, if the focus never bends a gate (R2, R12) and never presets Log's category (D29) | Serves Farah, Katrin, Imran; risks nobody on Day 0 | A settings row with a menu; SF Symbols for categories; standard Dynamic Type | S for the setting, plus one context key in D81's build | Tiny audience (Plus with Coach on) | Yes |
| One tap on Day 0, after the Warm-up result | A screen between the verdict and "Make a real prediction"; could order starter ideas | Holds, but D29 forbids presetting the category | Serves Bia; risks Maya ("homework"), Bernard, Grace | Against HIG's "postpone"; adds a step before the first-prediction gate (GROWTH §7) | M | Friction on the flow the owner just shortened (#51, #53) | No |
| Fuller self-assessment, compared later | "Which area do you trust your gut on most?" checked against measured badges | Comparison must wait for two categories past 20 and apart beyond their give-or-take (R2, R3) | Serves Bia, Mateo; risks Noor, Ruth ("you were wrong about yourself") | As above | L | Pays off months later or never; the answer must never reach the Coach (no personality inference) | No, park it |

**Where the answer lives and what leaves.** Device only, in settings, never synced, never in a usage count. Only a built-in id reaches the Coach, as an allowlisted `focus` key; an added category chosen as focus stays on the phone. Under the under-13 rule the Coach is off, so nothing changes. One loud flag: D73's policy question was closed on the Coach taking "no words", asking no questions and holding no conversation. A focus picker is the app's setting, not the Coach asking, but that reading is the policy-auditor's and the owner's, not mine.

**Recommendation.** The focus as a setting, shipped only together with context v2, because a setting with no effect is a broken promise. Smallest version worth shipping: the row, the key, one prompt line. I'd drop it if `coach_requested` shows few Plus users ask the Coach at all, if the policy check says the key reopens D73's question, or if the live call shows 1.1.3 already leads with what he cares about. I'd reconsider a Day-0 ask only if live data shows Warm-up finishers not logging a first prediction; then it is a logging aid, not a survey.

| D83 | A Coach focus, not a start survey | No survey before or after the Warm-up. One optional "Focus" row on the Plus page (None to start) and the same choice when Coach is first turned on; kept on the phone only; a built-in category's id goes to the Coach as `focus`, an added category's never. The Coach leads with it when it has something past its thresholds and otherwise says what it still needs. The self-assessment compared with the record is parked in `FUTURE_UI.md`. | A new thing sent to the Coach (policy text, D73's closed question); it is the first self-declared item in the context. |

## Policy questions (for policy-auditor)

- The privacy policy §3 lists exactly what the Coach receives. With ranges, happened counts, a lead and a focus, what must change in the policy, `APP_PRIVACY.md` and the in-panel disclosure, and does an existing Coach user need to be told or asked again (Guideline 5.1.2(i))?
- Does a self-declared focus ("health", "finance") change the App Privacy label or count as sensitive data anywhere the app is sold?
- Does an app-asked focus feeding the Coach change D73's reading of the AI-companion laws (California SB 243, New York GBL art. 47, Hawaii Act 248)?
- For 13 to 17 year olds, does asking for areas to improve raise anything under age-appropriate design rules, given the answer stays on the phone?
- Under Quebec's privacy-by-default rule (D72 (b)), is "None" as the default enough?
- May the app-written sample card share the real Coach card's look, given it is labelled a sample and isn't AI output?

## Sources

- https://developer.apple.com/design/human-interface-guidelines/onboarding — "Postpone nonessential setup flows or customization steps…"; brief onboarding (read through the page's JSON endpoint).
- https://developer.apple.com/design/human-interface-guidelines/generative-ai — "Clearly identify when and where you use AI."; show what's shared; dismissal; voluntary feedback.
- https://developer.apple.com/design/human-interface-guidelines/color — colour never alone, one meaning per colour, colour on few control backgrounds.
- https://developer.apple.com/design/human-interface-guidelines/materials — "Don't use Liquid Glass in the content layer."
- https://www.psychologicalscience.org/journals/perspectives/1745691613518075/ — Zell and Krizan 2014, r = .29 (primary; read as search summary and abstract).
- https://eprints.whiterose.ac.uk/108516 — Wilding et al. 2016, question-behaviour effect g = 0.14 (primary, read as search summary).
- https://adapty.io/blog/how-to-fix-your-onboarding-flow/ — onboarding question tests; vendor blog, unnamed apps, no sample sizes, no retention.
- https://www.revenuecat.com/blog/growth/five-minute-journal-onboarding-redesign-arpu — ARPU +20% (p = 0.04); vendor and agency case study, doesn't say questions were added.
- https://review.firstround.com/the-tenets-of-a-b-testing-from-duolingos-master-growth-hacker — sign-up moved later, about 20% more daily users (interview).
- https://www.cyclingweekly.com/news/strava-says-its-new-ai-feature-is-not-a-novelty-but-i-think-its-pointless — AI summaries of personal numbers criticised as generic (secondary, opinion).
- https://www.wareable.com/news/oura-advisor-puts-ai-coaching-on-hand — Oura's "60 percent use it multiple times a week" (secondary, the vendor's own claim).
- https://designcompass.org/en/2023/11/09/airbnb-2023-winter-update — Airbnb's card and badge treatment (secondary).
