# Fairly Sure — Design System

**Audience:** anyone (human or agent) changing `app/**` or `src/components/**`.
**Authority:** this file governs *how the app looks, moves and reads*. `CLAUDE.md`
governs *what the product does*; if the two conflict, `CLAUDE.md` wins and this file
gets fixed. A rule that would change product behaviour is tagged **Proposed** and needs
the owner's sign-off, as a row in [`UI_ROADMAP.md`](UI_ROADMAP.md) §2, before anyone
builds it; nothing here is tagged now.

**Evidence:** every rule below traces to the sourced research in
[`research/`](research/) (market, libraries, visual-language, done 2026-09-25; patterns,
done 2026-09-28 and behind §2.5 and §7.10–§7.15; confidence, done 2026-10-05 and
behind §7.3, §7.14 and §7.18; elements, done 2026-10-06 from 18 apps rated 4.7+ and
8,057 of their reviews, behind §7.20 and §7.21; retention, done 2026-10-07, behind
the rest days in §7.9 and §7.22's daily practice (trivia on screen since 2026-11-25); day 0 and day 1, done
2026-10-09, behind §7.5's Day-0 card, §7.10's first answer, §7.12's first due date
and §7.18; the blind dry runs, done 2026-10-09, behind D23–D31 across §7.1, §7.3–§7.5,
§7.10–§7.12, §7.14, §7.17, §7.21 and §7.23; debiasing and accessibility, done
2026-10-12, behind §7.12's own record (D32) and two items in §8). The
"before" screens are in [`baseline/`](baseline/) (web-build captures, so fonts and the
tab bar look like a browser's). Contrast ratios below were recomputed 2026-09-26 with
the WCAG 2.x formula.

**Visual direction (roadmap D33, decided and built 2026-11-01): Instrument.** The brand
has no hue. Actions and selection are drawn in ink, so the only colour on any screen
means over, under or on the line (§2). The face is Instrument Sans (§3). The identity
leads the hero, left-aligned, with the rating as its receipt on a gauge (§7.1), and
lists are grouped rows with each prediction's confidence in its own column (§7.11).
It came out of a review against the frontend-design skill
(`.claude/skills/frontend-design/`), which found the earlier look generic. The skill's
rule still holds: this file is the brief, and the skill's process, restraint and
writing rules apply within it (`CLAUDE.md`, Visual design).

**Status (2026-11-16):** the tokens are in code at `src/constants/theme.ts` (light
and dark both live, following the phone; Instrument Sans as the face), and `src/constants/theme.test.ts` pins every recorded
contrast pair. Colour is fully migrated: no hex literal is left in `app/` or
`src/components/` outside `BADGE_META` and `cardThemes`, which hold their own palettes
by design. A few font sizes are still raw numbers rather than `type.*` (the tab labels'
11pt, an emoji's size); migrating one is in scope for the file you touch (rule 0.1). Dynamic Type caps live there too:
`DISPLAY_MAX_SCALE` (1.6×) for the one display number per screen and `CARD_MAX_SCALE`
(1.2×) for share cards, which are fixed-layout images.

---

## 0. Non-negotiables (read this if nothing else)

1. **No new hex literals in components.** Import from `@/constants/theme`. Migrating an
   existing literal to a token is always in scope for the file you are touching.
2. **One hero per screen.** At most one display-size number, and it is never a
   countdown. Progress-to-unlock is a ring or segmented bar, not a big numeral.
3. **Never present noise as a number.** Provisional scores render as a
   calibrating/progress state, never as a headline figure (`CLAUDE.md` min-N rules).
4. **Yes and No look and feel identical.** Same animation, same haptic, same neutral
   colour. Green means *calibrated*, never *correct*; red never appears for an outcome.
5. **Colour is never the only channel.** Every semantic colour comes with a word, shape
   or position. Categories get icons, not colours (a person's own icon, D40, is
   theirs: never a meaning).
6. **Ink is chrome, colour is data.** Actions and selection are ink (`action`); the
   chart and every other hue mean over, under or on the line. Nothing else on screen
   carries a hue except the destructive red, the caution amber, the medals' gold (Gold and Platinum, D80) and
   Google's own mark on its sign-in button (§2.4)
   (D33; `theme.test.ts` holds the rest near-neutral).
7. **Text contrast ≥ 4.5:1**, UI/graphic contrast ≥ 3:1, no text under 11 pt, tap
   targets ≥ 44×44 pt.
8. **Every animation respects Reduce Motion**; every haptic has a visual twin.
9. **Liquid Glass on the navigation layer only** — tab bar, toolbar buttons, sheet
   chrome. Never on cards, charts or share cards.
10. **Nothing shareable is paywalled, and no empty Share screen.** The Warmup result is
    the Day-0 card.
11. **Install native packages with `npx expo install`, never `npm i`.** npm `latest`
    of Reanimated, Lottie and Victory no longer supports RN 0.83 (§9).

---

## 1. Principles

| Principle | What it means on screen | Reference |
|---|---|---|
| **Identity leads, the number is the receipt** | "Gold in health" first, left-aligned and large; the rating under it on its gauge; the curve is the proof (§7.1, D33). | 16Personalities, Spotify Wrapped 2025 "Clubs" |
| **Ink chrome, colour only for meaning** | Actions and selection in ink; colour only where it means over, under or on the line, so every hue on screen is information (D33). | Co–Star, Wrapped 2025 "selective pops of colour", HIG Color |
| **Honest about uncertainty** | Calibrating states, labelled regions, ranges shown as soft bands, n shown on every dot. Showing ranges barely costs trust (van der Bles 2020). | WHOOP "calibrating", Oura baseline |
| **Reward honesty, not correctness** | Neutral outcome styling; no confidence is ever rewarded for being a particular number (the integrity bonus went, D23). | Product principle (`CLAUDE.md`) |
| **No guilt** | "Getting started" reads as a starting point; misses and broken streaks are never red, never animated. | Gentler Streak (ADA 2024), Finch |
| **Craft in the frequent path, celebration only at milestones** | Log and Resolve get a precise small acknowledgement; only three moments get the full treatment (§6.2). | (Not Boring) Habits (ADA 2022), HIG Motion |
| **Native first** | Real tab bar, sheets, SF Symbols, system haptics. | ADA 2025–2026 winners |
| **Easy before minimal** | Every control carries a word and stays visible; no gesture-only action; a familiar platform pattern beats a clever one. "Easy to use" is the praise in 204 of 4,899 five-star reviews; the most pared-down app in the set draws the most "unintuitive" ones. | `research/elements-2026-10.md` §1, NN/g icon usability |
| **Don't move the furniture after launch** | Structural changes (navigation, type, dark mode) land before the first public release. After it, a changed UI is the most punished thing in reviews. | `research/elements-2026-10.md` §1.3, Chen et al. 2021 ("comparative" reviews 90% 1–2★) |

---

## 2. Colour

### 2.1 Actions and selection (ink — matches the icon and splash)

Since D33 (2026-11-01) the brand has no hue, and the tokens are named by role.

| Token | Light | Dark | Use | Contrast |
|---|---|---|---|---|
| **`action`** | **`#15171B`** | `#F2F3F5` | primary CTA fill, the "+", a switch that's on, a selected chip's fill, a selection border | `onAction` on it 17.9:1 / 16.2:1 |
| `actionPressed` | `#3A3D45` | `#C9CCD2` | a pressed CTA | |
| `onAction` | `#FFFFFF` | `#15171B` | text and icons on an `action` fill; a switch's thumb | |
| `actionText` | `#15171B` | `#F2F3F5` | tappable text (text buttons, links), set in semibold | 16.3:1 / 17.3:1 on canvas |
| `selectedFill` | `#E3E5E9` | `#2A2D33` | a quiet chosen state: a selected plan, a checkpoint row, the Coach box | |
| `selectedText` | `#15171B` | `#F2F3F5` | text on `selectedFill` | 14.2:1 / 12.4:1 |
| `emphasis` | `#C9CCD3` | `#454952` | highlighted but not chosen: a checkpoint's edge, a gauge's track, a row's scale | decorative |

- One filled primary action per screen (HIG Color: "refrain from adding colour to the
  background of multiple controls"). Selected chips are ink-filled too (§7.12); they
  are choices, not actions, and carry the bolder weight as well as the fill.
- In dark, actions turn light with ink on them (`onAction` flips). A switch's thumb
  follows `onAction` so it reads on a light track.
- Tappable text has no hue to mark it, so it is always semibold and says what it does.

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
| `textTertiary` | `#646873` | 5.06:1 canvas · 4.66:1 sunken · 4.42:1 `selectedFill` (an edge there, not text) · the chart's luck-bar outline, ≥ 4.6:1 over its region tints in both appearances (D47) |
| `destructive` | `#C4271C` | 5.75:1 on white, 4.81:1 on sunken (sign-out, delete only) |
| `cautionText` / `cautionBackground` | `#7E4600` / `#FBEFD6` | 6.67:1 (account deletion's warning only) |

`controlBorder` is never an edge on `surfaceSunken` or `selectedFill`: it falls under 3:1
on both in light, and on `selectedFill` in dark (2.87:1). A control on a sunken card or track (a nudge's button, the raised segment of the sign-in switch and of Share's tabs, an empty
coverage range) or on the
checkpoint tint takes `textTertiary` for its edge (`onSunken` on `Button` and
`MomentChips`; steps 193 and 195).

The Lens emblem has its own three (§7.4): `emblemMid` `#5B5F69` (Silver),
`emblemDeep` `#15171B` (Gold, and where Platinum's gradient starts) and `emblemMark`
`#FFFFFF` (the diagonal and bezel on a filled face); in dark `#9EA2AB`, `#F2F3F5` and
`#15171B`.

### 2.3 Calibration semantics (Okabe-Ito derived, colour-blind validated)

Cool = underconfident, warm = overconfident, green = on the line.

| Role | Chart mark (≥3:1) | Text on white | Chip text / bg | Text on a dark card |
|---|---|---|---|---|
| `over` ("runs hot") | `#D55E00` (3.87) | `#B84E00` (5.09) | `#9A3F00` / `#FFF1E6` (6.15) | `#F28A4B` (7.31); mark `#E06B20` |
| `under` ("runs cool") | `#0084C7` (4.10) | `#006C9E` (5.77) | `#005A85` / `#E6F4FB` (6.68) | `#5CB4EC` (7.90); mark `#2D96D8` |
| `calibrated` ("on the line") | `#009E73` (3.42) | `#00785A` (5.48) | `#00664C` / `#E3F6EF` (6.22) | `#3CC79A` (8.44); mark `#14A87B` |
| too few (a range under 10, D58) | `textSecondary` (chart dot) | no lean word | | `muted` |
| `medalGold` (Gold's and Platinum's hairline and bezel, Platinum's gradient; `oracleGold` until D80) | `#B7791F` (graphic) | Gold's chip `#6B4510` / `#F7ECD3` (7.20) | | `#E8B64C`; dark chip `#E8B64C` / `#2A1E08` (8.72) |

Lean colours are drawn on `canvas` and `surface` only. In light a mark is never set on
`surfaceSunken` or `selectedFill` (`calibrated` measures 2.86:1 and 2.71:1 there), nor
lean text (`over` 4.26:1 and 4.03:1). Over the chart's region tints the words need a
canvas halo (§7.2).

Validated with the dataviz palette validator (Machado 2009 CVD simulation): worst
colour-blind ΔE 11.0 (light) and 11.0 (dark), both pass. That ΔE is the validator's
OKLab distance ×100, whose pass lines are 8 for colour-blind viewers and 15 for normal
vision; it is not CIEDE2000 (`research/colour-2026-11.md` §4). Since D33 the brand has no
hue, so no chrome can be mistaken for a calibration colour; indigo sat only 3.7 ΔE from
`under` for tritan viewers. Rule 0.6 keeps it that way.

### 2.4 Rules

- Outcome (Yes/No) = filled vs hollow **ink** glyph (`checkmark.circle.fill` /
  `xmark.circle`), never green/red.
- The hero score numeral is always `textPrimary`. Colour goes to the *direction* of
  miscalibration (over/under), never to good/bad.
- Categories are identified by SF Symbol + label only (§5), or by the person's own
  emoji or picture + label (D40, §7.24). That is the one place a hue appears that
  isn't over, under or on the line: it means "the icon you chose" and nothing else.
- **A third-party mark keeps its owner's colours.** "Continue with Google" (step 192, on
  the sign-in screen only) follows Google's branding rules, which forbid a monochrome G:
  the four-colour G from Google's own sample file (`googleBlue` `#4285F4`, `googleGreen`
  `#34A853`, `googleYellow` `#FBBC04`, `googleRed` `#E94235`, the same in both
  appearances), on Google's Light theme in light (`googleButtonFill` `#FFFFFF`,
  `googleButtonStroke` `#747775`, `googleButtonText` `#1F1F1F`, pressed `#E9E9E9`) and its
  Dark theme in dark (`#131314`, `#8E918F`, `#E3E3E3`, pressed `#282829`). It means "this
  is Google's button" and nothing about the record. The label is in the system font, like
  Apple's native button above it, not Instrument Sans (Google names Google Sans or Roboto;
  the app carries neither). `theme.test.ts` exempts exactly those four G tokens and fails
  on any other new hue. Apple's button stays first and the same size.
- The app follows the phone's appearance (`app.json` `userInterfaceStyle: "automatic"`;
  D7, built as step 86) unless the person chooses otherwise: You → Appearance offers
  System, Light and Dark, System first and the default (D84, 1.2.0, the owner's note #15;
  it reverses D7's "no in-app toggle", which followed the HIG's advice that people
  "generally expect all apps … to respect their preference"). The choice is stored on the
  phone and applied with `Appearance.setColorScheme` at launch, while the splash is held,
  and on every change; the web build keeps following the browser. Share cards keep their
  own palettes. Every token is a light/dark pair (§2.5).

### 2.5 Dark neutrals (D7: decided and built 2026-10-07, following the system setting)

Cool graphite, not an inversion (D33). How it works:
each token in `colors` resolves where it's drawn (DynamicColorIOS on iOS, a CSS custom
property on web), so styles made once at load still switch; `themed()` does the same
for a colour outside the palette (the badge chips). Share cards never use `colors`:
an exported PNG keeps its own palette whatever the phone's appearance (`LensEmblem`
takes `paletteOn(card background)` there: the dark palette on a dark card, the light
on a light one).

Rules dark mode taught (2026-10-07):
- **Every text style sets a colour token.** Unset, RN draws black, invisible on the
  dark canvas.
- **Tappable text uses `actionText` on canvas or surface, `selectedText` on
  `selectedFill`.** `action` is a fill; text on it uses `onAction`.
- **`onAction` flips with the appearance** (D33): white on the ink fill in light, ink
  on the light fill in dark. Switch thumbs use it too, never `surface`.
- **Plain values read the appearance through `useAppearance`** (roadmap step 91),
  never react-native's `useColorScheme`. React Navigation's theme takes hex strings,
  so it's the one place a plain value is chosen per appearance, and on web
  `useColorScheme` lost the first switch after a load: the header and the tab bar
  kept the old appearance under content that had changed.
- **Native and browser controls follow the phone too:** no `themeVariant` on the
  date picker, and `color-scheme: light dark` on the web date input, whose calendar
  icon was black on the dark surface without it (step 92).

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

Calibration marks and text use the "Dark card" column of §2.3. On dark `surfaceSunken`
the marks measure 4.65:1 (`over`, the lowest), 4.78:1 (`under`) and 5.11:1
(`calibrated`), all over the 3:1 a mark needs, and the text 6.29:1 or more. The CTA is a
light fill with ink on it (16.2:1), and the fill stands 15.8:1 off dark `surface`.

---

## 3. Typography

**Decision (roadmap D33, decided and built 2026-11-01): Instrument Sans everywhere**,
numerals included (`FONT_FAMILY`). It replaced Inter (D1), the face the
frontend-design skill names first as the generated-app default. Instrument Sans is a
grotesque with a slightly condensed, drawn feel that suits an app about measuring, it
has tabular figures (`tnum`), and it is one face on iOS and web, so web screenshots
stay a faithful preview of type. Four weights ship, 400 · 500 · 600 · 700, the only
ones used (a test holds the tokens to them).
iOS embeds them at build time (the expo-font plugin in `app.json`) under the family
"Instrument Sans", so `fontFamily` plus `fontWeight` picks the face; web registers the
same files under the same family (`src/constants/fonts.web.ts`) with a system fallback
stack. Header titles, tab labels, share cards and the chart's SVG labels use it too.
The files carry "Instrument Sans" as their typographic family; that
iOS picks each weight from it is a device check (`docs/HUMAN_VERIFICATION.md`, D33).

