# Agent harness: subagents from idea to the App Store

Compacted 2026-12-24; the full text is `docs/archive/full-2026-12-23/agent-harness.full.md`.

How the agents work together. Each agent's method is its file in `.claude/agents/`, each skill's in
`.claude/skills/<name>/SKILL.md`; app facts are in `docs/app-profile.md`, read by section, never copied into a prompt.
`CLAUDE.md` "Agent harness" holds the commands, who does what and the model for each task.

To change how an agent works, edit its file and this spec together, then run `bash scripts/check-harness.sh`. To change
what it knows about the app (rules, bars, budgets, personas), edit the profile only. Agents added or edited mid-session
load in the next Claude Code session.

## Principles

- **One question per agent**, at one stage, from its own evidence. Two never judge the same thing, except the record,
  checked twice on purpose: the `code-reviewer` flags any change that can move a number and rules on obvious breaks; the
  `record-auditor` traces it, tries to pad it and reconciles every surface. A score that can be gamed is the one defect
  both should catch (D35, D41, D45).
- **Two kinds of agent.** The builders write code and tests in their layer when the main session delegates. Every other
  agent reads and reports: it never edits files, builds or submits. The owner makes the calls marked "your call".
- **Run on triggers only:** each runs at its trigger in the map, never once per edit.
- **A fixed verdict.** Each reviewing agent returns an exact format ending in "Needs you" and "Not verified", so the
  skills can merge reports.
- **One browser at a time.** `web-playtester` and `blind-playtester` share one Playwright session, web server and browser
  database, so they run one after the other. Agents that don't touch the browser may run side by side.
- **One simulator session at a time**, billed per minute: one per run, capped, never beside a browser agent or a second
  session, stopped before it reports, failures included. Demo data only: its screenshots stay on expo.dev until the
  session is deleted.
- **The iPhone is the truth.** Web, tests and the simulator are stand-ins. Every report lists what only the owner's iPhone
  can show (profile §18) under "Not verified", and `/device-check` turns it into the owner's checklist; a simulator run
  takes only the layout it saw off that list.
- **Blind playtests stay blind:** browser tools only. The main session writes the brief and checks the findings against
  the code afterwards.
- **Models in the agent files:** `sonnet` for fact-checking, driving the browser or the simulator, and measuring;
  `inherit` for judgment, set at spawn by `CLAUDE.md` "Who does what". Builders have none set: they inherit.
- **Where things are recorded:** decisions in `docs/design/UI_ROADMAP.md` §2 (D numbers), and `CLAUDE.md` where it is the
  spec; what was built in `docs/design/BUILT_LOG.md` (step numbers); what's open in `docs/SHIP_READINESS.md` "Open work";
  playtests in `docs/design/research/playtest-<date>.md`; the owner's checks in `docs/HUMAN_VERIFICATION.md`; the branch's
  state in `HANDOFF.md`.

## The map

Reviews (`code-reviewer`, `record-auditor`, `policy-auditor`) run only when the owner calls one, again after fixes (up to
three rounds), and in release mode at `/release-gate`.

| Stage | Trigger | Agent | Question | Verdict | Run by |
| --- | --- | --- | --- | --- | --- |
| 1 Decide | A feature, a tuning change, a playtest finding that needs the owner, an open D number | `design-analyst` | Is it worth building, and which option? | Options ranked, a draft decision row, "your call" items | `/design` |
| 1 Decide | Before code relies on an Expo, RN, Supabase, RevenueCat or Apple API, config, entitlement or limit the repo doesn't use yet | `platform-api-checker` | What do the version-matched docs say, and does it need a new build? | Verified / partly verified / not documented | `/design`, `/step` |
| 2 Build | Any code or tests in one layer, however small | `core-domain`, `services`, `mobile-ui` | (They build, then hand back anything outside their layer) | Code and tests | `/step` |
| 2 Build | A review of `app/`, `src/`, `supabase/` or config | `code-reviewer` | What breaks on a real iPhone? | BLOCKER / should-fix / nit | The owner, `/release-gate` |
| 2 Build | In a review, a change that computes, shows or explains a score, badge, lean or count, a card or recap, or the Coach context | `record-auditor` | Is the record still honest? | HOLDS / BROKEN / NEEDS HUMAN | The owner, `/design`, `/release-gate` |
| 2 Build | In a review, a change to sign-in, notifications, data leaving the phone, analytics, the Coach, permissions, the paywall, age assurance or store copy | `policy-auditor` | Does it break an Apple or project rule? | PASS / FAIL / NEEDS HUMAN | The owner, `/design`, `/release-gate` |
| 3 Play | After a flow or UI change; before a release | `web-playtester` | Does it work in the web build? | WORKS / BROKEN / BLOCKED | `/playtest` |
| 3 Play | After a flow, copy, onboarding or share change; whenever a round of judgement is wanted | `blind-playtester` | Would this person keep it? | Verdict, score, ranked complaints | `/playtest` |
| 3 Play | After a native or layout change, once a preview build of the commit exists; recommended before a production build and at the gate | `sim-playtester` | Does it hold up on an iOS Simulator? | WORKS / BROKEN / BLOCKED, minutes used | `/playtest`, `/release-gate` |
| 3 Play | After a native or layout change; when the owner sends device results | (the owner, on the iPhone) | Does it work on the phone? | Confirmed / failed, recorded | `/device-check` |
| 4 Ship | Before every production build and at every release gate | `release-auditor` | Is it ready to submit? | READY / FLAGS / BLOCKED | `/release-gate`, `/build` |
| 4 Ship | Weekly after launch, on data the owner pastes in | `live-ops-analyst` | What hurts the funnel now? | Issues ranked by the §14 signals | `/live-review` |

