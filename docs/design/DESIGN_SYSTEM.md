# Fairly Sure — Design System

**Audience:** anyone changing `app/**` or `src/components/**`. **Authority:** this file governs how the app looks, moves and reads; `CLAUDE.md` governs what it does and wins a conflict (this file then gets fixed). A rule that would change behaviour is tagged **Proposed** and needs the owner's sign-off as a [`UI_ROADMAP.md`](UI_ROADMAP.md) §2 row first; none is tagged now. Rules are stated as they stand; their history is in each D row and `BUILT_LOG.md`. This file is where on-screen copy is decided (one example per string; the code and its tests hold every variant); long copy held in a code file is pointed to.

**Evidence:** sourced research in [`research/`](research/) (incl. 18 apps rated 4.7+); "before" screens in [`baseline/`](baseline/); contrast by the WCAG 2.x formula.

**Direction (D33): Instrument.** No brand hue: actions and selection are ink, so colour on screen only means over, under or on the line (§2). Instrument Sans (§3). The identity leads the hero with the rating as its receipt on a gauge (§7.1); lists are grouped rows with the confidence in its own column (§7.11). The frontend-design skill's process, restraint and writing rules apply inside this brief.

**In code:** tokens in `src/constants/theme.ts`; `theme.test.ts` pins every recorded contrast pair. No hex literal in `app/` or `src/components/` outside `BADGE_META` and `cardThemes` (own palettes by design). A few font sizes are still raw (the tab labels' 11 pt, an emoji's size); migrating one is in scope (rule 0.1).

---

## 0. Non-negotiables (read this if nothing else)

