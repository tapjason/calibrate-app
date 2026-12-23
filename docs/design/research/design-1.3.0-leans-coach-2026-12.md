# Design pass: 1.3.0 items A1 (apply D89) and A2 (a luck gate for the Coach's drift and weekday cards)

Compacted 2026-12-23; the full text is in git at 7bb80c9. Written 2026-12-10, built in 1.3.0 (D89, D93). Where
`design-1.3.0-audit-rulings-2026-12.md` differs, it wins. "Simulated" rates come from the engine's own scoring code
under stated assumptions, not real users. Section numbers are the original's.

# A1. Apply D89

## 1. What read pooled before

One lean test everywhere (`classifyDirection` over `chanceRange`, `LEAN_MASS` 0.8); what differed was what it ran
on. The chart, its title, Today, the share card and trivia read range by range. Pooled: Furthest off, the Coach
context's `direction`, the recap verdict (two cases) and the Trends row (one). The Warm-up is pooled over its ten by
design (D36) and says so.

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

3.1: the pure read lives in `src/engine/read.ts` and derives the pooled figures from the same buckets.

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

**In the validators** (client and server in lockstep): `mixed` equals neither a lean nor `calibrated`, so
over, under, comparison, close, no-lean and miss wording all drop; close wording needs `read` absent or
`close`; said beside happened never for `mixed`. The server accepts `read` only as one of the three values and
only beside `calibrated`, else 400. `read` absent means a build before 1.3.0 and that build's rules. A fourth
`direction` value was rejected: the old server answers 400 to one it doesn't know, while it drops an unknown
field silently.

**Left open, known:** the prompt orders leaning categories by the pooled gap, Furthest off ranks by the
range's, so the Coach's first card and Furthest off can name different categories. Closing it needs the ranges
(D81 b).

### 3.4 The recaps (weekly and yearly) and the Trends row

"Well calibrated" may be said only in row 3a: at least one range with 10, none leaning, every such
range within 5 whole points, and the averages within 5 too (the recap prints the averages, D57).

`wrappedCopy.ts` `verdictLine`:
- The pooled lean: only when the read's kind is `pooled` (row 4a). Words unchanged:
  "This year, you ran overconfident — 75% confident on average, and 50% happened." "On average"
  already says it is pooled.
- Row 3b with the pooled answers beyond luck: today's fallback sentence "On N answers, luck often
  moves it that far." would be false. NEW: "This year, no clear lean in any one range. You said
  about 67%, and 80% happened." Row 3b otherwise: the two existing `noLean()` sentences.
- "well calibrated" needs kind `calibrated` and `close`; kind `pooled` gets `noLean()`
  ("This year, no clear lean. You said about 75%, and 73% happened.").

`TrendsPanel.tsx` `rowRead`:
- A pooled lean only for kind `pooled`, worded NEW "overconfident on average" (two words; check the row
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

## 5. Storage and options

Every read is derived on render: nothing to migrate, and no rating, score, badge, count or streak changes. Not
adopted: keeping `read` on the phone only (more cards written, then dropped unseen); sending each category's ranges
to the Coach (D81 b: policy §3 first).

# A2. A luck gate for the Coach's drift and weekday cards (D81 a)

## 1. The two cards

A drift is a category's newer half's score minus its older half's, 20 in each half. The weakest weekday is the
lowest-scoring answer day with 20 answers. Neither had a test for luck, so the noise started at 40 in a category and
at 20 on a day.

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

When no card clears, nothing replaces it: the panel's existing empty lines show.

Existing fixtures were re-based to bigger halves or drifts, never loosened. Not adopted: dropping the weekday card;
an on-phone shuffle test (no validator can check it).

# Sources

- Bröcker and Smith, "Increasing the Reliability of Reliability Diagrams": https://researchonline.lse.ac.uk/id/eprint/22217 (search summary).
- Roelofs et al., AISTATS 2022, small-sample bias of the binned calibration error: https://proceedings.mlr.press/v151/roelofs22a.html (search summary).
- `coach-next-2026-11.md` (the figures reproduced here).