## What each agent reads from the profile

| Agent | Profile sections |
| --- | --- |
| `design-analyst` | §2, §5, §6, §7, §10, §12, §18 |
| `platform-api-checker` | §1 (versions); otherwise the code and the docs |
| `code-reviewer` | §3, §4, §5, §8, §13, §18 |
| `record-auditor` | §5, §8 |
| `policy-auditor` | §1, §3, §6, §7, §8, §14, §17 |
| `web-playtester` | §2, §9, §18 |
| `sim-playtester` | §1, §2, §9, §13, §16, §18 |
| `blind-playtester` | none (blind: the brief carries everything) |
| `release-auditor` | §1, §8, §13, §16, §17, §18 |
| `live-ops-analyst` | §1, §5, §12, §14 |
| `core-domain`, `services`, `mobile-ui` | §4, plus §5 (core-domain) and §18 (mobile-ui) |
| `/playtest` | §9, §10, §18 |
| `/device-check` | §18 |
| `/build` | §1, §8, §16, §18 |
| `/release-gate` | §8, §16, §17, §18 |
| `/new-content` | §5, §8, §15 |

## Shared formats

Every reviewing agent ends its report with this block, which the skills merge into one list:

```
Needs you
- [ ] <what to do> — <why> — <where: file, dashboard, App Store Connect, the iPhone> — <by: date or "before submission">
Not verified
- <what this report couldn't check, and why>
```

Severity words:
- **BLOCKER:** breaks the app, loses data, breaks a §5 record rule or an Apple rule. Fix before merge or release.
- **should-fix:** a real defect with a workaround. Fix it this step, or say in the step's notes why not.
- **nit:** optional.
- **your call:** a design or product decision. It goes to the owner, never fixed silently.

Evidence labels: every claim says where it came from.
- **measured:** a browser run, a test, a number from `check.sh --release`.
- **simulator:** an Expo Simulators run on a preview build of the named commit (layout and presentation; never a device
  pass).
- **device:** the owner's report from the iPhone.
- **docs:** a source URL.
- **estimate:** the agent's judgment, said as such.

## Skills

`/check`, `/device-check` and `/new-content` can be invoked by the model; the other slash commands have
`disable-model-invocation: true` (the user starts them).

- **`/design <D number | finding | idea>`:** analyst, checker, auditors; the owner picks (AskUserQuestion); the pick
  becomes a D row and, if it's to be built, an item in "Open work".
- **`/step <n | topic>`:** a `builder/<topic>` branch; verify APIs, build, check, look, record (listed as unreviewed),
  commit once the check exits 0; then the owner's iPhone checks.
- **`/playtest`:** `web-playtester`, an optional `sim-playtester` pass, one `blind-playtester` run per persona, synthesised
  and ranked.
- **`/device-check`:** the owner's iPhone checklist for what changed, then records what they report.
- **`/build <development | production | preview>`:** pre-flight, then the exact `npx eas build` command, run only after the
  owner confirms; never `eas submit`. `preview` is the unsigned simulator build for `sim-playtester`.
- **`/release-gate`:** release-mode check, the §8 NO-GO checks, the reviewing agents in release mode, `web-playtester`,
  `sim-playtester` (recommended), `release-auditor`, the iPhone record, the owner's steps; GO or NO-GO.
- **`/live-review`:** `live-ops-analyst` on pasted data, routed into decisions and steps.
- **`/check`:** `bash scripts/check.sh` and its result.
- **`/new-content <type> <idea>`:** a §15 content type's design checks, data and tests.
- **`frontend-design`** (vendored from anthropics/skills): limits in `CLAUDE.md` "Visual design". **`stageshow`** is parked
  until App Store marketing frames.

## Hook and settings

- `.claude/hooks/check-ts-edit.sh` runs `bash scripts/check.sh --quick` (incremental `tsc`, about 5–10 s) after every Edit
  or Write of a `.ts`/`.tsx` file under `app/`, `src/` or `supabase/`; a type error comes back as the hook's error. Tests
  run only in the full check.
- `.claude/settings.json` (shared) allows the read-only commands, the check scripts, the docs domains, the Playwright tools
  and the Expo Simulators tools; asks before `eas build`, `eas credentials`, `eas env:create`, `eas update`, `git push`,
  `npm install` and Supabase deploys; denies `eas submit`, force pushes, `supabase db reset`, `npm publish`, the Expo
  server's submit, review-reply and budget tools, and the simulator's public-link flags.
  `.claude/settings.local.json` (git-ignored) is the owner's own and adds to it; an "ask" or "deny" here still applies over
  a local "allow".
- The Playwright MCP server (`playwright`, `--isolated`) is configured in the owner's Claude Code settings, not the repo.
- The Expo plugin (`expo@claude-plugins-official`, enabled at project scope in `.claude/settings.json`) registers the MCP
  server `plugin:expo:expo` (OAuth, signed in by the owner through `/mcp`) and the skills `expo:eas-simulator` and
  `expo:expo-upgrade`. Notes: `docs/tooling-notes.md` ("Expo Simulators").

## Not covered

- **Teams:** CI on push, file ownership, several people's sessions. Pushing and merging are the owner's.
- **Native test automation:** no Mac, no local simulator, no scripted suite (Maestro, Appium); `sim-playtester` drives a
  session step by step from its brief, a release-style build has no demo data, and what only the phone shows stays the
  owner's (profile §18). Every report says so.
- **Android:** not planned.