1. **No new hex literals in components.** Import from `@/constants/theme`. Migrating an existing literal to a token is always in scope for the file you are touching.
2. **One hero per screen.** At most one display-size number, and it is never a countdown. Progress-to-unlock is a ring or segmented bar, not a big numeral.
3. **Never present noise as a number.** Provisional scores render as a calibrating/progress state, never as a headline figure (`CLAUDE.md` min-N rules).
4. **Yes and No look and feel identical.** Same animation, same haptic, same neutral colour. Green means *calibrated*, never *correct*; red never appears for an outcome.
5. **Colour is never the only channel.** Every semantic colour comes with a word, shape or position. Categories get icons, not colours (a person's own icon, D40, is theirs: never a meaning).
6. **Ink is chrome, colour is data.** Actions and selection are ink (`action`); the chart and every other hue mean over, under or on the line. Nothing else carries a hue except the destructive red, the caution amber, the medals' gold (Gold and Platinum, D80) and Google's own mark on its sign-in button (§2.4) (D33; `theme.test.ts` holds the rest near-neutral).
7. **Text contrast ≥ 4.5:1**, UI/graphic contrast ≥ 3:1, no text under 11 pt, tap targets ≥ 44×44 pt.
8. **Every animation respects Reduce Motion**; every haptic has a visual twin.
9. **Liquid Glass on the navigation layer only** — tab bar, toolbar buttons, sheet chrome. Never on cards, charts or share cards.
10. **Nothing shareable is paywalled, and no empty Share screen.** The Warmup result is the Day-0 card.
11. **Install native packages with `npx expo install`, never `npm i`.** npm `latest` of Reanimated, Lottie and Victory no longer supports RN 0.83 (§9).

---

## 1. Principles

- **Identity leads, the number is the receipt:** "Gold in health" first, left-aligned and large; the rating under it; the curve is the proof.
- **Ink chrome, colour only for meaning:** every hue on screen is information.
- **Honest about uncertainty:** calibrating states, labelled regions, ranges as soft bands, counts one tap away (ranges barely cost trust, van der Bles 2020).
- **Reward honesty, not correctness:** neutral outcome styling; no confidence rewarded for being a particular number (D23).
- **No guilt:** "Getting started" is a starting point; misses and broken streaks are never red, never animated.
- **Craft in the frequent path, celebration only at milestones:** Log and Resolve get a small precise acknowledgement; four moments get the full treatment (§6.2).
- **Native first:** real tab bar, sheets, SF Symbols, system haptics.
- **Easy before minimal:** every control carries a word and stays visible; no gesture-only action; a familiar platform pattern beats a clever one (`research/elements-2026-10.md` §1).
- **Don't move the furniture after launch:** structural changes land before a public release; a changed UI is the most punished thing in reviews.

---

## 2. Colour

### 2.1 Actions and selection (ink — matches the icon and splash)

| Token | Light | Dark | Use | Contrast |
|---|---|---|---|---|
| **`action`** | **`#15171B`** | `#F2F3F5` | primary CTA fill, the "+", a switch that's on, a selected chip's fill, a selection border | `onAction` on it 17.9:1 / 16.2:1 |
| `actionPressed` | `#3A3D45` | `#C9CCD2` | a pressed CTA | |
| `onAction` | `#FFFFFF` | `#15171B` | text and icons on an `action` fill; a switch's thumb | |
| `actionText` | `#15171B` | `#F2F3F5` | tappable text (text buttons, links) | 16.3:1 / 17.3:1 on canvas |
| `selectedFill` | `#E3E5E9` | `#2A2D33` | a quiet chosen state: a selected plan, a checkpoint row, the Coach box | |
| `selectedText` | `#15171B` | `#F2F3F5` | text on `selectedFill` | 14.2:1 / 12.4:1 |
| `emphasis` | `#C9CCD3` | `#454952` | highlighted but not chosen: a checkpoint's edge, a gauge's track, a row's scale | decorative |

One filled primary action per screen (HIG Color). Selected chips are ink-filled too, with the bolder weight: choices, not actions. In dark, actions turn light with ink on them (`onAction` flips; a switch's thumb follows it). Tappable text has no hue, so it is semibold and says what it does; a link row that opens a sheet may be regular weight with a trailing `chevron.right`.

### 2.2 Neutrals (cool graphite)

| Token | Hex | Contrast |
|---|---|---|
| `canvas` | `#F3F4F6` | — |
| `surface` | `#FFFFFF` | — |
| `surfaceSunken` | `#E9EBEE` | — |
| `hairline` | `#DDE0E5` | decorative only |
| `controlBorder` | `#858993` | 3.50:1 on white, 3.18:1 on canvas, 3.07:1 on `cautionBackground` (UI ≥ 3:1); 2.93:1 on sunken and 2.78:1 on `selectedFill` |
| `textPrimary` | `#15171B` | 16.3:1 on canvas |
| `textSecondary` | `#4B4F58` | 7.46:1 on canvas |
| `textTertiary` | `#646873` | 5.06:1 canvas · 4.66:1 sunken · 4.42:1 `selectedFill` (an edge there, not text) · both charts' luck-bar outline, ≥ 4.6:1 over the scatter's region tints in both appearances (D47) |
| `destructive` | `#C4271C` | 5.75:1 on white, 4.81:1 on sunken (sign-out, delete only) |
| `cautionText` / `cautionBackground` | `#7E4600` / `#FBEFD6` | 6.67:1 (account deletion's warning only) |

`controlBorder` is never an edge on `surfaceSunken` or `selectedFill` (under 3:1 on both in light; 2.87:1 on `selectedFill` in dark). A control on a sunken card or track (a nudge's button, the raised segment of the sign-in switch and Share's tabs) or on the checkpoint tint takes a `textTertiary` edge (`onSunken` on `Button` and `OptionChip`). The Lens emblem's own (§7.4): `emblemMid` `#5B5F69` (Silver), `emblemDeep` `#15171B` (Gold; Platinum's gradient start), `emblemMark` `#FFFFFF` (diagonal and bezel on a filled face); dark `#9EA2AB`, `#F2F3F5`, `#15171B`.

### 2.3 Calibration semantics (Okabe-Ito derived, colour-blind validated)

Cool = underconfident, warm = overconfident, green = on the line.

| Role (tokens) | Chart mark (≥3:1) | Text on white | Dark: text on a dark card; mark |
|---|---|---|---|
| over, "runs hot" (`overMark`, `overText`) | `#D55E00` (3.87) | `#B84E00` (5.09) | `#F28A4B` (7.31); mark `#E06B20` |
| under, "runs cool" (`underMark`, `underText`) | `#0084C7` (4.10) | `#006C9E` (5.77) | `#5CB4EC` (7.90); mark `#2D96D8` |
| calibrated, "on the line" (`calibratedMark`, `calibratedText`) | `#009E73` (3.42) | `#00785A` (5.48) | `#3CC79A` (8.44); mark `#14A87B` |
| too few (a range under 10, D58) | `textSecondary` (chart dot) | no lean word | a card theme's `muted` |
| `medalGold` (Gold's and Platinum's hairline and bezel, Platinum's gradient) | `#B7791F` (graphic) | Gold's badge chip `#6B4510` / `#F7ECD3` (7.20) | `#E8B64C`; dark chip `#E8B64C` / `#2A1E08` (8.72) |

No lean chip colours exist in code: a lean is said in words and marks, never as a tinted chip.

Lean colours sit on `canvas` and `surface` only: in light never a mark on `surfaceSunken` or `selectedFill` (`calibrated` 2.86:1 / 2.71:1), nor lean text (`over` 4.26:1 / 4.03:1). Over the scatter's tints and the rows' grid lines, words take a canvas halo (§7.2). **Confidence ranges have no palette** (D99): a range is its position, label and order. Ink, plum and viridis ramps each had a step that merged with a lean mark or the under-10 grey, and were read as grades or weight. Dataviz validator (Machado 2009 CVD): worst colour-blind ΔE 11.0 light and dark, passing (OKLab ×100; pass 8 colour-blind, 15 normal; `research/colour-2026-11.md` §4). Rule 0.6 keeps chrome hueless so nothing reads as a calibration colour.

### 2.4 Rules

- Outcome (Yes/No) = filled vs hollow **ink** glyph (`checkmark.circle.fill` / `xmark.circle`), never green/red.
- The hero score numeral is always `textPrimary`; colour goes to the *direction* of miscalibration, never good/bad.
- Categories: SF Symbol + label (§5), or the person's own emoji or picture + label (D40, §7.24), the one hue meaning only "the icon you chose". No category colours (D99).
- **A third-party mark keeps its colours.** "Continue with Google" (sign-in only; Google forbids a monochrome G): the four-colour G (`googleBlue` `#4285F4`, `googleGreen` `#34A853`, `googleYellow` `#FBBC04`, `googleRed` `#E94235`, the same in both appearances) on Google's Light theme in light (`googleButtonFill` `#FFFFFF`, `googleButtonStroke` `#747775`, `googleButtonText` `#1F1F1F`, pressed `#E9E9E9`) and Dark theme in dark (`#131314`, `#8E918F`, `#E3E3E3`, pressed `#282829`), label in the system font like Apple's. `theme.test.ts` exempts exactly the four G tokens and fails on any other new hue. Apple's button stays first, same size.
- **Appearance** (D84, reversing D7's no-toggle rule at the owner's request; the HIG advises against it): the phone's (`userInterfaceStyle: "automatic"`) unless You → Appearance says Light or Dark; System first and default. Stored on the phone, applied with `Appearance.setColorScheme` at launch while the splash is held and on change; web follows the browser. Share cards keep their palettes. Every token is a light/dark pair.

### 2.5 Dark neutrals (D7: decided and built 2026-10-07, following the system setting)

Cool graphite, not an inversion. Each `colors` token resolves where drawn (DynamicColorIOS; a CSS custom property on web), so styles made at load still switch; `themed()` does it for an off-palette colour (badge chips). Share cards never use `colors` (`LensEmblem` takes `paletteOn(card background)` there).
- **Every text style sets a colour token** (unset, RN draws black, invisible on dark).
- Tappable text: `actionText` on canvas or surface, `selectedText` on `selectedFill`, `onAction` on an `action` fill (white on ink in light, ink on light in dark; switch thumbs too, never `surface`).
- **Plain values read the appearance through `useAppearance`**, never `useColorScheme` (it lost the first switch on web); React Navigation's theme is the one place a plain hex is chosen per appearance.
- Native and browser controls follow the phone: no `themeVariant` on the date picker; `color-scheme: light dark` on the web date input.

| Token | Dark hex | on `canvas` | on `surface` |
|---|---|---|---|
| `canvas` | `#0E0F12` | — | — |
| `surface` | `#18191D` | — | — |
| `surfaceSunken` | `#222429` | — | — |
| `hairline` | `#2D3036` | decorative | |
| `controlBorder` | `#6E727C` | 3.98 | 3.65 |
| `textPrimary` | `#F2F3F5` | 17.26 | 15.82 |
| `textSecondary` | `#B4B8C0` | 9.64 | |
| `textTertiary` | `#8D919B` | 6.07 | 5.57 |
| `actionText` | `#F2F3F5` | 17.26 | 15.82 |
| `destructive` | `#FF6B5E` | | 6.29 |
| `cautionText` / `cautionBackground` | `#F5C77A` / `#2A1C06` | 10.5 (on its background) | |

Calibration colours use §2.3's dark-card column; on dark `surfaceSunken` marks measure 4.65:1 (`over`), 4.78:1 (`under`), 5.11:1 (`calibrated`), text ≥ 6.29:1. The CTA is a light fill with ink on it (16.2:1), 15.8:1 off dark `surface`.

---

## 3. Typography

**Instrument Sans everywhere** (D33; `FONT_FAMILY`), numerals included: tabular figures (`tnum`), one face on iOS and web so web screenshots preview type. It replaced Inter (D1), the generated-app default. Weights 400 · 500 · 600 · 700 only (test-held). iOS embeds them at build time (expo-font plugin, `app.json`) as the family "Instrument Sans", so `fontFamily` + `fontWeight` picks the face; web registers the same files (`src/constants/fonts.web.ts`) with a system fallback. Header titles, tab labels, share cards and chart SVG labels use it. That iOS picks each weight is a device check (`docs/HUMAN_VERIFICATION.md`).

| Token | Size/line (pt) | Weight | iOS style | Use |
|---|---|---|---|---|
| `display` | 64/68 | Bold | custom (cap Dynamic Type at 1.6×) | unused (heroes take `readout`); kept for a future hero |
| `readout` | 48/56 | Bold | custom (cap at 1.6×) | the rating on Today, Insights and You; the live number on a control or celebration |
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
| `eyebrow` | 13/18, +0.4 tracking | Semibold, sentence case | Footnote | section labels (replaces ALL-CAPS grey) |

- **Tabular figures** (`fontVariant: ['tabular-nums']`; `font-variant-numeric` on web) only on numbers that animate or align in a column, never a phrase. `title1` and up may take slight negative tracking (−0.4 on the identity line).
- Never Ultralight/Thin/Light; never under 11 pt; chart ticks 12 pt. After a face change, check fixed-width spots at 320 pt (the chart rows' range labels and counts sit in fixed columns).
- Everything scales with Dynamic Type, keeping hierarchy. **Capped at 1.6×** (`DISPLAY_MAX_SCALE`): display numbers and the words set with them (the streak's "day streak", the confidence gloss and "Slide to set"), text in fixed-height controls (a tab's or You page's title in its fixed 44 pt bar, `BarTitle`, which uncapped lost its lower half; `HeaderTextButton`; Share's and Sign in's segmented tabs; swipe actions), the launch page's name, a category page's icon tile; Google's label stops at 1.3×. Body text and headings are never capped.
- **No word breaks inside itself.** A one-word heading ("Calibrating") keeps one line (`numberOfLines={1}` + `adjustsFontSizeToFit`), shrinking only to fit; Log's "New prediction" is held to two lines likewise; Today's identity line at accessibility sizes (scale > 1.5) sets a word per line and shrinks evenly till the longest fits (not for unspaced scripts). None shrink at the default size.
- **Share cards** (`IdentityCard`, `WarmupCard`, `WrappedCard`) are fixed-layout images (`CARD_MAX_SCALE`, 1.2×) with their own literal sizes. The identity card lays out on one canvas, 360 × 480 (Post) or 360 × 640 (Story), on every phone; the preview scales it, and content taller than the canvas shrinks as one piece.

---

## 4. Space, radius, elevation

**Spacing (4-pt grid):** `2, 4, 8, 12, 16, 20, 24, 32, 40, 56`. Screen gutter 16 (20 on Pro Max widths); card padding 16; within a group 8–12; between groups 24; between sections 32.

**Radius (concentric: inner = outer − padding):**

| Token | pt | Use |
|---|---|---|
| `xs` | 6 | tick chips, tiny tags |
| `sm` | 10 | inputs, small chips |
| `md` | 16 | cards, list groups |
| `lg` | 24 | hero cards, sheet content |
| `xl` | 32 | share-card preview |
| `pill` | 999 | buttons (capsule), segmented controls, category chips |

**Elevation** — mostly flat; depth comes from glass on the nav layer.

| Level | Spec | Use |
|---|---|---|
| `e0` | no shadow; surface colour + 1 px `hairline` | default |
| `e1` | `shadowColor textPrimary`, opacity 0.06, radius 8, y 2 | cards on canvas |
| `e2` | opacity 0.12, radius 24, y 8 | toasts, dragged items |
| glass | native tab bar, toolbar "+", sheet chrome (`GlassView` regular) | never on content |

RN 0.83 supports `boxShadow` natively — no shadow library.

---

## 5. Icons

**`expo-symbols` (`SymbolView`, `~55.0.9`)** on iOS, Ionicons as the web `fallback` (also pre-empting `@expo/vector-icons`' SDK 56 deprecation). Filled symbols in the tab bar.

| Meaning | SF Symbol |
|---|---|
| work · health · finance · social · personal | `briefcase.fill` · `heart.fill` · `dollarsign.circle.fill` · `person.2.fill` · `person.fill` |
| a category the person added | `tag.fill` |
| outcome yes / no (neutral ink) | `checkmark.circle.fill` / `xmark.circle` |
| insights tab | `chart.line.uptrend.xyaxis` |
| forecaster motif | `scope` |
| unlock | `lock.open.fill` |

**No emoji in UI chrome or badges** (they vary by platform and read as toys); fine in the plain-text share and as a category icon the person chose (D40); the app never picks one.

---

## 6. Motion and haptics

**Reanimated 4** (4.2.1): CSS transitions for micro-interactions, layout animations for list reveals; every animation checks `useReducedMotion()`. **`expo-haptics`**, one fixed meaning each (HIG: system patterns by their documented meanings).

### 6.1 Vocabulary

| Name | Spec | Haptic | Where |
|---|---|---|---|
| `press` | scale 0.97, spring (damping 20, stiffness 320), ~120 ms | none | buttons, tappable cards |
| `detent` | numeral roll 80 ms per 5% step | `selectionAsync` per step | confidence control, pickers |
| `commit` | card slides into list + check draws 250 ms | `impactAsync(Light)` | save prediction |
| `resolve` | same neutral check for Yes **and** No; card collapses 300 ms | `impactAsync(Medium)` for both | Resolve |
| `reveal` | count-up 700 ms ease-out; the scatter's dots fade in, 200 ms each, 60 ms apart | `impactAsync(Rigid)` as the last dot lands | Warmup verdict (chart only, no count-up, D20), weekly Wrapped |
| `unlock` | the milestone card scales in on a spring (damping 14, stiffness 180); a ring completing into the numeral is parked (FUTURE_UI §B) | `notificationAsync(Success)` | rating unlock (`MilestoneCard`) |
| `tierUp` | emblem flips on Y 600 ms, ring count increments, ≤ 40-particle confetti ≤ 1.2 s | `notificationAsync(Success)` | badge tier-up |
| `checkpoint` | card or streak row scales in on `unlock`'s spring; day count rolls up from the day before; flame 1 → 1.15 → 1 once; ≤ 40-particle confetti only at 100, 365 and each further year | `impactAsync(Rigid)` at 7 and 30, `notificationAsync(Success)` from 100, once, as it lands | a streak checkpoint |
| `disclose` (D97) | chevron turns 180° in 200 ms, either way; what opens is laid out at once and fades in over 180 ms, both ease-out; closing is instant. **Never a height:** fractional frames far down a page are where iOS dropped a last line (`lastLineSlack`). A body already open when first drawn doesn't fade. Reduce Motion: neither, no cross-fade | none | every fold (`FoldChevron`, `FoldBody`; "See what’s here so far" turns its chevron only); the "Saved, due …" pill fades in and out, 180 ms each, inside its 3.5 s (`SavedNotice`). Not Resolve's lines, chips, link rows, the confidence control, the paywall or the lock |
| `reduced` | all of the above but `disclose` → 200 ms cross-fade; no count-up, confetti or flips; haptics still fire | as above | Reduce Motion on |

### 6.2 Celebration budget

Full treatment (animation + success haptic) for four moments: **Warmup verdict**, **score unlock**, **badge tier-up**, **a streak checkpoint from 100 days** (7 and 30: the motion, a Rigid tap, no confetti). Weekly Wrapped: `reveal`, no confetti. Everything else small and precise.

**Streak checkpoints** (7, 30, 100, 365, then yearly; D67) are the only marked streak days. The moment plays **once per local day** (`streakMomentDay`): on `StreakCheckpointCard` when an answer reached it, or on Today's streak row when a log did, Today scrolling to the row (§7.11) so the haptic has its twin. **One full moment per answer:** if the same answer unlocks the rating or tiers a badge up, that plays and the checkpoint card is still. Nothing while "Streak and daily goal" is off. The milestone tint stays the rest of that day; no other day gets one.

- `notificationAsync(Success)` only for unlocks, tier-ups and a checkpoint from 100. Never for a Yes.
- **Never animate** demotions, broken streaks, "No" outcomes; a score slipping below a threshold keeps its emblem with a text "holding" state.
- No sound of the app's own. Animate the *number* with the celebration (Brilliant's count-up), not just confetti.

---

## 7. Patterns

Tabs *Today*, *Insights*, *History*, *You*; Log is a sheet (D3, §7.7).

### 7.1 Hero score and provisional state

- **Identity on Today** (D27, D33): the share card's headline (same helper), left-aligned: the best category's 30 pt emblem, "Gold in health" in `title1` (−0.4), the contrast in `callout` beneath, indented under the words. Only categories past the count gate; hidden while all are Getting started. A tap opens How scoring works at Badges, not Share.
- **Unlocked:** under the identity the gauge (`ScoreBar`): 4 pt `emphasis` track, ink fill, 3 × 20 pt ink needle. **No rating bar has marks or a caption** (D76): unlabelled 70/85/90 marks read as tiers for the overall rating. Then the rating in `readout` (`textPrimary`, tabular) with "calibration rating" on its baseline, then the one-line read (`chartVerdict`) with a 10 pt dot in its direction's mark colour (`lean`), the hero's one hue (none for a read both ways). On Insights the receipt comes first (the chart is the hero). Today's rating opens How scoring works at Your rating.
- **Provisional:** never a countdown in the hero slot ("20" reads as a score). A **20-segment bar** (per category too, D46): filled = resolved, hatched = pending "on their way", hollow = to go (honest endowed progress, Nunes & Drèze 2006). "Calibrating" over it and **one line** (D30, D76), never split, also the bar's spoken label: after the first answer, under the bar, "15 more scored answers unlock your score." and the wait ("The next one comes due in 3 days."; "The first one" on Insights before any resolved; "One is ready to answer now."; nothing if nothing's open); before it, above the bar in `headline` with nothing under, "Your first answer lands tomorrow evening. 20 scored answers unlock your score." ("…lands Friday evening." within a week, "…lands on Oct 16 (Friday)." beyond; the part of day from the reminder time; "Your first answer is ready." when one is due). "What does this mean?" sits under it on Insights.
- **Ghost chart** before the first dot: the scatter's frame, diagonal and labelled regions; the rows' five dashed tracks, each "none"; never an italic placeholder; the key names only what's drawn.
- **Give or take** (D4): on Insights a soft band on the bar, spoken with the rating ("…88 out of 100, give or take 5."); printed only in How scoring works. Half the bootstrap's middle-80% spread either side of the rating (`ratingRange`), centred because resampling only adds error.
- **Under the rating on Insights** (D68, D76), groups 12 apart and 4 within, margins on the lines (no wrapper, so VoiceOver's order holds): the points line in `subhead` ink ("On average you're about 14 points off."; "Your numbers match what happened." at 100); only where perfect calibration can't be told apart, "With 20 answers, that's about as good as anyone can tell."; the points line is itself the link to How scoring works once the rating is unlocked (D95: the same words in ink with `chevron.right` in `textSecondary` after them, a content-sized row, 44 pt with its slop), and **What does this mean?** (link row: `subhead` regular `actionText`, `chevron.right` in `textSecondary`) shows only while calibrating; the news, "About the same as last week." when zero or within the give-or-take, else "Up 4 since last week." / "Down 3 since last week." Shown only once the rating was unlocked a week ago and is now, and something was answered since (`weekChange`). **Then the chart** (D95): its title, the chart, the counts sentence under it. The count ("153 scored, 9-day streak") and **More about your record** close the record, after the category rows and above Share (in the summary while calibrating), the fold ("Show less") holding the Brier line, the Can't tell count and the same-day, deleted, moved and late-change counts. All but the lead `footnote` `textSecondary`.
- **Brier** (D24, D35): that fold only, from 50 (`BRIER_MIN_N`), one `footnote` line (`brierLine`), two decimals from the engine (`statsStore.brier`, `brierBaseline`): "Brier score 0.22, lower is better. Saying 64% every time, how often your calls came true, would score 0.23, so yours does better." (a tie: "…would score about the same, 0.23; with 20 answers a gap this small could be luck."; a loss: "…would score 0.21, better than yours so far."; after either, "Your rating asks whether your numbers match what happens. This one also asks whether they tell apart what will happen from what won't."). Never Today, a card, or `display`/`title` type.
- **Streak row** (D2, D67; under the rating): a 22 pt flame, **outline** `textSecondary` until today counts, **filled** `action` after (an ended streak's outline `textTertiary`); the count as its own figure (`title3` bold) before "day streak", spoken "12-day streak"; what today adds; three pips captioned "Today's goal" (one line from 360 pt and up to 1.15× text, else two; hidden from VoiceOver with the pips; "makes it N" held together so the number never sits alone); a rest-day line (§7.9). No hue (an orange flame is `over`'s). On the milestone tint, caption and rest line `textSecondary`, a hollow pip's edge `textTertiary` (4.4:1 there; `controlBorder` 2.8:1). For a week after a streak of 2+ days ends, while none runs, the row says so with no pips ("Your 151-day streak ended on Thursday" / "One prediction today starts a new one", D60; why is under Your streak in How scoring works), then hides. A tap opens How scoring works at Your streak.
- **The row's line** (`streakCopy.ts`): before today counts, "One prediction today makes it 13"; once it counts, "Today counts. Goal: 1 of 3" until the goal is met, then "Today’s goal met." over "Next milestone: 30 days". **Checkpoints:** the day before one, as a gain ("One prediction today makes it 7: a full week" / "Today counts. Tomorrow can make it 7: a full week"); on the day, the milestone tint (`selectedFill`, `emphasis` hairline), "7-day streak" over "A full week." and "Next milestone: 30 days" till midnight, "Next milestone" always on its own line. Names: A full week, A full month, Triple digits, A full year, Two full years…

### 7.2 Calibration chart (`RangeRows`, `CalibrationChart`)

Hand-rolled `react-native-svg`; invest in design, not a library. Two drawings of the same buckets, each at most 480 pt wide: **rows** on Insights, **the scatter** on the Warm-up's result and trivia.

**The rows** (`RangeRows`, `RangeTrack`; D96). All five ranges, always, low to high, each at least 44 pt tall and 0–100% from left to right:
- **Columns**, 8 apart: the range (`subhead` semibold, 66 pt), the track, the count right-aligned ("40 of 61", `footnote` `textSecondary`). Under 120 pt of track the count drops under its range. Text here caps at 1.6×; "Show the counts" has the same numbers uncapped.
- **Marks**, on one 20 pt band: the luck bar (item 8), lying level, 10 pt high; a 1 pt `hairline` baseline; a 3 pt bar from said to happened and a 12 pt dot, both in the dot's colour, every dot one size; over them the tick for what you said, 2 × 18 pt `textPrimary` with 1 pt of `canvas` either side, so it shows where the two match.
- **Words:** under a leaning row's gap, "too sure" / "too cautious", 12 pt semibold `overText` / `underText` on a canvas halo, kept inside the track.
- **Empty range:** a dashed `textTertiary` track and "none" in `textTertiary`; inert.
- **Scale:** 1 pt `hairline` grid lines at every 20% behind all rows, labelled under them (item 5).
- **A row with answers is a button** (`surfaceSunken` while pressed) opening History at that range, spoken "80–100%: you said about 87%, 40 of 61 happened, too sure. Show them."
- **Legend** above, `footnote` `textSecondary`, two lines that wrap only between items (D99): the tick "what you said" and the capsule "within luck" (once a range has answers); then "What happened:" and only the dot colours drawn, in the text share's order and words: "no clear lean", "too sure", "too cautious", "under 10 answers". It is the chart's one image element, with `describeCalibrationCurve()`.
- **While calibrating** the dots keep their colours, but no row says a lean, on screen or aloud, and the legend is one line, its dot a grey "what happened".

**The scatter** (`CalibrationChart`; D85): axis titles "What happened" above the left edge (horizontal, over the y ticks) and "What you said" centred under the x ticks, 13 pt regular `textSecondary`; no n labels on dots; with any dot drawn, one `footnote` `textSecondary` line under it: "Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said."

**The key is folded** under both (`ChartKey`, `chartKeyCopy.ts`; D76): "How to read this chart" / "Hide the key", the app's fold with its chevron (D95, as "Show the counts" is), closed to start, outside the chart's image element for VoiceOver. It names only what's drawn. The rows' opens "Each row is one range, like 60–80%. The line marks what you said on average; the dot, how often it happened."; the scatter's, "Dashed line: perfectly calibrated." and, with a dot, "Bigger dots hold more answers." Then both: with a dot, the grey-bars sentence (item 8); once a range has 10, "Orange, left of your line: too sure. Blue, right of it: too cautious." (the scatter: "Orange, below the line: too sure. Blue, above it: too cautious.") "Green: no clear lean, within luck or no more than 5 points off."; with a range under 10, "A grey dot has fewer than 10 answers, too few to read yet."

**Insights while calibrating** (D85): under the progress block, "Your chart and badges show up here once your rating unlocks.", then from the first scored answer a fold ("See what’s here so far" / "Hide what’s here so far"; the fine print keeps "Show less", so two open folds never show the same words) over the chart, counts and badges as they are, closed again on a tab switch. One filled **Share** button after the record, above the Plus card; a free user sees the Plus card only once unlocked.

1. **Title = takeaway, subtitle in natural frequencies** ("You called 12 things 80–100% likely. 7 happened."); Today shows the same titles (`chartVerdict`), and nothing when there is no read. **A lean** (the one rule, D35): one side names the largest leaning gap among ranges ≥ 10, never a bigger gap inside luck (`headlineRange`), "You're overconfident at 80–100%", the subtitle adding what would have matched, rounded to 5 ("You said about 88%; about 65% would have matched."); both sides (D37), "You're too sure at 80–100% and too cautious at 60–80%", one figure each ("Of 20 things you called 80–100% likely, 8 happened; about 40% would have matched. Of 55 at 60–80%, 42 happened; about 75% would have matched."). A leaning range is named before any inside luck. **Inside luck** (D57): "You're well calibrated at 60–80%" only when every range ≥ 10 is within 5 whole points (`closeToSaid`, the recaps' rule), else "No clear lean at 60–80%" ("No clear lean overall yet" over several; "You're well calibrated overall" naming the furthest range in the subtitle, D62), the subtitle giving the expected count ("You called 21 things 60–80% likely. 12 happened, and you'd expect about 14."). **Furthest off** (D37): first line under Category badges, `subhead` `textPrimary`, "Furthest off: finance. You said about 85%, and 9 of 21 happened.", past `MIN_N_CATEGORY` with a lean the rule names; a ≥ 44 pt button with the fold chevron, unfolding in `textSecondary`, "About 45% would have matched. That gap is already in its score, 80, which still clears Silver's 70 at its low end." (D59).
2. **The scatter's regions labelled in place:** under the diagonal warm-tinted *Overconfident*, above cool-tinted *Underconfident*, the diagonal *Perfectly calibrated*: three channels, position, tint and text. Zone words on the empty chart and once a range has 10 (D58, D63); on the Warm-up's when its verdict names a lean. Each word on a canvas halo (over a tint, grid line or luck bar `over` text was 4.27:1, under 4.5:1; 4.62:1 on canvas).
3. **Dots** coloured by side (`rangeMarkColor`), unlabelled; on the scatter sized by n (radius 4–10). **No line joins them** (D96): five buckets are not a function, and 6 of 9 testers read one as a trend over time.
4. **Under Insights' chart:** the subtitle, then in `footnote` `textSecondary` "Tap a range to see the predictions behind it." and, with answers but none under 40%, "No scored answers under 40% yet, so your rating doesn’t cover things you thought were unlikely." (`coverageCopy.ts`; the rows took the coverage chips' place, D96).
5. Ticks in `caption`, `textTertiary`, at every 20%; labels thin where they would touch (the rows: 0, 50 and 100%, then the ends; the scatter: every other, without "%"), the grid lines never.
6. `describeCalibrationCurve()` for screen readers; "Show the counts" is the table.
7. Motion: only the Warm-up's dots, `reveal` (§6.1). The rows don't animate.
8. **Chance bars** (D4, D35, D47, D58): behind each dot a grey capsule (`textSecondary` 16%, 10 pt across, upright on the scatter and level on the rows, no end caps, 1 pt `textTertiary` outline, ≥ 4.6:1 on canvas and both tints: WCAG 1.4.11) over the central 80% of a perfectly calibrated forecaster's binomial outcomes at that n (`BucketStat.chance_low/high`). The one lean rule: coloured over/under only outside its bar, by > 5 points, from 10 answers (`MIN_N_BAND`); else `textSecondary` (Warm-up dots nearly always). Its key sentence: "Grey bars: where a perfectly calibrated dot lands 8 times in 10 with that many predictions. A dot inside its bar can’t be told apart from perfect calibration."; spoken alike. **"Show the counts" / "Hide the counts"** (`BucketDots`; D4, D98), per range: an 8 pt mark in the dot's colour, the range and, where it leans, the lean's words in its text colour, "n=61" at the right; the figures on their own line ("said 87%, happened 66%, chance 82–92%"); the drawing; "40 of 61 happened; your numbers expected about 53." **One drawing per list** (`countsForm`): 8 pt dots 3 apart, one per prediction, ink if it happened and hollow (`controlBorder`) if not, while every range fits one row (33 at 402 pt, 26 at 320); once one doesn't, a 10 pt bar for every range, ink to what happened. Never a dot for several: it can't show 53 of 61, and a list that changed drawing halfway read as an error. A 2 × 14 pt `textSecondary` mark stands at the expected count (`expected_yes`), cut into the bar by 1 pt of `canvas` either side. Where the range leans, only the stretch between what happened and that mark is coloured: too sure, the expected ones that didn't happen (hollow dots edged `overMark`, the bar filled with it); too cautious, those past the mark that did (`underMark`). While calibrating, no lean words and no coloured stretch. The engine does the math; components draw.

Error bars with caps are banned — lay readers treat caps as hard limits.

### 7.3 Confidence input (Log and Warmup)

- A `readout` number (48 pt, tabular) over its own gloss line, "about 7 times in 10" (`naturalFrequencyFor`); a slider (`@react-native-community/slider`, `step={5}`, ticks at 20/40/60/80, the bucket edges), `selectionAsync` per step; no tinted zone or chip for any number (D23).
- **Keep** ±5 buttons (or `accessibilityActions`) and the `adjustable` role (`src/components/ui/adjustable.ts`): the slider must not regress VoiceOver. On the readout's row, right-aligned, from 360 pt and up to 1.15× text; else under the slider (their own row pushed Next and Save below the fold at 667 pt).
- **One scale** (D77): 0–100 in 5s on Log, Warmup and trivia; on two choices a number under 50 is the chance the pick is right, never flipped. Under it "50% means no idea, a coin flip." (Warmup adds "Tap the bar to pick a number." on its first three), spoken with the label ("How sure are you? 50% means no idea, a coin flip."), not as `accessibilityHint` (that would replace iOS's "swipe up or down to adjust"); the tap tip is never spoken.
- **Starts empty** (D13): "Slide to set" in the number's slot (`title3`, `textSecondary`), the thumb at 50% in `controlBorder` grey, unfilled; the first drag, track tap (`tapToSeek`), thumb touch or ±5 sets a number, the first ±5 giving 45 or 55 like VoiceOver's first swipe (D36, D49); VoiceOver hears "not set". Next and Save wait for a number (a preset can't tell untouched from chosen, `research/confidence-2026-10.md` §2).
- **One height in every state** (D77): the number's line plus one gloss line, kept as space while empty, so nothing moves; the gloss never beside the number.

### 7.4 Badges — the "Lens" emblem

`<LensEmblem tier size progress palette />` (also `displaySize`, `inkColor`, `progressColor`; no category): a continuous-corner square (radius 28%) holding the **calibration diagonal**; 18 pt in a share card's chip, 22 in an Insights badge chip, 28 in How scoring works' legend, 30 on Today's identity line, 44 on the Wrapped card, 64 in the tier-up flip (`MilestoneCard`), 88 / 112 as the identity card's hero (Post / Story). Tier = **fill + rings + written label**, never colour alone:

| Tier | Emblem | Fill | Rings | Accent |
|---|---|---|---|---|
| Getting started (`guesser`) | dashed outline, dotted diagonal | none | 0 | `controlBorder` |
| Bronze (`tracker`) | solid outline, solid diagonal | `surfaceSunken` | 1 | `textSecondary` |
| Silver (`forecaster`) | filled | `emblemMid` (graphite) | 2 | `emblemMark` diagonal |
| Gold (`sharp`) | filled, deep | `emblemDeep` (ink) | 3 + bezel ticks in gold | `medalGold` hairline, `emblemMark` diagonal |
| Platinum (`oracle`) | gradient `emblemDeep`→`medalGold` | — | 4 + bezel in gold | `medalGold` hairline |

- **Medals** (D80, D94): opening How scoring works → Badges, and reached from Insights by a "How badges work" link under the "Category badges" header (the line itself is no longer on Insights), one small line: "Badges go Bronze, Silver, Gold, Platinum. Bronze comes with 20 scored answers; Silver and up say how far you can trust your gut in that category." No bronze or brown tint. Platinum's gradient stops are plain hex (`paletteFor`; react-native-svg drops a stop it can't read as a number).
- The emblem carries no category mark. An Insights badge row (`CategoryBadge`) leads with the category's icon (16 pt) and name, its score or counts and hint under them, then a chip holding the emblem and the tier written out ("Gold"); a share card's chip pairs the emblem with the category's name.
- **Not yet earned:** the `progress` prop: outline dashed and faint (40%), a solid stroke tracing progress.
- **The hint names every unmet requirement:** "3 more scored answers to reach Bronze", "Score above 70 at its low end to reach Silver", or both; the threshold only, never a provisional score.
- **The category's score** (D28, D35, D46): past `MIN_N_CATEGORY` (`score_is_provisional` false), the row's meta line "Score 84, give or take 5, from 52 scored", rounded, `textSecondary`, never display size; a tier above Bronze needs score minus give-or-take over the bar. Before, the count to go and plain counts (D53). Criteria in the engine (`evaluateBadge`); `src/constants/badges.ts` is presentation, no emoji.
- **"Getting started"** (D36), tagline "Fewer than 20 resolved here"; higher taglines say "at its low end". The badges intro says when the first comes ("Bronze comes with 20 scored answers"); no second line repeats it.
- Rows keep the one category order (`CATEGORIES` in `src/types`, then added ones), like Log's chips and History's filters.
- **Chips, not hues** (five tier hues would collide with the lean colours): `BADGE_CHIP_COLORS`: Getting started, Bronze, Silver a darkening grey ladder (5.34, 6.69, 10.8:1 light; 5.85, 7.61, 9.42:1 dark); Gold the gold chip (7.20 / 8.72:1); Platinum `action`'s ink (white on `#15171B`, 17.9:1; `#15171B` on `#F2F3F5` in dark, 16.2:1), its emblem in the other appearance's tones (`paletteOnInk`, `CHIP_EMBLEM_INVERTED`). `badges.test.ts`: pairs ≥ 4.5:1, Gold and Platinum faces ≥ 3:1 on their chips.

### 7.5 Share cards

- **Hierarchy** (`IdentityCardContent`, pt on the 360 pt canvas, ×3 exported): the hero emblem, eyebrow "My calibration" (13, bold) → identity line 34 Bold (every category at the top tier, two short names at most, else "and N more", D54) → contrast line 20 bold → the receipt, 15 (`shareSubline`: "Calibration 87/100, give or take 3, from 148 scored answers") → **the read**, one sentence in the receipt's type (D86): Insights' chart title in the first person with a full stop ("I’m overconfident at 80–100%.", "I’m too sure at 80–100% and too cautious at 60–80%.", "No clear lean at 60–80%."; `chartReadTitle`), once unlocked and a range has 10, inside the card's one label → the badge chips (18 pt emblem, 13 bold name) → footer "Fairly Sure" over "Learn when to trust your gut" (D80; Wrapped and Warm-up cards too), **≥ 32 px at ≥ 4.5:1** (15 / 14 pt on the 360 pt canvas, 45 / 42 px exported; `cardThemes.test.ts` holds every theme). A Post card that must shrink is laid out smaller (`cardFit.ts`), never scaled as a picture.
- **Share sheet:** tabs Card · This week · This year; preview, then **Share my card** and **Share as text**, then Shape, On the card, themes.
- **Formats:** Story 1080×1920 (content within y ≈ 250–1580); Post 1080×1440 (3:4, the tallest X and iMessage show uncropped). Every card is a 360 pt-wide canvas captured at 3×, the same line breaks on every phone; `ScaledCanvas` scales the wrapper, never the captured card.
- **Plain-text share** (spoiler-free, never titles):
  ```
  My calibration · Fairly Sure
  Gold in health · Bronze in money
  ⬜🟩🟩🟧🟧 score 81, give or take 3
  Low to high: 🟩 no clear lean · 🟧 too sure · 🟦 too cautious · ⬜ under 10 answers
  https://apps.apple.com/app/apple-store/id6831917395
  ```
  Under 10 answers is ⬜ (D58); all under 10, no squares ("Score 81, give or take 3"). The link (`@/share/link`, `APP_STORE_ID`) carries `ct=share-card-text` (`APP_STORE_PROVIDER_TOKEN` is set). An image can't carry a link, so the footer's name is its way back.
- **Which categories** (D27, D54): only those past the count gate (20 scored), best first, all at that tier together ("Silver in health and money"); the contrast is the weakest, shown only when its tier differs. None past the gate: "Calibrating" over the dashed lens and "12 more scored answers until my calibration unlocks"; unlocked, the rating leads ("Calibration 89/100" / "Give or take 3, from 148 scored answers"). The text share says the score once.
- **Day-0 card** (D18): the Warmup's counts as an invitation, "5 of 10 right" · "I was 77% sure. How sure are you?" · "10 questions. Real predictions next."; no lean, no score. It leads Share until unlock, then sits behind "Show my warm-up card", without "Real predictions next." (D62, D63).
- **Preview edge:** a `hairline` at `CARD_RADIUS` round the Share and Wrapped previews (the free cards sit about 1.1:1 off the canvas), outside the captured card, sized to the scaled card. **Recap's free look follows the appearance** (`wrappedFreeTheme`): light card in light, Midnight in dark; a chosen Plus theme in both; the saved image is what's shown.
- **SVG gradients** only (they rasterise with `react-native-view-shot`); no Skia, blur or glass in a card.
- Free "Midnight": graphite `#131418` (identity card), light `#ECEEF1` (Wrapped). Plus themes cosmetic, all palettes the app's own; a locked theme shows a small lock, not ✦. Under the under-13 rule only usable themes; with one, no picker.
- **On the card:** per-category eye toggles (Any Distance), the last too, leaving the rating (or "Calibrating") and "N categories not shown (still counted)" (D42, D63). Shape and choices kept like the theme; Erase and account deletion forget them.

### 7.6 Paywall

Structure beats polish. Value header → 3 benefit rows (symbol + line) → plan cards (radio; **Annual first and preselected**, Monthly, Lifetime smaller) → **honest timeline** → **one** CTA. Prices and trial length **always as the store reports**. Words in `paywallCopy.ts`.
- **Every recurring price names its period** ("$34.99 a year after 1 month free", "$4.99 a month"); Lifetime is the bare price under "Pay once, keep it".
- **The trial is plain:** a filled pill ("1 month free", `action`/`onAction`) beside the plan name in place of its tagline, the billed price leading its row; a renewing plan without one says "No free trial" (`footnote` `textSecondary`, never Lifetime) only while another has one; the timeline box opens "How the free trial works". No trial: Annual's tagline "Best value".
- **Annual's monthly figure:** "$2.50 / month" under its price (`footnote` `textSecondary`, one line, no full stop), spoken "Works out to $2.50 a month."; RevenueCat's `pricePerMonthString`, never our division, absent if none. The billed amount stays most prominent (3.1.2).
- **Timeline** (store units): *Today* — full Plus access · *Two days before* — a notification with renewal date and price (only while notifications are on, D16) · *In 1 month* — your year starts; cancel at least 24 hours before.
- **CTA** follows the plan ("Start 1 month free, then $34.99 a year" / "Subscribe for $4.99 a month" / "Buy once for $79.99", D62). A trial shows only if RevenueCat says the customer can take it; unknown = none. **No trial toggle** (3.1.2).
- **A sample** (D37): once unlocked, Insights' Plus card holds one Coach-shaped card on `surfaceSunken`: "A sample, on your own numbers", the receipt ("76% came true at 60–80%", the range used most with ≥ 10), one line, "Written by the app from your record. With Plus, Coach writes cards like this when you ask." Never the model.
- **Plus never interrupts:** no pop-up, nothing on launch or mid-task, one teaser per screen at most, × always visible.
- Keep "Restore purchases" as a text button, the "stay free forever" line, the trial terms, Terms/Privacy links.
- **Plans didn't load** (billing builds): "Plans didn't load." (`subhead` `textSecondary`) over a secondary "Try again" (44 pt capsule, ink label, `controlBorder` outline), retrying in place ("Trying again…", no taps; a repeat failure re-announced). Not with no key ("Plus isn't available on this build yet."), under 13 (local-only page) or on Plus. Restore stays pressable; no failure reads as Plus.
- **Close:** a 44 pt × on `surfaceSunken` top right ("Close") plus "Not now" at the bottom; the screen insets its own top. `CloseButton`, shared with Account.

### 7.7 Navigation and sheets

- **Four tabs** (D3), one-word labels, filled symbols; never disable or hide one; explain empty sections in place. Log isn't a tab (tabs navigate): `LogButton`, a 32 pt `action` disc in a 44 pt target, trails **Today's** title bar only (D21) and opens Log full height ("New prediction", round ×); nothing sits under it. Unsaved text asks before a swipe or × discards it (Discard prediction / Keep editing). JS tabs until SDK 58's native tabs (same layout).
- **Sheets** (`formSheet`, grabber, fixed detents; `fitToContents` has sizing bugs): **Resolve** and an open prediction's details at 0.75, expandable; **Share**, **How scoring works**, **trivia** full height; **Log** a full-height sheet (`modal`); **Paywall** a full-screen modal. A swipe with unsaved text asks first.
- **Every sheet shows a way out before anything is done:** the round × (`CloseButton`) at the top, one top inset on every sheet (`SHEET_CLOSE_TOP`, 16), a title on its row centred on the × (`sheetTitleInset`), besides grabber and swipe (the symbol, not the word). One finishing action is the single filled capsule; a sheet that only reads or shares closes from the × with no Done.

### 7.8 Empty states

`EmptyState`: an SF Symbol (its `symbol` prop, 36 pt, `textSecondary`, hidden from screen readers; `calendar.badge.plus` Today, `clock.arrow.circlepath` History, `square.and.arrow.up` Share), one `textSecondary` sentence, and a primary-capsule way forward. No italic grey; never "Nothing to share yet". Today's **Log a prediction** repeats the "+" in words until something's listed. History (no "+") says when the first answer comes and offers **Answer it now** (one ready), **Answer the first one** (two), **Answer all N** (three+) or **Log a prediction**. Emptied by filters: the sentence alone.

### 7.9 Copy and tone

**Voice** (D76; `research/voice-sample-sheet-2026-11-23.md`): short sentences, fact first, the reason one tap away in How scoring works. Plain words, the app's own kept ("Heads up", "locked in", "Stuck? Try one:"; *calibration*, *overconfident*, *underconfident*, badge names). One word per thing: "scored"; "too sure" / "too cautious" in sentences beside the chart's *overconfident* / *underconfident*; "range" (D62). Warmth at the moments that matter (first answer, a miss, an ended streak, coming back: "Welcome back. 2 predictions are waiting. Go with what you remember."), not every line. A next step where someone might stall ("Start with one about tomorrow."). A main surface (Today, Insights, Log, Resolve, the Warm-up result) gains a sentence only by losing one.
- **Never dropped by a rewording:** no number before 20 scored; a same-day answer said unscored once, before it's given; the lean rule's words; the integrity counts under "More about your record"; any consent, billing or legal fact.
- About the evidence, never the person, until the evidence is enough (D18); the sentence leads, the chart follows. Numbers first, with natural frequencies ("7 in 10").
- **No guilt:** the streak says what today adds, never the cost; an ended one is said plainly for a week (D60). Never *missed*, *lost*, *broke*.
- **One a day keeps it, three is the goal** (D17): "One prediction today makes it 16" → "Today counts. Goal: 1 of 3" with pips → "Today's goal met"; nothing implies the streak needs three.
- **Rest days**, as relief: "Yesterday was a rest day", "1 rest day saved", "A rest day comes with day 7" (from day 3), "Today saved a rest day"; the streak row's third line, `caption` `textTertiary` (`textSecondary` on the tint), in its one spoken sentence.
- Sentence case; no ALL-CAPS. No arrows (→) in app text; a path in words. Line parts join with a comma or separate lines, not " · " (share cards, the text share and notification bodies keep theirs).
- Badge gating, plainly: "Badges follow how well your numbers match what happens, not how often you’re right." (D62); under a new Bronze, which comes with the count alone: "Bronze comes with 20 scored answers. Silver and up follow how well your numbers match what happens."
- **What reads as one never splits** (320 pt): ranges keep their dash (`holdRanges`, word joiners, wherever drawn), counts their words ("1 of 3"), prices their period, dates their day, "Next milestone" its own line, "30 days" whole; via no-break spaces so screen readers hear the same.

### 7.10 Resolve

Fast, neutral, honest, in that order.
- **Confidence first:** "On 3 Sep you said **70%**" (number in `title1`), the prediction in `title2`, "Did it happen?" (hindsight rewrites prior confidence, Fischhoff 1975).
- **Yes and No:** two equal neutral capsules (`surface`, `controlBorder` outline, `textPrimary`, `checkmark.circle.fill` / `xmark.circle`); never `action` or red (red is for destructive actions).
- **Skip is not a peer** (D10): text button "Can't tell / doesn't apply" with "It won't count toward your score."
- **One line at most above the question**, first for VoiceOver (`beforeAnswerNote`): not due yet, "It’s due in 3 days. Know already? Go ahead." (§7.11's date words); same-day (D41, D45, D56), "Heads up: an answer today won’t be scored, because you logged it today. Tomorrow it will." (`sameDayHeadsUp`; "…because you reworded it today…" after a rewording), adding "For something you do every day, log the next one the evening before." only when the same words were answered before (D62; never after a rewording), in the not-due line's place, never both. Any route in, a Can't tell being answered included; a due one gets neither.
- **After the tap** (D50, same for Yes and No): `resolve` motion; the bucket line ("At 60–80%, 6 of your 9 calls happened."; "That's your first call at 60–80%."), counts from the store; from 10 in range, "You said about 69% and got 77%."; then, before unlock, "70% means right about 7 times in 10. A miss isn't a mistake, and a hit isn't proof.", after it, "Your rating went from 91 to 89. One answer only nudges it. The pattern is what counts." (once per run; never after Change answer); then the optional reflection ("Anything to remember about this one?"), never before.
- **First answer ever**, in the range line's place, same for Yes and No (else a hit reads as *I was right*): "That's your first. 70% means right about 7 times in 10. It takes around 20 scored answers before we can tell how you're doing." (under 50: "30% means it happens about 3 times in 10.")
- **Same-day answer:** "Saved, but not scored, since you logged it today." ("…since you reworded it today"), **Log it again** right under it, above Done.
- **Change answer** (D34): text button "Change to: it didn't happen" switching in place, keeping the reflection; never back to open.
- **A skip taken back:** its History row opens Resolve titled "Not scored", then "You marked “{title}” as can’t tell. If you can tell now, answer it and it counts like any other. You can answer it until the end of Thu, Nov 13." and a secondary **Answer it now**, which writes nothing until Yes or No. Past its week: "…It’s more than a week past its due day, so it stays that way and isn’t scored.", no button.
- **Milestones** (§6.2) on the answer that earned them; a **checkpoint** card (milestone tint, flame and count in `readout`, the name, "Next milestone: 30 days."; "7-day streak" spoken first) in the milestone card's place, after it when both. The sheet scrolls; Done stays reachable.
- **Log it again** (D56): secondary capsule under Done; saves the reflection, opens Log with title, category and lead time, confidence empty; labelled with its date in Save's words (`logAgainWords`). Not in a run.
- **A run** (3+ ready): **Answer all N**, "2 of 5" over a thin `action` bar, one prompt at a time; **Next** (**Finish** last), reflection behind "Add a reflection", Skip moves on; always a tap, never a timer (WCAG 2.2.1); the rating's reason once. Ends "All caught up" with "3 answered. 2 happened. You expected about 2." (skips apart as "can't tell") over Today's streak row.
- "Already answered" / "not found": §7.8.

### 7.11 Prediction rows and the Today list

- **Rows, not cards** (D33): one grouped `surface`, `md` outer corners, hairlines (`PredictionCard` `position`, `rowPosition`).
- **Layout:** title (`body`, 3 lines; 6 above 1.15× text); category symbol + "Health due in 3 days" (`footnote` `textSecondary`); a status ("Happened", "Ready to answer") in semibold ink with glyph. Right column: "70%" `headline` tabular over a 44 pt 0–100 scale (`emphasis` track, ink tick). No caps, no hue on the confidence, no dots between parts.
- **Dates in words** (`relativeDay`, `src/components/ui/dates.ts`), every due date on screen, by local calendar days: "today", "tomorrow", "in 2 days" to "in 7 days", "yesterday", "2 days ago" to "7 days ago", beyond either way "Nov 21 (Friday)" in the phone's day-and-month order ("21 Nov (Friday)"), the year only when not this one ("Jan 5, 2027 (Tuesday)"); a row reads "due in 3 days" or "answered yesterday", spoken the same; an open prediction due today reads "due today by 11:59 PM" (`dueDay`, D80; the phone's clock), not an answered one or Save, "by" + time held together; no-break spaces, breaking only before the bracket. Notifications, share cards, the CSV, Can't tell's last day and non-due dates keep their own forms.
- **Section headers** (`SectionHeader`): `headline` title, tabular `subhead` count at the right, never "Title · N"; rows under "Ready to answer" don't repeat it (`showReady={false}`) but their sentence does.
- **Due is neutral:** groups "Ready to answer", "Next 7 days", "Later"; no amber, no "Overdue".
- **Order** (D22, D48, D68): score/progress; the reminder card under it (§7.15); "Ready to answer" + **Answer all N** when any; streak and trivia rows 8 apart as a pair (alone, 16; the block 16 above and below), then the backup card; "Next 7 days"; "Later". The streak row draws above what follows (confetti over trivia). Nothing ready: open predictions first, daily rows after "Later"; nothing open: after the empty state.
- **After a save** (D48): when Log closes, Today scrolls to the new card (the streak row on a checkpoint save) only if not wholly visible, just far enough (bottom 16 pt above the list's bottom; 16 pt below the top if above or taller), after visibility settles (120 ms quiet, 600 ms max), unanimated under Reduce Motion. Only Log's mark (`justSavedId`) triggers it; other tabs drop it on focus (`screenListeners`); sync never sets it.
- **Resolved:** ink glyph + "Happened" / "Didn't", never ✓/✗ or green/red; skips "Can't tell, not scored". Ready rows open Resolve, others their details (§7.23); one-sentence `accessibilityLabel`.
- **History** (D26): "Open" (count right) above the resolved list, due order; category filters on both, a range on resolved only; summary "145 answered, 93 happened". From a row of Insights' chart, a selected chip "You said 80–100% ×" over the filters, combining, cleared by × or leaving the tab, summary matching the chart; edges from the engine (`statsStore.confidenceRangeLow`); a new filter opens at the newest.
- **Can't tell, counted** (D34, D59): "2 answers are Can't tell, so they aren't scored." / "No answers are Can't tell." under "More about your record", from the first answer.
- **Back it up** (D31): oldest prediction 30 days old, nobody signed in: a sunken card after trivia, "Your predictions live only on this phone" / "Sign in to keep them if it's lost or replaced.", **Sign in** and **Not now** (30 days).
- **Reflection:** quoted under the title, `footnote` italic `textSecondary`, 4 lines max, in the sentence ("Your note: …").

### 7.12 Log form

Under 15 s: title → category → confidence (§7.3) → due date → Save (category first; the track record reads it).
- **Title:** one line that wraps and grows; Return is Done; a pasted break becomes a space (Edit too).
- **Category chips** (D29, D39, D61): built-ins, then added (`tag.fill`), hidden ones only if chosen, "+ New category" last; symbol or icon + word; selected = `action` fill, `onAction`, bolder weight (due-date chips, History filters, Share toggles alike). **None to start**; Save waits; a starter idea or Log it again fills it. The track record reads all categories until one is chosen.
- **Due date** (D55): "Tomorrow" (every new prediction's start), "In a week", "In a month", **"Pick a date"**; one chosen at a time: while the calendar is open, "Pick a date" is the choice, even before the date moves off a preset's. The calendar appears only on a "Pick a date" tap (keyboard dismissed): inline on iOS, centred, `accentColor` ink; web's own field, opened at once where allowed (`showPicker`). A non-preset date shows "Pick a date" chosen with the calendar folded. The date in words under the chips (Edit: the earliest allowed when new words move it). The calendar's arrival scrolls just enough to show its block (`useScrollReveal`).
- **Starter ideas:** before the first prediction only, five rows under the empty title ("Stuck? Try one:"), one per category with icon, all due by tomorrow evening (D18); a tap fills all but confidence.
- **Track record** (D57, D76): one `footnote` `textSecondary` line under the confidence, "12 scored finance calls at 60–80% so far. 7 happened.": the category's range from 10 scored, else all categories from 10, else all from 5 with "Early days."; nothing under 5 (`TRACK_RECORD_MIN_N`). Counts, never advice. Free.
- **Its own record** (D32): one `footnote` `textSecondary` line right under the title when the typed words match answered predictions (case, spaces, end punctuation and curly quotes set aside, so Log it again always shows it): "Answered 3 times before: happened 1 of 3." ("Answered once before: it happened." / "…it didn't happen."; "twice"). Outcomes only, never the earlier confidences; skips and open ones don't count; from the first answer. Free.
- **Coverage nudge:** a sunken card above the title, "Everything lately is above 40%." / "Try one you think probably won't happen."; secondary accept, "Not now" cooldown.
- **Save:** the one primary, disabled until title, category and confidence; `commit`; **pinned** under the fields over a hairline. Once started, a `footnote` above names what's missing ("To save, add a category and a confidence."; Edit's Save changes too). Failure: "Couldn't save that. Try again.", never the store's developer message. **The label names the date** (D55; §7.11's words: "Save, due tomorrow", "Save, due in 3 days", "Save, due Nov 17 (Tuesday)"), no-break so it wraps only after "due" or before the bracket, spoken "Save prediction, due in 3 days"; the store's date (`dueDateSavedAt`, clamped to tomorrow) following midnight (`dueWords`). Save changes names none.
- **Save and log another** (D59): restarts the form under "Saved, due tomorrow."; an open duplicate for that day: "You already have this one open, due tomorrow." (D63), and saves.
- A new form starts scrolled to the top (after a save, or filled by Log it again).

### 7.13 Coach cards

Look only (`COACH_AGENT.md` governs). **Receipt first:** the `evidence` figure in `title2` and what it counts in `footnote`, as `coachReceipt.ts` words them ("47%" / "came true in finance", "12" / "scored in finance", "your rating"), the message (`body`), the suggestion (`callout` `textSecondary`). An "AI" chip on the header (`COACH_AGENT.md` §5.6) and once, under the first card, "Coach reads your numbers, not your predictions. It can be wrong." Loading says what it does ("Reading your numbers…"). A × per card; 👍/👎 only once an analytics event takes it, never a follow-up. No celebration, no `medalGold`; hues only for the direction described. **No support surface** (D73): cards, the empty line or nothing, for everyone.

### 7.14 Wrapped

- **Weekly** (true at small n; `wrappedCopy.ts`): the count ("4 scored") with **outcome against expectation**, outcome first ("4 predictions scored. 6 happened. You expected about 4."; the year card too; not a hit rate); one receipt by range ("You said 80–100% 3 times. All 3 happened."); the person's badge news (D62: "New this week: Silver in health." / "Back to Bronze in health this week. A badge follows the record both ways.", never "Back to Getting started"), else progress ("To reach Bronze or higher in health: 3 more scored answers"); a verdict only when earned. Never a "not enough data" card. From a 2-day streak, "15-day streak" in its accent. An empty week with due ones leads with "2 on the way".
- **Yearly:** §7.5 plus Spotify's shape (archetype line, one receipt, selective colour) and the rating: "All time: calibration 87/100, give or take 3, from 148 scored answers."
- **Verdict** (D42): the chart title's rule (`chartTakeaway`, `headlineRange`) over buckets ≥ 10 ("This week, you ran overconfident at 80–100%."), both sides when both ("…you ran too sure at 80–100% and too cautious at 60–80%."); the week's card adds the whole record's read ("Across all 148 scored answers, you're too sure at 80–100%.") so it never contradicts Insights. Two calls, the surest at 60%+ each way: "Surest call that happened", "Surest call that didn't happen" (D60).
- **Closing note** (D23): "2 calls under 40% this week. The unlikely end keeps your score honest." / "Nothing under 40% answered this week. Log something you think won't happen." ("this year").
- Share's left-off categories stay off here, said; totals cover everything.
- `reveal`, no confetti, on the panel around the card (never inside), once a day per session, only with resolutions; Share disabled only with none, the card then saying what *will* be there.

### 7.15 Notifications

HIG: nothing sensitive, a hidden-preview placeholder, no repeats or instructions, title-style titles without end punctuation. Words in `src/notifications/copy.ts`.

| Notification | Title | Body | `previewPlaceholder` | `interruptionLevel` |
|---|---|---|---|---|
| Resolution reminder | Did it happen | Your prediction from Nov 6 · You said 70%; `{title} · You said 70%` with the words switch on and the lock off (D87) | none (no category; iOS's own text). Older builds' delivered ones: "A prediction is ready to answer" | default (active) |
| Digest, open > 0 | Your week ahead | 3 predictions are open. ("1 prediction is open.") | Weekly check-in | `passive` |
| Digest, open = 0 | Your week ahead | No open predictions. What do you think will happen this week? | Weekly check-in | `passive` |
| Trial ending (D16) | Your free trial ends Thursday | Plus then renews for a year at $34.99. | About your Plus trial | default |

- The confidence is in the reminder so the stated number comes first (§7.10). **Words by choice only** (D87): "Show the prediction in reminders" under "Reminder time", off by default; on (lock off), the title trimmed to keep the body ≤ 80 characters. Its line: "Its words will be on your lock screen." / with the lock on, "Not while the app lock is on." (the switch keeps its choice). Due-day reminders' line: "Each shows your prediction and your number." while words show, else "Each shows your number and the day you made it, never its words."
- **No Happened / Didn't** (D79): a tap opens the question. An older build's delivered reminder keeps its buttons and still records (D8) unless it no longer matches, would be same-day or the lock is on (then it opens the question); launch reschedules old-form reminders.
- **Never the streak.** One reminder per prediction, no follow-ups.
- **Permission in context** (D19): launch only checks. With a prediction open, a sunken Today card: "Want a nudge at 7 PM on the day it's due?" (the reminder time, D38) over "Plus a quiet weekly summary. Nothing else." ("Nothing else." with the digest off), **Turn on reminders** (secondary) and **Not now** (first: until 06:00 next day, keeping Day 1's reminder; then a week). You's switch asks too (§7.21).
- **No practice reminder:** launch cancels old ones (`cancelPracticeReminders`); a delivered one opens trivia.
- **Evening** (D9): 19:00 local on the due day (`REMINDER_HOUR`) or the chosen time (D38); due dates stored at noon. Each reminder records its time and words; launch replaces mismatches.

### 7.16 Trends (Plus)

Plain rows: label `textPrimary` left, value `textSecondary` right, titles `eyebrow`; the value drops under its label when both don't fit (`FigureRow`), never squeezing the label. Every row shows its n; below threshold, counts, never a score.
- **While the rating calibrates** (R2): counts only, no score, no read, no lead sentence, no coverage verdict; "Scores by month show up here once your score unlocks and a month holds 20."
- **By month:** a score from 20 scored answers in the month (`MIN_N_PERIOD`), else "19 scored answers, too few for a score". No recent-versus-earlier line: without a give-or-take on the difference, luck alone shows most calibrated people a 5-point "change"; it returns only with one, as Insights' since-last-week (D37).
- **A row's read** (category and horizon; `recordRead`, shared with Wrapped and trivia): in the yearly recap's order, so it never contradicts Furthest off or the Coach: "leans both ways"; one range's lean, named ("overconfident at 80–100%"); else, only when no range has 10, the pooled lean worded "overconfident on average" (D89, 1.3.0: with ranges of 10 and none leaning it is "no clear lean" even when the average leans); else "well calibrated" only when every range of 10+ and the pooled answers are under 5 points off, otherwise "no clear lean". Every score carries its give-or-take ("84, give or take 7, …"; categories Insights' number, months and horizons the same bootstrap; 0 shows the score alone, D35 (b)). A row is one VoiceOver element.
- **What your confidence means:** a row per category and band ≥ 10 (`MIN_N_BAND`), leaning first then by gap, five max, label "Finance at 80–100%" (wrapping) and value "47%, 8 of 17" (one line); the largest leaning gap leads as a sentence ("In finance, your 80–100% has come true 47% of the time."); none qualifying: the closest named with its count.
- **By how far ahead:** *Next day or sooner* (0–1 days logging to due), *Within a week* (2–7), *Within a month* (8–31), *Further out*; empty ones omitted; a score from 20 (`MIN_N_CATEGORY`), else "12 scored answers, too few for a score".
- No `textTransform: 'capitalize'` on labels with numbers or small words; capitalise the string.

### 7.17 How scoring works

Full-height reading sheet, from Insights' points line (**What does this mean?** while calibrating), Today's rating (D59), identity line (`?section=badges`, D27) and streak row (Your streak), and You → Help; never unasked.
- **From a rating** (`?section=rating`): "Your rating" in a sunken block with its own heading and the person's lines, a paragraph each (`ratingDetailLines`, D76): "Your rating is 86."; "Range by range, what you said averaged about 14 points away from how often those things happened, each range counting by how many answers it holds."; "Even perfectly calibrated, 20 answers like yours would typically score about 86, since luck alone moves each range. At this count, your score can't be told apart from perfect calibration." (its other endings in `perfectLine`); "Give or take 5 points with this many predictions."; "Up 2 since last week, from 6 answers given since then, within its give-or-take." None while provisional.
- **Sections** (`headline` over `body` `textSecondary`): what it measures ("It isn't about being right…", the planning study); how it's worked out (the five bands, bigger counts more, a `CLAUDE.md` example); Brier (D24, D35); why it waits; Badges (emblems, criteria, bars); the whole range; Your streak (rest days, why one ends); what doesn't count (skips, Warmup, trivia, the integrity counts in full incl. the category-move rule). Chance bars: a perfectly calibrated dot lands inside 8 times in 10; a lean is called only outside (D35).
- Every number from shared constants or `BADGE_META`, test-held to the engine; one opening a sentence is spelled out.

### 7.18 Warmup verdict

`WarmupVerdictScreen` (D18), about *these ten*, never the person: eyebrow "Your warm-up"; the read in `title1` ("On these ten, you were overconfident" / "…underconfident" / "On these ten, no clear lean"); the counts ("You said 78% on average. 6 of 10 were right."); the advice (below); the bridge, "That was the warm-up. The real thing is your own plans, where people are most overconfident. Start with one about tomorrow."; **Make a real prediction** and **Share my result** (first screen even at 320 × 568); "It isn't about being right. If you say 60%, about 4 in 10 should miss." (D36); the mini chart; the answer key. The result opens at its top (its own scroll view).
- **Intro page** (`WarmupIntro`): eyebrow "A 60-second warm-up", "How sure are you, really?" (`title1`, the one heading), "Ten quick questions. Pick an answer, then say how sure you are." (`body` secondary), centred a little above the middle; the usage line and switch (§7.21) at the foot over **Start** in the pinned bar (`WarmupFooter`), **Skip for now** a text button under it. Questions: nothing above the progress, slider and pinned **Next** (Skip for now under it, the same text button) visible unscrolled on all ten at 375 × 667. VoiceOver hears each question after Start / Next. Reopened mid-quiz, or with a pick kept, it opens on that question. `warmup_started` fires on the intro.
- **A lean only beyond luck** (`research/day0-2026-10.md` §2; `WARMUP_LEAN_MASS`, central 80% of `chanceRange`, D35). Inside luck, plain counts (D36, D61, D76): "You expected about 8 and got 9. Too close to call on ten questions."; a match: "You expected about 7 and got 7. Ten questions can't prove it, so your own predictions are the real test." ("almost none", "none", "all 10" at the ends). With a lean, advice by side of 50 (D77): "You felt surer than you were. Next time you feel sure, go a little lower." / "You knew more than you thought. Next time you feel sure, go a little higher."; under 50, "Your picks came true less often than your numbers said. Go a little lower next time." / "…more often… Go a little higher next time."
- **No 0–100 number** (D20).
- **Which ten:** from the practice tables, the same for all, right answers five first and five second; five within the closeness band, five from the whole class (the band alone tilts overconfident); a place or year first (D59, D61).
- **Answer key in words:** prompt `subhead` secondary; the right answer semibold ink and the user's side ("· You got it" / "· You picked “The Atlantic”"), the fact, the confidence right; the Resolve glyphs in ink; one VoiceOver stop a row; feet and miles too on US phones (D59).
- **One number:** all at one confidence (3+): "You said 75% on all 10. 5 of 10 were right."

---

### 7.19 Launch

The native splash (ink `#15171B`, dark `#0E0F12`) holds until the first screen is decided (database, stores, a first run routed to the Warmup), then fades out over 250 ms: no spinner, no Today before the Warmup; 4 s max (`SPLASH_MAX_MS`).

**Launch page** (`LaunchPage`, D66): the splash's ink in both appearances, the mark where the splash draws it (200 pt, centred), the name under it in `title1` (capped 1.6×), on-ink content in the dark palette's values. Three uses read as one: **at launch** (`LaunchScreen`: the splash fades to it, the name fades in 350 ms, holds 1.1 s from ready, fades out 300 ms; once per cold start; no fades under Reduce Motion; hidden from VoiceOver); **the lock and its cover** (§7.25); **before the database opens**, the mark alone (web's first frame).

### 7.20 Choosing an element

From 18 apps rated 4.7+ and the HIG (`research/elements-2026-10.md` §3). Take the first row that fits; a custom control needs a reason.

| Need | Use | Not |
|---|---|---|
| Move between sections | A tab bar, 3–5 single-word labelled tabs (D3) | An action as a tab; a hidden menu |
| Start a new entry | A tinted "+" in the header, opening a sheet (`LogButton`, D21) | A tab; a floating button over content |
| One of 2–5 related views | A text-only segmented control (Share's tabs) | Icons mixed with words; whole sections |
| Filter a list | Scrolling pills, "All" first | A dropdown |
| One of a few named options | Chips, symbol + word, selected not by colour alone (Log's category and due-date chips; `OptionChip`, words only, for a radio row in You such as Lock after) | A picker wheel |
| A number on a long scale | Slider + ±5 stepper, value large (§7.3) | A slider alone; 21 buttons |
| A number on a short scale (≤ 6) | One-tap buttons | A slider |
| On/off, immediate effect | A switch on a list row | A capsule button |
| Go deeper from a row | The whole row, chevron, current value | A button inside the row |
| Close a sheet or modal | The round × (`CloseButton`) at the top | The word "Close"; a grabber alone |
| The one thing to do | One filled capsule | Two |
| A minor alternative (Change answer, Can't tell, Restore purchases) | A text button, `actionText` subhead, 44 pt | An outlined capsule by the primary |
| Confirm something irreversible | A screen saying what goes, an outlined `destructive`-label capsule, Cancel beneath; or a system alert | A filled red primary |
| Explain a number | A text link beside it ("What does this mean?"), or the number's own one-line reading with a chevron (Insights' points line, D95), to a reading sheet | A tooltip; a long-press |
| Ask for a rating | The system prompt after a finished run, never in the Warmup (D15, `src/review/ratingPrompt.ts`) | A custom pre-prompt; a button that calls the system prompt. The one way to ask in the app is the plain **Rate Fairly Sure** row in You → Help, which opens the App Store's review page and is absent on an under-13 phone (1.3.0) |

### 7.21 You: settings as a grouped list (built as roadmap step 80)

Every You page is a grouped inset list (one `surface` card per group on canvas, `radius.md`, hairlines). Source: `docs/design/YOU_REDESIGN.md`, `src/components/settings/` (words in `youCopy.ts`, `lockCopy.ts`, `categoryCopy.ts`).
- **You** (`YouView`), in order: **summary card** (`YouSummary`): the rating in `readout` (capped 1.6×, one VoiceOver stop) or Today's calibrating bar over "12 of 20 scored answers", never a provisional number; one comma-joined line of streak (while its switch is on) and badges (D27, D54); the account line, once (`accountLine`; nothing while loading); the page's one filled button, **Share** · *Fairly Sure Plus ›* (`PLUS_NAME`; free: no value, opens the paywall; "Active": the Plus page; absent under 13) · six rows, icon, name, a value where it has one, chevron: *Categories*, *Notifications* ("On" / "Off" / "Not allowed yet" / "Off in iOS Settings", `notificationsValue`), *Appearance* ("System" / "Light" / "Dark"), *Privacy* ("Lock off" / "Face ID on", `privacyValue`; absent where it can't lock), *Help*, *Advanced* · account: **Sign in** with "Back up and use on another phone." (hidden on no-accounts builds) or **Sign out** over its footer (D69 (a); "Sign out anyway?" only when something would be lost), then **Erase your data on this phone** / **Delete account**, alone, `destructive`, no chevron · the version line.
- **Pages** push in the tab (`app/(tabs)/you/`) under the app's own bar (`YouHeader`, `BarTitle`, a back control; never iOS 26's glass header); tab bar stays, back swipe works, re-tapping You pops to the top. One line per row at most; other strings name the page ("in You, under Privacy").
  - **Notifications:** the main switch. **One switch** (owner's note #54, `notificationsSwitchOn`): it reads On only with the setting on and iOS allowing (or on web, where the permission can't be read); before iOS was asked, turning it on shows the alert; after a refusal it stores on, opens iOS Settings at once, and turns on by itself once allowed (re-read on every return). Directly under it, only while the setting is on: "Reminders can’t reach you until you allow them." + **Allow reminders** (not yet asked), or "Notifications are off for Fairly Sure in iOS Settings." + **Open Settings** (refused); nothing once allowed or on web. The groups below it are drawn only while the switch reads On: **Due-day reminders** with "Reminder time" (compact picker) and "Show the prediction in reminders" (§7.15), and **Weekly digest** ("How your week went or how many are open, never their words. Stops after four weeks away.") with its Sun–Sat day chips and "Digest time" (D31, D38). Each time, the day chips and the words switch show only while their own switch is on (the words switch only while Due-day reminders is on). At the foot, always, its own group: **Streak and daily goal** (D59, on by default; "Off hides them; your predictions and scores are the same either way."). The same stored permission drives §7.23's reminder clause and the paywall timeline.
  - **Appearance:** System / Light / Dark (§2.4), "Share cards keep their own colours."
  - **Privacy:** the lock, Lock after (§7.25); last, in its own group, **What leaves this phone** (1.3.0; a text page of plain statements for this phone's state, policy link at its foot). The row shows on every phone, with no value where the phone can't lock. **Help:** How scoring works, Help and support, Rate Fairly Sure (1.3.0; absent under 13 and with no App Store id), Privacy policy, Terms of use.
  - **Advanced:** Usage stats (below; absent under 13) and **Export predictions (CSV)** (free, D31; acts in place, `square.and.arrow.up` at its end); dev builds' test-data button at the foot.
  - **Plus** (subscribers): the source line, **Coach (AI)** with its full AI disclosure (free users have no Coach switch), a guest's Sign in, **Manage subscription** (Apple's sheet; not Lifetime), **Restore purchases**.
  - **Categories** (D39): an iOS list like Reminders': rows in Log's order opening each page, **New category** last (hidden while editing), a **Hidden** section (its heading at the footers' inset, as is the category page's "Icon"), Edit in the bar, swipe left to Hide/Show (also via the Edit minus, the page and VoiceOver actions), no reorder; the last shown can't be hidden. A category's page: its icon in an 80 pt `surface` tile with a hairline edge (capped 1.6×), the name field (saved on Return or blur, under the store's length and duplicate rules: "Another category already has that name."), **Show when you log**, the Icon section (§7.24), and for an added category with nothing filed, **Delete category** after an alert ("Delete “Grad school”?" / "Nothing is filed under it. This can’t be undone."); one with predictions is only hidden. A built-in's own word stays free while renamed.
- **Rows:** whole-row target, ≥ 48 pt tall, wrapping rather than clipping; opening rows end in any value (`textSecondary`) and a chevron; acting rows (Sign out, Erase, Export) have no chevron and show it in their label's weight and colour; an on/off row has the switch on the label's line, its explanation full width under both, and is one `switch` element; a choice row (Lock after) stacks label, line and chips two to a row (one to a row from 1.3× text). No capsules in rows. HIG: minimise settings; nothing belonging to a task moves here.
- **The usage switch** (`UsageStatsSwitch`, shared by the Warm-up intro, D69 (b), sign-in, D71 (d), and Advanced): on the Warm-up the line leads and the switch trails on its first line; on sign-in and Advanced (`titled`) "Usage stats" in row-label style with the switch beside it and the line under. One `switch` element ("Usage stats", state, line), the inner one hidden; line `footnote` `textSecondary`. A state-dependent line reserves the longer one's height (invisible underneath), so flipping moves nothing (on sign-in once shown). On sign-in it sits under every sign-in button, over the Privacy policy link.
- **Under 13** (D70): a guest's account group is one static "Kept on this phone" row (no chevron) with a two-paragraph footer; a pre-existing account keeps Sign out with the frozen footer; no Plus row, no Usage stats. Never an age, only "the age range"; strings in `src/components/age/localOnlyCopy.ts`, test-held.
- **Local-only page** (`LocalOnlyPage`, for the paywall and account routes, which deep links reach): round × top right, a `title2` title, one `subhead` `textSecondary` paragraph, one filled **Close**; nothing to buy or sign in to. Titles: "Plus isn’t offered on this phone" (its body adds where a subscription is managed, D72 (c)), "No account on this phone" (a guest), "Backup is off on this phone" (an account signed in before, the frozen footer as body).
- **Erase** (D71 (a); `DeleteAccountView.tsx`): the screen says what goes (everything Fairly Sure keeps here, an earlier account's leftovers included) and what stays (settings, the Plus mirror); the alert "Erase everything on this phone?" adds, between its two sentences, the count of an earlier account's unsent changes, or a "may not have reached our server" sentence if unreadable; **Erase everything** is disabled, label kept, while counting (3 s max); any failed step says "Couldn't finish erasing your data. Try again."

### 7.22 Daily practice, called trivia (built as roadmap steps 88–89)

Three two-choice questions a day, the same for all, apart from everything real (`CLAUDE.md`, Trivia); "trivia" on screen, "practice" in code, `practice_answers` and stored keys.
- **Today row** (under the streak, its shape): a target symbol, "Today’s trivia" over "3 quick questions. About 30 seconds" ("While you wait: today’s trivia" before the first answer, D62), **Start** in `actionText` with a chevron; partway "1 of 3 answered" / **Continue**; done, a check, "Trivia done" / "2 of 3 right. New ones tomorrow", the chevron alone. The whole row opens it. Not before the first prediction.
- **Sheet:** full height, "Today’s trivia", round ×; the Warmup's form (segments answered `action`, current `controlBorder`, to come `hairline`; `title2` prompt, `ChoiceList`, §7.3, nothing preset), answers held to the end.
- **Answers:** "2 of 3 right" in `title1` (never display size), "You expected about 2.", the answer key in a surface card, "Three new questions tomorrow.", *Your trivia so far* (counts, how many to 20, the lean by the chart's per-range rule, two percentages, the chart), ending "Trivia is just for fun. It doesn’t touch your rating, badges or streak."
- **Never:** a trivia streak or reminder, a claim it improves the score, red/green answers, a share card (a scope call).

### 7.23 An open prediction (D25, 2026-10-10)

A not-yet-due prediction opens a 0.75 sheet with the round ×:
- **What you said first:** "On Oct 4 you said **70%**", category, the title in `title2`, "Due in 3 days, with a reminder at 7:00 PM" (the clause only once iOS allows; ", reminders off" when off; date alone otherwise and on web).
- **Edit** (secondary): title, category, due date in place with Log's fields; **Save changes** the one primary. The confidence is shown, never editable (it's the record); on the logging day **Use another number** opens Log as "Another number" (D62). A new date moves the reminder; Edit warns before Save when a change will be counted (D45, D59, D69).
- **Delete** (`destructive` text button): "Delete this prediction? It won't count anywhere, and it can't be undone." with an outlined destructive **Delete** over **Cancel**; when it will be counted (`deleteIsCounted`; `canRenumber` splits the cases) the message says why: "Delete this prediction? You logged it before today, so Insights will count it as deleted. This can’t be undone." on any day after the logging day (new words don't move it); "Delete this prediction? It’s due, so Insights will count it as deleted. This can’t be undone." on the logging day once due.
- **Answer it now** (`actionText` text button): opens Resolve, which says early or same-day itself (Resolve: "It’s due in 3 days. Know already? Go ahead.", §7.10).
- A due one skips this sheet; one here once due reads "Due today" with no early line.
- **Answered** (D34): outcome as glyph and words ("It didn't happen, answered Sun, Nov 1"), the reflection (Add / Change / Remove note, D62). For a day: "Until 6:00 PM tomorrow you can change the answer, move it to another category or delete it. After that it's part of your record.", **Change to: it happened** (secondary), category chips (under them "Moving a scored answer to another category is counted on Insights.", D65), **Delete**; after, "This one’s locked in. Answers can be changed for a day, then they’re part of your record." Always, 12 pt under the outcome, **Log it again, due tomorrow** (D56), or "Logged again, due in 3 days." while open (`openRepeatOf`; "Logged again, ready to answer." once its day has come). Never "Can't tell" here.

### 7.24 Category icons (D40, 2026-11-03)

On a category's page (§7.21) the tile shows the icon (spoken "Icon: 🎓" / "Icon: your picture" / "Icon: the default"); its **Icon** card (`CategoryIconSection`), for built-ins too:
- 24 **suggested emoji** in a wrapping grid of 44 pt cells, radius `sm` (`SUGGESTED_CATEGORY_EMOJI`), a radio group, the chosen ringed 2 pt in `action`, saved on tap.
- **Any emoji:** a field ("Any emoji: type or paste one") taking one emoji as typed, no Use button; otherwise a footnote why ("Use just one emoji.", "Use an emoji, not a letter.").
- **Choose a picture** ("Choose another picture" once set): the library's square crop at 120 px (web: centre square); a failure says so and keeps the icon. **Use the default** (led by the symbol) once an icon is set. Footer "Pictures stay on this phone. Share cards keep their own look."; a failed save is said under the card.
- **Rendering** (`CategoryIcon`): an emoji centred at 80% of its box (`EMOJI_FONT_SCALE`; glyphs run a quarter wide), in a text frame twice the box, no fixed line height (iOS clips text to its frame); a picture at the icon size, corners a quarter of it. Own colours; hidden from VoiceOver (the word speaks).
- **Never on share cards, Wrapped or Share's controls:** a photo never leaves by accident.

---

### 7.25 The app lock (D64, 2026-11-15; built as roadmap step 180)

- **Switch** on You → Privacy, named for the method in use ("Lock with Face ID" / "Touch ID" / "iPhone passcode"), never one the phone lacks; no Privacy row where it can't lock. One line: "Reminders aren’t covered, but they never show a prediction’s words while the lock is on." (true either way, D87), preceded by "That didn’t go through, so nothing changed." after a failed check (announced); without a passcode, where to set one, instead ("This iPhone has no passcode, so there is nothing to lock with. Set one in Settings, then Face ID & Passcode, and turn this on.", `lockCopy.ts`). The phone checks before the switch moves either way.
- **"Lock after"** (D75), under it while on: a stacked row (label, line, chips two a row, radio group, `OptionChip`): "Immediately", "1 minute", "5 minutes" (default), "15 minutes", number held to unit. Line: "It locks every time you leave it." / "Come back within 5 minutes and it opens without asking." The app-switcher cover never varies.
- **Lock screen and cover** = the launch page (§7.19): locked, a line and **Unlock** under the name in the page's fixed colours (the ink primary would vanish); the cover is mark and name only. No Face ID glyph (iOS's prompt has it).
- **Above every screen and sheet** (`FullWindowOverlay`), VoiceOver kept inside; keyboard (dismissed) and system alerts have own windows. No motion in or out (a fade shows what's behind).
- **Scrolls**, safe-area padded, only the name capped, so at the largest sizes Unlock stays reachable.
- **Opens on a tap** (D74): the check starts only on Unlock, at launch and on return.
- **Words:** "Locked. Unlock with Face ID or your iPhone passcode to see your predictions." (by method); a closed prompt adds nothing; a failure adds "That didn’t unlock it. Try again.", spoken and shown.

## 8. Accessibility checklist (per change)

- [ ] Both appearances (D7, D84): the web build with dark emulated, at phone width; every text style sets a colour token.
- [ ] Contrast: text ≥ 4.5:1, graphics/controls ≥ 3:1 (use the token table; don't eyeball new pairs).
- [ ] Nothing distinguished by colour alone (Differentiate Without Color).
- [ ] Dynamic Type: layout survives the largest size; display numbers and bar titles capped at 1.6×; no word breaks inside itself (§3).
- [ ] VoiceOver: roles, labels, `adjustable` controls, chart description / table. A number and its label are one element ("Your rating, 92 out of 100.", D90); a row of facts is one sentence; a toggle row is one `switch` named by its label; decorative pieces carry `aria-hidden` (iOS-only props don't reach web); a share card is one `image` whose label says what it shows, tiers in words.
- [ ] Every section title is a heading (`accessibilityRole="header"`) for the rotor, not inside an already-grouped `accessible` view, which swallows it. A chip row is a named `radiogroup`.
- [ ] A value says so on web too: `adjustableProps` sets `aria-valuenow/min/max/text` beside `accessibilityValue`, which react-native-web drops.
- [ ] A chosen chip, option, tab or toggle says so on web and iOS: spread `chosenProps(kind, chosen)`, not `accessibilityState`, which react-native-web drops (radio and checkbox → `aria-checked`, tab → `aria-selected`, toggle button → `aria-pressed`).
- [ ] Phrases that read as one hold together at 320 pt: ranges through `holdRanges`, counts and labels with no-break spaces ("Goal: 2 of 3", "30 days"), "Next milestone" on a line of its own.
- [ ] Reduce Motion: `reduced` variant renders; haptics still fire.
- [ ] Reduce Transparency and both ends of the iOS 27 glass slider (ultraclear ↔ tinted): anything floating on glass stays legible.
- [ ] Tap targets ≥ 44×44 pt.

---

## 9. Libraries

Pinned for **Expo SDK 55 / RN 0.83.10** (`node_modules/expo/bundledNativeModules.json`). Always `npx expo install <pkg>`.

| Need | Use | SDK 55 pin | Notes |
|---|---|---|---|
| Styling | `StyleSheet` + `src/constants/theme.ts` | — | Zero deps. |
| Motion | `react-native-reanimated` + `react-native-worklets` | 4.2.1 / 0.7.4 | Jest: `setupFilesAfterEnv` with `require('react-native-reanimated').setUpTests()` and `jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))`. |
| Hero moments (optional) | `lottie-react-native` | 7.3.x | 7.4+ needs RN ≥ 0.84; needs designer JSON. |
| Charts | existing `react-native-svg` | 15.15.3 | Animate via Reanimated. |
| Share export | existing `react-native-view-shot` | 4.0.3 | Pinned until the SDK moves. |
| Icons | `expo-symbols` | ~55.0.9 | Ionicons fallback. |
| Category pictures (D40) | `expo-image-picker` + `expo-image-manipulator` | ~55.0.24 / ~55.0.21 | Library only (camera and microphone permissions off in `app.json`); square crop, 120 px PNG; both work on web. |
| Haptics | `expo-haptics` | ~55.0.18 | Web: no-op. |
| Slider | `@react-native-community/slider` | 5.1.2 | Works on web. |
| Date picker | `@react-native-community/datetimepicker` | 8.6.0 | "Pick a date" (§7.12): `display="inline"` on iOS 14+ (sized from the picker itself; no style overrides it). Check web before relying on it in screenshots. |
| Glass accents | `expo-glass-effect` | 55.0.11 | iOS 26+; check `isLiquidGlassAvailable()`; `opacity: 0` breaks it. |
| Native tabs | `expo-router/unstable-native-tabs` | in expo-router 55 | Unstable until SDK 58. Keep JS `Tabs` in `_layout.web.tsx` (web: a text-only top pill). |
| Sheets | expo-router `formSheet` | built in | Liquid Glass on iOS 26+. |

**Avoid:** NativeWind (v4 = full rewrite; v5 = RC "not for production"), Tamagui, Gluestack, react-native-reusables, HeroUI Native (no web), React Native Paper (Material idiom), Moti (unmaintained, Reanimated 4 breakage), Victory Native XL (no web; v42 needs Skia ≥ 2.6), Skia inside share cards (view-shot can't capture GL), Rive, react-native-ease, expo-mesh-gradient (no web), `@gorhom/bottom-sheet` (formSheet is native), `@expo/ui` SwiftUI on SDK 55 (beta, no web).

**SDK upgrade:** 55 straight to **58** (D5), skipping 56 and early 57 (Hermes V1 + worklets memory regression); 56 breaks `@react-navigation/*` imports (codemod exists); 58 stabilises NativeTabs.

---

## 10. The web build

For automated screenshots and checks: every screen and share card must **render** on web. Not a faithful iOS preview: SF Symbols fall back to Ionicons/Material, no glass or haptics, share-card *export* is native-only, the Appearance override doesn't show. Judge native layout on the cloud iOS Simulator (`sim-playtester`), type, materials and feel on the iPhone.
