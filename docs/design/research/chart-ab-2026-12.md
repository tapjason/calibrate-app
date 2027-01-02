# Insights' chart: three designs and a mock A/B test, 2026-12-22

Raw findings; nothing here is decided. Where they differ, `CLAUDE.md`, `DESIGN_SYSTEM.md` and `UI_ROADMAP.md` win.
The page with every capture: `chart-ab-2026-12/review.html` (images and two recordings beside it, committed
this time: the 12-18 test's captures were git-ignored and stayed on the owner's machine).

## The request

The owner, 2026-12-22: colour the range counts and the counts list by the chart dot's colour; a condensed
counts view once a range passes one row; three options to make the chart "more easily interpretable, concise",
with A/B testing; alternatives to the badge format and whether to keep badges; colours for categories; whether
the folds want an animation.

## What was built (prototypes, commit 8872753, development web builds only)

A switch, `protoVariant(key)` (`src/components/ui/protoVariant.ts`), reads `proto.<key>` from localStorage;
with none set Insights renders as before (full check passing, 299 suites, 7,932 tests). To be removed once a
design is chosen. The chart's inline lean-colour rule moved to `src/components/stats/rangeLean.ts`, which stays.

- `chart`: `a` tidy scatter (no joining line, no tints, "too sure" / "too cautious" beside a leaning dot);
  `b` rows, one per range, a ring for what you said, a dot for what happened, the luck capsule, "40 of 61",
  replacing the chips (`ProtoChartRows.tsx`); `c` the gap, signed bars around "As often as you said",
  replacing the chips (`ProtoChartGap.tsx`).
- `chips = m`: a mark in each range chip in its dot's colour.
- `counts`: `y` one row of dots always (scaled), the gap to the expected marker coloured, the lean word in the
  row; `z` dots while they fit one row, an exact bar past it.
- `fold = anim`: chevron turn, height over 220 ms, fade (`FoldBody.tsx`).

## The mock A/B test

Web build, 402 × 874, light. Nine simulated users (Sonnet agents, one persona each from `docs/personas.md`,
images only), three per record (`long-time`, `two-sided`, `no-lean`), designs under neutral letters, the order
rotated. Sam's set went through a deuteranopia filter.

| | Today | A, tidy scatter | B, row by row | C, the gap |
|---|---|---|---|---|
| Ranked first | 0 | 1 | **8** | 0 |
| Ranked last | 7 | 0 | 0 | 2 |
| Points (3 / 2 / 1 / 0) | 2 | 13 | **26** | 13 |
| Easiest at a glance | 0 | 0 | **8** | 1 |
| Most trustworthy | 0 | 1 | **8** | 0 |
| Understood, 1 to 5 (mean) | 2.8 | 3.2 | **4.2** | 3.1 |
| Clutter, 1 calm to 5 crowded (mean) | 4.2 | 3.0 | **1.9** | 3.3 |
| Seconds to get it, own guess (median) | 30 | 20 | **10** | 20 |

Rankings: Priya B C A T · Tomás A B T C · Sam B C A T · Ben B C A T · Ravi B A T C · Rosa B C A T ·
Noor B A C T · Destiny B C A T · Grace B C A T.

- **Today:** six read the joining line as a trend over time; on the no-lean record it contradicted the title.
- **B:** receipts beside each row; needs no colour. To fix: the ring hidden under the dot when said and
  happened match (5); the legend's black dot against coloured dots (3); nothing says what the grey shape is
  (all guessed, 8 roughly right); only 0, 50, 100% on the scale (Tomás); the key's text is the scatter's; the
  "No scored answers under 40%" line lived in `CoverageRow` and is lost.
- **C:** +30 / −30 read as marks gained and lost (4); the zero line's label covered; no unit.
- **A:** Tomás's first; "maths class" for Destiny and Grace; the label lands on a neighbour's capsule.

**Chips:** marked 5, plain 4 (colour alone, no key: Sam, Ravi, Grace; "it grades each range": Noor).
**Counts:** first K 1, L 4, M 4; last K 4, L 2, M 3; points 6 / 11 / 10. L's "each dot is 2" is inexact
(Priya, Tomás); M mixes two drawings (Sam, Ravi, Grace, Noor). All nine read the orange stretch as the shortfall.

## Recommendations (the owner's calls)

1. Chart: B for 1.4.0 with the fixes above, the scatter (A) one tap away. Sooner and cheap: drop the joining
   line from today's chart.
2. Chips: moot under B; with the scatter, marks plus one key line.
3. Counts: one drawing per list, dots when every range fits a row, bars for all once one doesn't (not yet
   shown to a panel).