- **Tabular figures** only on numbers that animate or align in a column (the rating,
  a row's confidence, counts), never on a phrase.
- After a face change, check text in fixed-width spots at 320pt (the coverage cells'
  range labels sit at the 11pt floor).
- Headlines in `title1` and up may take a little negative tracking (−0.4 on the
  identity line); body text keeps the face's own.

| Token | Face | Size/line (pt) | Weight | iOS style | Use |
|---|---|---|---|---|---|
| `display` | Instrument Sans | 64/68 | Bold | custom (cap Dynamic Type at 1.6×) | unused since D33 (both heroes take `readout`); kept for a future hero |
| `readout` | Instrument Sans | 48/56 | Bold | custom (cap at 1.6×) | the rating on Today and Insights; the live number on a control or celebration (confidence readout, milestone card) |
| `titleXL` | Instrument Sans | 34/41 | Bold | Large Title | screen titles, verdict headline |
| `title1` | Instrument Sans | 28/34 | Bold | Title 1 | section heroes, the Warmup's read |
| `title2` | Instrument Sans | 22/28 | Bold | Title 2 | quiz prompt, card headlines |
| `title3` | Instrument Sans | 20/25 | Semibold | Title 3 | group headers |
| `headline` | Instrument Sans | 17/22 | Semibold | Headline | row titles, buttons |
| `body` | Instrument Sans | 17/22 | Regular | Body | prediction text, copy |
| `callout` | Instrument Sans | 16/21 | Regular | Callout | explanations |
| `subhead` | Instrument Sans | 15/20 | Regular | Subhead | metadata |
| `footnote` | Instrument Sans | 13/18 | Regular | Footnote | captions, chart labels |
| `caption` | Instrument Sans | 12/16 | Medium | Caption 1 | chart ticks (minimum for charts) |
| `eyebrow` | Instrument Sans | 13/18, +0.4 tracking | Semibold, sentence case | Footnote | section labels (replaces ALL-CAPS grey) |

- `fontVariant: ['tabular-nums']` on every number that animates (count-ups) or aligns
  in a list/table. It maps to `font-variant-numeric` on web.
- Never Ultralight/Thin/Light. Never below 11 pt. Chart ticks move from 9 px to 12 pt.
- Everything scales with Dynamic Type; keep hierarchy when it does.
- **Share cards are the exception.** `IdentityCard`, `WarmupCard` and `WrappedCard` are
  fixed-layout artifacts exported as images (capped at 1.2×), with sizes tuned to the Post
  and Story shapes; they keep their own literal sizes. Everywhere else uses a token.
  The identity card lays out on one fixed canvas, 360 × 480 (Post) or 360 × 640
  (Story), on every phone; the preview scales the canvas to the screen, and content
  taller than the canvas (larger text, a long identity line) shrinks as one piece to
  fit (roadmap step 53, §7.5).

---

## 4. Space, radius, elevation

**Spacing (4-pt grid):** `2, 4, 8, 12, 16, 20, 24, 32, 40, 56`. Screen gutter 16 (20 on
Pro Max widths); card padding 16; within a group 8–12; between groups 24; between
sections 32.

**Radius (concentric: inner = outer − padding):**

| Token | pt | Use |
|---|---|---|
| `xs` | 6 | tick chips, tiny tags |
| `sm` | 10 | inputs, small chips |
| `md` | 16 | cards, list groups |
| `lg` | 24 | hero cards, sheet content |
| `xl` | 32 | share-card preview |
| `pill` | 999 | buttons (capsule), segmented controls, category chips |

**Elevation** — iOS is mostly flat; depth comes from glass on the nav layer.

| Level | Spec | Use |
|---|---|---|
| `e0` | no shadow; surface colour + 1 px `hairline` | default |
| `e1` | `shadowColor textPrimary`, opacity 0.06, radius 8, y 2 | cards on canvas |
| `e2` | opacity 0.12, radius 24, y 8 | toasts, dragged items |
| glass | native tab bar, toolbar "+", sheet chrome (`GlassView` regular) | never on content |

RN 0.83 (New Architecture) supports `boxShadow` natively — no shadow library.

---

## 5. Icons

- **`expo-symbols` (`SymbolView`)** on iOS (a direct dependency, `~55.0.9`), with
  Ionicons as the web `fallback`. Relying less on `@expo/vector-icons` also pre-empts
  its deprecation in SDK 56.
- Filled symbols in the tab bar (HIG).
- Symbol map:

| Meaning | SF Symbol |
|---|---|
| work · health · finance · social · personal | `briefcase.fill` · `heart.fill` · `dollarsign.circle.fill` · `person.2.fill` · `person.fill` |
| outcome yes / no (neutral ink) | `checkmark.circle.fill` / `xmark.circle` |
| insights tab | `chart.line.uptrend.xyaxis` |
| forecaster motif | `scope` |
| unlock | `lock.open.fill` |

- **No emoji in UI chrome or badges** (they render differently per platform and read
  as toys). Emoji are fine in the plain-text share (§7.5) and as a category icon the
  person chose themselves (D40, §7.24); the app never picks one for them.

---

## 6. Motion and haptics

Library: **Reanimated 4** (SDK 55 pin 4.2.1) — CSS transitions/animations for
micro-interactions, layout animations for list reveals. Every animation checks
`useReducedMotion()`. Haptics via **`expo-haptics`**, one fixed meaning each (HIG:
"use system-provided patterns according to their documented meanings").

### 6.1 Vocabulary

| Name | Spec | Haptic | Where |
|---|---|---|---|
| `press` | scale 0.97, spring (damping 20, stiffness 320), ~120 ms | none | buttons, tappable cards |
| `detent` | numeral roll 80 ms per 5% step | `selectionAsync` per step | confidence control, pickers |
| `commit` | card slides into list + check draws 250 ms | `impactAsync(Light)` | save prediction |
| `resolve` | same neutral check for Yes **and** No; card collapses 300 ms | `impactAsync(Medium)` for both | Resolve |
| `reveal` | count-up 700 ms ease-out; diagonal draws 400 ms; dots drop 60 ms stagger; regions fade 200 ms | `impactAsync(Rigid)` as the last dot lands | Warmup verdict (chart only, no count-up since D20), weekly Wrapped |
| `unlock` | the milestone card scales in on a spring (damping 14, stiffness 180); a ring completing into the numeral is parked with the ring (FUTURE_UI §B) | `notificationAsync(Success)` | rating unlock (`MilestoneCard`) |
| `tierUp` | emblem flips on Y 600 ms, ring count increments, ≤ 40-particle confetti ≤ 1.2 s | `notificationAsync(Success)` | badge tier-up |
| `checkpoint` | the card or the streak row scales in on `unlock`'s spring; the day count rolls up from the day before; the flame scales 1 → 1.15 → 1 once; ≤ 40-particle confetti only at 100, 365 and each further year | `impactAsync(Rigid)` at 7 and 30, `notificationAsync(Success)` from 100, once, as it lands | a streak checkpoint (step 194) |
| `reduced` | all of the above → 200 ms cross-fade; no count-up, confetti or flips; haptics still fire | as above | Reduce Motion on |

### 6.2 Celebration budget

Full treatment (animation + success haptic) for four moments: **Warmup verdict**,
**score unlock**, **badge tier-up**, and a **streak checkpoint from 100 days** (7 and
30 get the motion with a Rigid tap and no confetti).
Weekly Wrapped gets `reveal` without confetti. Everything else is small and precise.

**Streak checkpoints** (7, 30, 100 and 365 days, then each further year; decided
2026-10-06, the moment built as step 194 on the owner's word, D67) are the only streak
days that get marked. The `checkpoint` moment (§6.1) plays **once per local day**
(`streakMomentDay`, a device setting): on `StreakCheckpointCard` when an answer reached
it, or on Today's streak row when a log did, where Today scrolls the row into view
instead of the new card (§7.11) so the haptic has its visual twin. **One full moment
per answer:** when the same answer unlocks the rating or tiers a badge up, that moment
plays and the checkpoint card is still, with no haptic or confetti of its own. Nothing
plays while "Streak and daily goal" is off. The milestone tint stays on the row for the
rest of that day. A streak day that isn't a checkpoint never gets one. Only Jest and the
web build have run it; timing and 60 fps are for the iPhone.

- `notificationAsync(Success)` is reserved for unlocks, tier-ups and a checkpoint from
  100 days. Never for a Yes.
- **Never animate:** demotions, broken streaks, "No" outcomes. A score that slips below
  a threshold keeps its emblem and shows a text "holding" state.
- The app plays no sound of its own; a notification makes the system's.
- Animate the *number* in sync with the celebration (Brilliant's count-up), not just
  confetti.

---

## 7. Patterns

The four tabs are *Today*, *Insights*, *History* and *You*, and Log is a sheet (D3, §7.7).

### 7.1 Hero score and provisional state

- **Identity on Today** (roadmap step 28; D33 put it first): the share card's
  headline leads the hero, left-aligned, from the same helper: the best category's
  30pt emblem and "Gold in health" in `title1` (tracking −0.4), the contrast
  ("Bronze in finance") in `callout` beneath, indented to start under the words. Hidden while every
  category is at Getting started. **D27 (2026-10-10):** only categories past the count gate
  (20 resolved) are named, so the contrast is never "Guesser in …", which means
  "fewer than 20 here" and read as a verdict. Tapping the line opens How scoring works
  at its Badges section (§7.17), not Share: two blind testers expected an
  explanation.
- **Unlocked** (D33): everything left-aligned. Under the identity, the gauge
  (`ScoreBar`): a 4pt `emphasis` track, an ink fill with no notches or marks (the 70 / 85 / 90
  notches and their labels went from Today at step 173 and from Insights in the review of
  2026-11-23), and a 3 × 20pt ink needle at the score, read like an instrument's
  scale. Under it the receipt: the rating in `readout` (48pt, `textPrimary`, tabular)
  with "calibration rating" beside it on its baseline. Then the one-line read from the
  engine's direction of error ("You're overconfident at 80–100%") with a 10pt dot in
  that direction's mark colour beside the words, the one place a hue appears in the
  hero. On Insights the receipt comes first (the chart is that screen's hero). A
  month-over-month delta only when both months are non-provisional.
- **Provisional:** never put the countdown in the hero slot (baseline 04/05 do —
  "20" reads as a score of 20). Show a **20-segment ring or bar** (20 per category too, D46):
  filled = resolved, hatched = pending "on their way", hollow = to go. Pending predictions
  really will count, so this endowed progress is honest (Nunes & Drèze 2006: 19% → 34%
  completion). "Calibrating" over the bar and **one line of words** (D76; it was three):
  after the first answer, under the bar, "15 more scored answers unlock your score." with
  the wait's date after it (roadmap step 32): "The next one comes due in 3 days." ("…due
  Oct 16 (Friday)." beyond a week, in the words every due date takes, §7.11; "The
  first one" on Insights before any has resolved; the words never split across lines), or
  "One is ready to resolve now." Nothing when nothing is open. The progress bar's spoken
  label says the same line. On Insights "What does this mean?" sits under the block.
- **The first answer leads** (D30, 2026-10-10): on Today, until anything has resolved,
  the block's one line sits above the bar in `headline`, naming the evening the first
  reminder comes and then what unlocks the score (D76): "Your first answer lands tomorrow
  evening. 20 scored answers unlock your score." ("…lands Friday evening." within a week, "…lands
  on Oct 16 (Friday)." beyond, as every due date beyond a week reads, "Your first answer is
  ready." when one is due). The bar
  follows, with nothing under it. The newcomer read Day 0 as "come back in a week, then
  20 more"; the nearest thing now comes first.
- **Ghost chart** before unlock: the full frame, diagonal and labelled regions with
  empty bucket slots — never an italic placeholder line. Its key names only what's
  drawn, so the grey-bars sentence waits for the first dot (roadmap step 68).
- **Unlock** = the `unlock` motion (§6.1).
- **Give or take** (roadmap D4, step 62): on Insights, a soft band on the bar, said with
  the rating to VoiceOver ("Calibration rating, 88 out of 100, give or take 5."); since D76
  the line "Give or take 5 points with this many predictions." is in How scoring works'
  "Your rating" block (§7.17). The engine bootstraps the
  rating and sets half the spread of the middle 80% either side of it
  (`statsStore.ratingRange`); centred on the rating because resampling only adds
  error, so percentiles would sit below a calibrated user's own score.
- **The lines under the rating on Insights** (D68, step 196; cut by D76, 2026-11-23: "Much
  of the score calculation based explanations do not need to be on the main page next to
  the score"): under the bar (no marks and no caption since the review of 2026-11-23), one short line in
  `subhead` ink, "On average you're about 14 points off." ("Your numbers match what
  happened." at 100); under it, only where the full perfect-calibration line would say
  "can't be told apart", "With 20 answers, that's about as good as anyone can tell.";
  then **What does this mean?** (`actionText` subhead, semibold), which opens How scoring
  works with the person's own lines on top (§7.17). Then, 12 below, the news: "About the same as
  last week." when the change is zero or within the rating's give-or-take, else "Up 4 since
  last week." or "Down 3 since last week."; then the count
  ("153 scored, 9-day streak"); then "More about your record". All but the lead stay
  `footnote` in `textSecondary`; groups 12 apart and 4 within, margins on the lines
  themselves, no wrapper, so VoiceOver's order and stops hold. The full points line, the
  perfect-calibration line with its verdict, the give-or-take and since last week in full
  moved to How scoring works: six equal lines read as a wall in five playtest rounds, and
  D68's three groups still crowded the score.
- **Brier score** (D24): on Insights only, from 50 scored answers (`BRIER_MIN_N`, D62),
  one `footnote` line in `textSecondary` under "More about your record": "Brier score
  0.22, lower is better. Saying 64% every time, how often your calls came true, would
  score 0.23, so yours does better." (`brierLine`; a tie or a loss reads as `CLAUDE.md`
  says). Two decimals, from the engine (`statsStore.brier`, `brierBaseline`).
  Against the person's own base rate since D35 (step 140); "always saying 50% scores
  0.25" flattered anyone whose calls mostly happen. Never on Today, never on a card, never in `display`
  or `title` type: it keeps the rating honest for those who look, and stays out of
  everyone else's way.
- **Streak** (roadmap D2, step 61; its form step 193, D67): a row on Today under the
  rating. A 22 pt flame that is an **outline** in `textSecondary` until today counts and
  **filled** in `action` once it does (shape carries the state; an ended streak's is an
  outline in `textTertiary`); the count as its own figure (`title3`, bold) before "day
  streak", spoken as "12-day streak"; what today adds ("One prediction today makes it
  13", or "Today counts"); and three pips for the day's goal, captioned "Today's goal"
  (two lines, hidden from VoiceOver with the pips). No hue: a classic orange flame is
  `over`'s orange (`research/colour-2026-11.md`). On the milestone tint the caption and
  the rest line use `textSecondary` and a hollow pip's edge `textTertiary`
  (`textTertiary` reads 4.4:1 there, `controlBorder` 2.8:1). A day counts with one prediction logged or answered
  (D17, §7.9); three is the goal. Gain framing only. Since D60 (2026-11-13), for a week after a streak of 2 days or more ends,
  while none runs, the row says so plainly with no pips ("Your 151-day streak ended
  on Thursday" / "One prediction today starts a new one"; why it ended is said under
  Your streak in How scoring works since D76); after that it isn't shown until the next
  one starts.
- **Streak checkpoints** (step 64; 7, 30, 100, 365, then yearly): once today counts,
  the row names the next one ("Today counts. Next milestone: 30 days"). The day before
  one says so as a gain ("1 more today makes it 7: a full week"; "Today counts.
  Tomorrow can make it 7: a full week"). On the day itself the row takes the milestone
  tint (`selectedFill` fill, `emphasis` hairline) and reads "7-day streak · A full week.
  Next milestone: 30 days" until midnight. "Next milestone" starts a line of its own
  in the row (step 138), so "Next" never ends the line before it. Names: A full week,
  A full month, Triple digits, A full year, Two full years… Static until the
  celebration is built (§6.2).

- **No bar has marks or a caption** (D76, 2026-11-23, then the review the same day): D76 took the printed caption off Insights' bar and left its 70 / 85 / 90 marks with a spoken one; the review removed the marks and the spoken caption too, since unlabelled marks read as tiers for the overall rating. The badge bars are under Badges in How scoring works. "What does this mean?" is a link row: regular weight, `actionText`, a trailing `chevron.right`.


### 7.2 Calibration chart (`CalibrationChart`)

Keep the hand-rolled `react-native-svg` chart; invest in design, not a library.

**Since 1.2.0 (D85, the owner's notes #2–#4, #9 and #10; built 2026-12-05, step 217):**
the chart carries axis titles, "What happened" above its left edge (horizontal, over
the column of y ticks) and "What you said" centred under the x ticks, 13 pt regular in
`textSecondary`, on every chart (Insights, the Warm-up, trivia); the dots have no n
labels; and one line sits under the chart, above "How to read this chart", whenever a
dot is drawn (`footnote`, `textSecondary`): "Each dot is one range, like 60–80%. On the
dashed line, things happened as often as you said." The key no longer opens with
"Across… Up…" (the axes say it) and adds "Bigger dots hold more answers." **While the
rating is calibrating, Insights shows none of this section by default:** under the
progress block, "Your chart and badges show up here once your score unlocks.", and from
the first scored answer a fold in the style of "More about your record", "See what’s
here so far" / "Show less", which opens the chart, the coverage row, the counts and the
category badges as they are below; closed on every visit. Insights has one filled
**Share** button, straight after the record and above the Plus card (it replaces "See
your week" and "Share my card" at the foot; the week is Share's second tab), and a free
user sees the Plus card only once the rating is unlocked.

1. **Title = takeaway** ("You're overconfident at 80%+"); subtitle in natural
   frequencies ("You called 12 things 80–100% likely. 7 happened.", D76). With a range
   leaning each way (D37, step 142), the title names both: "You're too sure at
   80–100% and too cautious at 60–80%", subtitle "Of 20 things you called 80–100%
   likely, 8 happened; about 40% would have matched. Of 55 at 60–80%, 42 happened;
   about 75% would have matched." (D57). Naming only the worst hid a
   power user's compression. With one side only, the title names the largest gap
   among the ranges that lean, never a bigger gap inside luck (`headlineRange`,
   step 167); the calibrated wording only when no range with ≥ 10 leans.
   **Inside luck** (D57, step 170): "You're well calibrated at 60–80%" only when every
   range with ≥ 10 is within 5 whole points of what was said (`closeToSaid`, the
   recaps' rule); otherwise "No clear lean at 60–80%" ("No clear lean overall
   yet" over several, and "You're well calibrated overall", since D62, naming the range
   furthest off in the subtitle), and the
   subtitle gives the expected count: "You called 21 things
   60–80% likely. 12 happened, and you'd expect about 14." (D76). **A lean** adds what
   would have matched, rounded to 5 as the category line is: "… 38 happened. You
   said about 88%; about 65% would have matched."; both sides, one figure each. Today
   shows any of these titles (`chartVerdict`), never the chart's fallback, with the
   dot of its direction (`lean`), and no dot for a read both ways. On Insights,
   "More about your record" says "No answers are Can't tell." when there are none
   (D59, D62).
   **Furthest off** (D37): the first line under Category badges, `subhead` in
   `textPrimary`: "Furthest off: finance. You said about 85%, and 9 of 21 happened."
   Only for a category past `MIN_N_CATEGORY` whose lean passes the one rule (D35).
   Since D76 the whole row is a button (44 pt at least) with a `textTertiary` chevron,
   and a tap unfolds under it, in `textSecondary`, what would have matched ("About 45%
   would have matched.", what happened to the nearest 5) and how it fits the badge.
   **Since last week** (D37): a quiet line under "What does this mean?", once the
   rating is unlocked a week ago and now and something was answered since: "About the
   same as last week." within the rating's give-or-take, "Up 4 since last week." beyond it
   (the review of 2026-11-23's rule; D76; "Up 2 since last week, from 6 answers given since then,
   within its give-or-take." in How scoring works).
2. **Regions labelled in place:** below the diagonal lightly warm-tinted, labelled
   *Overconfident*; above lightly cool-tinted, *Underconfident*; the diagonal labelled
   *Perfectly calibrated*. Position + tint + text = three channels. Each word sits on a
   canvas halo: over its tint, a grid line or a luck bar, `over` text
   measured 4.27:1 in light, under 4.5:1; on the canvas it is 4.62:1 (step 195).
3. **Dots** coloured by side (`over` / `under` / `calibrated`), sized by n; no n label since 1.2.0
   (D85: the counts are in the row under the chart). Connecting line 1.5 px neutral, or none — five buckets are not a function.
4. **Coverage row** under the chart: five bucket chips with counts, empty ones hatched
   ("You've never logged anything under 40%"): sunken, with "none" and a dashed
   `textTertiary` edge (step 195). This is the spec's range-coverage caveat
   made visible; it links to the `CoverageNudge`. With no scored answer under 40%, a
   note under the row: "No scored answers under 40% yet, so your score doesn’t cover
   things you thought were unlikely." (D76). On Insights each filled chip is a
   button with the control outline ("80–100%: 57 scored. Show them.") that opens
   History filtered to that range, under the line "Tap a range to see the predictions
   behind it." (roadmap step 51). Empty chips stay inert, and so does the Warmup's.
   A chip's range label stays on one line while it fits and otherwise breaks after
   its dash ("80–" over "100%"), the counts level along the bottom of the row (step
   138). Held whole, it was cut to "20–4…" at large text sizes, where the web can't
   shrink text to fit and iOS only shrinks it so far.
5. Ticks "0%…100%" in `caption`, `textTertiary`.
6. Keep `describeCalibrationCurve()` for screen readers and add a "Show as table"
   disclosure.
7. Animate draw-in by animating `strokeDashoffset` on the existing polyline.
8. **Chance bars and dots** (roadmap D4, built as step 62): behind each dot a grey
   capsule (`textSecondary` at 16%, 10pt wide, no end caps, outlined 1pt in `textTertiary`,
   which clears 4.6:1 on the canvas and both region tints, light and dark: WCAG 1.4.11,
   D47, step 158; the fill alone was about 1.2:1) spans the central 80% of
   the binomial outcomes a perfectly calibrated forecaster would hit at that bucket's
   n (`BucketStat.chance_low/high`; the central half until D35, step 140). It is the
   one lean rule: a dot is coloured as over or under only outside its bar, and by more
   than 5 points, and only from 10 answers (`MIN_N_BAND`): under that it is
   `textSecondary`, whichever side it fell (D58, step 158: no lean mark under 10, as
   no lean word). The caption ("Grey bars: where a perfectly calibrated dot lands 8
   times in 10 with that many predictions. A dot inside its bar can't be told apart
   from perfect calibration.", and, only while a grey dot is drawn, "A grey dot has
   fewer than 10 answers, too few to read yet.", owner 2026-11-10) and spoken
   description say what it is. The Warm-up's chart follows the same rule, so its
   dots are nearly always grey: its read takes all ten together (the caption note saying so went with D76). "Show the counts" opens each range's said / happened / chance numbers and an
   icon array: a dot per prediction (ink when it happened, hollow when not), an
   upright `textSecondary` bar at the expected count (`expected_yes`), and "40 of 52
   happened; your numbers expected about 36." Above 60 predictions each dot stands
   for several. The engine does the binomial and expected-count math; components
   only draw it.

Error bars with caps are banned — lay readers treat the caps as hard limits.

- **The key is folded** (D76, 2026-11-23): the chart's key sits behind "How to read this chart" ("Hide the key" when open), closed to start, on Insights, the Warm-up result and the trivia record. Its words and their conditions are unchanged, and the toggle sits outside the chart's image element so VoiceOver can reach it.


### 7.3 Confidence input (Log and Warmup)

The product's central input must carry visual weight (baseline 03 shows it as two
small ±5 buttons).

- A large percentage readout (`readout`, 48 pt, tabular) with a natural-frequency
  companion: "70% · about 7 times in 10".
- A slider (`@react-native-community/slider`, `step={5}`, ticks at 20/40/60/80 = the
  bucket edges) with `selectionAsync` on each step. No zone is tinted and no number
  earns a chip: the 35–65 integrity zone and its chip went with D23 (three of four
  blind testers couldn't say what the band meant).
- **Keep** the ±5 buttons (or equivalent `accessibilityActions`) and the existing
  `adjustable` role from `src/components/ui/adjustable.ts` — the slider must not
  regress VoiceOver. They sit on the readout's row, right-aligned, from 360pt wide
  and up to 1.15× text; narrower or larger, under the slider (step 110). On their
  own row they cost ~60pt and pushed Next and Save below the fold on a 667pt phone.
- **One scale** (D77, the owner, 2026-11-23: "the minimum should never be 50%"): Log, the
  Warmup and trivia all run 0–100 in steps of 5. On a two-choice question a number
  under 50 is the stated chance the picked answer is right, taken as said and never
  flipped; the hint under the control reads "50% means no idea, a coin flip." (the
  Warmup adds "Tap the bar to pick a number." on its first three questions). VoiceOver
  says the hint with the label ("How sure are you? 50% means no idea, a coin flip."), not
  as an `accessibilityHint`, which would replace iOS's own "swipe up or down to adjust";
  the tap tip is printed and never spoken, since the slider is hidden from VoiceOver.
- **Starts empty** (roadmap D13, built as step 54): the readout's slot says "Slide to
  set" (`title3`, `textSecondary`, centred in a slot held at the number's line height,
  so setting a number doesn't shift the layout; D77, 2026-11-23: it was "—%" with "not
  set yet", which "makes no sense in the UI"), the slider's thumb rests at the coin
  flip, 50%, in `controlBorder` grey with no fill (the middle of every track since D77),
  and the first drag, tap on the track (`tapToSeek`), touch of the thumb or ±5 sets a
  real number. The first ±5 steps from where the grey thumb rests, to 45 or 55
  everywhere, as VoiceOver's first swipe does (D49, step 163: resting mid-range at 75
  made 70 one tap and a coin flip five; D36, step 141: three blind testers expected 55
  from +5; 50 or 55 on the two-choice scales until D77). VoiceOver hears "not set". Next
  (Warmup) and Save (Log) wait for a number. With a preset number, "didn't touch it"
  couldn't be told from "chose it" (research: `confidence-2026-10.md` §2).

- **One height in every state** (D77, 2026-11-23): the readout is a fixed block of the number's line plus one gloss line. Empty, "Slide to set" sits on the number's line and the gloss line is kept as space, so nothing below moves when the first number arrives; the gloss never sits beside the number.


### 7.4 Badges — the "Lens" emblem

One SVG component, `<LensEmblem tier category progress size />`, used at 28 pt (lists),
64 pt (Insights header), 120 pt (tier-up) and 160 px @1080 (share cards). A
continuous-corner square (radius 28% of size) containing the **calibration diagonal**.
Tier is encoded by **fill + ring count + written label**, never colour alone:

| Tier | Emblem | Fill | Rings | Accent |
|---|---|---|---|---|
| Getting started (`guesser`) | dashed outline, dotted diagonal | none | 0 | `controlBorder` |
| Bronze (`tracker`) | solid outline, solid diagonal | `surfaceSunken` | 1 | `textSecondary` |
| Silver (`forecaster`) | filled | `emblemMid` (graphite) | 2 | `emblemMark` diagonal |
| Gold (`sharp`) | filled, deep | `emblemDeep` (ink) | 3 + bezel ticks in gold | `medalGold` hairline, `emblemMark` diagonal |
| Platinum (`oracle`) | gradient `emblemDeep`→`medalGold` | — | 4 + bezel in gold | `medalGold` hairline |

**Medals** (D80, the owner, 2026-11-25): the tiers read Bronze, Silver, Gold, Platinum
(Tracker, Forecaster, Sharp, Oracle until then; the ids stay). One line introduces them,
small and plain, under Insights' "Category badges" header and opening How scoring works
→ Badges: "Badges go Bronze, Silver, Gold, Platinum. Bronze comes with 20 scored answers;
Silver and up say how far you can trust your gut in that category." (Bronze is earned by
count alone, the review of 2026-11-25.) No bronze or brown tint: a medal's name is in its label and
its rings, never in a hue that means a lean. Platinum's gradient stops are plain hex
(`paletteFor`): react-native-svg drops a stop it can't read as a number, and with the
dynamic tokens the face drew empty in the app.

- The category SF Symbol sits small in a corner; the label is always written
  ("Gold · Health").
- **Provisional / not yet earned:** blueprint rendering (outline, 40% opacity) with a
  progress arc; the hint beside it says what's left. Implemented as `LensEmblem`'s `progress` prop: the
  outline goes dashed and faint, and a solid stroke traces it as far as the user has
  come (`src/components/ui/LensEmblem.tsx`).
- The progress hint names every requirement still unmet: "3 more scored answers to
  reach Bronze", "Score above 70 at its low end to reach Silver", or both, "20 more
  scored answers and a score above 85 at its low end to reach Gold" (roadmap step 47).
  Naming only the count promised a badge that
  resolving alone couldn't earn. Only the threshold is printed, never a provisional
  score.
- Each tier shows its receipt in one line: "Score 87, give or take 3, from 52 scored".
  Badge criteria stay in the engine (`evaluateBadge`); `src/constants/badges.ts` holds
  presentation only, with no emoji.
- **The category's own score** (D28, 2026-10-10): on each Insights badge row, once
  the category is past `MIN_N_CATEGORY` (20 resolved since D46, `score_is_provisional` false),
  its score in the row's meta line ("Score 84, give or take 5, from 52 scored" since
  D35, step 140), rounded, in `textSecondary` (never a display size; the overall
  rating is the one hero). A tier above Bronze needs the score minus its
  give-or-take over the bar; when only that is short, the hint says "Score above 85
  at its low end to reach Gold".
  Before that, the count to go and its plain counts (D53). A returning tester couldn't answer "how am I
  doing in money" with a number.
- **The first tier is "Getting started"** (D36, step 141; the id stays `guesser`):
  "Guesser" stung after one prediction. Its tagline says what it is: "Fewer than 20
  resolved here" (it read "Just getting started", which a five-month user took as a
  judgement). The upper tiers' taglines say "at its low end" since D35. Until any
  category has a badge, a line under Category badges says "Each category earns its first
  badge at 20 scored answers." (D76).
- Insights lists the badge rows in the app's one category order (`CATEGORIES` in
  `src/types`: work, health, finance, social, personal), as Log's chips and History's
  filters do (roadmap step 73), so the rows keep their places.
- Why not one hue per tier (16Personalities-style)? Five extra hues would collide with
  the over/under/calibrated semantics. Graphite, ink and gold give each tier a distinct
  look without that cost (D33). The badge chips beside the
  emblem (`BADGE_CHIP_COLORS`, D80): Getting started, Bronze and Silver a grey ladder,
  each a step darker (5.34, 6.69 and 10.8:1 in light; 5.85, 7.61 and 9.42:1 in dark);
  Gold the gold chip (7.20 / 8.72:1); Platinum the strongest, `action`'s ink: white on
  `#15171B` in light (17.9:1), `#15171B` on `#F2F3F5` in dark (16.2:1). The emblem's
  ink face would vanish on that chip, so there it is drawn in the other appearance's tones
  (`paletteOnInk`, `CHIP_EMBLEM_INVERTED`): a light face with a gold corner on the ink
  chip, an ink face on the light one. `badges.test.ts` holds every pair to 4.5:1 and
  each Gold and Platinum face to 3:1 on its own chip.

### 7.5 Share cards

- **Hierarchy (at 1080 px wide):** identity line 88–96 px Bold ("Gold in
  health"; every category at the top tier, two short names at most, else "and N
  more", D54) → contrast line 56 px ("Bronze in money") → one receipt
  36–40 px in natural frequencies ("Right 84% of the time I said 80%") → the read in one sentence under the receipt, in the receipt's style
  (since 1.2.0, D86, the owner's note #61: Insights' chart title in the first person with a full stop,
  "I’m overconfident at 80–100%.", "I’m too sure at 80–100% and too cautious at 60–80%.", "No clear lean at
  60–80%.", worded by `chartReadTitle`, the function Insights uses; shown once the rating is unlocked and some
  range has 10, and read out inside the card's one label. It replaces the strip of marks between "0%" and
  "100%" and its key (D47, D58, D59), which he found ambiguous; with them went the 11 pt floor in `cardFit.ts`.
  A Post card whose content must shrink is still laid out at the smaller size, never scaled as a picture) → footer: the
  app's name over the hook, "Fairly Sure" / "Learn when to trust your gut" (the owner's
  line since D80; "What are you sharp at?" until then; the Wrapped card's too), **≥ 32 px at ≥ 4.5:1** (15 and 14 pt on the 360 pt canvas, 45 and 42 px
  exported); `cardThemes.test.ts` holds every theme's text, the hook included, to 4.5:1.
- **On the Share sheet** (step 112): the preview, then **Share my card** and
  **Share as text** straight under it, then Shape, On the card and the themes.
  The options adjust; the action shouldn't wait below them.
- **Formats:** Story 1080×1920 (keep content inside y ≈ 250–1580); Post 1080×1440 (3:4,
  the tallest ratio X and iMessage show uncropped). The identity card's canvas is
  360 pt wide on every phone and is captured at 3×, which is exactly these sizes
  (roadmap step 53), so nothing overflows the 3:4 box on a narrow phone. The Warmup and
  Wrapped cards use the same 360pt canvas with their own height (step 57), so every
  export is 1080px wide with the same line breaks on every phone. `ScaledCanvas`
  shows each one scaled to the screen; the scale sits on its wrapper, never on the
  captured card. Plus a **plain-text share**
  (Wordle-style, spoiler-free, never includes prediction titles):
  ```
  My calibration · Fairly Sure
  Gold in health · Bronze in money
  ⬜🟩🟩🟧🟧 score 81, give or take 3
  Low to high: 🟩 no clear lean · 🟧 too sure · 🟦 too cautious · ⬜ under 10 answers
  https://apps.apple.com/app/apple-store/id6831917395
  ```
  A range under 10 answers gets ⬜, as an empty one does: there's no lean to show
  there yet (D58). With every range under 10 there are no squares, and the line
  reads "Score 81, give or take 3".
  The last line is the App Store link (`@/share/link`, from `APP_STORE_ID`); it carries
  the campaign token (`ct=share-card-text`) now that `APP_STORE_PROVIDER_TOKEN` is set
  (2026-11-23, in builds after 1.0.0). An image share can't carry a link (the share sheet gets a bare PNG), so the
  name in the card's footer is its only way back to the store.
- **Which categories it names** (D27, 2026-10-10): the identity and contrast lines
  name only categories past the count gate (20 scored, Bronze or above). Best
  first, every one at that tier ("Silver in health and money", D54); the
  contrast is the weakest of those, shown only when its tier differs. With none
  past the gate yet, the identity line reads "Calibrating" over the dashed Getting started
  lens and the subline counts what's left ("12 more scored answers until my
  calibration unlocks"); once the rating is unlocked it leads instead ("Calibration
  89/100", the subline then "Give or take 3, from 148 scored answers"). The text
  share follows the same rule and says the score once.
- **Day-0 card:** the Warmup's counts as an invitation, so Share is never empty
  (D18 (5), step 101): "5 of 10 right" · "I was 77% sure. How sure are you?" ·
  "10 questions. Real predictions next." No lean ("I run hot" was as much luck as
  anything, `research/day0-2026-10.md` §2) and no 0–100 score.
- **The preview's edge** (D33): the Share and Wrapped previews draw a hairline
  (`hairline`) at the card's own corner radius (`CARD_RADIUS`), outside the captured
  card, so the PNG never carries it. The free cards sit close to the canvas in tone (the
  light Wrapped card on the light canvas, Midnight on the dark one, about 1.1:1) and had
  no edge without it. **The recap's free look follows the phone's appearance** (1.1.3, the
  owner's note #62, 2026-12-02: the light card was "fully bright in dark mode"): the light
  Wrapped card in light, Midnight in dark (`wrappedFreeTheme`); a chosen Plus theme shows
  in both, and the saved image is what the card shows. It is sized to the scaled card, not the preview's wrapper, so a
  widening the scale ignores (a web scrollbar going) can't leave it standing past the
  card.
- Gradients in cards are **SVG gradients** (they rasterise with `react-native-view-shot`);
  no Skia, blur or glass inside a card.
- Free theme "Midnight": graphite `#131418` for the identity card, and a light
  `#ECEEF1` for Wrapped, so a verdict and a recap read differently. Plus themes are
  cosmetic only. Every palette is the app's own (D33). A locked theme shows a small
  lock, not a ✦. Under the under-13 rule (D70) no theme is locked or offered: only the
  themes the phone can use are drawn (the free one, and Plus's with a Plus mirror already
  there), and with only the free one there is no picker.
- Offer per-category show/hide before sharing (Any Distance's eye toggles).
- **The shape and the categories left off are kept** between visits, like the theme
  (step 138). Any category can come off, the last
  one too (owner, 2026-11-14): the card then keeps the rating (or "Calibrating") and
  "N categories not shown". Erase and account deletion forget the choice.

### 7.6 Paywall

Structure beats polish (design-only paywall tests win least often). Order: value header
→ 3 benefit rows (symbol + one line) → plan selector (radio cards, **Annual first and
preselected**, "1 month free" badge; Monthly with no trial; Lifetime as a smaller
third row) → **honest timeline** → **one** CTA.

- **Every recurring price names its period** ("$34.99 a year after 1 month free",
  "$4.99 a month"), in the plan row and the timeline. Lifetime stays the bare price
  under "Pay once, keep it". (Roadmap step 50.)
- **Which plan has the trial is plain at a glance** (owner, 2026-11-17, from TestFlight:
  "the trial is not super clear"): a plan with a trial shows a filled pill beside its name
  ("1 month free", `action` / `onAction`) instead of its tagline, and its price row leads
  with the billed price ("$34.99 a year after 1 month free"); while one plan has a trial,
  a renewing plan without one says "No free trial" in `footnote` `textSecondary`
  (Lifetime never does); the timeline box opens with "How the free trial works". Without
  a trial on offer, Annual's tagline is "Best value" and nobody says "No free trial".
- **Annual's monthly figure** sits under its price in `footnote` `textSecondary`:
  "$2.50 / month", on one line (no-break spaces, no full stop). VoiceOver keeps the
  sentence, "Works out to $2.50 a month.", in the card's label, not a slash (the owner,
  2026-11-21; it read "Works out to $2.92 a month." on screen until then). It is
  RevenueCat's `pricePerMonthString`, never our division, and absent when the store
  gives none. App Review 3.1.2: the billed amount stays the most prominent price.

- Timeline, in the store's own units: *Today* — full Plus access · *Two days before* — a
  notification with the date it renews and the price · *In 1 month* — your year
  starts; cancel at least 24 hours before. The middle step shows only while
  notifications are on, since only then does the app send it (roadmap D16, built
  2026-10-07; §7.15).
- The CTA label follows the selected plan and says what follows a trial ("Start 1
  month free, then $34.99 a year" / "Subscribe for $4.99 a month" / "Buy once for
  $79.99", D62), in the store's own price and units. A trial shows only to a customer
  RevenueCat says can still take it (one introductory offer per subscription group);
  unknown reads as no trial.
- **No trial toggle** — Apple rejects them under 3.1.2 since January 2026.
- **A sample before paying** (D37, step 142): once the rating is unlocked, Insights'
  Plus card shows one card in the Coach card's shape, on `surfaceSunken` inside it:
  "A sample, on your own numbers", the receipt ("76% came true at 60–80%", the range
  used most with 10 or more answers), one line, and "Written by the app from your
  record. With Plus, Coach writes cards like this when you ask." The app writes it,
  never the model, and says so.
- **Plus never interrupts.** No pop-up, nothing on launch or mid-task, at most one
  teaser per screen, and the × is always visible. Interrupting upsells, and an ×
  hidden in a corner, are what fill a 4.76-rated app's low reviews
  (`research/elements-2026-10.md` §1.4). Billing is the largest single complaint in
  the sample; a reminder before the trial converts is decision **D16**.
- Prices and trial length are **always what the store reports**; never hard-code them.
- Keep: "Restore purchases" as a text button (built as step 78; it was an outlined
  capsule that read as a second CTA), the "stay free forever" reassurance,
  trial-terms line, Terms/Privacy links.
- **Plans that didn't load** (1.1.1, the owner, 2026-11-25): on a build with billing,
  "Plans didn't load." (`subhead` `textSecondary`) over a secondary "Try again" button
  (the 44pt capsule: ink label, `controlBorder` outline) that asks the store again in place. While it asks, the button reads
  "Trying again…" and takes no taps, and the line stays; the plans show if they come. A
  try that fails again keeps the same line and button, said again to VoiceOver. Not on a
  build with no billing key ("Plus isn't available on this build yet."), under the
  under-13 rule (the local-only page) or on Plus. Restore purchases stays pressable
  throughout, and no failure ever reads as Plus.
- **Close** (roadmap step 30): a 44pt "×" on `surfaceSunken` at the top right,
  labelled "Close", as well as "Not now" at the bottom, which is below the fold on a
  phone. The screen insets its own top edge (a full-screen modal has no header).
  It's `CloseButton`, shared with Account (roadmap step 66), whose screens sit on
  `canvas` like the rest.

### 7.7 Navigation and sheets

- Tab labels are single words with filled symbols. Never disable or hide a tab; explain
  empty sections in place.
- Sheets for scoped tasks, with a grabber: **Resolve** at the medium detent, **Share**
  large, **Paywall** full-screen modal with the × at the top trailing edge
  (`CloseButton`, as built in step 30). Use expo-router
  `presentation: 'formSheet'` with fixed detents (`fitToContents` has open sizing bugs).
  Swipe-to-dismiss with unsaved text asks for confirmation.
- **Every sheet shows a way out before anything is done in it** (roadmap step 79, built
  2026-10-07): the
  round × (`CloseButton`) at the top, as well as the grabber and the swipe. HIG wants
  the standard Close symbol, not the word; NN/g advises a visible close rather than
  the grab handle alone; every sheet in the 4.7+ set has one. A sheet's one finishing action (Done,
  Next) stays the single filled capsule; a sheet that only reads (How scoring works)
  or only shares (Share) closes from the × and loses its bottom Done.
- **Four tabs** (roadmap D3, decided and built 2026-10-07): *Today · Insights · History
  · You*. Log stopped being a tab (HIG: tabs navigate, they don't perform actions): a
  filled "+" (`LogButton`, a 32pt `action` disc in a 44pt target) sits at the
  trailing end of Today's title bar (D21, step 114; on Insights and History too until
  the owner kept it to Today, 2026-11-25), and opens Log as a full-height sheet with its title ("New prediction") and the round ×.
  It floated above the tab bar until 2026-10-09 and sat over "Answer all", card text
  and the chart's top-right corner; in the header nothing is ever under it. A typed,
  unsaved prediction asks before a swipe or the × discards it (Discard prediction /
  Keep editing).
  You holds what Settings did, with "Your card" one row from the top. JS tabs for now;
  native tabs with Liquid Glass follow the SDK 58 upgrade with the same layout.

### 7.8 Empty states

Every empty state has an SF Symbol, one sentence in `textSecondary`, and a way forward
(button). No italic grey text. "Nothing to share yet" is never shown — see §7.5.
Built as step 56: `EmptyState` takes a `symbol` (36pt, `textSecondary`, hidden from
screen readers): `calendar.badge.plus` on Today, `clock.arrow.circlepath` on History,
`square.and.arrow.up` on Share. Its button is the primary capsule, since where an empty
state shows it is the screen's main action. On Today, **Log a prediction**
repeats the title bar's "+" (D3, D21) on purpose: in words, for someone who hasn't
learned the symbol yet, and only until there's something to list. On History, which has
no "+" since 2026-11-25, it is the way to Log from there. History's empty state (step 69): before
anything resolves it says when the first answer comes ("The first one comes due in 3
days.") and offers **Answer it now** (one ready), **Answer the first one** (two),
**Answer all N** (three or more, Today's run threshold), or **Log a prediction**. A list emptied by its filters keeps just the sentence; the
filters are its way forward.

### 7.9 Copy and tone

**The voice** (D76, decided 2026-11-23 by the owner: "use less fancy words maybe, but not
by too much … use less text overall"; the approved lines are in
`research/voice-sample-sheet-2026-11-23.md`):

- **Short sentences, the fact first.** "On average you're about 14 points off." The
  reason is one tap away in How scoring works (§7.17), not beside the number: "What does
  this mean?" opens it with the person's own lines on top.
- **Plain words, with the app's own kept.** "Heads up", "locked in", "Stuck? Try one:",
  but *calibration*, *overconfident* and *underconfident*, and the badge names stay: they
  are what the app teaches.
- **One word per thing.** "Scored" for an answer that counts; "too sure" and "too
  cautious" for a lean said in a sentence, beside the chart's *overconfident* and
  *underconfident*; "range" for a band of confidence (D62).
- **Warmth at the moments that matter, not on every line:** the first answer, a miss, a
  streak that ended, coming back ("Welcome back. 2 predictions are waiting. Go with what
  you remember.").
- **A next step where a person might stall:** "Start with one about tomorrow.", "One
  prediction today starts a new one", "Try one you think probably won't happen."
- **A main surface gains a sentence only by losing one.** Today, Insights, Log, Resolve
  and the Warm-up's result; the explanation lives in How scoring works.
- **What no rewording drops** (D76's limits): no number before 20 scored answers; a
  same-day answer is said to be unscored once, before it is given; the lean rule's words;
  the integrity counts, reachable under "More about your record". Consent, billing and
  legal wording keeps every fact.

The rules that came before it, still true:

- Blunt and human ("On these ten, you were overconfident"), and about the evidence,
  never the person, until the evidence is enough (D18). Lead with
  the sentence; the chart comes second.
- Numbers primary, words secondary — probability words mean different things to
  different people. Pair percentages with natural frequencies ("7 in 10").
- "Getting started" is a starting point, not a grade. The streak says what today adds,
  never what it would cost; when one ends, the row says so plainly for a week, never as
  a loss (D60, §7.1).
- **One a day keeps it, three is the goal** (D17, step 90): the streak row says what
  one prediction adds ("One prediction today makes it 16"), then the goal's progress
  ("Today counts. Goal: 1 of 3") with the pips, then "Today's goal met". The goal is
  never a condition: no line suggests the streak needs three.
- **Rest days** (roadmap step 87) are said as a relief, never as a miss: "Yesterday
  was a rest day", "1 rest day saved", "A rest day comes with day 7" (from day 3 of a
  streak since D76), "Today saved a rest day". A third line on the streak row, `caption`
  in `textTertiary` (`textSecondary` on the milestone tint), and part of the row's one
  spoken sentence. The words *missed*, *lost* and *broke* never appear.
- Sentence case everywhere; no ALL-CAPS labels.
- Badge gating is a trust feature, and the app says so in plain words: "Badges follow
  how well your numbers match what happens, not how often you’re right." (D62). Under a
  new Bronze, which comes with the count alone: "Bronze comes with 20 scored answers.
  Silver and up follow how well your numbers match what happens." (review 2026-11-25).
- **Things that read as one never split across lines** (roadmap step 70, checked at
  320pt): a range keeps its dash (`holdRanges`, a word joiner either side, applied
  wherever a range is drawn: the chart title and subtitle, Today's takeaway, Resolve's
  range line, and since step 74 How scoring works, Log's track record, the Wrapped
  card, the counts table, History's range chip and Trends), a count keeps its words
  ("1 of 3" and "3 times" in Log's own record), a price keeps its period
  ("$34.99 a year"), a date keeps its day ("Tue, Oct 13"), and the streak row starts
  "Next milestone" on a line of its own and keeps "30 days" whole (step 138; holding
  "Next milestone:" whole too broke it mid-word at large text sizes, "mileston / e").
  Done where the text is drawn or with no-break spaces, so screen readers hear the
  same words. One exception: the coverage chips' range labels, the narrowest in the
  app, break after the dash once they no longer fit one line (§7.2), rather than be
  cut short.

### 7.10 Resolve

The most frequent meaningful moment in the app. Fast, neutral, honest, in that order.

- **Confidence first.** Headline: "On 3 Sep you said **70%**" (the percentage in
  `title1`), then the prediction text in `title2`, then the question "Did it
  happen?". People misremember their prior confidence once they know the outcome
  (Fischhoff 1975), so the stated number is read before the answer, never as small
  metadata.
- **Yes and No:** two equal capsules in the same neutral style (`surface` fill,
  `controlBorder` outline, `textPrimary` label, `checkmark.circle.fill` /
  `xmark.circle`). Neither is the `action` fill and neither is red: rule 0.4, and HIG Buttons
  reserves red for destructive actions.
- **Skip is not a peer.** A text button below: "Can't tell / doesn't apply", with the
  line "It won't count toward your score." Equal weight would make skipping a miss as
  cheap as recording it. (Built 2026-10-04, roadmap D10.)
- **After the tap:** the `resolve` motion (§6.1), then one factual line about the bucket
  it landed in: "At 60–80%, 6 of your 9 calls happened." ("That's your first call at
  60–80%." for the first; D76). Counts, not a verdict, so safe below min-N. The count comes from the store; the component doesn't compute buckets.
  From 10 resolved in the range (the chart title's threshold), the range's own
  comparison follows: "You said about 69% and got 77%." (roadmap step 58; "about", and
  "on average" from step 121 until D76, as the figure is the range's mean).
  Said-against-happened is the feedback that moved calibration in the studies; bare
  outcomes barely did (`research/confidence-2026-10.md` §6).
  Then the optional one-line reflection ("Anything to remember about this one?", D50),
  never before the answer.
- **The first answer ever** (step 107) gets a teaching line in place of the range
  line, built from the stated number and identical for Yes and No: "That's your
  first. 70% means right about 7 times in 10. It takes around 20 answers before we can
  tell how you're doing." (D76; under 50, "30% means it happens about 3 times in 10.")
  A first "it happened" otherwise reads as *I was right* (outcome
  bias, Baron & Hershey 1988), which isn't what 70% means
  (`research/day0-2026-10.md` §6). From the second answer, the range line.
- **Changing the answer** (D34, step 139): the text button under the recorded answer
  says what it does, "Change to: it didn't happen" (or "it happened"), and switches
  the answer in place, keeping the reflection typed so far. Never back to open: that
  was one tap from "Can't tell", which parked a miss.
- Presented as a medium-detent sheet (§7.7). "Already answered" and "not found" states
  follow §7.8.
- **Opened from a prediction that isn't due yet** (1.1.3, the owner, 2026-11-28; his
  note #55): Resolve says so itself, in one line above the question, "It's due in 3
  days. Know already? Go ahead." (D76; the date in §7.11's words, "It's due tomorrow.",
  "It's due Nov 21 (Friday).", `beforeAnswerNote`), whatever route opened it, and only
  while the open prediction's due day hasn't come. A tap on a card not yet due still
  opens the details sheet first (§7.23), which shows the due date: two testers once
  landed on Yes/No a week early with no due date on screen. Its **Answer it now** opens
  Resolve directly; the confirmation in between ("Answer now" / "Not yet") was a step
  too many. On the day it was logged the same-day note below takes the line's place,
  never both. A due prediction gets neither line.
- **A skip can be taken back** (roadmap step 39): a "Can't tell, not scored" card in History opens
  Resolve with "You marked this as can't tell" and a secondary **Answer it now**,
  which shows the question and writes nothing until Yes or No (then un-skips and
  answers in one step; step 161). Only skips: they never counted, so answering later can't rewrite a
  score.
- **Streak checkpoint** (step 64): when the answer is the one that made today count
  and that reached a checkpoint, a card in the milestone tint, which plays the
  `checkpoint` moment once (§6.2; still when a milestone plays on the same answer), sits where the
  milestone card would: the flame and the day count in `readout`, the name ("A full
  week") and "Next milestone: 30 days." (one short line, so a three-digit figure
  still fits at 320pt; VoiceOver hears "7-day streak" first). When a score or badge
  milestone lands on the same answer, both show, the milestone first: `CLAUDE.md` names
  the checkpoint on the answer that earned it. The sheet scrolls, so Done stays reachable.
- **Log it again** (roadmap step 22): after an answer, a secondary capsule under
  Done. It saves any reflection, closes the sheet and opens Log with the title,
  category and lead time carried over, and the confidence empty: a fresh call, never
  the old number. Not offered inside a run. **Its label names the date it brings**
  (D56, step 169): "Log it again, due tomorrow", "…due in 7 days", "…due Dec 9
  (Wednesday)", in Save's words (`logAgainWords`, from the same draft Log opens with;
  "in a week" and "in a month" gave way to the one wording for a day, the owner,
  2026-11-24, §7.11).
  **After a same-day answer** (D41) the line in place of the range's record is short,
  "Saved, but not scored, since you logged it today." ("…since you reworded it today"
  after a rewording; D76: the rule was said once, before the answer), and the button
  sits right under it, above Done: a tester tapped Done under the old line and
  retyped his walk (blind playtest 2026-11-10, run 2). The same after Yes and No.
- **The note before Yes and No** for a same-day answer ("Heads up: an answer today won't
  be scored, because you logged it today. Tomorrow it will.", `sameDayHeadsUp`; "…because
  you reworded it today…" after a rewording, D45) shows whatever route opened Resolve,
  while an answer now would still be same-day, a Can't tell being answered included.
  When the same words were answered before (D62) it adds what to do (D56): "For something
  you do every day, log the next one the evening before." (never after a rewording). In
  reading order before the question, so VoiceOver reaches it first. Until 1.1.3 Answer it
  now's confirmation said all of it and Resolve skipped its note when opened from there
  (`?warned=`); with the confirmation gone (the owner, 2026-11-28), the note carries the
  advice, so nothing the person was told is lost.
- **A run** (three or more ready; roadmap step 18): Today's primary **Answer all N**
  opens the same sheet with "2 of 5" and a thin `action` progress bar above one prompt
  at a time. After an answer the finishing button reads **Next** (**Finish** on the
  last) and the reflection waits behind "Add a reflection"; Skip moves on at once.
  Advancing is always a tap, never a timer (WCAG 2.2.1), and a milestone shows on
  the card that earned it. Ends on "All caught up" with what the run came to, in
  counts against the user's own numbers ("3 answered. 2 happened. You expected about
  2."; skips counted apart as "can't tell"), and Today's streak row beneath it, since
  a run of three is usually the one that makes the day count (roadmap step 65).

### 7.11 Prediction rows and the Today list

- **Rows, not cards** (D33): a list's predictions share one grouped `surface`
  (radius `md` on the outer corners only, hairlines between rows), via
  `PredictionCard`'s `position` (`rowPosition(index, count)`), not one card per
  prediction.
- **Layout:** the title (`body`, up to 3 lines, 6 above a 1.15 text scale); under it the category symbol and
  "Health due in 3 days" (`footnote`, `textSecondary`); then the status ("Happened",
  "Ready to answer") in semibold ink with its glyph, when there is one to say. On the
  right, the stated confidence in its own column: "70%" in `headline` (tabular) over a
  44pt 0–100 scale, an `emphasis` track with an ink tick where the number sits, so a
  list reads at a glance for where its calls sit, as the chart does. No ALL-CAPS, no
  hue on the confidence, no dot between the parts. The date holds together with
  no-break spaces (roadmap step 52), breaking only before the weekday's bracket.
- **A day in words** (the owner, 2026-11-24: "Due in * days makes the most sense, but for
  dates further out … Due Nov 21 (Friday). For the ones within 7 days it makes sense to
  not show the full date at least"): every due date on screen is named from today by
  local calendar days (`relativeDay`, `src/components/ui/dates.ts`): "today",
  "tomorrow", "in 2 days" to "in 7 days", "yesterday", "2 days ago" to "7 days ago", and
  further either way the short date with its weekday in brackets, in the phone's own
  day-and-month order: "Nov 21 (Friday)", "21 Nov (Friday)", with the year only when it
  isn't this one ("Jan 5, 2027 (Tuesday)"). A row reads "due in 3 days" or "answered
  yesterday"; VoiceOver hears the same words. An open prediction due today reads "due
  today by 11:59 PM" (`dueDay`, D80; the phone's clock, "by 23:59"), "by" and the time held
  together so a narrow line breaks after "today"; not an answered one or Save. It replaced "Fri 3 Oct", the weekday names
  on Save and the comma'd dates. Notifications, share cards, the CSV, Can't tell's last
  day and the dates that aren't due dates (when it was logged, when it was answered on its
  details) keep their own forms.
- **Section headers** (`SectionHeader`): the title in `headline` ink and the count at
  the right edge in tabular `subhead`, never "Title · N". Under a "Ready to answer"
  header the rows don't repeat it (`showReady={false}`); the row's accessible sentence
  still says it.
- **Due and past-due are neutral.** A prediction coming due is not a lapse. Group the
  Today list by date ("Ready to answer", "Next 7 days", "Later"; roadmap step 67) and
  let the group header carry the state. No amber, no "Overdue" label, no warning colour.
- **Order** (D22, step 115): the score or its progress; then, when anything is
  ready, "Ready to answer" with **Answer all N**; then the daily rows, the streak
  row and today's trivia 8 apart as a pair, and the backup card after them (D68,
  step 196; it sat between the two); then "Next 7 days" and "Later". The pair's 8
  needs both rows: either alone keeps 16 to what follows, and the block keeps 16
  above and below. The streak row is drawn above the rows after it, so a
  checkpoint's confetti falls over the trivia row (step 194). With nothing
  ready the open predictions still come first and the daily rows follow "Later"
  (D48, step 159): at 320 × 568 the score, streak and trivia rows filled the
  screen and a card just saved couldn't be seen; with nothing open they follow the
  empty state. The reminder card ("Want a nudge at 7 PM on the day it's due?") stays right
  under the score either way, beside what it's about: on Day 0 it's the ask that
  brings someone back for the first answer (D19; owner, 2026-11-10).
- **After a save** (D48, step 159): on the focus after Log's sheet closes, Today
  (on a save that reached a streak checkpoint, the streak row instead of the new card,
  by the same rules, and the row plays the moment there: step 194)
  scrolls to the new card only when the whole card isn't already on screen, and
  only as far as needed: its bottom 16pt above the list's bottom edge, or 16pt
  below the top when it's above what's shown or taller than the screen, so its
  title shows (owner, 2026-11-10, both: on Day 0 a scroll to the top pushed "Your
  first answer: tomorrow evening" and the reminder ask off a small phone). It
  waits for the list's reports of what's on screen to settle (120 ms quiet, 600 ms
  at most). Without animation under Reduce Motion. Log's save marks the card
  (`justSavedId`); every other tab drops the mark as it regains focus (the tab
  layout's `screenListeners`), so a save made over Insights, History or You never
  moves Today later, and a sync pull never sets it. VoiceOver already hears
  "Saved.".
- Resolved (History): outcome as neutral ink glyph + word ("Happened" / "Didn't"), never
  ✓/✗ characters or green/red. Skipped reads "Can't tell, not scored".
- Tapping a ready card opens Resolve (§7.10); tapping one that isn't due yet opens
  its details (§7.23). Keep the single-sentence `accessibilityLabel`.
- **History holds open predictions too** (D26, 2026-10-10): an "Open" section, count at the right,
  above the resolved list, in due order, the same cards as Today's, so nothing logged
  is ever missing from History. The category filters apply to both; a confidence
  range (step 51) applies to the resolved list only, since open ones have no outcome.
  The summary line ("145 answered, 93 happened") still counts the resolved ones.
- **"Can't tell", counted** (D34, step 139): a quiet line on Insights, under "More about
  your record" (D62) from the first answer (D59), says how many answers the rating
  leaves out: "2 answers are Can't tell, so they aren't scored.", or "No answers are
  Can't tell."
- **Back it up** (D31, 2026-10-10): on Today, once the oldest prediction on the phone
  is 30 days old and nobody is signed in, a quiet sunken card under the daily rows
  (after the trivia row since step 196):
  "Your predictions live only on this phone" over "Sign in to keep them if it's lost
  or replaced.", with a secondary **Sign in** (opens Account) and **Not now** (30
  days' quiet). Never before 30 days, never once signed in.
- **History by range** (roadmap step 51): opened from an Insights coverage chip, History
  shows a selected-style chip "You said 80–100% ×" above the category filters; the
  two combine, × clears the range, and leaving the tab drops it. The summary line's
  "57 answered, 38 happened" then matches the chart's subtitle. The range edges come
  from the engine through `statsStore.confidenceRangeLow`. A new range or category
  opens the list at its newest (roadmap step 76).
- **Reflection** (roadmap step 31): on a resolved card, a saved reflection shows under
  the title, quoted, in `footnote` italic `textSecondary`, at most four lines, and
  joins the card's accessible sentence ("Your note: …").

### 7.12 Log form

Completable in under 15 s (`CLAUDE.md`). Order: title → category → confidence (§7.3) →
due date → Save. (Category comes before confidence, as built: the track record under
the control reads the chosen category.)

- **Title:** one line that wraps and grows as it fills (step 138; a one-line field
  scrolled a long prediction out of view while it was typed). Return is Done, never a
  line break, and a pasted break becomes a space. Edit's title field is the same.
- **Category:** the person's own list since D39 (step 144): the built-ins under their
  names, then the ones they added (a tag symbol, `tag.fill`), and none they hid unless
  it's the current choice.
- **Category chips:** SF Symbol + word; selected = `action` (ink) fill with an
  `onAction` label and symbol, plus the bolder weight (not colour alone; D33). The
  due-date chips, History's filters and Share's category toggles select the same
  way. **None chosen to start** (D29,
  2026-10-10), and Save waits for one as it waits for a confidence; a starter idea or
  "Log it again" chooses it. A preset Work filed an untouched gym prediction under
  Work. The track record line reads all categories until one is chosen.
- **Due date:** chips "Tomorrow", "In a week", "In a month" and **"Pick a date"**,
  which shows the month's calendar in the form at once on the iPhone (the inline
  `@react-native-community/datetimepicker`, §9; the owner, 2026-11-24: the compact
  picker's small date button took a second tap to open it), centred, `accentColor`
  ink, following the phone's appearance; the browser's own date field on web, its
  calendar opened at once after the tap where the browser allows (`showPicker`); the
  system dialog on Android. Under the chips, the date in words (§7.11): "Due in 3
  days", "Due Oct 16 (Friday)". One chip is chosen
  at a time (roadmap step 93): while the picker is open "Pick a date" is the choice,
  even before the date moves off a preset's. The calendar shows only after a tap on "Pick
  a date", which also puts the keyboard away (review 2026-11-25): a date no preset holds,
  as when Edit opens on one, shows the chip chosen and the date in words with the
  calendar folded, and one tap on the chosen chip opens it (it showed at once from step
  138, and on Edit the inline month pushed "Save changes" off the sheet). When new words
  move Edit's earliest due day past the chosen one, the line shows the earliest, as Save
  stores it. When a tap brings the calendar in, Log and
  Edit scroll just far enough to show the date block's bottom, or its top when the block
  is taller than the view, so the month and its arrows show (`useScrollReveal`); not when
  it already shows.
- **Starter ideas** (roadmap step 40): only before the first prediction ever, five
  quiet rows under the empty title field ("Stuck? Try one:", D76), one per category with its icon. A tap fills title, category and
  the due date its words imply, never confidence. Since D18 (4), step 99, all five
  resolve by tomorrow evening ("I'll get outside for a walk tomorrow"), and the first
  prediction's due date starts on **Tomorrow**, so the first real answer lands on
  Day 1 at 19:00. Since D55 (step 168) every prediction starts on **Tomorrow**: "In
  a week" caught five of eight testers who meant tomorrow or a weekday (blind
  playtest 2026-11-10). A starter idea and "Log it again" bring their own date.
- **Track record** (roadmap step 19): one `footnote` line in `textSecondary` under
  the confidence control, "12 scored finance calls at 60–80% so far. 7 happened." (D76).
  The category's band from 10 scored, then all categories from 10, then all
  categories **from 5** with "Early days." ("9 scored calls at 40–60% so far. 4
  happened. Early days.", D57, step 170, D76; it was the one line that moved testers'
  numbers, and it vanished below 10). Nothing below 5
  (`TRACK_RECORD_MIN_N`). Counts, never advice: it must not say what to pick.
  Free, because this is the core loop.
- **Its own record** (D32, step 135): when the typed title matches predictions
  already answered, one `footnote` line in `textSecondary` right under the title
  field, inside its spacing: "Answered 3 times before: happened 1 of 3." (one:
  "Answered once before: it happened." or "…it didn't happen."; two: "twice"). The
  same words once case, spaces, end punctuation and curly quotes are set aside, so
  "Log it again" always shows it. Outcomes only, never the earlier confidences,
  which would anchor the new number; skips and open ones don't count. From the
  first answer, since it's the person's own record, not a score. Free.
- **Coverage nudge:** a quiet inline card on `surfaceSunken` above the title field: the
  fact, then the ask, "Everything lately is above 40%." over "Try one you think probably
  won't happen." (D76, in place of a title and a 45-word reason). Its accept button is
  secondary; Save is the only primary action on the screen. Keep the "Not now" cooldown.
- **Save:** one primary capsule, disabled until the title is non-empty and a
  confidence is set (§7.3), `commit` motion. **Pinned** under the scrolling fields
  over a hairline (step 111), so it is always on screen; the keyboard may cover it,
  since Save also waits for a confidence and setting one means the keyboard is down.
  (Step 46.) A failed save says "Couldn't save that. Try again.", never the store's
  developer message. Once the form is started, a `footnote` line over Save says what
  it is waiting for, in the form's own words: "To save, add a category and a
  confidence." An empty form has none, and Edit's **Save changes** does the same
  (step 138; a greyed-out Save said nothing about why).
  **Its label names the date it will save** (D55, step 168), in the words of §7.11:
  "Save, due tomorrow", "Save, due in 3 days", "Save, due Nov 17 (Tuesday)" (with
  the year when it isn't this one), the words' spaces no-break so a wrapped label
  breaks after "due" or before the bracket; VoiceOver hears "Save prediction, due in
  3 days".
  The date is the store's (`dueDateSavedAt`, after its clamp to tomorrow) and
  follows the day turning over; `dueWords` words it. At 320 the chips sat under
  this bar, so the date was out of sight at the moment of saving. Edit's **Save
  changes** doesn't name one (out of scope).
- **A new form starts at the top** (roadmap step 75): after a save, and when "Log it
  again" fills it. The tab keeps its scroll offset otherwise, and on a short phone the
  next visit opened on an empty confidence control with the title field out of sight.

### 7.13 Coach cards

Sources: HIG Generative AI (updated 2026-06), Google PAIR Explainability + Trust.
Behaviour is governed by `COACH_AGENT.md`; this section is only its look.

- **Lead with the receipt.** Each card: the `evidence` number in `title2`, what
  it counts in `footnote` ("in your 80–100% range · 12 scored"), then the message
  (`body`), then the suggestion (`callout`, `textSecondary`). The number is already
  validated against the input; showing it lets the user check the Coach against the
  chart above it, which is the calibrated trust PAIR asks for.
- "AI" chip on the panel header (COACH_AGENT.md §5.6), plus once, under the first card:
  "Coach reads your numbers, not your predictions. It can be wrong."
- Loading copy says what's happening ("Reading your 5 categories…"), not "Loading".
- Each card has dismiss (×). Add 👍/👎 only once there's an analytics event to receive
  it; feedback is always voluntary, with no follow-up prompt.
- No celebration motion, no `medalGold`; calibration hues only for the direction the
  card describes.
- **No support surface** (D73, the owner, 2026-11-20): the card that replaced Coach when
  words in a prediction or note matched a distress list, its helpline lines and its way
  back to Coach are removed, with the on-device scan behind them. The panel shows the
  Coach's cards, its empty line or nothing, for everyone alike.

### 7.14 Wrapped

- **Weekly** is built from what is true at small n, because a week almost never reaches
  20 resolutions and the verdict stays gated: (1) counts: "4 scored · 3 logged",
  and under the big count, **what happened against what the
  user's own numbers expected**: "6 happened. You expected about 4." (roadmap step
  48; the sum of stated confidences comes from the engine), not a hit rate, which
  rewards safe calls. Outcome first, since "about 4. 6 happened" read
  as 4.6. The yearly card uses the same line; (2) one factual receipt in natural frequencies: "You said 90%
  three times. All three happened."; (3) progress: the unlock ring or the next badge
  ("To reach Bronze or higher in health: 3 more scored answers"); (4) the verdict only when the window earns it.
  Never a card whose main message is "not enough data". From a two-day streak, the
  card carries "15-day streak" under the counts in its accent (roadmap step 63). An empty week with open
  predictions due within it leads with "2 on the way" and says the recap fills in as
  they resolve (roadmap step 34).
- **Yearly** follows §7.5 and the Spotify structure: archetype line, one receipt,
  selective colour.
- **Verdict** (when the window clears min-N) follows the chart title's rule
  (§7.2, `chartTakeaway`): among the buckets with ≥ 10 scored, the largest gap that
  leans names direction and range ("You ran overconfident at 80–100%.";
  `headlineRange`, step 167), never a bigger gap inside luck. Averages only speak
  when no such bucket leans, because over- and underconfidence in different ranges
  cancel in the mean, and the card must never contradict Insights.
- **The closing note** (D23, 2026-10-10) is about range, not a band: with a call
  under 40% in the window, "2 calls under 40% this week. The unlikely end keeps your
  score honest."; without, "Nothing under 40% answered this week. Log something you
  think won't happen." ("this year" on the year card).
- Motion: `reveal` without confetti (§6.2), on the panel around the weekly card
  (never inside the card, which is captured to PNG), once a day per session, and
  only when the week has resolutions. The share button is disabled only when
  nothing resolved in the window, and then the card says what *will* be there.

### 7.15 Notifications

HIG Notifications: no sensitive content, a hidden-preview placeholder, no repeats for
the same thing, no instructions, title-style titles without ending punctuation.

| Notification | Title | Body | `previewPlaceholder` | `interruptionLevel` |
|---|---|---|---|---|
| Resolution reminder | Did it happen | Your prediction from Nov 6 · You said 70% (every reminder from 2026-11-25, the owner, until 1.2.0; since D87, `{title} · You said 70%` while "Show the prediction in reminders" is on and the app lock is off) | A prediction is ready to resolve | `active` |
| Digest, open > 0 | Your week ahead | 3 predictions are coming due. | Weekly check-in | `passive` |
| Digest, open = 0 | Your week ahead | Nothing open. What do you think will happen this week? | Weekly check-in | `passive` |
| Trial ending (D16) | Your free trial ends Thursday | Plus then renews for a year at $34.99. | About your Plus trial | default |

- The confidence goes in the reminder so that opening it from the notification still
  puts the stated number first (§7.10). The words go in only by choice (D87, 1.2.0;
  between 2026-11-25 and then no switch put them back): "Show the prediction in
  reminders" on You → Notifications, off by default, under "Reminder time". On, and
  with the app lock off, the body is `{title} · You said 70%`, 80 characters at most
  with the title trimmed, and still no actions. Under the switch: "Its words will be on
  your lock screen.", or "Not while the app lock is on." while the lock is on, when the
  switch keeps its place and changes nothing. The line under Due-day reminders reads
  "Each shows your prediction and your number." while reminders show the words, and
  "Each shows your number and the day you made it, never its words." otherwise. A
  reminder with words has no category, so with previews hidden iOS shows its own
  generic text, not the placeholder.
- **Never mention the streak** in a notification.
- **Permission in context** (roadmap step 38). Launch only checks; it never shows the
  iOS alert (HIG: "Avoid requesting permission at launch unless the data or resource
  is required for your app to function"). Once there is an open prediction, Today shows
  a quiet sunken card, "Want a nudge at 7 PM on the day it's due?" (the person's own
  reminder time, D38) over "Plus a quiet weekly summary. Nothing else." (D76; one
  permission covers both, and it no longer names the first day; the summary only while
  Weekly digest is on in You, else "Nothing else.", the review of 2026-11-23), with a secondary **Turn on reminders** (which shows the alert) and
  **Not now**. The first "Not now" holds the card until 06:00 the next morning, so a
  Day-0 refusal doesn't cost the first prediction's Day-1 reminder; from the second,
  a week (D19, step 108). In You, turning the Notifications switch on while iOS hasn't
  been asked shows the alert (1.1.3), and the line under the switch offers **Allow
  reminders** while iOS hasn't been asked and **Open Settings** after a refusal (§7.21).
- One reminder per prediction; no follow-ups.
- **No practice reminder** (removed 2026-11-25, the owner; step 89 built it): the daily
  trivia sends nothing. The launch takes back any an older build left scheduled
  (`cancelPracticeReminders`); one already delivered still opens today's trivia.
- **No Happened / Didn't** (the owner, 2026-11-25: "we don't need the buttons to be on
  the lock screen for the time being"). They were foreground actions on the reminder
  (roadmap D8, step 145) while its words showed. A tap on the notification opens the
  question. A reminder an older build delivered keeps its buttons until it's cleared,
  and a tap on one still records that answer and opens the resolved state, under the
  same rules as before: one that no longer matches its prediction, or whose answer would
  be same-day, opens the question instead, and so does any while the app lock is on.
  The category with the buttons stays registered for those. The launch reconcile sets
  every reminder an older build scheduled with its words or its buttons again, without
  them.
- **Evening** (roadmap D9, built as step 60): the reminder fires at 19:00 local on the
  due day (`REMINDER_HOUR`), or at the time picked in You (D38); due dates are stored at noon, which asked about Friday's
  outcome before Friday was over. Each reminder records its time, and the launch
  reconcile replaces one set for another time.

### 7.16 Trends (Plus)

The long view, in plain rows: label left in `textPrimary`, value right in
`textSecondary`, section titles as `eyebrow` in sentence case. Every row carries its
own n, and a row below its threshold shows counts, never a score.

- **What your confidence means** (roadmap step 20): the personal correction table.
  One row per category and band with ≥ 10 resolved (`MIN_N_BAND`), the ones that lean
  first and then by gap (step 167), at most five: "Finance at 80–100% · 47% · 8 of
  17". The largest gap that leans leads as a sentence ("In finance, your 80–100% has
  come true 47% of the time."); with none leaning, no lead.
  With no qualifying band, one line names the closest one and its count instead.
- **By how far ahead** (roadmap step 21): rows for *Next day or sooner* (0–1 local
  days from logging to due), *Within a week* (2–7), *Within a month* (8–31) and
  *Further out*; empty horizons are left out. Score and direction from 20 resolved
  (`MIN_N_CATEGORY`), "N scored answers · too few for a score" below it, like a category.
- Labels that contain numbers or small words don't use `textTransform:
  'capitalize'` (it produced "Range You Use"); capitalise the string instead.

### 7.17 How scoring works

A full-height reading sheet (roadmap step 29), opened by **What does this mean?** with
the Insights rating (under the progress while calibrating; it was "How is this scored?"
under the fine print until D76), by Today's rating (D59) and by a row in You; never shown
unasked, since the pitch is identity, not statistics. **Opened from a rating**
(`?section=rating`, from Today's rating and Insights' link) it starts with "Your rating"
in a sunken block, a heading of its own, and the person's own lines, one paragraph each
(`ratingDetailLines`, D76): "Your rating is 86." with the full points line ("Range by
range, what you said averaged about 14 points away from how often those things
happened, each range counting by how many answers it holds."), what perfect calibration
scores on the same answers with its verdict (`perfectLine`, every ending), the
give-or-take ("Give or take 5 points with this many predictions.") and since last week
in full ("Up 2 since last week, from 6 answers given since then, within its
give-or-take."). Nothing Insights' page dropped is lost from the app; none of it shows
while the rating is provisional. Sections in `headline` with `body` text in
`textSecondary`: what the score measures (with "It isn't about being right. If you say
60%, about 4 in 10 should miss." and, since D76, the planning study the Warm-up's bridge
used to quote), how it's worked out (the five bands and
their edges, that bigger bands count for more, one worked example from `CLAUDE.md`),
the Brier score in one paragraph (D24: what it adds, that lower is better, and since
D35 the yardstick of saying your own base rate every time), why it waits, badges (a legend of the five emblems with their
criteria), the whole range (log unlikely things too), your streak (rest days and why a streak ends, which the streak row
no longer says since D76), what doesn't count (skips, the Warmup and, since step 95, the daily trivia, then the
integrity counts in full, with the category-move rule an answer's details shorten since D76). The chance-bar sentence says what it is: a perfectly calibrated
forecaster's dot lands inside it 8 times in 10, and the app calls a lean only for a
dot outside it (D35). Opened with `?section=badges` (from Today's identity line, D27) it
scrolls to Badges.
Every number in the copy comes from the shared constants or `BADGE_META`, and a test
holds it to the engine. A number that starts a sentence is spelled out ("Three a day
is the daily goal").

### 7.18 Warmup verdict

The Day-0 result (`WarmupVerdictScreen`), rebuilt by D18 (steps 97–101) and refined
on 2026-10-09 (104–107). Day 0 is for calibration, so the result describes *these
ten*, never the person. In order: eyebrow "Your warm-up"; the read in `title1` ("On
these ten, you were overconfident" / "…underconfident" / "On these ten, no clear
lean"); the counts ("You said 78% on average. 6 of 10 were right."); the line of
advice under them (since D59; D76's words: "You expected about 8 and got 9. Too close
to call on ten questions."); the bridge ("That was the warm-up. The real thing is your
own plans, where people are most overconfident. Start with one about tomorrow.", D76;
the study's figures moved to How scoring works); **Make a real prediction** and **Share
my result**, on the first screen even at 320 × 568 (step 118); "It isn't about being
right"; then the mini chart and the answer key. D76 cut three things from the text
load: the box "This is a warm-up, not your calibration rating. That one needs 20 of
your own predictions." (Today says the 20), the one-number note, and the chart's
caption note ("The read above takes all ten together…"). The quiz before it pins **Next** under the
scrolling question, with **Skip for now** as a text button (step 117). It opens at its top (step 72).

- **The intro is a page of its own** (1.1.2, the owner, 2026-11-27: "way too much text for
  first screen"; `WarmupIntro`). Until then the eyebrow, title, a paragraph, the usage line
  and question 1 shared one screen, and at 375 × 667 the slider sat under the fold. Now the
  first page holds the eyebrow "A 60-second warm-up", the title "How sure are you, really?"
  (`title1`, the page's one heading for VoiceOver), one line in `body` secondary, "Ten quick
  questions. Pick an answer, then say how sure you are.", the block centred a little above
  the middle of the space the usage line leaves; the usage line and its switch (§7.21) at
  the page's foot, over **Start** and **Skip for now** in the quiz's pinned bar
  (`WarmupFooter`). The questions follow with nothing above the progress, and the slider and
  Next show without scrolling on all ten at 375 × 667. VoiceOver hears question 1 after Start,
  as it hears each one after Next. A quiz reopened part-way, or on question 1 with a pick
  kept, opens on its question, never the intro. `warmup_started` still fires when the route
  opens, now on the intro: someone who leaves there is who the funnel is about.

- **A lean only beyond luck** (step 104). Ten answers move accuracy in steps of 10
  points, and the ±5 rule used elsewhere called a lean on 47–73% of perfectly
  calibrated people. The engine names one only outside the central 80% of
  `chanceRange` at n and the mean confidence (`WARMUP_LEAN_MASS`); since D35 that is
  the one rule everywhere, and the chart's grey bars draw the same 80%.
  Inside it the advice says what did happen, plainly (D36, worded by D61 and D76):
  "You expected about 8 and got 9. Too close to call on ten questions." When the count
  matches: "You expected about 7 and got 7. Ten questions can't prove it, so your own
  predictions are the real test." ("almost none", "none" or "all 10" at the ends of the
  scale.) ("Ten answers can't tell a small lean from luck" alone read as "so… was I
  good?" at 9 of 10.) With a lean, what to try, by which side of 50 the average sat
  (D77): "You felt surer than you were. Next time you feel sure, go a little lower." or
  "You knew more than you thought. Next time you feel sure, go a little higher."; under
  50, "Your picks came true less often than your numbers said. Go a little lower next
  time." or "…more often… Go a little higher next time."
  (`research/day0-2026-10.md` §2.)
- **"It isn't about being right"** (D36, step 141): under the two buttons, before the
  chart, the How scoring works line "It isn't about being right. If you say 60%, about
  4 in 10 should miss." (D76)
- **No 0–100 number** (D20, step 105). Ten answers can't carry one; the counts lead
  and the chart shows them.
- **Which ten** (steps 97, 102, 106). Drawn from the practice tables, the same ten
  for everyone, right answers five first and five second. Five come from inside the
  practice's closeness band and five from the whole class: the band alone tilts
  toward overconfidence (the hard–easy effect), and the whole class alone was eight
  giveaways in ten.
- **The answer key says it in words** (roadmap step 71): per question, the prompt in
  `subhead` secondary, then the right answer in semibold ink and the user's side of it
  ("· You got it", or "· You picked “The Atlantic”"), the fact, and the stated
  confidence at the right. The mark is the Resolve glyph pair in ink
  (`checkmark.circle.fill` / `xmark.circle`), not ✓/✗ text, and each row is one stop
  for VoiceOver.
- **One number everywhere** (roadmap step 49): when all answers share a confidence
  (from three answers), the counts say it ("You said 75% on all 10. 5 of 10 were
  right."). The second line, on one number for the known and the guessed, went with
  D76's text load.

---

### 7.19 Launch

The native splash (ink `#15171B`, dark `#0E0F12`, `app.json`) stays up until the first real screen is
decided, then fades out over 250 ms (roadmap step 59): the database is open, the
stores are loaded, and a first run has been sent to the Warmup, so a cold start never
cuts to a spinner or shows Today before the Warmup. It never holds longer than 4 s
(`SPLASH_MAX_MS`).

**The launch page** (D66, 2026-11-16, the owner's request on the first TestFlight build:
the splash cut straight to the Warm-up's first question). One page, `LaunchPage`: the
splash's ink in both appearances (`#15171B`, dark `#0E0F12`), the mark where the native
splash draws it (200 pt wide, centred on the screen), and the app's name under it in
`title1`. What sits on the ink uses the dark palette's values in both appearances, as a
share card keeps its own. It is used three times, so the three read as one:
- **At launch** (`LaunchScreen`): the native splash fades to the same picture, so nothing
  moves; the name fades in (350 ms), the page holds 1.1 s from the moment the app is ready,
  then fades to the first screen (300 ms). Once per cold start, never on a return from the
  background. Under Reduce Motion nothing fades: the name is there and the page is cut.
  Hidden from VoiceOver, which starts on the screen underneath.
- **The app lock and its cover** (§7.25).
- **Before the database opens:** the mark alone, which is what the web build shows first.

### 7.20 Choosing an element

What to reach for, from 18 apps rated 4.7+ and the HIG (`research/elements-2026-10.md`
§3). Pick the first row that fits; a custom control needs a reason the platform's
doesn't serve.

| You need | Use | Not | Why |
|---|---|---|---|
| Move between the app's sections | A tab bar of 3–5 single-word, labelled tabs | An action as a tab, a hidden menu | HIG Tab bars: "navigation, not… actions". Visible navigation was used by 89% vs 44% hidden (NN/g). Log as a tab is D3. |
| Start a new entry | A tinted "+" (in or beside the tab bar, or in the header), opening a sheet | An ordinary tab; a floating button over scrolling content | None of the nine top apps that show it uses a tab. `LogButton`, in the header since D21: floating, it covered buttons, cards and the chart. |
| One of 2–5 closely related views | A segmented control, text only | Mixing icons and words; a segmented control for whole sections | HIG Segmented controls. Share's Card · This week · This year. |
| Filter a list | Horizontally scrolling pills, "All" first | A dropdown | Day One, Flighty, Bevel; History. |
| One of a few named options in a form | Chips with symbol + word, selected state not colour alone | A picker wheel | Log's category and due-date chips. |
| A number on a long scale | Slider + ±5 stepper, the value large | A slider alone; buttons for 21 values | HIG Sliders: "supplement… with a stepper". §7.3. |
| A number on a short scale (≤ 6) | One-tap buttons | A slider | Daylio and stoic.'s five faces; Hedge's 50 · 60 · 70 · 80 · 90 · 99. |
| An on/off setting with immediate effect | A switch on a list row | A capsule button | §7.21. |
| Go deeper from a row | The whole row, with a chevron and the current value | A button inside the row | HIG Lists: "use a disclosure indicator". §7.21. |
| Close a sheet or modal | The round × (`CloseButton`) at the top | The word "Close"; a grabber alone | HIG Toolbars; NN/g bottom sheets. §7.7. |
| The one thing to do on a screen | One filled capsule | Two filled capsules | HIG Buttons: "one or two prominent buttons per view". |
| A minor alternative to the main action (Change answer, Can't tell, Restore purchases) | A text button, `actionText` subhead, 44pt target | An outlined capsule beside the primary | Step 78. |
| Confirm something irreversible | A screen that says what goes, an outlined capsule with a `destructive` label, Cancel beneath | A filled red primary | HIG Buttons: never give a destructive action the primary role. Step 81. |
| Explain a number | A text link beside it ("What does this mean?", D76) opening a reading sheet | A tooltip, a long-press | WHOOP, Oura and Bevel put an ⓘ in the header of each score's screen; Fairly Sure's link does the same job with a word. |
| Ask for a rating | The system prompt after a finished run, never in the Warmup | A custom "Enjoying Fairly Sure?" pre-prompt; a button | HIG Ratings and reviews. D15, built: `src/review/ratingPrompt.ts`. |

### 7.21 You: settings as a grouped list (built as roadmap step 80)

The You tab is a grouped inset list, as iOS Settings, Streaks and Todoist are: one
`surface` card per group on the canvas, `radius.md`, rows divided by hairlines.

**Since 1.2.0 (the owner's notes #8–#34, `docs/design/YOU_REDESIGN.md`; built 2026-12-05,
step 216) You is a profile and a page map, and where the groups below differ, this
paragraph and that file win.** Top to bottom (`YouView`): the profile summary card (the
rating in large type or "Calibrating" with the bar and the count; one line of streak and
badges by D27 and D54; "Guest on this phone" or who is signed in, said once; the page's
one filled button, **Share**) · *Fairly Sure Plus ›* (no value for a free user, opening
the paywall; "Active" for any source, opening the Plus page; gone under the under-13
rule) · six rows, each an icon, a name, its current value and a chevron: *Categories*,
*Notifications* ("On", "Off", "Not allowed yet", "Off in iOS Settings"), *Appearance*
("System", "Light", "Dark"), *Privacy* ("Lock off", "Face ID on"; hidden where the phone
can't lock), *Help*, *Advanced* · the Account groups (Sign in with "Back up and use on
another phone.", or Sign out with its footer; then Erase or Delete account, alone and in
`destructive`) · "Fairly Sure 1.2.0". Each row pushes a page inside the You tab (a stack
under `app/(tabs)/you/`), under the app's own header (`YouHeader`, the same bar as the
other tabs with a back control; never iOS 26's glass header), the tab bar staying, and a
tap on the You tab returning to the top. One line per row at most. **Notifications** holds
the main switch, the permission line, due-day reminders, the weekly digest and, in its own
group at the foot, **Streak and daily goal**. **One switch** (#54): the main switch shows
on only when the app's setting is on and iOS allows; turned on after iOS has said no, it
opens iOS Settings at once, and it turns on by itself once iOS allows. **Appearance** holds
the three choices and "Share cards keep their own colours." (§2.4). **Privacy** holds the
lock and Lock after. **Help** holds How scoring works, Help and support, Privacy policy and
Terms of use. **Advanced** holds Usage stats (its line by sign-in state) and Export.
**Plus** (subscribers) holds the top line by source, Coach (AI) with its disclosure in
full, a guest's Sign in, Manage subscription (Apple's sheet; not for Lifetime) and Restore
purchases; a free user sees no Coach switch. **Categories** is an iOS list: a row per
category opening its own page (name, "Show when you log", icon), Edit in the bar, a Hidden
section, swipe left for Hide or Show, a New category row; no reorder. **"Nothing is deleted
here" no longer holds for one case:** a category the person added with nothing filed under
it can be deleted, after an alert ("Delete “Grad school”?" / "Nothing is filed under it.
This can’t be undone."); one with predictions is hidden, never deleted. Strings elsewhere
name the page ("in You, under Privacy").

- **Groups, top to bottom** (`SettingsView`): *Account*, on a build with accounts ("Sign
  in ›" with "Not signed in. Your predictions live only on this phone." as the footer;
  signed in, an `actionText` "Sign out" row over "Signed in as … Your predictions are
  backed up. Signing out removes them from this phone, and signing back in brings them
  back. Categories you added or changed live only on this phone, so signing out removes
  them."; D69 (a)) · *Your card ›* and *Fairly Sure Plus ›* (`PLUS_NAME`; "Active" as its
  value when it is), with Plus's one line as the footer · *Categories ›* (below) ·
  two switches: **Streak and daily goal** (D59, on by default) and the app lock, "Lock
  with Face ID" or as the phone has it (D64, §7.25; **Hide the words**, D61, sat between
  them until the owner removed it, 2026-11-25)
  · *Notifications* (the main switch; under it, while it's on, **Due-day reminders**
  and **Weekly digest** switches, D31, each with its time under it while on (D38, step
  143: "Reminder time" beside the native compact time picker; the digest's seven day
  chips, Sun to Sat, and "Digest time"), and each switch's line says when ("On the day
  each prediction comes due, at 7:00 PM. Each shows your number and the day you made it,
  never its words.", "How many are open, never their words, Sunday at 6:00 PM."). **The
  main switch asks iOS** (1.1.3, the owner, 2026-11-28, his note #54: he expected it to):
  turned on while iOS hasn't been asked, it shows iOS's alert at once, through the same
  ask as **Allow reminders**; turned off it never asks, and after a refusal nothing more
  happens on the flip (iOS won't show the alert twice). **The permission line** sits
  directly under the main switch, above Due-day reminders, and only while the switch is
  on (at the foot of the group it read as a second setting): "Reminders can’t reach you
  until you allow them." with **Allow reminders** while iOS hasn't been asked, "Notifications
  are off for Fairly Sure in iOS Settings." with **Open Settings** after a refusal,
  nothing once allowed or on the web build. It reads the permission settingsStore holds
  (read at launch, on every return to the app and after every ask), the copy the
  details' reminder clause (§7.23) and the paywall's trial line read, so once iOS answers
  all of them agree at once. **Show the words in
  reminders** (D60) and the practice reminder were removed, 2026-11-25; since 1.2.0, D87, "Show the prediction in reminders" is on the Notifications page, §7.15) · **AI Refine** (hidden while `REFINE_ENABLED` is false), *Coach
  (AI)* and *Usage stats* (switches, the whole group gone under the under-13 rule, below;
  without Plus, Coach's line starts "Plus only.",
  and once it's on, "On for when you have Plus. Nothing is sent before then.", step
  138, since on it did nothing a free user could see) · *Your data* (**Export
  predictions (CSV)**, free since D31, a row that acts in place: no chevron, and the
  export symbol `square.and.arrow.up` at its end, since its ink label alone no longer
  marks it as tappable, step 137) · *About* (How scoring works ›, Privacy policy ›,
  Terms of use ›, Help and support ›, with the app's name and version as the footer) ·
  *Erase your data on this phone* (a guest) or *Delete account* (signed in), alone at
  the bottom in `destructive`, no chevron. Under the under-13 rule the Account group and
  the Plus row change (below); the rest of the list is as usual.
- **Rows:** the whole row is the target; a row that opens something ends in a chevron
  and, where there is one, its current value in `textSecondary`; a row that acts in
  place (Sign out, Erase) has no chevron and says so in its label's colour. An on/off
  row ends in a switch and is one `switch` element for VoiceOver (step 41, unchanged),
  its explanation under the label.
- **No capsule buttons inside rows:** beside a row's label, only the capsule responded
  (step 80).
- HIG: "Minimize the number of settings you offer." Nothing moves to You that
  belongs to a task (the share card's theme stays on Share).
- **Categories** (D39, step 144): its own group under Plus, "Categories ›" with the
  footer "Rename, add, hide or give an icon to the categories you log under." It opens a
  full-height sheet: a short line, then one card of rows, each the category's symbol,
  its name and "Rename" (a tap edits it in place, **Save** and Cancel) and a switch
  that offers it when logging. Under it "Add a category" with a field and a secondary
  **Add**, which waits for a free name ("Another category already has that name.").
  Predictions in an added category sync like any other, with only its id. Nothing is
  deleted here; hiding keeps the predictions and the record. The last category
  offered can't be switched off (logging needs one), and a built-in's own word
  stays free for it while it's renamed.
- **The usage line and its switch** (`UsageStatsSwitch`, shared by the Warm-up's first
  screen, D69 (b), and the sign-in screen, D71 (d), so the two can't drift). On the
  Warm-up, the line on the leading side and the iOS switch at the trailing edge, set on the
  line's first line, not centred on the block. On the sign-in screen (`titled`, 1.1.2, the
  owner: a clear title, small text on what it's for), You's switch row without its card:
  "Usage stats" in the rows' label style with the switch on its line, and the line under
  both. One `switch` element for VoiceOver, "Usage stats", its state and the line shown;
  the inner switch hidden from it. The line is `footnote` in `textSecondary` on both.
  Where the line differs by state (the sign-in screen's on and off lines), the longer one
  holds the height, drawn invisible under the shorter, so flipping the switch moves nothing
  below it; on the sign-in screen only once it has shown there, so arriving with usage
  stats off leaves no gap. The sign-in screen sets it under everything that signs in,
  over the Privacy policy link (1.1.2), so a flip moves no button. It is the same setting
  as You's Usage stats row.
- **Under the under-13 rule** (D70, 2026-11-19): the *Account* group of a guest is one
  static row, "Kept on this phone", in the rows' label style, with no chevron and nothing
  to tap, and a two-paragraph footer: "Because of the age range this iPhone shares with Fairly
  Sure, everything you log stays on this phone. Accounts, backup, usage counts, Coach and
  Plus are off. Your predictions, score, badges and cards work as usual, and Export
  predictions keeps a copy." and "The age range comes from this iPhone's Apple Account. To
  see it, open Settings, tap your name, then Personal Information, then Age Range for
  Apps." (the path in words, as Delete account gives Sign in with Apple's: no arrows in
  app text; the D70/D71 review). An account
  signed in before keeps its Sign out row, its footer "Signed in as …" followed by "Backup
  is off on this phone because of the age range it shares with Fairly Sure, so new changes
  stay here. What was backed up before stays on our server until you delete the account.
  Signing out removes your predictions from this phone, so export them first if you want a
  copy." The *Fairly Sure Plus* row and its footer go (Your card stays, with no footer),
  and so does the whole Coach (AI) and Usage stats group. Never an age in the words: only
  "the age range" (`src/components/age/localOnlyCopy.ts`, held to that by its test).
- **The local-only page** (`LocalOnlyPage`, D70): what the paywall and account routes show
  under the rule instead of their own views, since a deep link reaches both. Laid out as
  the account screen is: the round × at the top right, then on the canvas a `title2`
  title, one `subhead` `textSecondary` paragraph and one filled capsule, **Close**. Nothing
  on it offers a purchase or a sign-in. The paywall's: "Plus isn't offered on this phone" /
  "Because of the age range this iPhone shares with Fairly Sure, purchases are off here.
  Your score, chart, badges and cards are free." The account route's, for a guest: "No
  account on this phone" / "Because of the age range this iPhone shares with Fairly Sure,
  your predictions stay on this phone. To keep a copy, use Export predictions in You." For
  an account signed in before the rule came on, which only a deep link brings there:
  "Backup is off on this phone" with You's frozen footer as the body, word for word (the
  D70/D71 review: "No account on this phone" would be untrue of it).
- **Erase** (D71 (a)): the guest's confirmation screen says what goes, "everything Fairly
  Sure keeps on this phone, including anything left by an account that was signed in here
  before", then names it, and what stays: "Settings, like reminder times, and whether this
  phone has Fairly Sure Plus stay." The alert reads "Erase everything on this phone?" /
  "Nothing here has another copy unless an account backed it up. This can't be undone."
  When accounts signed in here before left changes that never reached the server, the
  alert counts them at the tap, between those two sentences: "3 changes an account made on
  this phone never reached our server and will be lost." ("1 change an account made…" for
  one; the D70/D71 review). While the count is read the **Erase everything** button is
  disabled, keeping its label (not "Erasing…": nothing is erased until the question is
  answered), and the read gives up after 3 seconds. A count that can't be read has its own
  sentence in that place, so the alert has three messages in all (the re-review's round
  two): "Changes an account made on this phone may not have reached our server; if so,
  they will be lost." If Erase can't finish a step, the screen shows "Couldn't finish
  erasing your data. Try again.", as before, and now also when a cleanup write failed
  silently.

### 7.22 Daily practice, called trivia (built as roadmap steps 88–89)

Three two-choice questions a day, the same for everyone on the same day, kept apart
from everything real (`CLAUDE.md`, Daily practice). Every word on screen says
"trivia" since 2026-11-25 (the owner: "keep practice as trivia"); the code, the
`practice_answers` table and the stored keys keep "practice".

- **On Today:** one row under the streak, the streak row's shape: a target symbol,
  "Today’s trivia" over "3 quick questions. About 30 seconds" (D76; "While you wait:
  today’s trivia" before the first answer, D62), and **Start** in `actionText` with
  a chevron; "1 of 3 answered" and **Continue** partway; done, a check, "Trivia
  done" over "2 of 3 right. New ones tomorrow", and the chevron alone. The whole row
  opens the sheet. Not shown before the first prediction: on Day 0 the Warmup has
  just asked ten questions, and the next thing is the first real one.
- **The sheet:** full height like Log, "Today’s trivia" and the round ×. The Warmup's question
  form (segments: answered in `action`, the current one in `controlBorder`, those to
  come in `hairline`, step 137; `title2` prompt, `ChoiceList`, the confidence control, 0–100% since D77
  with "50% means no idea, a coin flip." under it, nothing preset), one question at a time, answers held to the end like the Warmup.
- **The answers:** "2 of 3 right" in `title1`, never display size (a trivia number
  must not look like the rating), "You expected about 2." under it, then the Warmup's
  answer key in a surface card, "Three new questions tomorrow." (the reminder offer
  under it went with the practice reminder, 2026-11-25), and *Your trivia so far*:
  counts and how many more until 20, then which way it leans ("In trivia, you run
  overconfident at 80–100%"), the two percentages and the chart. It ends on "Trivia is
  just for fun. It doesn’t touch your rating, badges or streak." (D76's "Practice is
  just practice.", renamed 2026-11-25)
- **Never:** a trivia streak, a reminder, (one counter is enough, and it stays about real
  predictions), a claim that practice improves the score, red or green for a wrong or
  right answer, or a share card (a scope call, not made).


### 7.23 An open prediction (D25, 2026-10-10)

Tapping a prediction that isn't due yet, on Today or in History, opens a medium-detent
sheet with the round ×:

- **What you said, first:** "On Oct 4 you said **70%**", the category, the title in
  `title2`, then "Due in 3 days, with a reminder at 7:00 PM" (the date in §7.11's
  words, "Due Oct 16 (Friday), …" beyond a week; the reminder clause only once iOS has
  allowed notifications, else the date alone, 1.1.2; or ", reminders off"; on the web
  build, which sends nothing, the date alone).
- **Edit** (secondary capsule): the title, category and due date in place, with the
  Log form's fields and chips; **Save changes** as the one primary while editing,
  waiting for a non-empty title. The confidence is shown, never editable: it is the
  record (changing it is FUTURE_UI A7 and needs a scoring rule). A changed due date
  moves the reminder.
- **Delete** (text button in `destructive`): a confirmation sheet, "Delete this
  prediction? It won't count anywhere, and it can't be undone." with **Delete** as an
  outlined destructive capsule and **Cancel** beneath (§7.20). Synced as a deletion.
  When Insights will count the delete (`deleteIsCounted`; security review round 7), the
  sheet says why instead: "Delete this prediction? You logged it before today, so
  Insights will count it as deleted. This can’t be undone." on any day after the day it
  was logged (new words don't move that day), and "Delete this prediction? It’s due, so
  Insights will count it as deleted. This can’t be undone." on the day it was logged once
  it is already due (`canRenumber` tells the two apart, on one clock).
- **Answer it now** (text button, `actionText`): opens Resolve directly, due or not (1.1.3,
  the owner, 2026-11-28, his note #55: the confirmation in between, with **Answer now**
  and **Not yet**, was a step too many). This sheet already shows the due date, and
  Resolve carries the one line itself, above the question (§7.10): "It's due in 3 days.
  Know already? Go ahead." (D76; the date in §7.11's words, the owner, 2026-11-24).
  Early answers count like any other. **On the day it was logged** Resolve's same-day
  note takes that line's place, never both, and says the rule with what to do (D56, step
  169; D76's words): "Heads up: an answer today won’t be scored, because you logged it
  today. Tomorrow it will. For something you do every day, log the next one the evening
  before." (the last sentence only when the same words were answered before, D62; "…
  because you reworded it today…" after a rewording, without the advice).
- A prediction that's due skips this sheet and opens Resolve, as before: the evening
  run stays two taps.
- **Once it's due anyway** (step 133): an edit can move the date to today, and a link
  can open a due one here. Then the date reads "Due today" (a past day promises no
  reminder) and **Answer it now** opens Resolve without the early line.
- **An answered one** (D34, step 139): a Yes or No in History opens the same sheet with
  what you said, the category, the title, and the outcome as glyph and words ("It
  didn't happen, answered Sun, Nov 1"), with the reflection if there is one. For a day
  after the answer: "Until 6:00 PM tomorrow you can change the answer, move it to
  another category or delete it. After that it's part of your record.", then **Change
  to: it happened** (secondary capsule), the category chips (a tap moves it), and
  **Delete** with the usual confirmation. After the day, one line instead: "This one’s
  locked in. Answers can be changed for a day, then they’re part of your record." (D76)
  At any time, under the outcome, **Log it again, due tomorrow** (secondary capsule,
  12 pt below the outcome; D56, step 169), or "Logged again, due in 3 days." while
  the same words are open (`openRepeatOf`; "Logged again, ready to answer." once its
  day has come), so one source doesn't stack. Resolve does the same after an answer.
  Never "Can't tell" here. A skip still opens Resolve (step 39).

### 7.24 Category icons (D40, 2026-11-03)

On You → Categories, each row starts with its icon in a 44 pt square button
(`hairline` border, `radius.sm`); tapping it opens the icon editor under that row,
for a built-in as much as for an added category. Tapping it again, or Done, closes it.

- **Heading:** the current icon at 28 pt and "Icon for Health" (`headline`).
- **Suggested emoji:** 24 in a wrapping grid of 44 pt cells (`SUGGESTED_CATEGORY_EMOJI`),
  a radio group; the chosen one has a 2 pt `action` border. A tap saves at once.
- **Or any emoji:** a field ("Type or paste one") and a secondary **Use**, enabled
  only for exactly one emoji; otherwise a footnote says why ("Use just one emoji.",
  "Use an emoji, not a letter.").
- **Choose a picture** (secondary; "Choose another picture" once one is set): the
  photo library with the system's square crop, then shrunk to 120 px. The web picker
  has no crop step, so the centre square is taken. A failed pick says "That picture
  couldn't be used. Try another." and keeps the icon. Footnote: "Pictures stay on
  this phone. Share cards keep their own look."
- **Use the default** (text button, only when an icon is set) and **Done**, right-aligned.
- **Rendering** (`CategoryIcon`): an emoji in a box of the icon size, centred, at 80%
  of it (`EMOJI_FONT_SCALE`): emoji fonts draw a glyph about a quarter wider than their
  font size, so the glyph comes out about the box, as large as the symbols beside it.
  Its text frame is twice the box, centred on it, with no fixed line height: on the
  iPhone a text view draws only inside its frame, and at the box's own font size, in a
  frame held to the box, Log's chips cut off about a third of the emoji on the right (the
  owner, TestFlight build 15, 2026-11-24). A picture at the icon size with corners of a
  quarter of it. Both in their own colours and hidden from VoiceOver like every icon
  here (the word beside it says what it is).
- **Not on share cards or Wrapped** (owner's call, 2026-11-03): the exported card
  keeps its fixed design, so a photo never leaves the phone by accident. Neither the
  cards nor Share's own controls draw category icons.

---

### 7.25 The app lock (D64, 2026-11-15; built as roadmap step 180)

- **The switch** is one more row in You's group with "Streak and daily goal" (§7.21),
  named for what the phone has in use: "Lock with Face ID", "Lock with Touch
  ID" or "Lock with iPhone passcode". It never names a method the phone lacks or isn't using,
  and it is hidden on a build that can't lock. Its line ends by saying reminders aren't
  covered, though they never show a prediction's words ("Reminders aren’t covered, but
  they never show a prediction’s words.", 2026-11-25). Since D87 (1.2.0) it ends "while
  the lock is on.": reminders then leave the words out whatever the Notifications switch
  says, and the line is shown in both lock states, so it has to be true in both.
- **The lock screen and the cover** are the launch page (§7.19, D66): the mark and the app's name, and when locked a line and an
  **Unlock** button under them, in the page's fixed colours (the app's own primary is ink in
  the light appearance and would vanish on it). The cover (the app not in front while the
  lock is on) is the mark and the name alone. No Face ID glyph: Apple's symbol isn't drawn by
  the app, and iOS's own prompt carries it.
- **It sits in front of every screen and sheet** on the iPhone (`FullWindowOverlay`: a view in
  the app's window, kept in front of whatever is presented after it), with VoiceOver kept
  inside it. The keyboard and a system alert have windows of their own and can sit above it;
  the keyboard is dismissed while it is up. No motion in or out: a lock that fades shows
  what's behind it.
- **It scrolls**, padded by the safe area, and only the name is capped (`DISPLAY_MAX_SCALE`):
  at the largest text sizes the lines and the button are taller than the screen, and the
  button is the way in.
- **It opens on a tap** (D74, the owner, 2026-11-21): the phone's check starts only when
  Unlock is tapped, at launch and on coming back alike. Until then it started by itself
  the moment the app was in front, which he found too sudden when switching back.
- **"Lock after"** (D75, the owner, 2026-11-23) sits under the switch while the lock is on
  and the phone can lock: a stacked row (label, one line, chips two to a row, a radio
  group; `OptionChip`), "Immediately", "1 minute", "5 minutes" (the
  default), "15 minutes", the number and its unit kept together. Its line: "It locks every
  time you leave it." or "Come back within 5 minutes and it opens without asking." The
  switch's first sentence follows it: "Locks Fairly Sure each time it opens or comes back
  to the front…" at Immediately, else "Locks Fairly Sure once you’ve been away from it for
  more than 5 minutes, and covers it in the app switcher." The cover in the app switcher is
  the same at every choice.
- **Words:** "Locked. Unlock with Face ID or your iPhone passcode to see your predictions."
  A closed prompt says nothing more; a failed check adds "That didn’t unlock it. Try again.",
  spoken as well as shown.

## 8. Accessibility checklist (per change)

- [ ] Both appearances (D7): the web build with dark emulated, at phone width; every
      text style sets a colour token.
- [ ] Contrast: text ≥ 4.5:1, graphics/controls ≥ 3:1 (use the token table; don't
      eyeball new pairs).
- [ ] Nothing distinguished by colour alone (Differentiate Without Color).
- [ ] Dynamic Type: layout survives the largest size; `display` capped at 1.6×.
- [ ] VoiceOver: roles, labels, `adjustable` controls, chart description / table.
      A number and its label are one element ("Calibration rating, 92 out of 100.");
      a row of facts is one sentence; a toggle row is one `switch` with the label as
      its name; decorative pieces carry `aria-hidden` (iOS-only props don't reach
      web); a share card is one `image` whose label says what it shows, tiers in
      words. Steps 41–45, 2026-10-05.
- [ ] Every section title is a heading (`accessibilityRole="header"`), so the
      VoiceOver rotor can jump between them; not inside an element that is already
      one grouped `accessible` view, which would swallow it. A chip row is a named
      `radiogroup`. Step 134.
- [ ] A value says so on web too: `adjustableProps` sets `aria-valuenow/min/max/text`
      beside `accessibilityValue`, which react-native-web drops. Step 134.
- [ ] A chosen chip, option, tab or toggle says so on web as well as iOS: spread
      `chosenProps(kind, chosen)` instead of writing `accessibilityState`, which
      react-native-web drops (radio and checkbox → `aria-checked`, tab →
      `aria-selected`, toggle button → `aria-pressed`). Step 96.
- [ ] Phrases that read as one hold together at 320pt: ranges through `holdRanges`,
      counts and labels with no-break spaces ("Goal: 2 of 3", "30 days"), and
      "Next milestone" on a line of its own. Steps 70, 74, 95 and 138.
- [ ] Reduce Motion: `reduced` variant renders; haptics still fire.
- [ ] Reduce Transparency and both ends of the iOS 27 glass slider (ultraclear ↔
      tinted): anything floating on glass stays legible.
- [ ] Tap targets ≥ 44×44 pt.

---

## 9. Libraries

Pinned for **Expo SDK 55 / RN 0.83.10** (verified in
`node_modules/expo/bundledNativeModules.json`). Always `npx expo install <pkg>`.

| Need | Use | SDK 55 pin | Notes |
|---|---|---|---|
| Styling | `StyleSheet` + `src/constants/theme.ts` | — | Zero deps; migrate file by file. |
| Motion | `react-native-reanimated` + `react-native-worklets` | 4.2.1 / 0.7.4 | Jest: `setupFilesAfterEnv` with `require('react-native-reanimated').setUpTests()` and `jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'))`. |
| Hero moments (optional) | `lottie-react-native` | 7.3.x | 7.4+ needs RN ≥ 0.84. Needs designer JSON. |
| Charts | existing `react-native-svg` | 15.15.3 | Animate via Reanimated. |
| Share export | existing `react-native-view-shot` | 4.0.3 | Stay pinned until the SDK moves. |
| Icons | `expo-symbols` | ~55.0.9 | Ionicons as fallback. |
| Category pictures (D40) | `expo-image-picker` + `expo-image-manipulator` | ~55.0.24 / ~55.0.21 | Library only (camera and microphone permissions off in `app.json`); square crop, 120 px PNG. Both work on web. |
| Haptics | `expo-haptics` | ~55.0.18 | Web: no-op, harmless. |
| Slider | `@react-native-community/slider` | 5.1.2 | Works on web. |
| Date picker | `@react-native-community/datetimepicker` | 8.6.0 | "Pick a date" on Log and Edit (§7.12): `display="inline"` on iOS (14 and later; the library sizes the view from the picker's own size, which no style overrides). Check its web behaviour before relying on it in screenshots. |
| Glass accents | `expo-glass-effect` | 55.0.11 | iOS 26+; check `isLiquidGlassAvailable()`. `opacity: 0` breaks it. |
| Native tabs | `expo-router/unstable-native-tabs` | in expo-router 55 | Unstable until SDK 58. Keep JS `Tabs` in `_layout.web.tsx` (web renders a text-only top pill). |
| Sheets | expo-router `formSheet` | built in | Adopts Liquid Glass on iOS 26+. |

**Avoid:** NativeWind (v4 = full rewrite; v5 = RC "not for production"), Tamagui,
Gluestack, react-native-reusables, HeroUI Native (no web), React Native Paper
(Material idiom), Moti (unmaintained, Reanimated 4 breakage), Victory Native XL (no web;
v42 needs Skia ≥ 2.6), Skia inside share cards (view-shot can't capture GL), Rive,
react-native-ease, expo-mesh-gradient (no web), `@gorhom/bottom-sheet` (formSheet is
native), `@expo/ui` SwiftUI on SDK 55 (beta, no web).

**SDK upgrade note:** the plan is to go from 55 straight to **58** (roadmap D5),
skipping 56 and early 57 (Hermes V1 + worklets memory regression there). SDK 56 breaks
`@react-navigation/*` imports (codemod exists). SDK 58 stabilises NativeTabs.

---

## 10. The web build

The web export is used for automated screenshots and verification, so every screen and
share card must **render** on web. It is not a faithful preview of iOS: SF Symbols fall
back to Ionicons/Material, there is no glass or haptics, and share-card *export* is
native-only. Judge type and materials on the iPhone (there is no simulator).
