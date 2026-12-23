# UI library research (2026-09-25)

Compacted 2026-12-23; the full text (candidates, download counts, sources) is in git at 7bb80c9. Its picks are built and
live in [`../DESIGN_SYSTEM.md`](../DESIGN_SYSTEM.md), which wins. Researched for Expo SDK 55, RN 0.83; re-check versions
before relying on any of it.

| Area | Picked | Runner-up | Why the others lost |
|---|---|---|---|
| Styling | Plain `StyleSheet` + `src/constants/theme.ts` tokens | Unistyles 3 (same API shape; native nitro module); Uniwind if Tailwind is ever wanted | NativeWind v4, Tamagui, Gluestack, reusables: a full rewrite and babel/metro changes for no visual gain. NativeWind v5: a release candidate. HeroUI Native: web unsupported. Paper: Material Design. Restyle: slow maintenance |
| Motion | Reanimated 4 (CSS transitions, layout animations) | Lottie 7.3.x for one or two hero moments | Moti: unmaintained since 2025-01. Rive, react-native-ease: no web. `Link.AppleZoom`: alpha |
| Charts | Hand-drawn react-native-svg | Skia with its own snapshot API | Skia: 2.9 MB of WASM on web, and view-shot can't reliably capture GL surfaces. Victory Native XL: no web, needs a newer Skia. gifted-charts: no gain |
| Native feel | NativeTabs (JS tabs on web), expo-symbols, expo-haptics, the community slider with ±5 kept, `formSheet` | expo-glass-effect accents; `@expo/ui` after an SDK upgrade | `@gorhom/bottom-sheet`: formSheet does it natively. expo-mesh-gradient: no web. `@expo/ui` on SDK 55: beta, no web |
| Type | A static-weight Google font with `tabular-nums` (Inter then; Instrument Sans since D33) | Geist | Variable fonts need SDK 58; `ui-rounded` doesn't show on web |

## Compatibility points still worth knowing

- npm `latest` no longer targets RN 0.83: Reanimated 4.7+ needs RN 0.86, Lottie 7.4+ needs RN 0.84. Always `npx expo install`.
- NativeTabs is `expo-router/unstable-native-tabs` until SDK 58; on iOS 26 it ignores background props, so design what
  scrolls behind it. On web it falls back to a text pill, hence the separate web layout.
- `formSheet` with `fitToContents` has sizing bugs ([expo#42066](https://github.com/expo/expo/issues/42066)); prefer fixed detents.
- Upgrading past 55: SDK 56 and early 57 have a Hermes memory regression with worklets, fixed in expo 57.0.9; SDK 56 breaks
  `@react-navigation/*` imports and deprecates `@expo/vector-icons`.
- view-shot stays on the SDK's pin (4.0.3); v6 makes web capture possible.
- **Still open, after the SDK upgrade (D5):** stable NativeTabs, `@expo/ui` SwiftUI controls, variable fonts, view-shot 6.