4. Folds: fine as they are; if polish is wanted, chevron turn and a 180 ms fade-in only, closing instant,
   Reduce Motion unchanged; no height animation (fractional frames far down a page, `lastLineSlack`).
5. Badges (design-analyst): keep medals; add one line per medal in How scoring works → Badges saying what it
   means (Silver within 30 points on average, Gold 15, Platinum 10, luck allowed for); wording to the record
   auditor first. Not adopted: trust words, levels, the score alone, a lean label, a correction, grades, rings.
6. Category colours (design-analyst): no. Six muted candidates fall under the validator's line against the
   lean hues and each other (an approximate script, not the project's validator); D39's categories are
   unbounded; D40's emoji or photo already serves recognition.

## What this cannot tell us

Simulated readers: every word of a screenshot is read, times are guesses, nine answers are hypotheses. Nothing
native, no large text, no VoiceOver; dark and the colour-blind filter on the demo record only. The fold
recordings are about 17 frames a second from the web build.

## The second round, 2026-12-23: a palette for the ranges, and the counts list

**The owner's answers (12-22):** B goes into 1.3.0 ("poor UI choices as blocking at this point"); the joining
line comes off; "it is a good design choice to add color coding for the dots. The color range spectrum for
confidence ranges should also be clearer and use a common palette which signifies range, run AB testing and UI
research"; he likes the chevron cue and asked where else such a cue fits.

**Research (design-analyst).** Lightness carries order and hue carries kind; hue here is already the lean, so
only lightness is free. Three five-step ramps were measured against the lean marks with an approximate script
(Machado simulation, OKLab × 100; not the project's validator; pass 8 colour-blind, 15 normal): an ink ramp
(worst 4.1, its mid steps 1–3 from the under-10 grey), a plum ramp (6.8), viridis (2.1; three of its five steps
are lean hues). None passes. Recommended: no range palette.

**The test.** Same method as the first round (nine simulated users, three records, neutral letters, rotated
order, Sam's set filtered), five arms on the row chart: no palette; a 4 pt bar at each row's edge in an ink
ramp, a plum ramp, viridis; and no range colour but a key line for the dot colours.

| | Dot-colour key | No palette | Ink bar | Plum bar | Viridis bar |
|---|---|---|---|---|---|
| Ranked first | **7** | 2 | 0 | 0 | 0 |
| Ranked last | 0 | 0 | 0 | 0 | **9** |
| Points (4 / 3 / 2 / 1 / 0) | **34** | 29 | 16 | 11 | 0 |
| Understood, 1 to 5 (mean) | **4.2** | 3.7 | 3.2 | 3.0 | 2.3 |
| Clutter, 1 calm to 5 crowded (mean) | 3.6 | **1.9** | 2.7 | 3.1 | 4.1 |

Rankings (K key, N none, I ink, P plum, V viridis): Priya K N I P V · Tomás K N P I V · Sam K N I P V ·
Ben N K I P V · Ravi K N I P V · Rosa N K I P V · Noor K N I P V · Destiny K N I P V · Grace K N P I V.

- **Viridis:** read as grades by all nine (yellow a warning on 0–20%, green "good", blue "too cautious"); a
  blue bar beside a green dot. **Ink and plum:** "darker is more serious", "more answers" or "how sure",
  nobody certain; the black bar looked like the "what you said" tick (Ben, Ravi, Noor); Sam's filtered plum
  read as blue, "too cautious".
- **The key:** the only arm that says what green and grey mean; without it green was read as "good" or
  "correct" (Tomás: "which overstates it"). Its faults: two identical grey dots, "what happened" and "under 10
  answers" (8 of 9); entries for colours not on the chart (4); two lines of key before the chart.
- **Counts list** (one row of scaled dots / dots then bars / one drawing per list): first 2 / 0 / **7**.
  "Each dot is 2" can't show 53 or 61; a list that changes drawing halfway reads as an error.

**Built from it (D98, D99):** no range palette; the legend's second line, "What happened:", names only the dot
colours drawn (so no duplicate grey dot and no unused entries), once the rating is unlocked; the counts list is
one drawing per list with the gap to the expected mark in the lean's colour. The trimmed legend is the winning
arm with its faults removed and was not itself shown to a panel.

**Motion (design-analyst).** The same cue on every fold and on the "Saved, due …" pill (built, D97). Later,
after a look on the phone: a sliding highlight on segments, Save's enabling, rows appearing under a switch,
Coach cards arriving. Not: Resolve's lines (a badge taken back never animates; Yes and No identical), chips,
link rows, the confidence control, the paywall's price, the lock.
