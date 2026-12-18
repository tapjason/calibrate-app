# Insights' layout: three designs and a mock A/B test, 2026-12-18

Raw findings behind D95. Where they differ, `CLAUDE.md`, `DESIGN_SYSTEM.md` and `UI_ROADMAP.md` win.

## The request

The owner, 2026-12-18 (note #76), after build 29's phone checks: the chart should lie "directly under the
numbers so the natural opening of the page has as little word clutter as possible"; then: "Run 2-3 different
designs and run some mock AB testing please. I think the insights page is the most essential feature apart
from the prediction logging aspect. Make sure this aligns well with popular apps and adheres to a minimalist
style." He also asked that UI design work always get a mock A/B test from now on (the main session's memory).

## The three designs (unlocked rating only; the calibrating state was not changed in any)

- **A, chart first.** Number, bar, the points line as the link to How scoring works, since last week, the
  chart's title, the chart; the counts sentence under the chart; the scored count and "More about your record"
  at the end of the record, above Share. Branch `proto/insights-a` (built with tests, full check passing).
- **B, verdict first.** The chart's title as the headline (`title2`), a small "87 your rating ›" link row, the
  chart; the bar, the points line and since last week under the chart. Branch `proto/insights-b` (prototype,
  tests not updated).
- **C, two pages.** A segmented control, Overall | Categories; Overall is A without the categories, Categories
  is the badge rows; Share, the Coach and Trends under both. Branch `proto/insights-c` (prototype, tests not
  updated).

## What comparable apps do (design-analyst, 2026-12-18)

Read fresh: Strava's, Oura's and Whoop's pages, Apple's HIG (Charting data, Segmented controls, Disclosure
controls, Tab bars), NN/g (Tabs, Used Right; Mobile accordions; Synthetic users). The other apps are from
general knowledge, and every word count was an estimate.

- The common order is a number, at most one status line, then the chart; the explanation sits at the page's
  bottom or behind a tap (Apple Health's "About", Robinhood, sleep apps). Segments choose a time range, not a
  section.
- Ready-made one-line insights sit high (Strava's summary under the stat box); opt-in assistants sit out of
  the flow (Oura Advisor, Whoop Coach). The Coach is opt-in and sends nothing until tapped, so it stays below
  the categories.
- B puts a non-finding ("No clear lean overall yet") or a 53-character two-sided sentence in the largest type
  on the page. C is against HIG's use of segments and hides the categories, the app's core value.

## The mock A/B test

**Method.** Web build, 402 × 874, light. Each design captured on three records: `long-time` (a one-sided lean,
"You're overconfident at 80–100%", rating 87), and two new playtest profiles, `two-sided` ("You're too sure at
80–100% and too cautious at 40–60%", 83) and `no-lean` ("No clear lean overall yet", 93). Each page was cut
into phone-sized screens. Nine simulated users (Sonnet agents, one persona each from `docs/personas.md`, no
access to the repo) saw all three designs under neutral letters, three personas per record, the order rotated
so each design came first three times. Tasks: what the first screen says about you; where you would tap to
learn what the rating means; find your worst category; where you would share from; are you doing well; rank
the three; which is calmest on opening. Captures and answers: `.tooling/ab95/` (git-ignored).

**Result.**

| | A, chart first | B, verdict first | C, two pages |
|---|---|---|---|
| Ranked first | **6** | 0 | 3 |
| Ranked last | 0 | **8** | 1 |
| Points (2 / 1 / 0) | **15** | 1 | 11 |
| Calmest on opening | 0 | 2 | **7** |
| Clutter, 1 calm to 5 crowded (mean) | 2.1 | 2.3 | **2.0** |
| Understood, 1 lost to 5 clear (mean) | **4.3** | 3.2 | 4.0 |
| Found the way to "what does the rating mean" | 9 of 9 (3 called it a guess) | 9 of 9 (7 called it small, easy to miss or a guess) | 9 of 9 |
| Found the worst category | 9 of 9, one scroll | 9 of 9, one scroll | 9 of 9, one tap |

| Persona | Record | Ranking | Calmest |
|---|---|---|---|
| Maya | one-sided | A, C, B | C |
| Priya | one-sided | A, B, C | B |
| Rosa | one-sided | A, C, B | C |
| Ben | two-sided | C, A, B | C |
| Ravi | two-sided | A, C, B | C |
| Tomás | two-sided | A, C, B | C |
| Noor | no lean | A, C, B | B |
| Destiny | no lean | C, A, B | C |
| Grace | no lean | C, A, B | C |

**What they said.**

- **B:** all nine said the rating was small, buried or an afterthought, and that the points line and since
  last week were cut off from the number they explain. Grace did not understand "No clear lean overall yet" as
  a headline (understood: 2 of 5); Noor read its "yet" as bad news to come; Rosa read the overconfident
  headline as a telling-off with nothing to screenshot; Tomás called a verdict before its figure an
  overstatement.
- **C:** the three who put it first are the ones who read least (Ben, Destiny, Grace): a short first page and
  a switch with words. Eight of nine, those three included, said they might never tap Categories or disliked
  the tap; Share and the Plus card repeat on both pages.
- **A:** number, meaning, chart "in the order I'd read my own numbers" (Tomás); the sentence link was found by
  all nine.
- **In every design:** "Show the counts" and "How to read this chart" do not look like controls (Ben, Ravi);
  Share is a long way down (Noor, Rosa, Grace, Destiny); the counts sentence under the chart is dense (Ben,
  Maya, Rosa); "too sure" in the title against "Overconfident" on the chart (Ravi, Grace); the Plus card is
  long.

**What this cannot tell us.** The users are simulated: a model reads every word of a screenshot, so a glance
is not a glance, a chevron is always noticed, and nine answers are hypotheses, not measurements (NN/g on
synthetic users; a 2026 preprint found model first clicks differed from people's in about half of tasks). No
scrolling feel, no Dynamic Type, no VoiceOver, no native layout, no retention.

## Decision

**A** (D95), with one change the panel asked for in every design: the two folds under the chart take the app's
fold component, chevron included. Not adopted: B (fails whenever the read is not a clean one-sided lean, and
demotes the number people look for); C (hides the categories). Left for the owner as separate questions:
Share's distance down the page (its place is his notes #9 and #10); one wording for "too sure" and
"Overconfident"; the Plus card's length.
