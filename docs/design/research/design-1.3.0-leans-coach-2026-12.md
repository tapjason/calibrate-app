# Design pass: 1.3.0 items A1 (apply D89) and A2 (a luck gate for the Coach's drift and weekday cards)

design-analyst, 2026-12-10, branch builder/1.2.1 at ffc3f8f. Read-only: no repo file was changed.
Scratch work is in `C:\Users\13233\AppData\Local\Temp\claude\s\143763903391\scratchpad\sim\`
(`sim.cjs`, `fixtures.cjs`, `out.txt`; `build.cjs` transpiles a copy of the engine so the numbers
below come from the engine's own scoring code, not a re-implementation).

Every count of files and lines is an **estimate**. Every rate marked "simulated" was measured by
`sim.cjs` under stated assumptions, not on real users.

---------------------------------------------------------------------------------------------------

# A1. Apply D89

```
Question: D89 is decided (range by range decides a lean; pooled only where no range has 10, and
says so). Which surfaces still read pooled, and what is the smallest change that makes them agree?
```

## 1. Where a lean is classified or worded today

One test everywhere: `classifyDirection` (`src/engine/direction.ts:39`), over `chanceRange`
(`src/engine/chance.ts:43`) at `LEAN_MASS` 0.8. What differs is what it is run on.

| Surface | Read today | Where |
|---|---|---|
| Chart dots, grey bars | Range by range | `src/engine/calibration.ts:111,120`; `CalibrationChart.tsx:472` |
| Insights chart title, Today's read, How scoring works | Range by range (`chartRead`), ranges with 10+ only; no pooled input at all | `chartTakeaway.ts:164,250,273`; `CalibrationView.tsx:246`; `app/(tabs)/index.tsx:253`; `app/scoring.tsx:37` |
| Share card line and text squares | Range by range (`chartRead`) | `cardCopy.ts:225-229,278` |
| Weekly recap's "Across all N scored answers" | Range by range (the chart's title) | `WrappedPanel.tsx:189`, `wrappedCopy.ts:283` |
| Weekly and yearly recap verdict | **Pooled-with-fallback, two leaks.** `recordRead` first; then (a) the pooled lean is named when no range leans, *even when ranges have 10* (`wrappedCopy.ts:266-268`); (b) "well calibrated" is said from pooled numbers alone when no range has 10 (`:274`, read kind `pooled` with `close`) | `wrappedCopy.ts:219-275`; pooled lean from `engine/wrapped.ts:296` |
| Trends category and horizon rows (Plus) | **Pooled-with-fallback, one leak**: same (a) (`TrendsPanel.tsx:175`). It already refuses "well calibrated" from pooled alone (`:180`) | `TrendsPanel.tsx:167-184`; pooled lean from `engine/trends.ts:214` |
| Trends correction table | Range by range, 10+ per category range | `engine/trends.ts:404-441`, `TrendsPanel.tsx:342` |
| Trends month rows | `PeriodStat.direction` is computed pooled (`trends.ts:50`) but I found no place that words it | — |
| Trivia headline | Already D89: ranges first; pooled lean only when no range has 10; never "close" from pooled alone | `practiceCopy.ts:92-112`; `engine/practice.ts:455` |
| Warm-up result | Pooled over the ten, by design (D36), and says so ("On these ten") | `engine/warmup.ts:76`, `verdictCopy.ts:113` |
| **Furthest off** (Insights, free) | **Pooled**: the category's mean said against its share happened, 20+ answers | `engine/patterns.ts:146-170`; `statsStore.ts:377,491`; words `patternCopy.ts:16-35`; `CalibrationView.tsx:517-544` |
| Coach sample card (free, app-written) | Range level (the most-used overall range) | `patternCopy.ts:122-146` |
| **Coach context `by_category[].direction`** | **Pooled** | `src/ai/coachContext.ts:90`; read by `coachValidate.ts:1711,1733-1745,1872-1873` and `supabase/functions/coach/contract.ts:272` (input), `:1904,1926-1938,2065` (output), prompt `:2188,2208-2212,2246-2249` |
| Coach receipt | Shows the cited figure; classifies nothing | `src/components/stats/coachReceipt.ts` |
| Recap categories | `WrappedCategory.direction` computed pooled (`engine/wrapped.ts:168`); I found no place that words it | — |

So four things change: Furthest off, the Coach context, the recap verdict (two cases), the Trends
row (one case). One more is recommended: the chart's "well calibrated overall" (see 3.5).

## 2. The rule (one decision table)

Inputs, all from one set of `BucketStat`s: S = the ranges with 10 or more scored answers
(`MIN_N_BAND`), each with its own lean; the pooled answers (count N, mean said, share happened,
`classifyDirection` over all N). The pooled figures are derived from the same buckets
(sum of n x said / N, sum of yes / N), so a caller can never pass a pooled read that belongs to
other answers.

| # | S | Ranges in S that lean | Pooled | Read | Words (existing unless marked NEW) |
|---|---|---|---|---|---|
| 1 | not empty | one too sure and one too cautious | ignored | **Both** (largest gap each side, `bothSides`) | "too sure at 80–100% and too cautious at 60–80%" |
| 2 | not empty | one side only | ignored | **Lean at a range** (largest gap among leaning, `headlineRange`) | "overconfident at 80–100%" |
| 3a | not empty | none | within 5 whole points, and every range in S within 5 | **Close** | "well calibrated" (names the range when S has one: "well calibrated at 60–80%") |
| 3b | not empty | none | anything else, **including a pooled lean** | **No clear lean** | "no clear lean" |
| 4a | empty | — | leans | **Pooled lean, said as an average** | "... on average" (existing in the recap; NEW for Furthest off and the Trends row) |
| 4b | empty | — | no lean, close or not | **No clear lean** | "no clear lean" — never "well calibrated" |

Two sentences: a range with 10 answers that leans decides, both sides when both; the pooled
answers may name a lean only when no range has 10, in words that say it is the average, and they
may never say "well calibrated" on their own. Each surface keeps its own count gate (20 for a
category, a recap, the rating) before any of this runs.

This is `recordRead` (`chartTakeaway.ts:230`) with rows 3b and 4b tightened. Rows 1, 2, 3a are
unchanged everywhere.

**What D89 costs, said plainly:** row 3b stops naming a lean that the pooled answers show beyond
luck when every range tilts the same way but none clears its own band (fixture F3: 14 at 70% with 8
happening, 14 at 90% with 11; pooled 28 at 80%, 19 happened). The chart already says "No clear
lean" there; the recap, the Trends row, Furthest off and the Coach say "overconfident" today. After
A1 all say no clear lean until one range shows it. That is the decided rule; I am not reopening it,
only naming the trade.

## 3. Surface by surface

### 3.1 The read moves to the engine (enabler)

`furthestOffCategory` (L3) and the Coach context (L5) cannot import `chartTakeaway.ts` (L6;
`src/components/layering.test.ts`). Move the pure part — `closeToSaid`, `bothSides`,
`headlineRange`, `chartRead`, `recordRead` and their types — to a new `src/engine/read.ts`;
`chartTakeaway.ts` re-exports them, so no caller changes. `recordRead(buckets)` derives the pooled
figures itself; the second argument goes. Owner: core-domain.

### 3.2 Furthest off

Qualifies: a category with 20+ scored answers (as now) whose read is row 1, 2 or 4a. Rows 3a, 3b,
4b do not qualify.

Ranking: by the gap the sentence shows — the leaning range's gap (row 2), the larger of the two
(row 1), the pooled gap (row 4a). Largest first; ties to more answers behind that gap, then the
app's category order (as now). An alternative, lowest category score among those that qualify,
would agree with the score on the badge row but not with the sentence; I recommend the gap.

| Read | Line (always shown) | Behind the tap |
|---|---|---|
| Row 2, one range | `Furthest off: Finance. ` + `naturalFrequency(range)` → "Furthest off: Finance. You called 16 things 80–100% likely. 9 happened." | "About 55% would have matched." (`matchedPercent` of the range) + the badge clause, as now |
| Row 1, both ways | NEW composition of decided words: "Furthest off: Finance. Too sure at 80–100% and too cautious at 60–80%." | The chart's both-sides subtitle, verbatim (`chartTakeaway.ts:290-291`): "Of 15 things you called 80–100% likely, 7 happened; about 45% would have matched. Of 20 at 60–80%, 18 happened; about 90% would have matched." + the badge clause with "Those gaps are" |
| Row 4a, no range has 10 | NEW, two words added: "Furthest off: Finance. On average you said about 75%, and 11 of 22 happened." | "About 50% would have matched." + badge clause, as now |

`CategoryMiss` becomes a union of those three shapes (kind, plus the range(s) or the pooled
counts). The line stays counts, never a lean word, except row 1, where there is no single count to
show and the words are the chart title's. The badge clause still holds: range gaps are what the
score is made of.

### 3.3 The Coach context

Today `direction` is the pooled lean, and both validators allow "well calibrated" whenever
`direction` is `calibrated` and the pooled said and happened are within 5 (`coachValidate.ts:1742-1744`).
That is the cancelling case: fixture F1 pools to 74% said, 71% happened, "calibrated", so the Coach
may write "well calibrated" where Trends says "leans both ways".

The Coach has no ranges and cannot be given them in 1.3.0: range figures are D81 (b), a change to
what leaves the phone and to policy §3. So the Coach cannot say "at 80–100%". The smallest honest
change is that it says a lean only where the range read and its own pooled numbers agree, and says
nothing about a lean where they don't.

**Fields.** `direction` keeps its three values. One optional field is added to each
`by_category` entry, present only when `direction` is `calibrated`:

| Category's read (rule above) | `direction` | `read` (new, optional) | What the Coach may say |
|---|---|---|---|
| Row 2, and the pooled said/happened are 5+ whole points apart on the same side | that lean | absent | Over or under, with the pooled figures, as today |
| Row 4a | the pooled lean | absent | As today |
| Row 3a | `calibrated` | `close` | "Well calibrated", as today |
| Row 3b, 4b | `calibrated` | `no_lean` | "No clear lean" only; never "well calibrated" |
| Row 1; or row 2 where the pooled figures don't show that lean | `calibrated` | `mixed` | Nothing about a lean, a match, or said beside happened. Its score and count may still be cited |

**Validators** (both files, same order; `read` absent means a build before 1.3.0 and today's rules):
- One helper, `leanOf(entry)`: `'mixed'` when `read` is `mixed`, else `direction`. Use it at every
  place `direction` is compared (client `:1711,1733,1745,1872`; server `:1904,1926,1938,2065`).
  `mixed` equals neither a lean nor `calibrated`, so over, under, comparison, close, no-lean and
  miss wording all drop.
- Close wording (client `:1744`) also needs `read` to be absent or `close`.
- Said beside happened (client `:1873`): never for `mixed`, whatever the gap.
- Server input (`contract.ts:263-292`): accept `read` only as one of the three values and only
  beside `calibrated`, forward it; anything else 400. `asShown` already spreads the entry.
- Prompt: three lines beside `:2188` and `:2208-2212` saying what each `read` value allows; the
  lockstep rule "the prompt never teaches a shape the validators drop" applies.
- Types: `CoachContext` in `src/types/index.ts:552` gains `read?`.

**Old and new together** (read from `parseContext`, `contract.ts:263-292`, which builds each entry
from six named fields and drops the rest):
- New app, old server: `read` is dropped silently, the model is told only `calibrated`, may write
  a "well calibrated" card, and the app's own validator drops it. Correct, sometimes a card short.
- Old app, new server: no `read`, so today's rules. Old builds keep the pooled read; the server
  has no ranges and cannot fix them.
- A fourth `direction` value was rejected: the old server answers 400 to an unknown direction
  (`contract.ts:272`), so the Coach would fail for anyone with a both-ways category until the deploy.

**Deploy:** one command, his: `npx supabase functions deploy coach` (`supabase/README.md:368`) from
the merged commit. Recommended before the 1.3.0 build goes out, the day the work merges, because
the same deploy carries A2's gate to live builds. Either order is safe. No migration, no secret, no
dashboard change. COACH_AGENT.md §4 and §5.1 are updated in the same change (it is authoritative).

**Fallback if the policy auditor says `read` cannot be sent** under policy §3's words ("whether it
leans overconfident, underconfident or neither"): strip `read` before the request and keep it for
the app's validator only. Same correctness, no server change for A1, more cards dropped unseen.

**Left open, known:** the prompt orders leaning categories by the pooled gap (`contract.ts:2246-2248`,
"the order of Insights' Furthest off" in COACH_AGENT.md); Furthest off will rank by the range's
gap, so the Coach's first card and Furthest off can name different categories. Not a contradiction;
closing it needs the ranges (D81 b).

### 3.4 The recaps (weekly and yearly) and the Trends row

"Well calibrated" may be said only in row 3a: at least one range with 10, none leaning, every such
range within 5 whole points, and the averages within 5 too (the recap prints the averages, D57).

`wrappedCopy.ts` `verdictLine`:
- `:266-268` (pooled lean): only when the read's kind is `pooled` (row 4a). Words unchanged:
  "This year, you ran overconfident — 75% confident on average, and 50% happened." "On average"
  already says it is pooled.
- Row 3b with the pooled answers beyond luck: today's fallback sentence "On N answers, luck often
  moves it that far." would be false. NEW: "This year, no clear lean in any one range. You said
  about 67%, and 80% happened." Row 3b otherwise: the two existing `noLean()` sentences.
- `:274`: "well calibrated" needs kind `calibrated` and `close`; kind `pooled` gets `noLean()`
  ("This year, no clear lean. You said about 75%, and 73% happened.").

`TrendsPanel.tsx` `rowRead`:
- `:175` only for kind `pooled`, worded NEW "overconfident on average" (two words; check the row
  at 320 pt). Kind `calibrated` falls through to "well calibrated…" or "no clear lean" as now.

### 3.5 The chart's "well calibrated overall" (recommended; a call)

HANDOFF's second probe: the chart and card say "well calibrated overall" from two close ranges
while a thin range far off pulls the averages 13 points apart (fixture F6). After 3.4 the recap
says "no clear lean" there, and the chart would still say "well calibrated overall". To close it,
the chart's *overall* wording also needs the pooled answers within 5 whole points; otherwise
"No clear lean overall yet". "Well calibrated at 60–80%" (only one range has 10) stays that
range's own claim. About six lines in `chartReadTitle`/`chartVerdict`; the share card follows.
This tightens D57 (b), it does not reopen it; flagged because it changes the chart, which D89
calls the reference.

### 3.6 Unchanged

Chart dots and bars, the correction table, the share squares, trivia, the Warm-up, the Coach
sample card, the track record on Log (counts, never a lean).

## 4. Fixtures (each verified against the engine copy, `fixtures.cjs`)

| | One category, scored answers | Ranges | Pooled | Today | After |
|---|---|---|---|---|---|
| F1 cancelling (the audit's probe) | 15 at 85% (7 yes), 20 at 65% (18 yes) | 80–100 over, 60–80 under | 74 said, 71% happened: calibrated, close | Furthest off: none. Coach: `calibrated`, may say well calibrated. Trends: leans both ways | Furthest off both-ways line. Coach `calibrated` + `mixed`. Trends unchanged |
| F2 one range leans, pooled hides it | 12 at 90% (7), 10 at 65% (8), 8 at 50% (6) | 80–100 over | 71 / 70%: calibrated, close | Furthest off none; Coach may say well calibrated | Furthest off "You called 12 things 80–100% likely. 7 happened."; Coach `mixed` |
| F2b range and pooled agree | 16 at 90% (9), 10 at 70% (7) | 80–100 over | 82 / 62%: over | Furthest off on pooled counts (16 of 26) | Furthest off on the range (9 of 16); Coach `overconfident` as today |
| F3 same-way tilt, no range clears | 14 at 70% (8), 14 at 90% (11) | none leans | 80 / 68%: over | Furthest off, recap, Trends row, Coach: overconfident. Chart: no clear lean | All: no clear lean; recap uses the NEW 3b sentence; Coach `no_lean` |
| F4 no range has 10, pooled leans | 9 at 90% (5), 9 at 70% (4), 4 at 50% (2) | none has 10 | 75 / 50%: over | pooled lean everywhere | Same lean, "on average" in the words |
| F5 no range has 10, pooled close | 9 at 90% (8), 9 at 70% (6), 4 at 50% (2) | none has 10 | 75 / 73% | Recap: "well calibrated" | Recap: "no clear lean"; Coach `no_lean` |
| F6 close ranges, thin range far off | 20 at 70% (14), 12 at 90% (11), 9 at 30% (8) | both with 10 close; the 9 is grey | 67 / 80%: under | Chart "well calibrated overall"; recap "you ran underconfident"; Furthest off and Trends row under | Recap and row: no clear lean; Furthest off none; chart "No clear lean overall yet" if 3.5 is taken |
| F7 all close | 20 at 70% (14), 12 at 90% (11) | none leans | 78 / 78% | well calibrated | well calibrated; Coach `close` |
| F8 exactly 5 apart in a range | 20 at 70% (13), 20 at 90% (18) | none leans (65% is 5 off) | 80 / 78% | Chart and recap: no clear lean. Coach may say well calibrated | no clear lean; Coach `no_lean`, "well calibrated" dropped |

Tests a builder adds:
- `src/engine/read.test.ts`: F1–F8 through `recordRead`; pooled derived from buckets equals the
  direct mean; the exactly-5 line.
- `patterns.test.ts`: `furthestOffCategory` for F1, F2, F2b, F3 (null), F4, F5 (null), F6 (null);
  ranking across two categories (a 10-answer range off 40 points against a pooled gap of 25); ties.
- `patternCopy.test.ts`: the three lines and details, including the plural badge clause.
- `wrappedCopy.test.ts`: F3 (new sentence, no "luck often moves it"), F5 (no "well calibrated"),
  F4 (unchanged), F6, F7, week and year.
- `TrendsPanel.test.tsx`: F3 "no clear lean", F4 "overconfident on average", F1 unchanged.
- `chartTakeaway.test.ts`, `cardCopy` tests: F6 title and card line if 3.5 is taken; F7 unchanged.
- `coachContext.test.ts`: `direction` and `read` for F1–F8; `read` absent beside a lean.
- `coachLockstep.test.ts` (both validators): for F1 a "well calibrated", a "no clear lean", an
  over card and "you said 74% and 71% happened" all dropped, a score card kept; for F8 "well
  calibrated" dropped and "no clear lean" kept; a context without `read` judged as today.
- `contract.test.ts`: `read` accepted in its three values, 400 for another value or beside a lean,
  absent accepted.
- One cross-surface test (R11): for F1–F8, Furthest off, the Trends row, the recap verdict and the
  Coach `direction`/`read` never name opposite leans, and none says "well calibrated" where
  another names a lean.

## 5. What an existing user may see change on update, and storage

- Furthest off can **appear** (F1, F2: a lean the average hid), **disappear** (F3, F6: an average
  lean no range shows), or keep its category with range counts in place of pooled ones (F2b).
- Recap: "you ran overconfident" becomes "no clear lean in any one range" (F3, F6); "well
  calibrated" becomes "no clear lean" when no range has 10 (F5).
- Trends row: bare "overconfident" becomes "no clear lean" (F3, F6) or "overconfident on average" (F4).
- Chart and card, only with 3.5: "well calibrated overall" becomes "No clear lean overall yet" (F6).
- Coach: a "well calibrated" or lean card can stop appearing for a `mixed` or `no_lean` category.
- No rating, score, badge, count, dot or streak changes. How often each case occurs in real
  records is unknown; nothing here measured it.

**Storage: nothing to migrate.** Every read is derived on render or recompute. `furthestOff` lives
in the stats store's memory and is recomputed (`statsStore.ts:377,491`); the persisted rows are
`UserStat` and `CategoryStat`, untouched. The Coach's cards are held in memory only (I found no
persistence in `coachStore.ts`). No SQLite or Supabase migration; ids unchanged (§8).

## 6. Options

| Option | What changes | Record (R ids: holds / risk) | Persona served / risked | iOS fit | Cost (estimate) | Downside | Your call? |
|---|---|---|---|---|---|---|---|
| Keep as is | Nothing | R4, R11, R12 at risk: two screens can name opposite leans | Risks Tomás, Wen, Priya (overstatement, contradiction) | n/a | 0 | Contradicts D89 | No: D89 is decided |
| **A. The table above; Coach gets optional `read`** | Furthest off, recap, Trends row, Coach context and both validators; chart's "overall" (3.5) | R4 holds (same test, same 10 floor), R2 holds (gates unchanged), R11 and R12 improve; R1, R3 untouched | Serves Priya (counts at the range), Tomás, Wen, Noor (fewer verdicts); risks Katrin (a Plus card may go) | Text only; no new control, symbol, hue or sheet; Dynamic Type and VoiceOver read the same lines (the Furthest off row's label is its line) | ~11 source files, ~8 test files, ~350 source lines, ~450 test lines | A real same-way tilt goes unnamed (F3); one policy sentence to check | Yes |
| B. As A, `read` kept on the phone | No server contract change for A1 | Same | Same; more unseen dropped cards | Same | ~40 lines less | The model keeps writing cards the app then drops | Only if the policy auditor refuses A |
| C. Send each category's ranges to the Coach | The Coach could say "at 80–100%" | Holds, with D81 (b)'s conditions | Serves Katrin, Priya | Same | Large; policy §3 rewritten first, A4's notice first | Not possible by 26 December | No, later (D81 b) |

## 7. Record rules, cost, owner layers, risks

- R4: one test, one floor of 10; the pooled read is not a mark on a range under 10, it is the
  whole category or window at 20+, as trivia already does. R2: every gate stays. R11: Furthest
  off's "9 of 16" is the same bucket the Trends correction row and the chart show. R12: the Coach
  says less, never more. R9: trivia and Warm-up untouched. R1, R3, R5–R8, R10: untouched.
- Layers: core-domain — `engine/read.ts`, `patterns.ts`, types. services — `coachContext.ts`,
  `coachValidate.ts`, `supabase/functions/coach/contract.ts`, the lockstep and contract tests.
  mobile-ui — `chartTakeaway.ts`, `patternCopy.ts`, `CalibrationView.tsx`, `wrappedCopy.ts`,
  `TrendsPanel.tsx`. All on Opus at xhigh (the record, the Coach's validators).
- Most likely to go wrong:
  1. The two validators part ways: `leanOf` applied at four of five places, or in one file only.
     The lockstep fixtures above are the guard.
  2. A consumer still falls through to the pooled lean (the two lines being removed have twins in
     `TrendsPanel` and `wrappedCopy`), or pooled figures derived two ways disagree at the 5-point
     line. The cross-surface test is the guard.
  3. Furthest off's new sentences: counts that don't match the correction table, a line too long
     at 320 pt or the largest text, or the layer move breaking an import (`layering.test.ts`).

---------------------------------------------------------------------------------------------------

# A2. A luck gate for the Coach's drift and weekday cards (D81 a, proposed)

```
Question: The Coach may cite a category's drift (newer half's score minus older half's) and the
weakest weekday's score with no test for luck. How often is that noise, and what gate stops it?
```

## 1. How the two cards are made today

- Drift: `categoryDrift` (`engine/patterns.ts:104`) splits a built-in category's scored answers in
  time and subtracts the two scores. Sent when each half has 20 (`coachContext.ts:185-194`,
  `DRIFT_HALF_MIN_N`), so a category needs 40. Citable under the same counts
  (`coachValidate.ts:827-840`, `contract.ts:1040-1052`). Any size, including 1 point.
- Weekday: `weakestDayOfWeek` (`patterns.ts:81`), the lowest-scoring answer day among days with 20
  answers, once the record has 20 (`coachContext.ts:178-183`; `coachValidate.ts:810-811,822-823`).
  Whatever its score. With one eligible day, that day is "the weakest".
- **Correction to the working note** ("may be noise at 20 answers"): at 20 answers in all, no
  drift can be sent (it needs 40 in one category), and the weekday only if all 20 were answered on
  the same weekday. The noise starts at 40 in a category and at 20 on a day.

## 2. The simulation (reproduced, then extended)

`coach-next-2026-11.md` had no script; its figures were the analyst's scratch re-implementation.
`sim.cjs` runs the engine's own `computeCalibrationPoints`, `categoryDrift` and `weakestDayOfWeek`.
Assumptions: a perfectly calibrated person (each call comes true with its stated chance),
confidences uniform over 55–95% in fives, answer weekdays uniform; 5,000–20,000 runs per row.

Both of that note's figures reproduce: halves of 20, middle 80% of the drift −9.7 to +10.0, 5
points or more 53% of the time; seven days of 20, the weakest sits a median 15 points under the
rating.

**The drift, same behaviour in both halves (simulated):**

| Each half | Middle 80% | Rounds to a non-zero change | 5+ points | 10+ points |
|---|---|---|---|---|
| 20 (40 in the category) | −9.7 to +10.0 | 96% | 53% | 20% |
| 25 (50) | −8.8 to +8.8 | 94% | 47% | 15% |
| 50 (100) | −6.3 to +6.3 | 92% | 31% | 5% |
| 100 (200) | −4.5 to +4.4 | 89% | 16% | 1% |

For someone overconfident by 15 points in both halves (no real change) it is wider: 5+ points 68%
at halves of 20, 56% at halves of 50.

**The weakest weekday (simulated):** with 20 on each of seven days, a median 15 points under the
rating and 10+ under in 94% of records; with 50 on each, a median 10 under. Most of that is sample
size: a 20-answer score runs lower than a 140-answer rating for anyone (the binned error is biased
upward in small samples; Roelofs et al. below).

**A perfectly calibrated person today, by total answers (simulated):**

| Total | Drift card can be cited | Weekday card can be cited |
|---|---|---|
| 20 | Never (needs 40 in a category) | Only if every answer fell on one weekday; then always, about the only day there is |
| 50 | When one category holds 40+: then a non-zero change 94% of the time, 5+ points about half | About 0% with answers spread over the week; always if all on one day |
| 100 | When a category holds 40+: non-zero 92%, 5+ points 36–40%. Never if spread evenly over five categories | 46% with answers spread over the week; the day then sits 5+ under the rating 63% of the time |

So whenever the counts allow a card, a calibrated person's card is noise nearly every time.

## 3. Does `chanceRange` fit?

Not directly. `chanceRange` is the luck band of one share at one count and confidence. A drift is
the difference of two scores, each a weighted sum of absolute gaps across ranges; the weakest day
is the lowest of up to seven scores set against a rating from many more answers. But the same
binomial luck bounds both: a score's spread is never wider than the spread of a share at the same
count, and a difference of two independent halves is √2 times one. So the gate is the lean rule's
central 80%, in closed form, on figures the context already carries. Checked against `chanceRange`
itself: √2 × its half-width gives 17.7, 9.9 and 7.8 points at halves of 20, 50 and 100 (said 75%);
the closed form gives 17.5, 11.1 and 7.8.

An exact test on the phone (shuffle the answers' order 400 times, middle 80%) was simulated too:
17–19% false positives, the nominal 20%. It was set aside: neither validator can run it (they see
the context, not the answers), so it could not be checked in lockstep or applied to live builds.

## 4. The gate

On the figures as shown (`asShown`: whole points, whole percents), identical in the builder and
both validators, written without a square root so Hermes and Deno cannot differ:

- **Drift**, cited only if each half has 20 (unchanged) **and**
  `drift² × half > 32,850 × v`, with `v = max(s(1−s), r(1−r))`, `s` the category's mean said and
  `r` its share happened (both 0–1), **and** `|drift| > 5`.
  In points: more than `181 × √(v / half)`. At 75% said: 17.5 at halves of 20, 15.7 at 25, 11.1 at
  50, 7.8 at 100, the 5-point floor from about 250. Worst case (50%): 20.3, 18.1, 12.8, 9.1.
  (32,850 = (100 × 1.2816)² × 2; 1.2816 is the central 80%, `LEAN_MASS`.)
- **Weekday**, cited only if the day has 20 (unchanged), **the other days together have 20**
  (new: `total_resolved − weakest_day_answers ≥ 20`), **and**
  `(rating − day score)² × day answers > 11,772`, with the day score more than 5 under the rating.
  In points under the rating: more than `108.5 / √answers`: 24.3 at 20, 15.3 at 50, 10.9 at 100.
  (2.17 is the one-sided 10% point for the worst of seven, 1 − 0.9^(1/7); at the widest luck.)
- A pattern that fails is **not sent** by 1.3.0, is **removed by the server before the model sees
  it** (for older builds), and is `withheld` in both validators.

**False positives after (simulated):**

| | Calibrated | Overconfident by 15 throughout (no change) |
|---|---|---|
| Drift, halves of 20 / 50 / 100 | 2.1% / 2.4% / 2.8% | 9.4% / 14.1% / 18.1% |
| Weekday, seven days of 20 / 50 | 3.1% / 3.7% | 6.3% / 5.7% |
| Whole person at 20 / 50 / 100 answers | drift 0% / up to 2.5% / up to 2.3%; weekday 0% / 0% / 0.2% | not run |

Every cell is at or under the 20% the lean rule itself allows. The "other days have 20" floor was
not simulated separately; it only removes cases.

**What still gets through (simulated):** an older half overconfident by 20 points and a calibrated
newer half clears 20% of the time at halves of 20, 54% at 50, 88% at 100. Mondays overconfident by
30 with other days calibrated clears 52% at 20 a day, 94% at 50. The gate is strict at small
counts on purpose.

**What a Plus subscriber sees when no card clears:** nothing replaces it. The model still has
leaning categories, a `calibrated` category as a strength, and encouragement. If it returns none:
"Nothing worth flagging yet — keep logging and answering." (`CoachPanel.tsx:182-186`). If it wrote
cards and all were dropped: "Coach didn’t find anything it could back with your numbers this time.
Try again later." (`:188-192`). No new copy. The first line was already noted as odd for someone
with 150 answers (2026-11-19); the gate makes it a little more common.

## 5. Changes and deploy

Client:
- `src/engine/patternLuck.ts` (new, core-domain): `driftClearsLuck(drift, half, saidPercent,
  rate)`, `weekdayClearsLuck(dayScore, dayAnswers, rating, total)`, the constants. Tests,
  including the table in section 4 and a pin against `chanceRange` (√2 × half-width within 2 points).
- `src/ai/coachContext.ts` `buildPatterns` (services): push a pattern only if it clears, tested on
  the shown figures.
- `src/ai/coachValidate.ts` `figuresOf` (services): add the test to `weekdayOk` (`:811`) and the
  drift's `ok` (`:834-839`).
- Tests: `coachContext.test.ts`, `coachValidate.test.ts`, `coachThresholds.test.ts` (pins the
  server's copies), `coachLockstep.test.ts`.

Server (`supabase/functions/coach/`):
- `contract.ts`: the same two functions and constants; the same two lines in `figuresOf`
  (`:1040-1052` and the weekday's); a filter after `asShown` (`index.ts:192`) that removes failing
  patterns before `userMessage` and `validateOutput`; one prompt line: describe a change or a
  weakest day only when it is in the data.
- `contract.test.ts`. COACH_AGENT.md §4's table and §5.1 in the same change.

Old and new: no new field, no new pattern kind. New app, old server: fewer patterns arrive, which
the old server accepts (an empty `patterns` array is valid). Old app, new server: the server gates
what the old build sends. **Deploy:** the same single `npx supabase functions deploy coach` as A1;
either order is safe; until he runs it, live 1.2.x builds are unchanged.

Cost (estimate): 1 new engine file, 4 source files touched, ~120 source lines; 5 test files, of
which the lockstep and contract fixtures are the bulk (see risk 1). Opus at xhigh.

## 6. Options

| Option | What changes | Record (R ids: holds / risk) | Persona served / risked | iOS fit | Cost (estimate) | Downside | Your call? |
|---|---|---|---|---|---|---|---|
| Keep as is | Nothing | R2, R12 at risk: "improved 6 points" from luck | Risks Tomás, Wen (overclaiming), Noor | n/a | 0 | A paid card that is noise nearly every time it can appear | — |
| **A. The closed-form gate on both cards** | Section 4 | R2, R12 improve; R4 untouched (a drift is not a lean) and its 80% is reused; R11: agrees with Insights' "About the same as last week" and Trends' withheld line | Serves Tomás, Wen, Victoria (worth the money means true); risks Katrin (fewer cards) | No UI change; the existing empty lines | ~120 source lines + fixtures | Strict at small counts; real small changes go unsaid | Yes |
| B. Gate the drift, drop the weekday card | Stop sending the three weekday kinds; server withholds them | Same | Same | Same | Slightly less | Removes a card type for good; the answer day is not the day the call was made, so the card was always weak | His, if he prefers fewer kinds |
| C. Exact shuffle test on the phone | Section 3's alternative | Holds | Same | Same | More engine code, seeds | Cannot be checked by either validator or applied to live builds | No |

## 7. Record rules and risks

- R12 and R2 are what this is for. R4 is not changed. Nothing stored, synced or shown outside the
  Coach changes. The same test could later give Trends its removed line back (1.4.0).
- Most likely to go wrong:
  1. **Existing fixtures flip.** The lockstep context uses drifts of −6.5 and 7.3
     (`coachLockstep.test.ts:67-68`; 46 mentions of a drift or weekday kind there, 45 in
     `contract.test.ts`) and the prompt's example is a weekday card. Under the gate those are
     withheld, so "kept" fixtures turn "dropped". They must be re-based deliberately (bigger
     halves or drifts), not loosened.
  2. **The phone and the server test different figures** (unrounded there, shown here) and one
     passes what the other drops. Guard: one function on `asShown` figures, the squared form,
     strict `>`, and a lockstep fixture on each side of the line.
  3. **Live builds until the deploy, and after it.** Nothing changes for 1.2.x until he deploys;
     after, an old build's Coach shows the empty line more often, and a withheld drift also blocks
     a card that happens to cite the same number for that category (existing behaviour).

---------------------------------------------------------------------------------------------------

# Recommendation

Build A1 option A with 3.5, and A2 option A, in one services change to the Coach so there is one
deploy. A1 is `recordRead`, already used by four surfaces, moved to the engine and tightened in two
rows; the only new idea is the Coach's optional `read`, which is safe in either deploy order. A2 is
one closed-form test from figures the context already has, which is what lets the server protect
the builds already installed. I would change A1 to option B if the policy auditor says `read` is
outside policy §3; I would change A2 to option B if the owner would rather lose the weekday card
than keep a card that needs a 24-point gap at 20 answers; and I would drop 3.5 if he wants the
chart left exactly as it is, accepting "well calibrated overall" beside the recap's "no clear lean".

# Proposed decision rows (UI_ROADMAP §2 style)

| D89 (addendum) | How D89 is applied | **Proposed 2026-12-10** (design pass). A range with 10 that leans decides, both sides when both; with ranges at 10 and none leaning, "no clear lean" even when the average leans; with no range at 10, the average may name a lean and says "on average"; "well calibrated" only with a range at 10, none leaning, every such range and the average within 5. Furthest off ranks by the gap its sentence shows and words a both-ways category in the chart title's words. The Coach keeps three directions and gains an optional `read` (`close`, `no_lean`, `mixed`); a `mixed` category gets no lean, match or said-against-happened wording. The chart's "well calibrated overall" also needs the average within 5. | Lean words appear and disappear on existing screens; new sentences are the owner's; `read` leaves the phone (policy check); a `coach` deploy. |
| D90 | The Coach's drift and weekday cards clear luck | **Proposed 2026-12-10** (was D81 a). A drift is cited only with 20 in each half, more than 5 points, and beyond the central 80% of luck at that count (`drift² × half > 32,850 × v`). The weakest weekday only with 20 on the day, 20 on other days, and its score further under the rating than the worst of seven would be by luck (`gap² × answers > 11,772`). Failing patterns are not sent, are removed by the server for older builds, and nothing replaces the card. Simulated false positives for a calibrated person fall from nearly every time a card can appear to 2–4%. Not adopted: an on-phone shuffle test (no validator can check it). | Removes cards Plus subscribers see today; adds a test to the 2026-11-19 floor of 20; a `coach` deploy. |

# API questions (for platform-api-checker)

- Do Hermes (SDK 55) and Supabase's Deno runtime give identical results for the gate's arithmetic
  on the same inputs? The squared form uses only multiply and compare to avoid `Math.sqrt`;
  confirm nothing else in the two copies can round differently.
- Does `npx supabase functions deploy coach` from the merged commit still bundle
  `_shared/revenuecatLookup.ts` unchanged (README line 122), so no second function needs deploying?

# Policy questions (for policy-auditor)

- Policy §3 says the summary carries, per category, "whether it leans overconfident, underconfident
  or neither". Does an optional `read` beside "neither" (`close`, `no_lean`, `mixed`) fit those
  words, `APP_PRIVACY.md` and the Coach's in-panel disclosure as written, or must they change
  first, and would that be "a change that matters" under §11 (whose notice is A4, not yet built)?
- Does gating cards a Plus subscriber could get before touch any paywall or store sentence? I
  found no weekday or "improved" promise in `docs/APP_STORE_LISTING.md` by search; the paywall's
  own strings were not read.

# Sources

- https://researchonline.lse.ac.uk/id/eprint/22217 — Bröcker and Smith, "Increasing the Reliability
  of Reliability Diagrams" (Weather and Forecasting 22): per-bin consistency bars are the standard
  way to say whether a dot is beyond luck, which is the chart's grey bars and D89's level. Primary;
  read as a search summary, not the paper.
- https://proceedings.mlr.press/v151/roelofs22a.html — Roelofs et al., "Mitigating Bias in
  Calibration Error Estimation" (AISTATS 2022): the binned calibration error is biased in small
  samples, most for a perfectly calibrated forecaster; why a 20-answer weekday score sits under
  the rating. Primary; read as a search summary.
- https://developer.apple.com/design/human-interface-guidelines/design-principles — "Be clear and
  direct"; the only HIG point in play, since both items change words and no control. Read as a
  search summary; the page itself was not opened.
- Repo: the files and lines cited inline; `docs/design/research/coach-next-2026-11.md` (the figures
  reproduced); `HANDOFF.md` "Known and left"; `docs/PRIVACY_POLICY.md:217-230`.
- No comparable app's handling was researched: the question is internal consistency and a
  statistical test, and no market claim is made.

# Needs you

- [ ] **The new sentences** (his copy): "Furthest off: Finance. Too sure at 80–100% and too
  cautious at 60–80%."; "On average you said about 75%, and 11 of 22 happened."; "This year, no
  clear lean in any one range. You said about 67%, and 80% happened."; Trends' "overconfident on
  average". Before the builder starts on mobile-ui.
- [ ] **3.5, the chart's "well calibrated overall"** also needing the average within 5: yes or no.
  Before A1 is built.
- [ ] **D90's strictness**: the central 80% (2–4% false positives for a calibrated person, up to
  18% for someone consistently off) or stricter; and whether the weekday card is kept (option A)
  or dropped (option B). Before A2 is built.
- [ ] **Deploy `coach`** (`npx supabase functions deploy coach`) once A1 and A2 merge: his only.
  Either side of the 1.3.0 build; best the same day, since it also gates live 1.2.x builds.
- [ ] **A record audit of this pass** (`record-auditor`, as the plan asks) and the policy
  auditor's answer on `read`, before the build.

# Not verified

- Every file and line count is an estimate; no builder scoped it.
- The simulation: the engine's scoring code through a transpiled copy, a perfectly calibrated or
  uniformly overconfident person, confidences uniform over 55–95%, answer days uniform. Real
  records cluster differently; no real-user data exists. Not run through Jest or `check.sh`.
- How often the cancelling, same-way-tilt and thin-range cases occur in real records.
- The fixture table's "Today" and "After" columns: the ranges, pooled figures, today's Furthest
  off and today's Coach direction were computed by the engine copy; what each screen then words
  was read from the code, not rendered.
- The validators were read at the places that use `direction` and the pattern gates, not end to
  end (client lines 897–1690 and 1880 on, server 906–2140, were not read). "An old server drops
  unknown fields" rests on `parseContext` (`contract.ts:263-292`) alone. `index.ts` was searched,
  not read.
- What the model writes once it is given `read`, and how many cards a `mixed` or `no_lean`
  category costs: no live call was made.
- Old builds: they keep the pooled Coach read whatever is deployed.
- How any changed line fits at 320 pt, at the largest Dynamic Type, in VoiceOver, on the iPhone or
  the simulator: nothing was run on a device.
- Persona effects are reasoning from the profile's index rows; `docs/personas.md` was not read and
  no persona was played.
- The three external sources were read as search summaries only.
- `WrappedCategory.direction` and `PeriodStat.direction` look unused by any wording; I searched
  `src/components/share` and `TrendsPanel.tsx`, not every file.
- `docs/design/DESIGN_SYSTEM.md`'s voice section was not re-read for this pass; the new sentences
  reuse decided words and follow D76 as CLAUDE.md states it.
