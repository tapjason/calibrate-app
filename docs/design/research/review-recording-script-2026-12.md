# The App Review recording for 1.3.0: script and evidence (2026-12-12)

The owner, 2026-12-12: "you should design a script with seamless animations and transitions for demonstrating
for the app review. This should take a lot more research and analysis for common trends for apps that perform
well on the market." OWNER_NOTES #68. Nothing here has been recorded yet.

## 1. What it is for

A reviewer on a fresh install cannot reach four of 1.3.0's features: the So far line needs 5 scored answers and
an answer on the day it is logged is not scored (D41), so it takes days; the digest that announces the week and
the Your week row need a scored week and the digest's moment; the "What changed" sheet shows only on a phone
updated from an older build. Guideline 2.3.1(a) asks that new features be "described with specificity in the
Notes for Review" and "accessible for review"; Apple's App Review page says to "be prepared to provide a demo
video" where an environment is hard to replicate. So: one video, attached to the submission, that shows each of
them plainly. It is evidence first and polish second.

## 2. What the research found

Three passes on 2026-12-12: Apple's pages (platform-api-checker), 99 comparable apps' product pages with every
iPhone preview found downloaded and measured (design-analyst), and this repo's own states and motion (Explore).

**Apple, from its own pages**
- Previews: 15 to 30 s, 30 fps at most, 886 × 1920 portrait, only "video screen captures of the app itself"
  (2.3.4), "straightforward transitions, like dissolves and fades", native UI "rather than zooming", overlay
  text allowed, touch hotspots allowed, no fingers or people, no prices or dates in overlay text, a subscription
  disclosed in the footage or the end frame.
- Review videos: the only stated requirements are for hardware apps (a physical device, not a simulator, the
  whole workflow). For anything else Apple states no length, format or device rule.
- **The Notes field is 4,000 bytes, not characters.** Ours is at 3,988.
- Not on any Apple page read: what the Attachment field accepts (types, size, video), whether the iPhone's own
  screen recording keeps running over the Home Screen and Notification Center.

**What comparable apps ship (measured, 14 previews; practice, not proof of what converts)**
- 85 of 99 have no preview at all (Duolingo, Finch, Headspace, Daylio, Notion among them).
- All 14 are portrait, 17 to 30 s, median 29 s. None opens on onboarding or sign-in.
- The two closest in temperament, Streaks and Things 3, are one running take: the app's own navigation is the
  transition, with no captions over the body. HabitKit keeps the UI continuous and swaps a 3-to-5-word caption
  above it. The loud ones (Structured, Fantastical, Sleeper) use zooms, kinetic type and 2-second cuts.
- Captions, where used, are 2 to 5 words. Ten of 14 end on a logo or tagline card.
- Three show notifications or widgets, all composited rather than captured.

**Measured effect: thin and mixed.** Apple's own product-page test example shows a page without a preview
beating one with; vendor figures run to 20% either way and are old or gated. No source gives how many viewers
watch past 3 or 10 seconds. "Hook in 3 seconds" and "cut every 2 seconds" are blog opinion with no data.

**This app's own motion on these screens is quiet:** the native sheet slide, the recap panel's 400 ms rise, the
press dim, real scrolling, and the Your week row arriving by itself a second after the digest's moment. The
rows and bars do not animate.

## 3. What follows for the design

