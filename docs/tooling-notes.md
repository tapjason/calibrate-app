# Tooling notes: what every agent must know on this machine

Read before driving the web build, an Expo Simulators session or any build step. Each line: symptom, cause,
fix. Add one when a quirk costs time; the stories are in git.

## The machine

- Windows 11; Git Bash for scripts (the Bash tool; ~8 KB command line, so big files go through Write), PowerShell
  5.1; Node 24, Python 3.12. No Mac, Xcode, local simulator or Android: a cloud iOS Simulator (below) and the
  owner's iPhone 17 on iOS 26 (`docs/app-profile.md` §18).
- **Git Bash paths:** `/c/...` and `/tmp/...` convert for Windows programs only in arguments, not inside a
  script, heredoc or inline code: use `C:/...` or a relative path there. Windows flags take `//` (`taskkill //PID`).
- **Line endings:** `core.autocrlf` is true; `.gitattributes` keeps `*.sh` LF (bash fails on CRLF). Keep a
  file's own endings when editing (`grep -c $'\r' <file>`).
- Several exact edits to one file: a UTF-8 Python script asserting each old string occurs once beats `sed`;
  never a backtick in a `sed` pattern (`` \` `` anchors the buffer start).
- **Escapes become characters:** Write, Edit and heredocs turn `\u` plus four hex digits into the character.
  Where an escape must stay text (a regex, the `'\u00A0'` in `expectedPhrase` and `dueWords`), build it from
  `chr(92)` or from code points, then scan the changed files for the literal (U+00A0 passes tests invisibly).
- **Builders never `git stash`** (the main session's edits share the tree): test an older state in a
  `git worktree add` of `HEAD`.
- No Prettier or ESLint config: run neither, reformat nothing.
- **Low memory:** with the web server, Jest and Chrome, Windows has ended the web server and a background
  `check.sh`. Run `check.sh` in the foreground; don't restart the web server mid-run unasked.

## Expo, EAS and the phone

- SDK 55, RN 0.83.10. Expo Go can't open it (stops at SDK 54). Profiles: `development` (the phone),
  `production` (TestFlight), `preview` (the simulator only).
- **Ports:** the phone's JS is `npx expo start --dev-client --tunnel` on **8081**: never use or kill 8081, or the
  phone is cut off. The web build is **8097**.
- **The tunnel needs the `@expo/ngrok` devDependency** (Expo's CLI can't find a global copy here; no code
  imports it, don't remove it). Fallback: `$env:NODE_PATH = "$env:APPDATA\npm\node_modules"`. Without the
  tunnel the phone can't reach this PC (firewall and VPN, the owner's settings).
- Old behaviour after a JS fix is a stale bundle: reload (shake → Reload) or `--clear`.
- `npx expo install <pkg>`, never `npm i`, after the owner's yes; check the version it picked. `--check` lists
  drift: fix it on its own commit.
- Skills call `npx eas` with non-interactive flags; Apple sign-in or device registration is the owner's
  (`! <command>`).
- **`eas submit` from a non-interactive shell** (the `!` shell too) can't answer its prompt: add
  `--id <build id> --non-interactive`. Submitting is the owner's.
- EAS never sees `.env.local`; the public values are EAS environment variables per profile
  (`docs/HUMAN_VERIFICATION.md` "Build day runbook"). Never read or print `.env.local` or the values.
- `npx expo ...` prints `.env.local`'s variable names on stdout, breaking JSON output: set `EXPO_NO_DOTENV=1`
  when output is saved (`check.sh --release` does).
- The Supabase free tier pauses after a week idle (live tests fail silently); only the owner can restore it.

## Expo Simulators (cloud iOS Simulator)

- Driven by `sim-playtester` through the Expo MCP server `plugin:expo:expo` (the owner signs in from `/mcp`).
  iPhone 17, 402 × 874 pt, US zone, 12-hour clock; "9:41" is its default. $0.10 a minute past the plan's
  included minutes, 115-minute cap; a full light, dark and large-text walk: ~7 min.
- CLI: global `eas simulator:<cmd>` (eas-cli 27.11+; syntax: `--help`, the skill `expo:eas-simulator`). No
  delete: the owner deletes a session on expo.dev.
- **The build:** `npx eas build --profile preview --platform ios` (owner-confirmed): release-style, its commit's
  JS, no `/dev/seed`; a new commit needs a new build. The EAS `preview` environment had no Supabase or
  RevenueCat values (11-22): no sign-in or plans. Turn the Warm-up's usage switch off first.
- **One driver per session.** MCP: `simulator_start` with `buildId`, `simulator_get` until `IN_PROGRESS`, then
  `automation_*` by testID or label (a card's long label doesn't match: tap by coordinates in points);
  `automation_scroll` returns a tree diff. CLI: `eas simulator:start --type agent-device` writes
  `.env.eas-simulator`, then `eas simulator:exec npx agent-device@latest snapshot -i` gives the full tree; always
  pass `--max-duration-minutes` and `--max-idle-time-minutes`. agent-device can't drive an MCP-started session
  and downloads a package per call: only when the owner allows it.
- **Direct controls** (any session): `eas simulator:control --json --id <id>` lists them (`appearance.set`,
  `screenshot.capture --output`, `textSize.set`, `app.stop`/`app.launch app.fairlysure`, `button home`);
  `simulator:logs`. After `textSize.set`, `app.stop` then `app.launch` before judging.
- The lock's switch opens "Enter iPhone Passcode" with no cancel (`button home` and a relaunch leave it off). An
  ngrok 503 on a screenshot works on retry.
- **Secrets:** `.env.eas-simulator` holds controller tokens (git-ignored, `check-harness.sh` checks): never print
  or commit it or `remoteConfig` (read single fields with `node -e`). Screenshots are visible to project viewers
  until deleted. Never `--public-link`, `--frame-ancestor`, `--cors-origin`, `--egress local`. Demo data only.
- **Demo data in a release-style build: no way in yet** (the owner's call): (a) a dev-client simulator profile
  from Metro (public URL while it runs); (b) `app.file.upload` of a prepared `Documents/SQLite/calibrate.db`
  (untried, no settings); (c) a seed behind a launch argument (a design decision first).
- **Live JS** (not the default): a dev-client simulator build from
  `EXPO_UNSTABLE_TUNNEL_V2=1 npx expo start --dev-client --tunnel --port 8098` (never 8081 or 8097), opened via
  `openUrl` `exp+calibrate://expo-development-client/?url=<tunnel URL, encoded>`; stop Metro afterwards.
- **Permissions:** `.claude/settings.json` (the owner's, 2026-11-21); `build_submit` and the public-link flags
  are denied, `build_run` and file-sending controls ask.

## Recording the app on the cloud simulator (app preview)

- **Method (2026-12-09):** EAS build `1eed9b2f` (profile `dev-simulator`: development client, internal, simulator)
  installed on an Expo cloud simulator session; Metro through `EXPO_UNSTABLE_TUNNEL_V2=1 npx expo start
  --dev-client --tunnel --port 8082` (never 8081); demo data from `/dev/seed`, which exists only in development
  builds; recorded with `npx agent-device@latest record start <path> --hide-touches` and `record stop`, run through
  `npx --yes eas-cli@latest simulator:exec`. 16.5 of the 35 minutes he allowed were used (his limit: $3.50).
- **Decoding:** recordings are variable-frame-rate HEVC, 1206 × 2622, and need `-fflags +igndts` to decode; tagged
  Display P3 but the values are sRGB.
- **Quirks:** the Dynamic Island blinks at each screenshot, so no cut may include those instants; typing through
  the controller hides the software keyboard, so the Log beat is cut without it; the simulator leaves a 1-pixel
  line at the bottom edge after the keyboard, so the bottom 2 source rows are cropped; the status bar shows the
  real time.
- **Editing:** ffmpeg is the Gyan full build 9.1 (winget; not on PATH) under
  `%LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg_...\ffmpeg-9.1-full_build\bin`; Playwright's bundled ffmpeg
  is VP8 only. Rebuild: `bash screenshots/store/preview/v2/tools/make.sh` (`PREVIEW_VERSION=v2|v3|v4`); edit list
  in `v2/tools/edl.py`; source takes in `screenshots/store/preview/sim/`. The files are git-ignored.
- **The 1.3.0 App Review take (2026-12-12):** the same build `1eed9b2f` runs later JS while no native package,
  plugin or entitlement has changed. `record start <path> --scope device` records system UI too, but the file
  lands in the repo root as `recording-<id>` with no extension (move it); the touch overlay timed out at
  export on a 166 s take (`--hide-touches` skips it). Notification Center opens with `swipe 201 3 201 650`;
  `gesture pan` refuses a start on the edge; a `press` on a notification there only slides it to show "Open",
  and nothing opened it. A passive notification gives no banner but is in Notification Center at its minute.
  The iOS time picker takes typed digits after a tap on its selected row. A `scroll up` at the top of a form
  sheet drags it closed. Takes and tools: `screenshots/store/preview/review130/`.
- **The 12-13 check session:** `simulator:control textSize.set accessibility-extra-large` works as a positional
  value; changed while the app runs, rows that do not re-render are clipped to slivers (not a bug: stop and
  reopen). `app.stop` then `open app.fairlysure "fairlysure://expo-development-client/?url=…"` brings the
  developer menu up (the launch arguments apply to the first launch only): close it at (357, 461). `snapshot
  --json` gives each text's frame, which is how a dropped last line was traced to a frame a hair short.
  `wait text` printed nothing and did not hold the script up; a fixed pause was enough. The header shows a
  back arrow "warmup/index" on a tab reached from `/dev/seed`: the dev route's history, not the app's.
- **Apple's rules** (read 2026-12-09): previews use only screen captures of the app (Guideline 2.3.4); an app with
  a subscription or a login must disclose it, in the footage or the end frame; no prices or terms (2.3.7); 15 to 30
  s; the default poster frame is 5 s; a live version's previews change only with a new version.

## The web build

- `bash scripts/web-serve.sh start|status|stop` serves `CI=1 npx expo start --web --port 8097` (waits up to 3
  min for the title; log `.tooling/expo-web.log`). No file watching: **after an edit, `stop` then
  `start`**.
- **`stop` can miss the server** (the pid Git Bash records isn't the node process): it says "nothing of ours" and
  the old bundle keeps serving. Check `Get-CimInstance Win32_Process -Filter "Name='node.exe'"`; ending it needs
  the owner. Meanwhile `PORT=<free port> bash scripts/web-serve.sh start`.
- **In a Linux cloud session `stop` ends only the parent process:** `start` then says "already running" and serves
  the old bundle. End the `expo start --web --port 8097` process by its pid before restarting (the script wants a fix).
- **Typed routes stub:** an edit under `app/` while the server runs rewrites `.expo/types/router.d.ts` as an
  816-byte stub and `tsc` fails on typed routes. Finish the `app/` edits, restart, load http://localhost:8097/
  once, wait for the file to be about 6 KB, check again.
- **The version on You can be stale on web:** `APP_VERSION` is `Constants.expoConfig.version`, which Metro
  caches with the bundle, so after a version bump the web build can still say the old one (seen 2026-12-12:
  "1.2.1" on web while the same commit's development build reported 1.3.0). Not an app bug.
- Data is SQLite in OPFS, kept across reloads. **Fresh install:** go to `/favicon.ico` on the origin, remove the
  OPFS entry `expo-sqlite`, clear localStorage (`docs/app-profile.md` §9). A restart has left it empty: when `/`
  lands on `/warmup`, finish or skip it and reseed. **One tab at a time** (the database goes to one tab).
- Demo data: `/dev/seed`, testID `dev-seed-load` (status `dev-seed-status`). A fresh install redirects every
  route to `/warmup` until it's done; finish it through `useWarmupStore` (`.playwright-mcp/warmup-done.js`).
- **Bring the browser to the front before a capture:** hidden, it shows the launch spinner.
- **Playwright:** a click scrolls the target into view, so a button near the fold "jumps": repeat with
  `el.click()` in `browser_evaluate` before ranking it. It dismisses dialogs: Delete account and Erase use
  `confirm` on web, so accept with `browser_handle_dialog`. Output goes under `.playwright-mcp/` (git-ignored),
  resolved against the repo root: brief agents with the full `.playwright-mcp/playtest-<date>/` path.
- Dark: `browser_emulate_media` `colorScheme: 'dark'`; Reduce Motion `reducedMotion: 'reduce'`; large text: CSS
  zoom 2 or 1.5 (harsher than Dynamic Type). The Appearance override doesn't show on web.
- **Web-only, not iPhone bugs:** Log's × drops a draft unasked (`useLogDraftGuard` asks on iOS); the "+" is
  32 px (`hitSlop` on iOS); the slider takes no keyboard focus (a VoiceOver adjustable on iOS); switch
  descriptions unread and the switch 40 × 20; tab order, focus to `body`, no Escape, one page title, every
  heading `h1`; the lightning bolt is Expo's dev overlay; "07:00 PM" where the phone uses its locale.
  Device-only traps: `docs/app-profile.md` §18.
- **Known console noise:** three require cycles, `authStore` → `notifications/scheduler` → `predictionStore`
  (→ `analytics/track`) → `authStore` and `categoryStore` ↔ `authStore`, all used inside functions (a new cycle
  is worth a look); "props.pointerEvents is deprecated" is react-native-web's.

## Jest and TypeScript

- `bash scripts/check.sh`: a few minutes (Jest about one, 275 suites). Foreground, and test its own exit code,
  not a pipe's. The edit hook runs `--quick` (incremental `tsc`; delete `.tooling/tsbuildinfo` if types look stale).
- Jest: `jest-expo`; UTC pinned (`jest.globalSetup.js`), `__setTimeZoneForTests` in `src/engine/localTime.ts`;
  SQLite is sql.js (`src/db/testing.ts`); `jest/setupReanimated.js`; `@expo/vector-icons` mocked.
- A `jest.spyOn` of RN's mocked `View.measureInWindow` survives `restoreAllMocks`: reset it by hand.
