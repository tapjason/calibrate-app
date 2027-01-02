# Fairly Sure — Design System

**Scope:** for anyone changing `app/**` or `src/components/**`. This file governs how the app looks, moves and reads, and decides its on-screen copy (one example per string; the copy files named here and their tests hold every variant). `CLAUDE.md` governs what the app does and wins a conflict (then fix this file). A rule that would change behaviour is tagged **Proposed** and needs the owner's sign-off as a [`UI_ROADMAP.md`](UI_ROADMAP.md) §2 row first; none is tagged now. History: the D rows and `BUILT_LOG.md`. Research: [`research/`](research/).

**In code:** tokens in `src/constants/theme.ts`; `theme.test.ts` pins every recorded contrast pair (WCAG 2.x). No hex literal in `app/` or `src/components/` outside `BADGE_META` and `cardThemes`.

---

## 0. Non-negotiables (read this if nothing else)

1. **No new hex literals in components.** Import from `@/constants/theme`; migrating an existing literal, raw font sizes too, is in scope in any file you touch.
2. **One hero per screen:** at most one display-size number, never a countdown. Progress to unlock is a segmented bar or ring, not a numeral.
3. **Never present noise as a number.** A provisional score renders as calibrating or progress, never a headline figure.
4. **Yes and No look and feel identical:** same animation, haptic and neutral colour. Green means *calibrated*, never *correct*; red never marks an outcome.
5. **Colour is never the only channel:** every semantic colour comes with a word, shape or position. Categories get icons, not colours (a person's own icon, D40, never carries a meaning).
6. **Ink is chrome, colour is data** (D33): the brand has no hue, so colour means over, under or on the line. Nothing else carries a hue except the destructive red, the caution amber, the medals' gold (Gold and Platinum, D80) and Google's mark on its sign-in button (§2.4); `theme.test.ts` holds the rest near-neutral.
7. **Text contrast ≥ 4.5:1**, UI/graphic contrast ≥ 3:1, no text under 11 pt, tap targets ≥ 44×44 pt.
8. **Every animation respects Reduce Motion**; every haptic has a visual twin.
9. **Liquid Glass on the navigation layer only** (tab bar, toolbar buttons, sheet chrome), never on cards, charts or share cards.
10. **Nothing shareable is paywalled, and no empty Share screen:** the Warmup result is the Day-0 card.
11. **Install native packages with `npx expo install`, never `npm i`** (§9).

---

## 1. Principles

- **Identity leads, the number is the receipt:** "Gold in health" first, left-aligned and large; the rating under it; the chart is the proof.
- **Honest about uncertainty:** calibrating states, labelled regions, ranges as soft bands, counts one tap away.
- **Reward honesty, not correctness** (D23). **No guilt:** misses and ended streaks are never red, never animated.
- **Craft in the frequent path**, celebration only at milestones (§6.2).
- **Native first, easy before minimal:** real tab bar, sheets, SF Symbols, system haptics; every control carries a word and stays visible; no gesture-only action; a familiar platform pattern beats a clever one.
- **Don't move the furniture after launch:** structural changes land before a public release.

---

## 2. Colour

### 2.1 Actions and selection (ink — matches the icon and splash)

| Token | Light | Dark | Use | Contrast |
|---|---|---|---|---|
| **`action`** | **`#15171B`** | `#F2F3F5` | primary CTA fill, the "+", a switch that's on, a selected chip's fill, a selection border | `onAction` on it 17.9:1 / 16.2:1 |
| `actionPressed` | `#3A3D45` | `#C9CCD2` | a pressed CTA | |
| `onAction` | `#FFFFFF` | `#15171B` | text and icons on an `action` fill; a switch's thumb | |
| `actionText` | `#15171B` | `#F2F3F5` | tappable text on canvas or surface | 16.3:1 / 17.3:1 on canvas |
| `selectedFill` | `#E3E5E9` | `#2A2D33` | a quiet chosen state: a selected plan, a checkpoint row, the Coach box | |
| `selectedText` | `#15171B` | `#F2F3F5` | text on `selectedFill` | 14.2:1 / 12.4:1 |
| `emphasis` | `#C9CCD3` | `#454952` | highlighted but not chosen: a checkpoint's edge, a gauge's track, a row's scale | decorative |

One filled primary action per screen. Selected chips are ink-filled too, with the bolder weight: choices, not actions. Tappable text has no hue, so it is semibold and says what it does; a link row that opens a sheet may be regular weight with a trailing `chevron.right`.

### 2.2 Neutrals (cool graphite)

| Token | Light | Contrast | Dark | on dark `canvas` / `surface` |
|---|---|---|---|---|
| `canvas` | `#F3F4F6` | — | `#0E0F12` | — |
| `surface` | `#FFFFFF` | — | `#18191D` | — |
| `surfaceSunken` | `#E9EBEE` | — | `#222429` | — |
| `hairline` | `#DDE0E5` | decorative only | `#2D3036` | decorative |
| `controlBorder` | `#858993` | 3.50:1 on white, 3.18:1 on canvas, 3.07:1 on `cautionBackground`; 2.93:1 on sunken, 2.78:1 on `selectedFill` | `#6E727C` | 3.98 / 3.65; 2.87:1 on `selectedFill` |
| `textPrimary` | `#15171B` | 16.3:1 on canvas | `#F2F3F5` | 17.26 / 15.82 |
| `textSecondary` | `#4B4F58` | 7.46:1 on canvas | `#B4B8C0` | 9.64 / — |
| `textTertiary` | `#646873` | 5.06:1 canvas, 4.66:1 sunken, 4.42:1 `selectedFill` (an edge there, not text); ≥ 4.6:1 as the luck bars' outline on the scatter's tints (D47) | `#8D919B` | 6.07 / 5.57 |
| `destructive` (sign-out, delete only) | `#C4271C` | 5.75:1 on white, 4.81:1 on sunken | `#FF6B5E` | — / 6.29 |
| `cautionText` / `cautionBackground` (account deletion's warning only) | `#7E4600` / `#FBEFD6` | 6.67:1 | `#F5C77A` / `#2A1C06` | 10.5 |

`controlBorder` is never an edge on `surfaceSunken` or `selectedFill` (under 3:1): a control on a sunken card or track, or on the checkpoint tint, takes a `textTertiary` edge (`onSunken` on `Button`). The Lens emblem's own (§7.4), light then dark: `emblemMid` `#5B5F69`, `#9EA2AB` (Silver); `emblemDeep` `#15171B`, `#F2F3F5` (Gold; Platinum's gradient start); `emblemMark` `#FFFFFF`, `#15171B` (diagonal and bezel on a filled face).

### 2.3 Calibration semantics (Okabe-Ito derived, colour-blind validated)

Cool = underconfident, warm = overconfident, green = on the line.

| Role (tokens) | Chart mark (≥3:1) | Text on white | Dark: text on a dark card; mark |
|---|---|---|---|
| over (`overMark`, `overText`) | `#D55E00` (3.87) | `#B84E00` (5.09) | `#F28A4B` (7.31); mark `#E06B20` |
| under (`underMark`, `underText`) | `#0084C7` (4.10) | `#006C9E` (5.77) | `#5CB4EC` (7.90); mark `#2D96D8` |
| calibrated (`calibratedMark`, `calibratedText`) | `#009E73` (3.42) | `#00785A` (5.48) | `#3CC79A` (8.44); mark `#14A87B` |
| too few (a range under 10, D58) | `textSecondary` (chart dot) | no lean word | a card theme's `muted` |
| `medalGold` (Gold's and Platinum's hairline and bezel, Platinum's gradient) | `#B7791F` (graphic) | Gold's badge chip `#6B4510` / `#F7ECD3` (7.20) | `#E8B64C`; dark chip `#E8B64C` / `#2A1E08` (8.72) |

A lean is said in words and marks, never a tinted chip. Lean colours sit on `canvas` and `surface` only: in light never a mark on `surfaceSunken` or `selectedFill` (`calibrated` 2.86:1 / 2.71:1), nor lean text (`over` 4.26:1 / 4.03:1); on dark `surfaceSunken` marks measure 4.65:1 (`over`), 4.78:1 (`under`), 5.11:1 (`calibrated`), text ≥ 6.29:1. Over the scatter's tints or a grid line, words take a canvas halo (§7.2). **Confidence ranges have no palette** (D99): a range is its position, label and order. Colour-blind check (Machado 2009, OKLab ×100): worst ΔE 11.0 light and dark; pass is 8 colour-blind, 15 normal.

### 2.4 Rules

- Outcome (Yes/No) = filled vs hollow **ink** glyph (`checkmark.circle.fill` / `xmark.circle`), never green/red.
- The hero score numeral is always `textPrimary`; colour goes to the *direction* of miscalibration, never good/bad.
- Categories: symbol (§5) or the person's own icon (§7.24), with the label. No category colours (D99).
- **A third-party mark keeps its colours.** "Continue with Google" (sign-in only): the four-colour G (`googleBlue` `#4285F4`, `googleGreen` `#34A853`, `googleYellow` `#FBBC04`, `googleRed` `#E94235`, both appearances) on Google's Light theme in light (`googleButtonFill` `#FFFFFF`, `googleButtonStroke` `#747775`, `googleButtonText` `#1F1F1F`, pressed `#E9E9E9`) and Dark theme in dark (`#131314`, `#8E918F`, `#E3E3E3`, pressed `#282829`), label in the system font like Apple's. `theme.test.ts` exempts exactly the four G tokens. Apple's button stays first, same size.
- **Appearance** (D84): the phone's (`userInterfaceStyle: "automatic"`) unless You → Appearance says Light or Dark, applied with `Appearance.setColorScheme` at launch while the splash is held, and on change; web follows the browser. Share cards keep their palettes.

### 2.5 Dark neutrals (D7: decided and built 2026-10-07, following the system setting)

Hexes and contrast in §2.1–2.3. Cool graphite, not an inversion: actions turn light with ink on them. Each `colors` token resolves where drawn (DynamicColorIOS; a CSS custom property on web), so styles made at load still switch; `themed()` does it for an off-palette colour (badge chips). Share cards never use `colors` (`LensEmblem` takes `paletteOn(card background)` there).
- **Every text style sets a colour token** (unset, RN draws black, invisible on dark). Text on an `action` fill and switch thumbs take `onAction`, never `surface`.
- **Plain values read the appearance through `useAppearance`**, never `useColorScheme` (it lost the first switch on web); React Navigation's theme is the one place a plain hex is chosen per appearance.
- Native and browser controls follow the phone: no `themeVariant` on the date picker; `color-scheme: light dark` on the web date input.

---

## 3. Typography

**Instrument Sans everywhere** (D33; `FONT_FAMILY`): numerals, header titles, tab labels, share cards and chart SVG labels included. Weights 400 · 500 · 600 · 700 only (test-held). iOS embeds them at build time (expo-font plugin, `app.json`) as the family "Instrument Sans", so `fontFamily` + `fontWeight` picks the face; web registers the same files (`src/constants/fonts.web.ts`).

| Token | Size/line (pt) | Weight | iOS style | Use |
|---|---|---|---|---|
| `display` | 64/68 | Bold | custom | unused; kept for a future hero |
| `readout` | 48/56 | Bold | custom | the rating on Today, Insights and You; the live number on a control or celebration |
| `titleXL` | 34/41 | Bold | Large Title | screen titles, verdict headline |
| `title1` | 28/34 | Bold | Title 1 | section heroes, the Warmup's read |
| `title2` | 22/28 | Bold | Title 2 | quiz prompt, card headlines |
| `title3` | 20/25 | Semibold | Title 3 | group headers |
| `headline` | 17/22 | Semibold | Headline | row titles, buttons |
| `body` | 17/22 | Regular | Body | prediction text, copy |
| `callout` | 16/21 | Regular | Callout | explanations |
| `subhead` | 15/20 | Regular | Subhead | metadata |
| `footnote` | 13/18 | Regular | Footnote | captions, chart labels |
| `caption` | 12/16 | Medium | Caption 1 | chart ticks (minimum for charts) |
| `eyebrow` | 13/18, +0.4 tracking | Semibold, sentence case | Footnote | section labels (never ALL-CAPS grey) |

- **Tabular figures** (`fontVariant: ['tabular-nums']`; `font-variant-numeric` on web) only on numbers that animate or align in a column, never a phrase. `title1` and up may take slight negative tracking (−0.4 on the identity line).
- Never Ultralight/Thin/Light. After a face change, check fixed-width spots at 320 pt (the chart rows' range labels and counts).
- Everything scales with Dynamic Type. **Capped at 1.6×** (`DISPLAY_MAX_SCALE`): display numbers and the words set with them ("day streak", the confidence gloss, "Slide to set"), text in fixed-height controls (a title in its 44 pt bar, `BarTitle`; `HeaderTextButton`; segmented tabs; swipe actions), the launch page's name, a category page's icon tile; Google's label at 1.3×. Body text and headings never.
- **No word breaks inside itself.** A one-word heading ("Calibrating") keeps one line (`numberOfLines={1}` + `adjustsFontSizeToFit`), Log's "New prediction" two; Today's identity line above 1.5× text sets a word per line and shrinks evenly till the longest fits (not for unspaced scripts). None shrink at the default size.
- **Share cards** are fixed-layout images (`CARD_MAX_SCALE`, 1.2×) with their own literal sizes (§7.5).

---

## 4. Space, radius, elevation

**Spacing (4-pt grid):** `2, 4, 8, 12, 16, 20, 24, 32, 40, 56`. Screen gutter 16 (20 on Pro Max widths); card padding 16; within a group 8–12; between groups 24; between sections 32.

**Radius (concentric: inner = outer − padding):** `xs` 6 (tick chips, tiny tags) · `sm` 10 (inputs, small chips) · `md` 16 (cards, list groups) · `lg` 24 (hero cards, sheet content) · `xl` 32 (share-card preview) · `pill` 999 (buttons, segmented controls, category chips).

**Elevation**, mostly flat:

| Level | Spec | Use |
|---|---|---|
| `e0` | no shadow; surface colour + 1 px `hairline` | default |
| `e1` | `shadowColor textPrimary`, opacity 0.06, radius 8, y 2 | cards on canvas |
| `e2` | opacity 0.12, radius 24, y 8 | toasts, dragged items |
| glass | native tab bar, toolbar "+", sheet chrome (`GlassView` regular) | never on content |

RN 0.83 supports `boxShadow` natively: no shadow library.

---

## 5. Icons

**`expo-symbols` (`SymbolView`)** on iOS, Ionicons as the web `fallback` (`src/components/ui/Icon.tsx`). Filled symbols in the tab bar. Work, health, finance, social, personal: `briefcase.fill`, `heart.fill`, `dollarsign.circle.fill`, `person.2.fill`, `person.fill`; an added category `tag.fill`; outcome yes / no `checkmark.circle.fill` / `xmark.circle`, neutral ink; Insights' tab `chart.line.uptrend.xyaxis`.

**No emoji in UI chrome or badges**; fine in the plain-text share and as a category icon the person chose (D40); the app never picks one.

---

## 6. Motion and haptics

**Reanimated 4**; every animation checks `useReducedMotion()`. **`expo-haptics`**, one fixed meaning each (`src/components/ui/haptics.ts`).

### 6.1 Vocabulary

| Name | Spec | Haptic | Where |
|---|---|---|---|
| `press` | scale 0.97, spring (damping 20, stiffness 320), ~120 ms | none | buttons, tappable cards |
| `detent` | specified, not built: numeral roll 80 ms per 5% step | `selectionAsync` per step | confidence control, pickers |
| `commit` | specified, not built: card slides into list + check draws 250 ms | `impactAsync(Light)` | save prediction |
| `resolve` | same neutral check for Yes **and** No (not built: card collapses 300 ms) | `impactAsync(Medium)` for both | Resolve |
| `reveal` | count-up 700 ms ease-out; the scatter's dots fade in, 200 ms each, 60 ms apart | `impactAsync(Rigid)` as the last dot lands | Warmup verdict (chart only, no count-up, D20), weekly Wrapped |
| `unlock` | the milestone card scales in on a spring (damping 14, stiffness 180) | `notificationAsync(Success)` | rating unlock (`MilestoneCard`) |
| `tierUp` | emblem flips on Y 600 ms, ring count increments, ≤ 40-particle confetti ≤ 1.2 s | `notificationAsync(Success)` | badge tier-up |
| `checkpoint` | card or streak row scales in on `unlock`'s spring; day count rolls up from the day before; flame 1 → 1.15 → 1 once; ≤ 40-particle confetti only at 100, 365 and each further year | `impactAsync(Rigid)` at 7 and 30, `notificationAsync(Success)` from 100, once, as it lands | a streak checkpoint |
| `disclose` (D97) | chevron turns 180° in 200 ms, either way; what opens is laid out at once and fades in over 180 ms, both ease-out; closing is instant. **Never a height** (fractional frames far down a page: iOS drops a last line, `lastLineSlack`). A body already open when first drawn doesn't fade. Reduce Motion: neither, no cross-fade | none | every fold (`FoldChevron`, `FoldBody`); the "Saved, due …" pill fades in and out, 180 ms each, inside its 3.5 s (`SavedNotice`). Not Resolve's lines, chips, link rows, the confidence control, the paywall or the lock |
| `reduced` | all of the above but `disclose` → 200 ms cross-fade; no count-up, confetti or flips; haptics still fire | as above | Reduce Motion on |

### 6.2 Celebration budget

Full treatment (animation + success haptic) for four moments: **Warmup verdict**, **score unlock**, **badge tier-up**, **a streak checkpoint from 100 days** (7 and 30: the motion, a Rigid tap, no confetti). Weekly Wrapped: `reveal`, no confetti. Everything else small and precise.

**Streak checkpoints** (7, 30, 100, 365, then yearly; D67) are the only marked streak days. The moment plays **once per local day** (`streakMomentDay`): on `StreakCheckpointCard` when an answer reached it, or on Today's streak row when a log did, Today scrolling to the row (§7.11). **One full moment per answer:** if the same answer unlocks the rating or tiers a badge up, that plays and the checkpoint card is still. Nothing while "Streak and daily goal" is off. The milestone tint stays the rest of that day.

- `notificationAsync(Success)` only for unlocks, tier-ups and a checkpoint from 100. Never for a Yes.
- **Never animate** a badge taken back (said in words, D60), an ended streak or a No.
- No sound of the app's own. Animate the *number* with the celebration, not just confetti.

---

## 7. Patterns

Behaviour is in `CLAUDE.md`; a section names its part only where the two are easy to confuse.

### 7.1 Hero score and provisional state

- **Identity on Today** (D27, D33): the share card's headline (same helper), left-aligned: the best category's 30 pt emblem, "Gold in health" in `title1` (−0.4), the contrast in `callout` beneath, indented under the words. Hidden while all are Getting started. Opens How scoring works at Badges.
- **Unlocked:** the gauge (`ScoreBar`): 4 pt `emphasis` track, ink fill, 3 × 20 pt ink needle, **no marks or caption** (D76). Then the rating in `readout` (`textPrimary`, tabular) with "your rating" on its baseline (D90), then the one-line read (`chartVerdict`) with a 10 pt dot in its direction's mark colour, the hero's one hue (none for a read both ways). On Insights the number comes first, over the bar. Today's rating opens How scoring works at Your rating.
- **Provisional:** a **20-segment bar** (`UnlockProgress`), filled = scored, hatched = on the way, hollow = to go; never a numeral ("20" reads as a score). "Calibrating" over it and **one line** (D30, D76), never split, also the bar's spoken label: before the first answer, above the bar in `headline` with nothing under, "Your first answer lands tomorrow evening. 20 scored answers unlock your rating."; after it, under the bar, "15 more scored answers unlock your rating." and the wait ("The next one comes due in 3 days."). From 5 scored, its own line above the bar (`subhead`, a chevron, opening Insights' early fold), "So far: 6 scored, 4 happened. You expected about 5. Early days." (D91), then the first look. "What does this mean?" sits under it on Insights.
- **Ghost chart** before the first dot: the scatter's frame, diagonal and labelled regions; the rows' five dashed tracks, each "none"; never an italic placeholder.
- **Give or take** (D4): on Insights a soft band on the bar, spoken with the rating ("…88 out of 100, give or take 5."); printed only in How scoring works.
- **Under the rating on Insights** (D68, D76, D95), groups 12 apart and 4 within, margins on the lines (no wrapper, so VoiceOver's order holds): the points line in `subhead` ink, "On average you're about 14 points off.", itself the link to How scoring works with `chevron.right` in `textSecondary` (content-sized, 44 pt with its slop); where perfect calibration can't be told apart, "With 20 answers, that's about as good as anyone can tell."; since last week, "About the same as last week." or "Up 4 since last week." / "Down 3 since last week." (`ratingHeadline.ts`). **What does this mean?** (`subhead` regular `actionText`, same chevron) only while calibrating. **Then the chart:** title, chart, counts sentence. "153 scored, 9-day streak" and **More about your record** close the record, after the category rows and above Share (in the summary while calibrating). All but the points line `footnote` `textSecondary`.
- **The fold** (`FoldToggle`, D94, D97): its words in `subhead` semibold ink, a 14 pt `chevron.down` in `textSecondary` after them, 44 pt with its slop, opening in place (`disclose`, §6.1). "More about your record" / "Show less" holds the Brier line and the integrity counts.
- **Brier** (D24, D35): in that fold only, from 50 (`BRIER_MIN_N`), one `footnote` line, two decimals from the engine (`brierLine.ts`): "Brier score 0.22, lower is better. Saying 64% every time, how often your calls came true, would score 0.23, so yours does better."; after a tie or a loss, one sentence on what it measures (D61). Never on Today, a card, or in `display`/`title` type.
- **Streak row** (D2, D67; `streakCopy.ts`; opens How scoring works at Your streak): a 22 pt flame, **outline** `textSecondary` until today counts, **filled** `action` after (an ended streak's outline `textTertiary`), never a hue; the count as its own figure (`title3` bold) before "day streak", spoken "12-day streak"; what today adds; three pips captioned "Today's goal" (one line from 360 pt and up to 1.15× text, else two; hidden from VoiceOver); a rest-day line (§7.9). On the milestone tint, caption and rest line `textSecondary`, a hollow pip's edge `textTertiary` (4.4:1; `controlBorder` 2.8:1).
- **Its line:** "One prediction today makes it 13"; once today counts, "Today counts. Goal: 1 of 3", then "Today’s goal met." over "Next milestone: 30 days". **Checkpoints:** the day before, as a gain ("One prediction today makes it 7: a full week"); on the day, the milestone tint (`selectedFill`, `emphasis` hairline), "7-day streak" over "A full week." and the next milestone till midnight. Names: A full week, A full month, Triple digits, A full year, Two full years… An ended streak, for a week, no pips: "Your 151-day streak ended on Thursday" / "One prediction today starts a new one" (D60).

### 7.2 Calibration chart (`RangeRows`, `CalibrationChart`)

Hand-rolled `react-native-svg`. Two drawings of the same buckets, each at most 480 pt wide: **rows** on Insights, **the scatter** on the Warm-up's result and trivia.

**The rows** (`RangeRows`, `RangeTrack`; D96). All five ranges, always, low to high, each at least 44 pt tall and 0–100% from left to right:
- **Columns**, 8 apart: the range (`subhead` semibold, 66 pt), the track, the count right-aligned ("40 of 61", `footnote` `textSecondary`). Under 120 pt of track the count drops under its range. Text here caps at 1.6×; "Show the counts" has the same numbers uncapped.
- **Marks**, on one 20 pt band: the luck bar (item 8), level, 10 pt high; a 1 pt `hairline` baseline; a 3 pt bar from said to happened and a 12 pt dot, both in the dot's colour, every dot one size; over them the tick for what you said, 2 × 18 pt `textPrimary` with 1 pt of `canvas` either side.
- **Words:** under a leaning row's gap, "too sure" / "too cautious", 12 pt semibold `overText` / `underText` on a canvas halo, kept inside the track.
- **Empty range:** a dashed `textTertiary` track and "none" in `textTertiary`; inert.
- **A row with answers is a button** (while pressed its range fades to 0.6; no fill under the marks, §2.3) opening History at that range, spoken "80–100%: you said about 87%, 40 of 61 happened, too sure. Show them."
- **Legend** above, `footnote` `textSecondary`, two lines that wrap only between items (D99): the tick "what you said" and the capsule "within luck" (once a range has answers); then "What happened:" and only the dot colours drawn, in the text share's order and words: "no clear lean", "too sure", "too cautious", "under 10 answers". It is the chart's one image element.
- **While calibrating** the dots keep their colours, but no row says a lean, on screen or aloud, and the legend is one line, its dot a grey "what happened".

**The scatter** (`CalibrationChart`; D85): axis titles "What happened" above the left edge (horizontal, over the y ticks) and "What you said" centred under the x ticks, 13 pt regular `textSecondary`; no n labels on dots; with any dot drawn, one `footnote` `textSecondary` line under it: "Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said."

**The key is folded** under both (`ChartKey`, words in `chartKeyCopy.ts`; D76): "How to read this chart" / "Hide the key", the app's fold (§7.1), closed to start, outside the chart's image element. It names only what's drawn: on the rows a clause per dot colour in them, in the legend's order (blue's says "right of it" after orange's, else "right of your line"), and no colour while the rating calibrates.

**Insights while calibrating** (D85): under the progress block, "Your chart and badges show up here once your rating unlocks.", then the fold "See what’s here so far" / "Hide what’s here so far". One filled **Share** button after the record, above the Plus card.

1. **Title = takeaway, subtitle in natural frequencies** (`chartTakeaway.ts`, D35, D37, D57, D89; Today shows the same title, nothing when there is no read). One lean: "You're overconfident at 80–100%", "You said about 88%; about 65% would have matched." (rounded to 5); it names the largest leaning gap among ranges ≥ 10, never a bigger gap inside luck. Both sides: "You're too sure at 80–100% and too cautious at 60–80%", one figure each. Inside luck: "You're well calibrated at 60–80%" only when every range ≥ 10 is within 5 whole points (`closeToSaid`), else "No clear lean at 60–80%", with the expected count ("You called 21 things 60–80% likely. 12 happened, and you'd expect about 14."). **Furthest off** (`patternCopy.ts`): first line under Category badges, `subhead` `textPrimary`, "Furthest off: finance. Of 16 finance calls at 80–100%, 9 happened." (both ways, "There, too sure at … and too cautious at …."; no range with 10, "On average you said …"); a ≥ 44 pt button with the fold chevron, unfolding in `textSecondary` what would have matched and its badge fit (D59).
2. **The scatter's regions labelled in place:** under the diagonal warm-tinted *Overconfident*, above cool-tinted *Underconfident*, the diagonal *Perfectly calibrated*. Zone words on the empty chart and once a range has 10 (D58, D63); on the Warm-up's when its verdict names a lean. Each on a canvas halo (over a tint, grid line or luck bar `over` text is 4.27:1; 4.62:1 on canvas).
3. **Dots** coloured by side (`rangeMarkColor`), unlabelled; on the scatter sized by n (radius 4–10). **No line joins them** (D96).
4. **Under Insights' chart:** the subtitle, then in `footnote` `textSecondary` "Tap a range to see the predictions behind it." and, with answers but none under 40%, "No scored answers under 40% yet, so your rating doesn’t cover things you thought were unlikely." (`coverageCopy.ts`).
5. 1 pt `hairline` grid lines and ticks (`caption`, `textTertiary`) at every 20%; labels thin where they would touch (the rows: 0, 50 and 100%, then the ends; the scatter: every other, without "%"), the grid lines never.
6. `describeCalibrationCurve()` for screen readers; "Show the counts" is the table.
7. Motion: only the Warm-up's dots, `reveal` (§6.1). The rows don't animate.
8. **Chance bars** (D4, D35, D47, D58): behind each dot a grey capsule (`textSecondary` 16%, 10 pt across, upright on the scatter and level on the rows, no end caps, 1 pt `textTertiary` outline) over the central 80% of a perfectly calibrated forecaster's binomial outcomes at that n (`BucketStat.chance_low/high`). A dot is coloured over/under only outside its bar, by > 5 points, from 10 answers (`MIN_N_BAND`). **"Show the counts" / "Hide the counts"** (`BucketDots`; D98), per range: an 8 pt mark in the dot's colour, the range and, where it leans, the lean's words in its text colour, "n=61" at the right, spoken as one ("80–100%, too sure, 61 answers"); the figures on their own line ("said 87%, happened 66%, chance 82–92%"), all to one decimal, a ".0" dropped, only where whole percents would hide a named lean: happened on or inside the printed range, or 5 points or fewer from said (`rangeFigures`; "said 18%, happened 12.5%, chance 13.3–22.5%"), an exact half rounding up from the counts (57 of 200 is 29%, `percentOf`), and a true gap of 5.0 to 5.1 can still print as 5 under a lean word (accepted: under 0.1% of leaning ranges); the drawing; "40 of 61 happened; your numbers expected about 53." **One drawing per list** (`countsForm`): 8 pt dots 3 apart, one per prediction, ink if it happened and hollow (`controlBorder`) if not, while every range fits one row on this phone (33 at 402 pt, 26 at 320), the first frame included; once one doesn't, a 10 pt bar for every range, ink to what happened. Never a dot for several. A 2 × 14 pt `textSecondary` mark stands at the expected count, before the first dot where the sentence says "less than 1", cut into the bar by 1 pt of `canvas` either side. Where the range leans, only the stretch between what happened and that mark is coloured: too sure, the expected ones that didn't happen (hollow dots edged `overMark`, the bar filled with it); too cautious, those past the mark that did (`underMark`). While calibrating, no lean words and no coloured stretch. The engine does the math; components draw.

Error bars with caps are banned: lay readers treat caps as hard limits.

### 7.3 Confidence input (Log and Warmup)

`ConfidenceControl` (D13, D23, D77):
- A `readout` number (tabular) over its own gloss line, "about 7 times in 10" (`naturalFrequencyFor`); a slider in steps of 5, `selectionAsync` per step; no tinted zone or chip for any number.
- **Keep** the ±5 buttons (or `accessibilityActions`) and the `adjustable` role (`src/components/ui/adjustable.ts`): the slider must not regress VoiceOver. On the readout's row, right-aligned, from 360 pt and up to 1.15× text; else under the slider.
- **Two-choice questions** print "50% means no idea, a coin flip." under it (Warmup adds "Tap the bar to pick a number." on its first three), spoken with the label, not as `accessibilityHint` (that would replace iOS's "swipe up or down to adjust"); the tap tip is never spoken.
- **Starts empty:** "Slide to set" in the number's slot (`title3`, `textSecondary`), the thumb at 50% in `controlBorder` grey, unfilled; the first drag, track tap (`tapToSeek`), thumb touch or ±5 sets a number (45 or 55 from ±5 or VoiceOver's first swipe, D49); VoiceOver hears "not set".
- **One height in every state:** the number's line plus one gloss line, kept as space while empty; the gloss never beside the number.

### 7.4 Badges — the "Lens" emblem

`<LensEmblem tier size progress palette />` (also `displaySize`, `inkColor`, `progressColor`): a continuous-corner square (radius 28%) holding the **calibration diagonal**; 18 pt in a share card's chip, 22 in an Insights badge chip, 28 in How scoring works' legend, 30 on Today's identity line, 44 on the Wrapped card, 64 in the tier-up flip (`MilestoneCard`), 88 / 112 as the identity card's hero (Post / Story). Tier = **fill + rings + written label**, never colour alone:

| Tier | Emblem | Fill | Rings | Accent |
|---|---|---|---|---|
| Getting started (`guesser`) | dashed outline, dotted diagonal | none | 0 | `controlBorder` |
| Bronze (`tracker`) | solid outline, solid diagonal | `surfaceSunken` | 1 | `textSecondary` |
| Silver (`forecaster`) | filled | `emblemMid` (graphite) | 2 | `emblemMark` diagonal |
| Gold (`sharp`) | filled, deep | `emblemDeep` (ink) | 3 + bezel ticks in gold | `medalGold` hairline, `emblemMark` diagonal |
| Platinum (`oracle`) | gradient `emblemDeep`→`medalGold` | — | 4 + bezel in gold | `medalGold` hairline |

- **Medals** (D80, D94): How scoring works → Badges opens with one line, "Badges go Bronze, Silver, Gold, Platinum. Bronze comes with 20 scored answers; Silver and up say how far you can trust your gut in that category."; Insights links there with "How badges work" under the "Category badges" header. No bronze or brown tint. Platinum's gradient stops are plain hex (`paletteFor`; react-native-svg drops a stop it can't read as a number).
- **An Insights badge row** (`CategoryBadge`): the category's icon (16 pt) and name, then "Score 84, give or take 5, from 52 scored" (`textSecondary`, never display size, D28, D46; plain counts while provisional, D53), and a chip with the emblem and the tier written out. Its next-badge hint shows on a tap of the row (D94) and **names every unmet requirement**: "3 more scored answers to reach Bronze", "Score above 70 at its low end to reach Silver", or both; the threshold only, never a provisional score. Rows keep the one category order (`CATEGORIES` in `src/types`, then added ones), like Log's chips and History's filters.
- **Not yet earned:** the `progress` prop: outline dashed and faint (40%), a solid stroke tracing progress. "Getting started" tagline: "Fewer than 20 resolved here". Criteria live in the engine (`evaluateBadge`); `src/constants/badges.ts` is presentation, no emoji. The emblem never carries a category mark.
- **Chips, not hues** (five tier hues would collide with the lean colours): `BADGE_CHIP_COLORS`: Getting started, Bronze, Silver a darkening grey ladder (5.34, 6.69, 10.8:1 light; 5.85, 7.61, 9.42:1 dark); Gold the gold chip (§2.3); Platinum `action`'s ink, its emblem in the other appearance's tones (`paletteOnInk`, `CHIP_EMBLEM_INVERTED`). `badges.test.ts`: pairs ≥ 4.5:1, Gold and Platinum faces ≥ 3:1 on their chips.

### 7.5 Share cards

- **Hierarchy** (`IdentityCardContent`, words in `cardCopy.ts`, pt on the 360 pt canvas): the hero emblem, eyebrow "My calibration" (13, bold) → identity line 34 Bold (every category at the top tier, two short names at most, else "and N more", D54) → contrast line 20 bold → the receipt, 15 ("Calibration rating 87/100, give or take 3, from 148 scored answers", D90) → **the read** in the receipt's type (D86), "I’m overconfident at 80–100%." (`chartReadTitle`) → the badge chips (18 pt emblem, 13 bold name) → footer "Fairly Sure" over "Learn when to trust your gut" (D80; Wrapped and Warm-up cards too), **≥ 32 px at ≥ 4.5:1** (15 / 14 pt, 45 / 42 px exported; `cardThemes.test.ts` holds every theme).
- **Canvas:** 360 × 480 (Post) or 360 × 640 (Story) on every phone, captured at 3×: Post 1080×1440 (3:4, the tallest X and iMessage show uncropped), Story 1080×1920 (content within y ≈ 250–1580). `ScaledCanvas` scales the wrapper, never the captured card; a card that must shrink is laid out smaller (`cardFit.ts`), never scaled as a picture.
- **Share sheet:** tabs Card · This week · This year; preview, then **Share my card** and **Share as text**, then Shape, On the card, themes.
- **Plain-text share** (spoiler-free, never titles):
  ```
  My calibration · Fairly Sure
  Gold in health · Bronze in money
  ⬜🟩🟩🟧🟧 calibration rating 81, give or take 3
  Low to high: 🟩 no clear lean · 🟧 too sure · 🟦 too cautious · ⬜ under 10 answers
  https://apps.apple.com/app/apple-store/id6831917395
  ```
  With no range at 10, no squares and no key (D58). The link (`src/share/link.ts`) carries `ct=share-card-text`; an image can't carry one, so the footer's name is its way back.
- **Which categories:** `CLAUDE.md` §6 ("Silver in health and money", D27, D54). None past the gate: "Calibrating" over the dashed lens and "12 more scored answers until my calibration rating unlocks"; unlocked, the rating leads ("Calibration rating 89/100" / "Give or take 3, from 148 scored answers").
- **Day-0 card** (D18): "5 of 10 right" · "I was 77% sure. How sure are you?" · "10 questions. Real predictions next."; no lean, no score. After unlock it sits behind "Show my warm-up card"; once there is a category card it drops "Real predictions next." (D62, D63).
- **Preview edge:** a `hairline` at `CARD_RADIUS` round the Share and Wrapped previews (the free cards sit about 1.1:1 off the canvas), outside the captured card.
- **Themes:** free "Midnight", graphite `#131418` (identity card), light `#ECEEF1` (Wrapped); the recap's free look follows the appearance (`wrappedFreeTheme`), the saved image being what's shown. Plus themes are cosmetic, the app's own palettes; a locked one shows a small lock, not ✦. Under 13 only usable themes; with one, no picker. **SVG gradients** only (they rasterise with `react-native-view-shot`); no Skia, blur or glass in a card.
- **On the card:** per-category eye toggles, the last too, leaving the rating (or "Calibrating") and "N categories not shown (still counted)" (D42, D63). Shape and choices kept like the theme.

### 7.6 Paywall

Value header → 3 benefit rows (symbol + line) → plan cards (radio; **Annual first and preselected**, Monthly, Lifetime smaller) → **honest timeline** → **one** CTA. Prices and trial length **always as the store reports**. Words in `paywallCopy.ts`.
- **Every recurring price names its period** ("$34.99 a year after 1 month free"); Lifetime is the bare price under "Pay once, keep it".
- **The trial is plain:** a filled pill ("1 month free", `action`/`onAction`) beside the plan name in place of its tagline ("Best value" on Annual), the billed price leading its row; a renewing plan without one says "No free trial" (`footnote` `textSecondary`, never Lifetime) only while another has one.
- **Annual's monthly figure:** "$2.50 / month" under its price (`footnote` `textSecondary`, one line), spoken "Works out to $2.50 a month."; RevenueCat's `pricePerMonthString`, never our division, absent if none. The billed amount stays most prominent (guideline 3.1.2).
- **Timeline** (store units), opening "How the free trial works": *Today* · *Two days before* (only while notifications are on, D16) · *In 1 month* (the plan starts; cancel at least 24 hours before).
- **CTA** follows the plan ("Start 1 month free, then $34.99 a year" / "Subscribe for $4.99 a month" / "Buy once for $79.99", D62). A trial shows only if RevenueCat says the customer can take it; unknown = none. **No trial toggle** (3.1.2).
- **A sample** (D37): once unlocked, Insights' Plus card holds one Coach-shaped card on `surfaceSunken`: "A sample, on your own numbers", the receipt ("76% came true at 60–80%", the range used most with ≥ 10), one line, "Written by the app from your record. With Plus, Coach writes cards like this when you ask." Never the model.
- **Plus never interrupts:** no pop-up, nothing on launch or mid-task, one teaser per screen at most. The round × top right plus "Not now" at the bottom.
- Keep "Restore purchases" as a text button, the "stay free forever" line, the trial terms, Terms/Privacy links.
- **Plans didn't load** (billing builds): "Plans didn't load." (`subhead` `textSecondary`) over a secondary "Try again", retrying in place ("Trying again…", no taps; a repeat failure re-announced). Not with no key ("Plus isn't available on this build yet."), under 13 (local-only page) or on Plus. Restore stays pressable; no failure reads as Plus.

### 7.7 Navigation and sheets

- **Four tabs** (D3), one-word labels, filled symbols; never disable or hide one; explain empty sections in place. `LogButton`, a 32 pt `action` disc in a 44 pt target, trails **Today's** title bar only (D21) and opens "New prediction"; nothing sits under it. JS tabs until SDK 58's native tabs (same layout).
- **Sheets** (`formSheet`, grabber, fixed detents; `fitToContents` has sizing bugs): **Resolve** and an open prediction's details at 0.75, expandable; **Share**, **How scoring works**, **trivia** full height; **Log** a full-height `modal`; **Paywall** a full-screen modal. Unsaved text asks before a swipe or × discards it (Discard prediction / Keep editing).
- **Every sheet shows a way out before anything is done:** the round × (`CloseButton`: 44 pt, `surfaceSunken`, spoken "Close") at the top, one top inset (`SHEET_CLOSE_TOP`, 16), a title on its row centred on the × (`sheetTitleInset`), besides grabber and swipe. One finishing action is the single filled capsule; a sheet that only reads or shares closes from the × with no Done.

### 7.8 Empty states

`EmptyState`: an SF Symbol (its `symbol` prop, 36 pt, `textSecondary`, hidden from screen readers; `calendar.badge.plus` Today, `clock.arrow.circlepath` History, `square.and.arrow.up` Share), one `textSecondary` sentence, and a primary-capsule way forward. No italic grey; never "Nothing to share yet". Today's is **Log a prediction**; History says when the first answer comes and offers **Answer it now** (one ready), **Answer the first one** (two), **Answer all N** (three+) or **Log a prediction**. Emptied by filters: the sentence alone.

### 7.9 Copy and tone

**Voice** (D76): short sentences, fact first, the reason one tap away in How scoring works. Plain words, the app's own kept ("Heads up", "locked in", "Stuck? Try one:"; *calibration*, *overconfident*, *underconfident*, badge names). One word per thing: "scored"; "range" (D62); "your rating" and a category's "score" (D90); "too sure" / "too cautious" in sentences beside the chart's *overconfident* / *underconfident*. Warmth at the moments that matter (first answer, a miss, an ended streak, coming back: "Welcome back. 2 predictions are waiting. Go with what you remember."), not every line. A next step where someone might stall. A main surface (Today, Insights, Log, Resolve, the Warm-up result) gains a sentence only by losing one.
- **Never dropped by a rewording:** no number before 20 scored; a same-day answer said unscored once, before it's given; the lean rule's words; the integrity counts under "More about your record"; any consent, billing or legal fact.
- About the evidence, never the person, until the evidence is enough (D18); the sentence leads, the chart follows. Natural frequencies ("7 in 10").
- **No guilt:** the streak says what today adds, never the cost. Never *missed*, *lost*, *broke*; nothing implies the streak needs three a day (D17). **Rest days** read as relief: "Yesterday was a rest day", "1 rest day saved", "A rest day comes with day 7" (from day 3); the streak row's third line, `caption` `textTertiary` (`textSecondary` on the tint), in its one spoken sentence.
- Sentence case; no ALL-CAPS. No arrows (→) in app text; a path in words. Line parts join with a comma or separate lines, not " · " (share cards, the text share and notification bodies keep theirs).
- Badge gating, plainly: "Badges follow how well your numbers match what happens, not how often you’re right." (D62); under a new Bronze: "Bronze comes with 20 scored answers. Silver and up follow how well your numbers match what happens."
- **What reads as one never splits** (320 pt): ranges keep their dash (`holdRanges`, word joiners, wherever drawn), counts their words ("1 of 3"), prices their period, dates their day, "Next milestone" its own line, "30 days" whole; via no-break spaces so screen readers hear the same.

### 7.10 Resolve

Fast, neutral, honest, in that order.
- **Confidence first:** "On 3 Sep you said **70%**" (number in `title1`), the prediction in `title2`, "Did it happen?" (hindsight rewrites prior confidence).
- **Yes and No:** two equal secondary capsules (`surface`, `controlBorder` outline, `textPrimary`), never `action` or red; the recorded line then carries the outcome's glyph (§5).
- **Skip is not a peer** (D10): text button "Can't tell / doesn't apply" with "It won't count toward your rating."
- **One line at most above the question**, first for VoiceOver (`beforeAnswerNote`): "It’s due in 3 days. Know already? Go ahead."; or, same-day, "Heads up: an answer today won’t be scored, because you logged it today. Tomorrow it will." (D41; its reworded form, D45), adding "For something you do every day, log the next one the evening before." only when the same words were answered before (never after a rewording).
- **After the tap** (D50, same for Yes and No): `resolve`; the bucket line ("At 60–80%, 6 of your 9 calls happened."); from 10 in range, "You said about 69% and got 77%."; then, before unlock, "70% means right about 7 times in 10. A miss isn't a mistake, and a hit isn't proof.", after it, "Your rating went from 91 to 89. One answer only nudges it. The pattern is what counts." (reason once per run); only then the optional reflection ("Anything to remember about this one?"). **The first answer ever**, in the range line's place: "That's your first. 70% means right about 7 times in 10. It takes around 20 scored answers before we can tell how you're doing." Under 50: "30% means it happens about 3 times in 10."
- **Same-day answer:** "Saved, but not scored, since you logged it today.", **Log it again** right under it, above Done.
- **Change answer** (D34): text button "Change to: it didn’t happen", switching in place, keeping the reflection.
- **A skip taken back:** its History row opens Resolve titled "Not scored", saying until when it can be answered, with a secondary **Answer it now** (nothing written until Yes or No); past its week, why not, and no button.
- **Milestones** (§6.2) on the answer that earned them; a **checkpoint** card (milestone tint, flame and count in `readout`, the name, "Next milestone: 30 days.") in the milestone card's place, after it when both. The sheet scrolls; Done stays reachable.
- **Log it again** (D56): secondary capsule under Done, labelled with its date in Save's words (`logAgainWords`). Not in a run.
- **A run** (3+ ready): **Answer all N**, "2 of 5" over a thin `action` bar, one prompt at a time; **Next** (**Finish** last), reflection behind "Add a reflection"; always a tap, never a timer (WCAG 2.2.1). Ends "All caught up" with "3 answered. 2 happened. You expected about 2." (skips apart as "can't tell") over Today's streak row. A same-day answer (D41) is in neither "happened" nor "expected": "3 answered, 1 not scored. 1 happened. You expected 1 or 2."; with none scored, only the counts ("3 answered, 3 not scored.").

### 7.11 Prediction rows and the Today list

- **Rows, not cards** (D33): one grouped `surface`, `md` outer corners, hairlines (`PredictionCard` `position`, `rowPosition`).
- **Layout:** title (`body`, 3 lines; 6 above 1.15× text); a reflection quoted under it (`footnote` italic `textSecondary`, 3 lines); category symbol + "Health due in 3 days" (`footnote` `textSecondary`); a status ("Happened", "Ready to answer") in semibold ink with glyph. Right column: "70%" `headline` tabular over a 44 pt 0–100 scale (`emphasis` track, ink tick). No caps, hue on the confidence or dots between parts. One-sentence `accessibilityLabel`, the note included.
- **Dates in words** (`relativeDay`, `src/components/ui/dates.ts`), every due and answered date on screen, by local calendar days: "today", "tomorrow", "in 2 days" to "in 7 days", "yesterday", "2 days ago" to "7 days ago", beyond either way "Nov 21 (Friday)" in the phone's day-and-month order, the year only when not this one; an open prediction due today reads "due today by 11:59 PM" (`dueDay`, D80), not an answered one or Save. No-break spaces, breaking only before the bracket. Notifications, share cards, the CSV and Can't tell's last day keep their own forms.
- **Section headers** (`SectionHeader`): `headline` title, tabular `subhead` count at the right, never "Title · N"; rows under "Ready to answer" don't repeat it (`showReady={false}`), but their sentence does.
- **Due is neutral:** groups "Ready to answer", "Next 7 days", "Later"; no amber, no "Overdue".
- **Order** (D22, D48, D68): score/progress; the reminder card (§7.15); "Ready to answer" + **Answer all N** when any; streak and trivia rows 8 apart as a pair (alone, 16; the block 16 above and below), then the backup card; "Next 7 days"; "Later". The streak row draws above what follows (confetti over trivia). Nothing ready: open predictions first, daily rows after "Later"; nothing open: after the empty state.
- **After a save** (D48): Today scrolls to the new card (the streak row on a checkpoint save) only if not wholly visible, just far enough (bottom 16 pt above the list's bottom; 16 pt below the top if above or taller), after visibility settles (120 ms quiet, 600 ms max), unanimated under Reduce Motion. Only Log's mark (`justSavedId`) triggers it; other tabs drop it on focus.
- **Resolved:** ink glyph + "Happened" / "Didn't", never ✓/✗; skips "Can't tell, not scored". Ready rows open Resolve, others their details (§7.23).
- **History** (D26): "Open" (count right) above the resolved list, due order; category filters on both, a range on resolved only; summary "145 answered, 93 happened, 3 not scored": happened counts scored answers only, so it and answered less not scored match the chart row's "93 of 142", and with none scored it is left out ("1 answered, 1 not scored"). From a row of Insights' chart, a selected chip "You said 80–100% ×" over the filters, combining, cleared by × or leaving the tab (`statsStore.confidenceRangeLow`); a new filter opens at the newest.
- **Back it up** (D31): a sunken card, "Your predictions live only on this phone" / "Sign in to keep them if it's lost or replaced.", **Sign in** and **Not now** (30 days).

### 7.12 Log form

Title → category → confidence (§7.3) → due date → Save.
- **Title:** one line that wraps and grows; Return is Done; a pasted break becomes a space (Edit too). A new form starts scrolled to the top.
- **Category chips** (D29, D39, D61): built-ins, then added (`tag.fill`), hidden ones only if chosen, "+ New category" last; symbol or icon + word; selected = `action` fill, `onAction`, bolder weight (due-date chips, History filters, Share toggles alike). None to start.
- **Due date** (D55): "Tomorrow", "In a week", "In a month", **"Pick a date"** (the one chosen while the calendar is open, and for a non-preset date with it folded, Log and Edit). The calendar appears only on that tap (keyboard dismissed): inline on iOS, centred, `accentColor` ink; web's own field, opened at once where allowed (`showPicker`); it scrolls just enough to show its block (`useScrollReveal`). The date in words under the chips.
- **Starter ideas:** before the first prediction only, five rows under the empty title ("Stuck? Try one:"), one per category with icon; a tap fills all but confidence.
- **Record lines**, one `footnote` `textSecondary` line each, counts, never advice: under the confidence "12 scored finance calls at 60–80% so far. 7 happened." (`trackRecord.ts`; "Early days." from 5, `TRACK_RECORD_MIN_N`); right under the title, when the words match answered predictions, "Answered 3 times before: happened 1 of 3." (`pastOutcomesLine.ts`, D32).
- **Coverage nudge:** a sunken card above the title, "Everything lately is above 40%." / "Try one you think probably won't happen."; secondary accept, "Not now".
- **Save:** the one primary, disabled until title, category and confidence; `commit`; **pinned** under the fields over a hairline. Once started, a `footnote` above names what's missing ("To save, add a category and a confidence."; Edit too). Failure: "Couldn't save that. Try again.", never the store's message. **The label names the date** in §7.11's words ("Save, due in 3 days"), no-break so it wraps only after "due" or before the bracket, spoken "Save prediction, due in 3 days", following midnight (`dueWords`). Save changes names none.
- **Save and log another** (D59): a text button; restarts the form under "Saved, due tomorrow."; an open duplicate: "You already have this one open, due tomorrow." (D63).

### 7.13 Coach cards

Look only (`COACH_AGENT.md` governs). **Receipt first:** the `evidence` figure in `title2` and what it counts in `footnote` (`coachReceipt.ts`: "47%" / "came true in finance"), the message (`body`), the suggestion (`callout` `textSecondary`). An "AI" chip on the header and, once, under the first card, "Coach reads your numbers, not your predictions. It can be wrong." Loading says what it does ("Reading your numbers…"). A × per card; 👍/👎 only once an analytics event takes it. No celebration, no `medalGold`; hues only for the direction described. **No support surface** (D73): cards, the empty line or nothing, for everyone.

### 7.14 Wrapped

Words in `wrappedCopy.ts`.
- **Weekly:** the count with **outcome against expectation**, outcome first ("5 predictions scored. 3 happened. You expected about 3."; the year card too), never a hit rate; one receipt by range ("You said 80–100% 3 times. All 3 happened."); badge news (D62: "New this week: Silver in health." / "Back to Bronze in health this week. A badge follows the record both ways."), else progress ("To reach Bronze or higher in health: 3 more scored answers"); a verdict only when earned. Never a "not enough data" card. From a 2-day streak, "15-day streak" in its accent. An empty week with due ones leads with "2 on the way".
- **Yearly:** §7.5 plus an archetype line, one receipt, selective colour, and "All time: calibration rating 87/100, give or take 3, from 148 scored answers."
- **Verdict** (D42): the chart title's rule ("This week, you ran overconfident at 80–100%.", both sides when both); the week's card adds the whole record's read ("Across all 148 scored answers, you're too sure at 80–100%.") so it never contradicts Insights. Two calls: "Surest call that happened", "Surest call that didn't happen" (D60).
- **Closing note** (D23): "2 calls under 40% this week. The unlikely end keeps your calibration rating honest." / "Nothing under 40% answered this week. Log something you think won't happen."
- Share's left-off categories stay off here, said. `reveal` on the panel around the card (never inside), once a day per session, only with resolutions; with none, Share is disabled and the card says what *will* be there.

### 7.15 Notifications

HIG: nothing sensitive, a hidden-preview placeholder, no repeats or instructions, title-style titles without end punctuation. Words in `src/notifications/copy.ts`.

| Notification | Title | Body | `previewPlaceholder` | `interruptionLevel` |
|---|---|---|---|---|
| Resolution reminder | Did it happen | Your prediction from Nov 6 · You said 70%; `{title} · You said 70%` with the words switch on and the lock off (D87) | none (no category; iOS's own text). Older builds' delivered ones: "A prediction is ready to answer" | default (active) |
| Digest, a scored answer that week (D92) | Your week | This week: 5 scored, 3 happened. You expected about 3. (one: "This week: 1 prediction scored."; app lock on: "Your week is ready. 3 predictions are open.") | Weekly check-in | `passive` |
| Digest, open > 0 | Your week ahead | 3 predictions are open. | Weekly check-in | `passive` |
| Digest, open = 0 | Your week ahead | No open predictions. What do you think will happen this week? | Weekly check-in | `passive` |
| Trial ending (D16) | Your free trial ends Thursday | Plus then renews for a year at $34.99. | About your Plus trial | default |

- Bodies ≤ 80 characters: the title is trimmed, never the number. **Never the streak.** One reminder per prediction, no follow-ups, no trivia reminder.
- **No Happened / Didn't** (D79); older builds' delivered ones keep theirs (D8).
- **Permission in context** (D19): launch only checks. With a prediction open, a sunken Today card: "Want a nudge at 7 PM on the day it's due?" (the reminder time, D38) over "Plus a quiet weekly summary. Nothing else." ("Nothing else." with the digest off), **Turn on reminders** (secondary) and **Not now** (first: until 06:00 next day; then a week). You's switch asks too (§7.21).

### 7.16 Trends (Plus)

Five closed folds (§7.1, D94) of plain rows: label `textPrimary` left, value `textSecondary` right; the value drops under its label when both don't fit (`FigureRow`), never squeezing the label. Every row shows its n and is one VoiceOver element; below threshold, counts, never a score.
- **While the rating calibrates** (R2): counts only, no score, no read, no lead sentence; "Scores by month show up here once your rating unlocks and a month holds 20."
- **By month:** a score from 20 scored answers in the month (`MIN_N_PERIOD`), else "19 scored answers, too few for a score". No recent-versus-earlier line: without a give-or-take on the difference, luck alone shows a 5-point "change".
- **A row's read** (category and horizon; `trendRowRead`, D89): "leans both ways"; one range's lean, named ("overconfident at 80–100%"); only when no range has 10, "overconfident on average"; "well calibrated"; else "no clear lean". Every score carries its give-or-take ("84, give or take 7, …"; 0 shows the score alone).
- **What your confidence means:** a row per category and band ≥ 10 (`MIN_N_BAND`), leaning first then by gap, five max, "Finance at 80–100%" (wrapping) and "47%, 8 of 17" (one line); the largest leaning gap leads as a sentence ("In finance, your 80–100% has come true 47% of the time."); none qualifying: the closest named with its count.
- **By how far ahead:** *Next day or sooner* (0–1 days logging to due), *Within a week* (2–7), *Within a month* (8–31), *Further out*; empty ones omitted; a score from 20 (`MIN_N_CATEGORY`).
- No `textTransform: 'capitalize'` on labels with numbers or small words; capitalise the string.

### 7.17 How scoring works

Full-height reading sheet, from Insights' points line, Today's rating, identity line (`?section=badges`, D27) and streak row, and You → Help; never unasked.
- **From a rating** (`?section=rating`): "Your rating" in a sunken block with its own heading and the person's lines, a paragraph each (`ratingDetailLines`, D76): "Your rating is 86."; the points line in full; the perfect-calibration line (`perfectLine`); "Give or take 5 points with this many predictions."; since last week in full. None while provisional.
- **Sections** (`headline` over `body` `textSecondary`): what it measures; how it's worked out; Brier (D24, D35); why it waits; Badges (emblems, criteria, bars); the whole range; Your streak (rest days, why one ends); what doesn't count (skips, Warmup, trivia, the integrity counts in full incl. the category-move rule).
- Every number from shared constants or `BADGE_META`, test-held to the engine; one opening a sentence is spelled out.

### 7.18 Warmup verdict

`WarmupVerdictScreen` (D18), about *these ten*, never the person, top to bottom: eyebrow "Your warm-up"; the read in `title1` ("On these ten, you were overconfident" / "On these ten, no clear lean"); the counts ("You said 78% on average. 6 of 10 were right."); the advice; the bridge, "That was the warm-up. The real thing is your own plans, where people are most overconfident. Start with one about tomorrow."; **Make a real prediction** and **Share my result** (first screen even at 320 × 568); "It isn't about being right. If you say 60%, about 4 in 10 should miss." (D36); the mini chart; the answer key. Opens at its top; **no 0–100 number** (D20).
- **Advice** (`verdictCopy.ts`): with a lean, by side of 50 (D77), "You felt surer than you were. Next time you feel sure, go a little lower."; inside luck, counts (D36, D61, D76): "You expected about 8 and got 9. Too close to call on ten questions."
- **Answer key in words:** prompt `subhead` secondary; the right answer semibold ink and the user's side ("You got it" / "You picked “The Atlantic”"), the fact, the confidence right; the Resolve glyphs in ink; feet and miles beside metric on US phones (D59); one VoiceOver stop a row.
- **Intro page** (`WarmupIntro`): eyebrow "A 60-second warm-up", "How sure are you, really?" (`title1`, the one heading), "Ten quick questions. Pick an answer, then say how sure you are." (`body` secondary), centred a little above the middle; the usage line and switch (§7.21) at the foot over **Start** in the pinned bar (`WarmupFooter`), **Skip for now** a text button under it.
- **Questions:** nothing above the progress; slider and pinned **Next** (Skip for now under it) visible unscrolled on all ten at 375 × 667. VoiceOver hears each question after Start / Next. Reopened mid-quiz, it opens on that question.

---

### 7.19 Launch

The native splash (ink `#15171B`, dark `#0E0F12`) holds until the first screen is decided, then fades out over 250 ms: no spinner, no Today before the Warmup; 4 s max (`SPLASH_MAX_MS`).

**Launch page** (`LaunchPage`, D66): the splash's ink in both appearances, the mark where the splash draws it (200 pt, centred), the name under it in `title1` (capped 1.6×), on-ink content in the dark palette's values. Three uses read as one: **at launch** (`LaunchScreen`: the name fades in 350 ms, holds 1.1 s from ready, fades out 300 ms; once per cold start; no fades under Reduce Motion; hidden from VoiceOver); **the lock and its cover** (§7.25); **before the database opens**, the mark alone (web's first frame).

### 7.20 Choosing an element

Take the first row that fits; a custom control needs a reason (`research/elements-2026-10.md` §3).

| Need | Use | Not |
|---|---|---|
| Move between sections | A tab bar, 3–5 single-word labelled tabs (D3) | An action as a tab; a hidden menu |
| Start a new entry | A tinted "+" in the header, opening a sheet (`LogButton`, D21) | A tab; a floating button over content |
| One of 2–5 related views | A text-only segmented control (Share's tabs) | Icons mixed with words; whole sections |
| Filter a list | Scrolling pills, "All" first | A dropdown |
| One of a few named options | Chips, symbol + word, selected not by colour alone (`OptionChip`, words only, for a radio row in You) | A picker wheel |
| A number on a long scale | Slider + ±5 stepper, value large (§7.3) | A slider alone; 21 buttons |
| A number on a short scale (≤ 6) | One-tap buttons | A slider |
| On/off, immediate effect | A switch on a list row | A capsule button |
| Go deeper from a row | The whole row, chevron, current value | A button inside the row |
| Close a sheet or modal | The round × (`CloseButton`) at the top | The word "Close"; a grabber alone |
| The one thing to do | One filled capsule | Two |
| A minor alternative (Change answer, Can't tell, Restore purchases) | A text button, `actionText` subhead, 44 pt | An outlined capsule by the primary |
| Confirm something irreversible | A screen saying what goes, an outlined `destructive`-label capsule, Cancel beneath; or a system alert | A filled red primary |
| Explain a number | A text link beside it ("What does this mean?"), or the number's own line with a chevron (D95), to a reading sheet | A tooltip; a long-press |
| Ask for a rating | The system prompt after a finished run, never in the Warmup (D15, `src/review/ratingPrompt.ts`); in You → Help a plain **Rate Fairly Sure** row to the store's review page | A custom pre-prompt; a button that calls the system prompt |

### 7.21 You: settings as a grouped list (built as roadmap step 80)

The page map (what is on each page, every row and value) is `YOU_REDESIGN.md`; code `src/components/settings/`, words in `youCopy.ts`, `lockCopy.ts`, `categoryCopy.ts`. How it looks: a grouped inset list (one `surface` card per group on canvas, `radius.md`, hairlines).
- **You** (`YouView`): **summary card** (`YouSummary`): the rating in `readout` or Today's calibrating bar over "12 of 20 scored answers", never a provisional number; one comma-joined line of streak and badges; the account line, once; the page's one filled button, **Share**. Then the Plus row, six rows of icon, name, value and chevron, the account rows, **Erase your data on this phone** / **Delete account** alone, `destructive`, no chevron, and the version line.
- **Pages** push in the tab (`app/(tabs)/you/`) under the app's own bar (`YouHeader`, `BarTitle`, a back control; never iOS 26's glass header); tab bar stays, back swipe works, re-tapping You pops to the top. One line per row at most; other strings name the page ("in You, under Privacy").
- **Rows:** whole-row target, ≥ 48 pt tall, wrapping rather than clipping; opening rows end in any value (`textSecondary`) and a chevron; acting rows (Sign out, Erase, Export with `square.and.arrow.up`) have no chevron and show it in their label's weight and colour; an on/off row has the switch on the label's line, its explanation full width under both, and is one `switch` element; a choice row (Lock after) stacks label, line and chips two to a row (one from 1.3× text). No capsules in rows. Nothing belonging to a task moves here.
- **Notifications:** one main switch, On only with the setting on and iOS allowing (`notificationsSwitchOn`). Under it, only while the setting is on: "Reminders can’t reach you until you allow them." + **Allow reminders** (not yet asked), or "Notifications are off for Fairly Sure in iOS Settings." + **Open Settings** (refused). The groups below draw only while it reads On: **Due-day reminders** ("Each shows your number and the day you made it, never its words.") with "Reminder time" (compact picker) and "Show the prediction in reminders" ("Its words will be on your lock screen." / "Not while the app lock is on."); **Weekly digest** with its Sun–Sat day chips and "Digest time". An option shows only while its own switch is on.
- **Appearance:** the three choices (§2.4), "Share cards keep their own colours."; then, its own group, **Streak and daily goal** (D59; "Off hides them; your predictions and scores are the same either way."). **What leaves this phone** (under Privacy) is a text page of plain statements, policy link at its foot.
- **Categories** (D39): an iOS list: rows in Log's order opening each page, **New category** last (hidden while editing), a **Hidden** section, Edit in the bar, swipe left to Hide/Show (also via the Edit minus, the page and VoiceOver actions), no reorder; the last shown can't be hidden. A category's page: its icon in an 80 pt `surface` tile with a hairline edge, the name field (saved on Return or blur; "Another category already has that name."), **Show when you log**, the Icon section (§7.24), and for an added category with nothing filed, **Delete category** after an alert ("Delete “Grad school”?" / "Nothing is filed under it. This can’t be undone.").
- **The usage switch** (`UsageStatsSwitch`, shared by the Warm-up intro, sign-in and Advanced): on the Warm-up the line leads and the switch trails on its first line; elsewhere (`titled`) "Usage stats" in row-label style with the switch beside it and the line under. One `switch` element ("Usage stats", state, line); line `footnote` `textSecondary`. A state-dependent line reserves the longer one's height, so flipping moves nothing. On sign-in it sits under every sign-in button, over the Privacy policy link.
- **Under 13** (D70; `src/components/age/localOnlyCopy.ts`, test-held): a guest's account group is one static "Kept on this phone" row (no chevron) with a two-paragraph footer; a pre-existing account keeps Sign out with the frozen footer. Never an age, only "the age range". **Local-only page** (`LocalOnlyPage`, for the paywall and account routes): round ×, a `title2` title, one `subhead` `textSecondary` paragraph, one filled **Close**; "Plus isn’t offered on this phone" (its body adds where a subscription is managed, D72 (c)), "No account on this phone" (a guest), "Backup is off on this phone" (an account signed in before).
- **Erase** (D71 (a); `DeleteAccountView.tsx`): the screen says what goes and what stays; the alert "Erase everything on this phone?" adds an earlier account's unsent changes; **Erase everything** is disabled, label kept, while counting (3 s max); a failed step says "Couldn't finish erasing your data. Try again."

### 7.22 Daily practice, called trivia (built as roadmap steps 88–89)

"Trivia" on screen, "practice" in code (`practiceCopy.ts`).
- **Today row** (under the streak, its shape): a target symbol, "Today’s trivia" over "3 quick questions. About 30 seconds" ("While you wait: today’s trivia" before the first answer, D62), **Start** in `actionText` with a chevron; partway "1 of 3 answered" / **Continue**; done, a check, "Trivia done" / "2 of 3 right. New ones tomorrow", the chevron alone. The whole row opens it.
- **Sheet:** the Warmup's form (segments answered `action`, current `controlBorder`, to come `hairline`; `title2` prompt, `ChoiceList`, §7.3), answers held to the end.
- **Answers:** "2 of 3 right" in `title1` (never display size), "You expected about 2.", the answer key in a surface card, "Three new questions tomorrow.", *Your trivia so far* (counts, how many to 20, the read, two percentages, the chart), ending "Trivia is just for fun. It doesn’t touch your rating, badges or streak."
- **Never:** a trivia streak or reminder, a claim it improves the score, red/green answers, a share card (a scope call).

### 7.23 An open prediction (D25, 2026-10-10)

A not-yet-due prediction opens a 0.75 sheet with the round ×.
- **What you said first:** "On Oct 4 you said **70%**", category, the title in `title2`, "Due in 3 days, with a reminder at 7:00 PM" (the clause only once iOS allows; ", reminders off" when off; date alone otherwise and on web).
- **Edit** (secondary): title, category, due date in place with Log's fields; **Save changes** the one primary. The confidence is shown, never editable; on the logging day **Use another number** opens Log as "Another number" (D62). Edit warns before Save when a change will be counted (D45, D69).
- **Answer it now** (`actionText` text button) opens Resolve, whose line says it's early (§7.10).
- **Delete** (`destructive` text button): "Delete this prediction? It won't count anywhere, and it can't be undone." with an outlined destructive **Delete** over **Cancel**; when it will be counted, why: "Delete this prediction? You logged it before today, so Insights will count it as deleted. This can’t be undone."
- **Answered** (D34): outcome as glyph and words ("It didn't happen, answered Sun, Nov 1"); 12 pt under it **Log it again, due tomorrow** (D56), or "Logged again, due in 3 days." while open; the reflection (Add / Change / Remove note, D62). For a day: "Until 6:00 PM tomorrow you can change the answer, move it to another category or delete it. After that it's part of your record.", **Change to: it happened** (secondary), category chips ("Moving a scored answer to another category is counted on Insights.", D65), **Delete**; after, "This one’s locked in. Answers can be changed for a day, then they’re part of your record."

### 7.24 Category icons (D40, 2026-11-03)

On a category's page (§7.21) the tile shows the icon (spoken "Icon: 🎓" / "Icon: your picture" / "Icon: the default"); its **Icon** card (`CategoryIconSection`), for built-ins too:
- 24 **suggested emoji** in a wrapping grid of 44 pt cells, radius `sm` (`SUGGESTED_CATEGORY_EMOJI`), a radio group, the chosen ringed 2 pt in `action`, saved on tap.
- **Any emoji:** a field ("Any emoji: type or paste one") taking one emoji as typed, no Use button; otherwise a footnote why ("Use just one emoji.", "Use an emoji, not a letter.").
- **Choose a picture** ("Choose another picture" once set): the library's square crop at 120 px (web: centre square). **Use the default** once an icon is set. Footer "Pictures stay on this phone. Share cards keep their own look."; a failure keeps the icon and is said under the card.
- **Rendering** (`CategoryIcon`): an emoji centred at 80% of its box (`EMOJI_FONT_SCALE`), in a text frame twice the box, no fixed line height (iOS clips text to its frame); a picture at the icon size, corners a quarter of it. Hidden from VoiceOver (the word speaks).
- **Never on share cards, Wrapped or Share's controls:** a photo never leaves by accident.

---

### 7.25 The app lock (D64, 2026-11-15; built as roadmap step 180)

Words: `lockCopy.ts`, `AppLockGate.tsx`.
- **Switch** on You → Privacy, named for the method in use ("Lock with Face ID" / "Touch ID" / "iPhone passcode"), never one the phone lacks; none where it can't lock. One line: "Reminders aren’t covered, but they never show a prediction’s words while the lock is on.", preceded by "That didn’t go through, so nothing changed." after a failed check (announced); without a passcode, where to set one, instead.
- **"Lock after"** (D75), under it while on: a stacked row (radio group, `OptionChip`): "Immediately", "1 minute", "5 minutes" (default), "15 minutes", number held to unit. Line: "It locks every time you leave it." / "Come back within 5 minutes and it opens without asking."
- **Lock screen and cover** = the launch page (§7.19): locked, a line and **Unlock** under the name in the page's fixed colours (the ink primary would vanish); the cover is mark and name only. No Face ID glyph (iOS's prompt has it). It scrolls, safe-area padded, so at the largest sizes Unlock stays reachable.
- **Above every screen and sheet** (`FullWindowOverlay`), VoiceOver kept inside; keyboard dismissed. No motion in or out (a fade shows what's behind). The check starts only on a tap of Unlock (D74).
- **Words:** "Locked. Unlock with Face ID or your iPhone passcode to see your predictions." (by method); a closed prompt adds nothing; a failure adds "That didn’t unlock it. Try again.", spoken and shown.

## 8. Accessibility checklist (per change)

- [ ] Both appearances (D7, D84): the web build with dark emulated, at phone width; every text style sets a colour token.
- [ ] Contrast: text ≥ 4.5:1, graphics/controls ≥ 3:1 (use the token table; don't eyeball new pairs).
- [ ] Nothing distinguished by colour alone (Differentiate Without Color).
- [ ] Dynamic Type: layout survives the largest size; display numbers and bar titles capped at 1.6×; no word breaks inside itself (§3).
- [ ] VoiceOver: roles, labels, `adjustable` controls, chart description / table. A number and its label are one element ("Your rating, 92 out of 100.", D90); a row of facts is one sentence; a toggle row is one `switch` named by its label; decorative pieces carry `aria-hidden` (iOS-only props don't reach web); a share card is one `image` whose label says what it shows, tiers in words.
- [ ] Every section title is a heading (`accessibilityRole="header"`), not inside an already-grouped `accessible` view, which swallows it. A chip row is a named `radiogroup`.
- [ ] A value says so on web too: `adjustableProps` sets `aria-valuenow/min/max/text` beside `accessibilityValue`, which react-native-web drops.
- [ ] A chosen chip, option, tab or toggle: spread `chosenProps(kind, chosen)`, not `accessibilityState`, which react-native-web drops (radio and checkbox → `aria-checked`, tab → `aria-selected`, toggle button → `aria-pressed`).
- [ ] Phrases that read as one hold together at 320 pt (§7.9).
- [ ] Reduce Motion: `reduced` variant renders; haptics still fire.
- [ ] Reduce Transparency and both ends of the iOS 27 glass slider (ultraclear ↔ tinted): anything floating on glass stays legible.
- [ ] Tap targets ≥ 44×44 pt.

---

## 9. Libraries

Pinned for **Expo SDK 55 / RN 0.83.10** (`node_modules/expo/bundledNativeModules.json`). Always `npx expo install <pkg>`: npm `latest` of Reanimated and Lottie no longer supports RN 0.83.

| Need | Use | SDK 55 pin | Notes |
|---|---|---|---|
| Styling | `StyleSheet` + `src/constants/theme.ts` | — | |
| Motion | `react-native-reanimated` + `react-native-worklets` | 4.2.1 / 0.7.4 | Jest: `jest/setupReanimated.js`. |
| Hero moments (optional, not installed) | `lottie-react-native` | 7.3.x | 7.4+ needs RN ≥ 0.84. |
| Charts | `react-native-svg` | 15.15.3 | Animate via Reanimated. |
| Share export | `react-native-view-shot` | 4.0.3 | Pinned until the SDK moves. |
| Icons | `expo-symbols` | ~55.0.9 | Ionicons fallback. |
| Category pictures (D40) | `expo-image-picker` + `expo-image-manipulator` | ~55.0.24 / ~55.0.21 | Library only (camera and microphone permissions off in `app.json`); 120 px PNG. |
| Haptics | `expo-haptics` | ~55.0.18 | Web: no-op. |
| Slider | `@react-native-community/slider` | 5.1.2 | Works on web. |
| Date picker | `@react-native-community/datetimepicker` | 8.6.0 | `display="inline"` on iOS 14+, sized from the picker itself; no style overrides it. |
| Glass accents (not installed) | `expo-glass-effect` | 55.0.11 | iOS 26+; check `isLiquidGlassAvailable()`; `opacity: 0` breaks it. |
| Native tabs (not used yet) | `expo-router/unstable-native-tabs` | in expo-router 55 | Unstable until SDK 58; keep JS `Tabs` in `_layout.web.tsx`. |
| Sheets | expo-router `formSheet` | built in | Liquid Glass on iOS 26+. |

**Avoid:** NativeWind, Tamagui, Gluestack, react-native-reusables, HeroUI Native (no web), React Native Paper (Material idiom), Moti (unmaintained, Reanimated 4 breakage), Victory Native XL (no web), Skia inside share cards (view-shot can't capture GL), Rive, react-native-ease, expo-mesh-gradient (no web), `@gorhom/bottom-sheet` (formSheet is native), `@expo/ui` SwiftUI on SDK 55 (beta, no web).

**SDK upgrade:** 55 straight to **58** (D5), skipping 56 and early 57 (Hermes V1 + worklets memory regression); 56 breaks `@react-navigation/*` imports (codemod exists); 58 stabilises NativeTabs.

---

## 10. The web build

For automated screenshots and checks: every screen and share card must **render** on web. Not a faithful iOS preview: SF Symbols fall back to Ionicons/Material, no glass or haptics, share-card *export* is native-only, the Appearance override doesn't show. Judge native layout on the cloud iOS Simulator (`sim-playtester`), type, materials and feel on the iPhone.