1. **The app's own motion is the transition.** One continuous take; every join is a real tap and what it does
   (Streaks, Things 3; Apple's "straightforward transitions"). Nothing is added that the app does not do.
2. **Cuts only where no one can see them:** between identical frames of a still screen, to trim waiting. The
   edit tools already check this frame by frame (`cutcheck.py`). No dissolve is planned; one 10-frame dissolve
   is the fallback if two frames cannot be matched.
3. **Captions name the feature, plainly,** in a band above the footage (HabitKit's form). For a reviewer they
   may run longer than a store caption: up to 9 words, one per beat, on screen at least 2.5 s. A caption
   changes by a 200 ms cross-fade (the app's own reduced-motion value) that starts 4 frames before the tap it
   names, so the eye is already on the words.
4. **One annotation, used twice:** a 2 px ink outline that fades in around the row being named (So far,
   Your week), holds 1.2 s and fades out. No zoom, no pan, no dimming, no device frame.
5. **Taps are shown** (the recorder's touch dots), so a reviewer can follow the route.
6. **Said on the first frame:** the build, the simulator, and that the record is test data. Nothing is passed
   off as a real person's phone.
7. **Silent.** Ink on the pale canvas the preview already uses; colour only where the app has it.
8. No rating, lean or badge appears below its gate, because the profile has seven scored answers and the app
   shows none there.

## 4. The cut (about 40 s, 886 × 1920, 30 fps, H.264, silent)

Cut from 62 s on the owner’s question (2026-12-12, "what is the reason for needing a 60+ second screen
recording?"): only the four features a reviewer cannot reach stay. What leaves this phone and Rate Fairly Sure
are one and two taps from You on a fresh install, and the notes say where; the row’s own tap repeated the card.

State: the `so-far` playtest profile (seven scored answers, three of them in the last week), loaded the same day.
T is the digest's minute, set to a few minutes ahead before the take.

| # | Seconds | On screen | Joined by | Caption |
|---|---|---|---|---|
| 0 | 0–3 | Today, held | fade up from the canvas, 8 frames | Fairly Sure 1.3.0, on a test record. Small line: "Development build on the iOS Simulator. Seven scored answers from the app’s test data." |
| 1 | 3–10 | The "What changed" sheet rises by itself over Today, is held 4 s, its button is tapped, it slides away | the sheet’s own slide | After an update: what changed, said once |
| 2 | 10–15 | Today: "So far: 7 scored, 4 happened. You expected 4 or 5. Early days." and under the bar "A first look comes at 10." Outline on the line | none (same screen) | So far: counts before the rating unlocks |
| 3 | 15–24 | Tap the line. Insights opens with "See what’s here so far" unfolded; hold 2 s, scroll to the chart at real speed, hold 2 s; tap Today | the tab change | A tap shows what’s here so far |
| 4 | 24–29 | Today. At T the Your week row appears by itself above the streak: "3 scored, 1 happened. You expected 1 or 2." Outline on the row | an unseen cut trims the wait | At the digest’s time: Your week, on Today |
| 5 | 29–35 | Notification Center pulled down: "Your week" / "This week: 3 scored, 1 happened. You expected 1 or 2." Held 3 s, then tapped | the system’s own pull-down | The weekly digest says how the week went |
| 6 | 35–44 | Share opens on This week; the card rises (400 ms); hold 2 s; scroll to its foot; hold 1.5 s; × | the notification’s own open, the sheet’s slide | A tap opens the week’s card |
| – | 44 | last frame (the week’s card) held 1.5 s | fade to the canvas, 10 frames | (caption 6 stays) |

Layout as the 1.2.1 preview: footage 740 px wide on the 886 × 1920 canvas, top at y = 271, its radius and
shadow, the caption band above in Instrument Sans 600, ink.

## 5. The take

One recording of about 1 min 50 s; the cut drops the waiting.

Before recording: development client on the cloud simulator, Metro serving this commit; light appearance;
notifications allowed; You → Advanced → Test data → "Seven scored, early days" (two taps); You → Notifications →
today’s day chip, digest time T; dismiss the reminder ask and any LogBox toast; on the test-data page press
`dev-seed-notice` (the notice opens once per run).

| At | Do |
|---|---|
| T − 80 s | record start (touches shown, whole screen, not app scope) |
| T − 75 s | `dev-seed-home` → Today; the notice rises after 1.6 s; hold 4 s; its button |
| T − 62 s | hold 4 s on Today |
| T − 56 s | tap the So far line; hold 2 s; scroll 2.5 s; hold 2 s |
| T − 46 s | Today tab; wait, touching nothing |
| T + 2 s | the row is there; hold 3 s |
| T + 6 s | swipe down from the top edge; hold 3 s; tap the notification |
| T + 12 s | hold 2 s; scroll the card 3 s; hold 1.5 s; × |
| T + 22 s | spare, not in the cut: tap the Your week row; hold 1.5 s; × |
| T + 30 s | record stop |

A second take needs the profile loaded again (the row stays until the end of the next day) and a new T.

**What could stop it, and what then**
- The digest is a passive notification: no banner, and nobody has seen one delivered on a simulator or the
  phone. If Notification Center will not open under the controller, or the recorder captures the app only,
  beat 5 is dropped, the card is reached from the Your week row instead, caption 6 becomes "The row opens the week’s card", and the notes say the notification
  is shown from the owner’s phone or not at all.
- If the digest does not arrive at T, that is a finding about 1.3.0, not about the video: stop and report.
- The reminder for the prediction due today fires at 19:00: record before 18:30 or after 19:05.
- The Dynamic Island blinks at each controller screenshot: no screenshots during the take.
- A cut cannot hide a status-bar minute change; the wait in beat 4 is trimmed inside one minute.

## 5a. What the take gave (2026-12-12, 17 min 9 s of simulator time)

One take of 166 s holds beats 0 to 4 as planned, Notification Center with the digest at its minute, and the
week's card opened from the Your week row. The digest could be shown but not tapped (the controller's taps in
Notification Center slid it aside), so beat 5 ends with Notification Center going away, beat 6 opens the card
from the row, and caption 6 reads "The row opens the week’s card". No touch dots: the overlay timed out at
export. The digest's own tap stays a check for his phone.

**The cut made from it (v1):** `screenshots/store/preview/fairly-sure-review-1.3.0-v1.mp4`, 43.5 s, 13 hard
cuts, each between identical still frames (12 at a difference of 0, one at 9 of 255 at most), no dissolve: every
clock minute changes inside continuous footage. Headline captions are weight 700, as the 1.2.1 preview's are.
The edit list and the checks are in `screenshots/store/preview/review130/` (`v1-edl.md`, `tools/verify.py`).

**v2 (2026-12-12):** the same cut without beat 1, because the sheet's text was reorganised after the take at the
owner's word: `fairly-sure-review-1.3.0-v2.mp4`, 37.8 s, six captions. The title's still frame is the one Today
shows once the sheet has gone, so the join into beat 2 measures 0.

## 6. Making it

The 1.2.1 preview’s pipeline, unchanged in kind (`docs/tooling-notes.md`, "Recording the app on the cloud
simulator"): the `dev-simulator` build `1eed9b2f` (no native package, plugin or entitlement has changed since,
only `app.json`’s version and privacy manifest, so it runs this commit’s JS from Metro and no new build is
needed), `/dev/seed`, `agent-device record`, the edit list and ffmpeg. New for this cut: a second edit list, seven
caption bands, the outline overlay. Checks before anyone is asked to watch it: every cut between identical
frames, no frame with the Dynamic Island blink, each caption on screen 2.5 s or more, contact sheets read by the
main session.

**Costs and approvals (the owner’s):** a simulator session of up to 30 minutes, stopped by minute 25 (the last
one used 16.5 of 35 under his $3.50 limit); the Metro tunnel on port 8082 for the length of the session, which
sends this app’s JS through Expo’s tunnel and no personal data (the simulator holds test data only).

**Then:** he watches it; the review notes gain one sentence saying a recording is attached and how it was made,
with a trim elsewhere to stay under 4,000 bytes; he attaches the file under App Review Information (if the field
refuses a video, a direct link in the notes is the fallback, and where to host it is his call).

**A take on his iPhone instead, or as well:** the same steps on the development build give real-device footage
at the same 1206 × 2622 and drop into the same edit. It costs nothing and is the stronger evidence if a
reviewer asks for a device; it needs him to do the taps and send the file across.

## 7. Not in this cut

- A new store preview. The same take would feed one, but the evidence does not show previews help apps like this
  one, 85 of 99 comparables ship none, and the 1.2.1 preview (v4) is still waiting on his viewing. If he wants
  one for 1.3.0: 24 to 28 s, opening on the week card, captions of 2 to 5 words, the tagline and the
  subscription line on the end frame, no Notification Center shot until the policy auditor rules on 2.3.4.
- Sound, a device frame, zooms.

## 8. Not verified

- Anything in 1.3.0 on a simulator or a phone; this take is the first native look at these features.
- Notification delivery, Notification Center under the controller, the recorder’s scope.
- What the Attachment field accepts.
- The comparables’ motion: read from 16 stills a video and cut detection, not from playback; the web product
  pages may omit previews the iPhone App Store shows.
- Any effect of a preview on installs for this app.
