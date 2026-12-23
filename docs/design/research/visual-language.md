# Visual language and interaction research (2026-09-25)

Compacted 2026-12-23; the full text (proposals, HIG excerpts, the source index) is in git at 7bb80c9. What was decided from it
is built and lives in [`../DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md) and [`../UI_ROADMAP.md`](../UI_ROADMAP.md), which win. Its
early proposals (indigo brand, SF Rounded, "Lens" emblems, a weekly streak, confetti) were replaced: D33, D80, D17. Kept here:
the evidence.

## 1. Apple platform rules it rests on

- **Liquid Glass** is for controls and navigation: "Don't use Liquid Glass in the content layer"
  ([Materials](https://developer.apple.com/design/human-interface-guidelines/materials)). One tinted primary action per
  screen; no colour behind several controls ([Color](https://developer.apple.com/design/human-interface-guidelines/color)).
  iOS 27 lets people set glass from clear to fully tinted, so never rely on its translucency for legibility.
- **Tab bars** navigate, never act; single-word labels; never disable or hide a tab
  ([Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars)).
- **Sheets:** a scoped task, grabber, swipe to dismiss, confirm unsaved changes, Cancel leading, Done trailing
  ([Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)).
- **Type:** body 17 pt, minimum 11 pt, no light weights, keep the hierarchy as text scales. **Haptics:** documented meanings,
  causal, optional. **Motion:** purposeful, brief, optional, not on frequent interactions. **Charts:** a takeaway title, never
  colour alone, explain the axes.
- Apple Design Award winners 2024–2026 share one focused idea, one humane hero metric, an ownable voice on native controls,
  and accessibility as a feature (Gentler Streak, Tide Guide, Moonlitt, Guitar Wiz).

## 2. Showing the score, the curve and uncertainty

- **Counts beat percentages for lay readers:** visual aids raised correct answers from 26% to 51% with natural frequencies, 14%
  to 28% with probabilities ([Frontiers 2015](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.01473/full)).
- **Frequency-framed uncertainty wins** (quantile dot plots, hypothetical outcomes;
  [Padilla, Kay & Hullman 2022](http://space.ucmerced.edu/Downloads/publications/Uncertainty_Visualization_Padilla_Kay_Hullman_2022.pdf),
  [Kay et al. 2016](https://dl.acm.org/doi/10.1145/2858036.2858558)). Capped error bars are read as highs and lows: use soft bands.
- **Showing uncertainty barely costs trust,** numeric ranges least
  ([van der Bles et al. 2020](https://www.pnas.org/doi/abs/10.1073/pnas.1913678117)). Verbal probability words vary widely:
  keep the number first ([arXiv 1901.09686](https://arxiv.org/pdf/1901.09686)).
- **Reliability diagrams need noise context:** Bröcker & Smith's consistency bars
  ([2007](https://journals.ametsoc.org/view/journals/wefo/22/3/waf993_1.xml)), the chart's grey luck bars.
- **Gauges are a poor hero** (Few's bullet graph): a stat and a linear bar instead.
- **Honest endowed progress:** 19% to 34% completion for the same effort
  ([Nunes & Drèze 2006](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=991962)); effort speeds up near a goal
  ([Kivetz et al. 2006](https://journals.sagepub.com/doi/abs/10.1509/jmkr.43.1.39)).
- Superforecasters' mean gap was about 0.01, about 99 on this app's scale; a one-hour training's effect lasted a year
  ([AI Impacts on GJP](https://aiimpacts.org/evidence-on-good-forecasting-practices-from-the-good-judgment-project/)).

## 3. Badges, streaks, celebration

- Badges raise activity ([Hamari 2017](https://research.aalto.fi/en/publications/do-badges-increase-user-activity-a-field-experiment-on-the-effect/)).
  Informational feedback supports motivation, controlling rewards undermine it (Deci, Koestner & Ryan 1999): show the receipt.
- Broken streaks drive people off, less when they can be repaired
  ([Silverman & Barasch 2023](https://academic.oup.com/jcr/article-abstract/49/6/1095/6623414)). Duolingo: two streak freezes
  +0.38% daily actives; separating streak from daily goal +3.3% day-14 retention
  ([Improving the streak](https://blog.duolingo.com/improving-the-streak)).
- Full treatment only for rare moments (the Warm-up result, the unlock, a new badge); Yes and No get identical feedback.

## 4. Share cards

- Wrapped 2025: 200M+ users, 500M+ shares in a day; it shows the user, not the brand. Wordle spread on a spoiler-free text grid.
  16Personalities spreads on a compact identity code. Strava's paywalled recap drew backlash: never paywall a shareable.
- Formats: 1080 × 1920 for stories with key content at y 250–1580; 1080 × 1440 (3:4) for posts and messages; 1200 × 630 for link
  previews; plain text with one square per range. Never prediction titles.

## 5. Onboarding and paywall

- Trials of 17–32 days convert at 42.5% median against 25.5% for four days or fewer; 55% of trial cancellations happen on day 0;
  freemium 2.1% against hard paywalls 10.7% at day 35 ([RevenueCat 2026](https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026)).
- Apple rejects toggle paywalls since January 2026 (3.1.2;
  [RevenueCat](https://www.revenuecat.com/blog/growth/rip-toggle-paywall)). The honest timeline gave Blinkist +23% conversion and
  −55% complaints ([Growth.Design](https://growth.design/case-studies/trial-paywall-challenge)). A trial on one plan steers people to it.
- Visual or copy-only paywall tests win least often, 34.6% ([Adapty](https://adapty.io/blog/high-performing-paywall-2026/)).
