# The owner's notes: the living list

**One list for every note the owner sends** (UI, wording, bugs, store), kept current with every review
and release now that the app is live. Read it before planning any release. Started 2026-11-25 from his
first list (#1–#34); turned into this living list 2026-11-26 at his request ("document it in a moving,
constantly updated list since we will likely have multiple reviews and changes now that the app is
deployed").

**How it's kept**
- Every note gets the next number and keeps it forever. Rows are never deleted: a note that is
  dropped reads *Won't do* with his reason. When he re-sends a note already here, it gets no new
  number; the change log says it was re-checked.
- **Status:** *Open* (not planned yet) · *Planned x.y.z* · *In x.y.z* (built on the branch, not shipped) ·
  *Shipped x.y.z* (in a version on the App Store) · *Verified* (seen on his iPhone) · *Owner* (his
  action, no code) · *Won't do*.
- **Source:** *Owner* (his words) · *Sim* (a simulator pass) · *Review* (an owner-called review) ·
  *Store* (App Store Connect / RevenueCat).
- The main session updates this file with every release, every review and every new note, and adds a
  line to the change log at the bottom. HANDOFF.md points here; it doesn't repeat the list.
- Phone checks live in `docs/HUMAN_VERIFICATION.md`; a row turns *Verified* only when he reports it.

**1.1.3 (build 22) passed review, "ready for distribution" (his word, 2026-12-06), without the new screenshots; 1.1.2 (build 20) was live by 2026-12-04.** Next: 1.2.0, the You page, with the retaken screenshots on its version page, and the campaign after it (#63).

---

## Open and planned

| # | Note | Source | Status | What's left |
|---|---|---|---|---|
| 7 | Plus window shows no prices for a new user | Owner, 11-25; Store, 11-26 | **Shipped 1.1.2; done** (the owner, 12-05: the live app's Plus page "showed the 3 correct prices") | 1.1.1 went live with the products "Developer Rejected" (the Remove from Review for build 18 took them out). Attach the group, Monthly, Annual and `calibrate_plus_lifetime_once` to 1.1.2's submission. Done when a real App Store download shows three prices. Gate for the campaign. |
| 36 | Coach figures to two decimals ("84.76%") | Owner, 11-22 | **Shipped 1.1.2** | Rounded in app and server; server deployed 11-26 (fixes 1.1.1 too). Check: one Coach request on the demo account. |
| 37 | Coach card headed by a category whose words are about a weekday | Owner, 11-22 | **Shipped 1.1.2** | Relabelled "Overall" or dropped; deployed 11-26. Same check as #36. |
| 38 | Coach advice lines are generic ("Consider adjusting your confidence in finance…") | Owner, 11-22 ("slightly more personalized") | **Replaced by #60 (2026-12-02)**; the number-to-try form was seen on his iPhone, builds 20 and 21 | Was: a suggestion says what number to try next time, in the category's own figures ("…try a number closer to 48%"), or is left out. He wants no number in it (#60); a generic one is still stripped and the card kept. |
| 39 | Warm-up question 1: slider under the footer until scrolled | Sim, 11-22 | **Verified on his iPhone, build 20, 2026-11-28** | Fits at iPhone 17 size. An iPhone SE-size screen still scrolls (~143 pt; only copy cuts would fix it). |
| 40 | Open prediction promises "a reminder at 7:00 PM" before iOS allows notifications | Sim, 11-22 | **Shipped 1.1.2** | |
| 41 | "Answer it now" note sits too far above its button | Sim, 11-22 | **Shipped 1.1.2** | |
| 42 | Large empty gap on the Sign in sheet | Sim, 11-22 | **Shipped 1.1.2** | |
| 46 | Sign in has too much text: the back-up paragraph in one sentence | Owner, 11-27 | **Verified on his iPhone, build 20, 2026-11-28** | "Back up your predictions and notes, and use Coach." |
| 47 | Usage stats under the sign-in controls, shorter: a clear "Usage stats" title, small text on what it's for | Owner, 11-27 | **Verified on his iPhone, build 20, 2026-11-28** | Stays on the Sign in screen (D71 (d)); words checked against the privacy policy. |
| 48 | Sign in: the keyboard covers Email and Password while typing | Owner, 11-27 | **Verified on his iPhone, build 20, 2026-11-28** | The focused field stays above the keyboard. |
| 51 | A page before the Warm-up: too much text on the first screen | Owner, 11-27 | **Verified on his iPhone, build 20, 2026-11-28** | An intro page (title, one line, the usage switch, Start), then the questions alone. Also fixes #39 on small phones. |
| 49 | Coach more personalized, not a list of categories | Owner, 11-27 (and 11-22, #38) | **In 1.1.3**; **order verified on his iPhone, build 21, 2026-12-02** (third live call: finance, personal, then health; no weekday card). Second live call 2026-11-30: order, voice and words right; personal (53% said, 70% happened on the demo) was skipped for the weekday card, so the prompt now gives every leaning category its card before any trend, weekday or strength card (deployed 2026-11-30; needs his third call). Verified against the engine 11-30: on the demo both the weekday's 71 and health's +6 trend are inside luck (D81 (a), his call) | The prompt now leads with the most telling thing (the category furthest off first), at most one card per category, said to "you" in your own numbers. The ceiling: the Coach sees category scores and a few patterns; more personal cards need new context fields (per-range figures, counts), planned with #50 in 1.2.0. Proposed next (D81, `research/coach-next-2026-11.md`): (a) cite a drift or the weakest weekday only beyond luck (the analyst's simulation says both are mostly noise at 20 answers; server-only, reproduce first); (b) later, give the Coach the chart's overall ranges with counts, each category's happened count, the app's "furthest off" and a number to try in steps of 5 (the privacy policy §3 changes first). Known gap in 1.1.3: the suggestion says "closer to 48%" where Insights says "About 45% would have matched." |
| 50 | Coach insights as cleaner cards (Airbnb as a reference); the insight card or the shared You card can stand out from the minimalist app | Owner, 11-27 | Planned 1.2.0; **proposal for his call (11-29)** | Proposed (D82, `research/coach-next-2026-11.md`): the card's top is a small drawn picture of said against happened in the lean colours the design system already allows, then a headline in counts, the message, "Next time" as its own row; no new hue. The louder look goes to the share card and the You profile card. He reviews a mock first. |
| 52 | A short survey at the start (how well you know yourself, what you want to improve), and Coach guiding by that focus | Owner, 11-27 ("an additional feature") | Open; **proposal for his call (11-29)** | Proposed (D83, `research/coach-next-2026-11.md`): no start survey (Apple's guidance and the just-shortened first run point the other way; self-ratings track measured ability weakly). One optional "Focus" setting on the Plus page, asked when Coach is first turned on, kept on the phone, sent to the Coach as a built-in category id; built with the Coach's richer numbers, not before. |
| 53 | Warm-up: carry the confidence from one question to the next; are ten questions needed; is it worth having as the introduction | Owner, 11-28 (build 20) | Carry-over: **Won't do** (the main session's call). Count: Open, decide from data | Each number has to be the person's own for that question (D13, D77): a carried number anchors the next one and lets ten taps of Next make a verdict about a preset. Fewer than ten almost never names a lean. Decide the count from the started and finished counts once real installs arrive (/live-review). |
| 54 | You → Notifications reads as a duplicate: the switch, and a text line with a link at the bottom of the box under Weekly digest. "Shouldn't turning on notifications for the app also query the phone settings?" (11-28) | Owner, 11-28 (build 20) | **In 1.1.3; verified on his iPhone, build 21, 2026-12-02** ("Works", "Good"). **Re-sent 12-02:** "it should be a one button switch to turn notifications on and off (including iOS notification settings)"; the rest planned 1.2.0 | For 1.2.0's Notifications page (the main session's call): one switch that shows what is true, off while iOS has notifications off, and turning it on when iOS has said no opens the app's page in iOS Settings at once, with no separate line. iOS doesn't let an app change that setting itself, so a trip to Settings can't be removed. In 1.1.3: turning the switch on asks iOS when it hasn't been asked. iOS lets an app ask once; after a no, only iOS Settings can turn it on, so the line with "Open Settings" stays, moved straight under the switch, in plainer words, and hidden while the switch is off. |
| 55 | Answering an open prediction early takes too many steps: "Answer it now", then "Answer now", then Resolve | Owner, 11-28 (build 20) | **In 1.1.3; verified on his iPhone, build 21, 2026-12-02** (not due yet: "Works"; due: "Good"; the logged-today heads-up: "works well", 12-03) | The main session's call: "Answer it now" opens Resolve directly, and Resolve carries the one line ("It's due in 3 days. Know already? Go ahead." or the same-day heads-up). The details sheet already shows the due date, which was the reason for the extra step (§7.23). Changes D25/D56's flow; DESIGN_SYSTEM §7.10 and §7.23 to update. |
| 56 | Plus stays active on TestFlight after signing out of Media &amp; Purchases, Erase and a reinstall | Owner, 11-28 (build 20) | Not a bug (expected) | The purchase belongs to the Apple account that bought it and the store keeps reporting it; Erase keeps the Plus mirror (D71 (a)) and a reinstall restores it, as for a real customer. TestFlight subscriptions renew daily up to 6 times, then lapse; Lifetime stays until the Sandbox account's purchase history is cleared in App Store Connect. **Confirmed 11-28:** clearing Apple's purchase history alone left Plus on; deleting the customer in RevenueCat reset it, and the build 20 paywall then showed Annual $34.99 with "1 month free", Monthly $4.99, Lifetime $79.99 (his screenshot). |
| 57 | Share: the Post (3:4) card looks soft on the phone; Story (9:16) is crisp | His screenshots, 11-30 (build 20) | **In 1.1.3; verified on his iPhone, build 21, 2026-12-02** ("Works well") | The cause: content that didn't fit the Post shape was shrunk as a picture (to about 0.85), which iOS resamples; the saved image was very likely soft too. Now laid out at the smaller size, same line breaks; Story unchanged. Left alone: the on-screen preview is still scaled a little on other phone widths (0.93 at 375, 1.11 on a Pro Max); the saved image isn't. |
| 58 | Share: the key under the range strip wraps with a stray dot ("…▼ too sure ·" / "• under 10 answers · – none") | His screenshots, 11-30 (build 20) | **In 1.1.3; verified on his iPhone, build 21, 2026-12-02** | Two set lines, no separator at a line's end; words unchanged (D59). |
| 59 | You mock reviewed: "I really like the new look." Categories should be more iOS-like: an Edit control, names and emoji edited from there, swipe left to delete; "a big red flag is how big the rename button is". One more refinement and review pass for completeness | Owner, 11-30 | **In 1.2.0** (built 12-05; web only, not on a phone) | Categories rebuilt as an iOS list (Edit, a page per category, swipe; today nothing deletes a category, so the swipe is Hide unless he decides otherwise). The fresh review (`YOU_REDESIGN.md`, "Review, 2026-11-30") found six corrections before building. |
| 60 | Coach's suggestion shouldn't be about a number: not "try a number closer to 48%" but "be more realistic", "take a step back and gauge"; "definitely not number focused". The format (a message, then a next step) is good | Owner, 12-02 (build 21) | **In 1.1.3** (built 12-02; **server side live since his deploy of 2026-12-03**, which build 21 shows as is; **verified on his iPhone, build 21, 2026-12-03**: "The coach request is good now") | A suggestion holds no number at all; it names the category (or the day) and says which way to lean in plain words. The message keeps its figures. Both validators strip a suggestion with a number and keep the card; a generic one (no category, no day) is still stripped. Replaces #38's number to try and the gate's fix of 12-01. |
| 61 | Share card: the strip under "scored answers" (0%, the blue and orange triangles, 100%) is "a little ambiguous"; the categories are readable | Owner, 12-02 (build 21) | **In 1.2.0** (the owner, 12-05: "Sure you can add these"; built 12-05; web only, not on a phone) | **Decided 12-05 (the main session's call, for his look before release): the card drops the strip and its key and says the read in one sentence under the receipt, Insights' chart title in the first person ("I’m too sure at 80–100% and too cautious at 60–80%."), with the strip's gate. The text share keeps its squares.** Before: the strip shows each confidence range, low to high, and which way it leans; its key sits under it (D59). What's unclear is likely what the strip is, since nothing names it. To try in a mock: a short label on the strip ("How sure you said, low to high"), or dropping the strip from the card when the category lines already carry the story. Not in 1.1.3. |
| 62 | The weekly and yearly recap cards show fully bright in dark mode (their text amount is good) | Owner, 12-02 (build 21) | **In 1.1.3; verified on his iPhone, build 22, 2026-12-03** ("The fixes are all good") | The recap's free look was light on purpose (D33) whatever the phone's appearance. Now, with no Plus theme chosen, it follows the phone: the light card in light mode, the category card's dark look in dark mode (the main session's call). A chosen Plus theme applies in both, as before. |
| 63 | 1.1.2 is live "but has garnered no installs or impressions at all. I definitely need a campaign once the UI is revamped, specifically with the You page" | Owner, 12-04 | **Planned: the campaign after 1.2.0 is live** (Owner) | The campaign's gate moves from 1.1.3 to 1.2.0 (the You page). 1.1.3 still goes out now with the new screenshots (the live set shows the old badge names); the set is retaken once more for 1.2.0. Before any campaign: a real download shows three prices (#7). The numbers: App Store Connect's figures run a day or more behind, and with no promotion there is nothing yet to send people to the page; the plan is `GROWTH_AND_MONETIZATION.md` §0 and §7. |
| 64 | Notifications should show the actual content of the prediction | Owner, 12-06 | **In 1.2.0** (built 12-06; tests only, not on a phone; the owner, 12-06: "Go with your recommendations"; D87; partly reverses #23, his note of 11-25, shipped 1.1.1 as D79) | One switch on You → Notifications, "Show the prediction in reminders", off by default, since the words would be on the lock screen and the app lock doesn't cover reminders; the lock's line ("they never show the words") is reworded. No Happened / Didn't on the reminder (D79 stays for those), and "Hide the words" (#30) stays removed. JS only. The privacy policy and the support page change with it. |
| 8 | You: remove all the excessive text | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | One line per row at most. Spec: `YOU_REDESIGN.md`. |
| 9 | "See your week" and share card above the Plus ad | Owner, 11-25 | **In 1.2.0** on You (built 12-05) and on Insights (built 12-05; web only, not on a phone) | On You, in the profile summary above the Plus row; on Insights, one Share button above the Plus card (his call, 11-25). |
| 10 | Two buttons open the same Share sheet: condense | Owner, 11-25 | **In 1.2.0** on You (built 12-05) and on Insights (built 12-05; web only, not on a phone) | One "Share"; the week is its second slide (his call, 11-25). |
| 13 | Sign in / sign out at the bottom | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | The Account section, last. |
| 14 | You: a profile summary, then options and settings | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | The profile summary card. |
| 15 | Buttons for dark and light mode | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | Appearance: System / Light / Dark (needs a stored override). |
| 16 | So much text in settings | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | As #8. |
| 25 | All Plus settings in their own place (Coach switch) | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | The Plus row's page: Coach, Manage subscription, Restore. |
| 26 | Analytics into a different setting | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | Usage stats under Advanced (his call, 11-25). |
| 27 | Advanced settings | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | Advanced: Export predictions (CSV), Usage stats. |
| 29 | Categories somewhere more intuitive | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | A Settings row on You; revisit with #21. |
| 31 | "Lock with Face ID" into a Privacy section | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | Privacy: Face ID, Lock after. |
| 32 | Group settings like WhatsApp (visuals, privacy, account) | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | The whole redesign. |
| 34 | Time-based things (digest, reminder) into Notifications | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | The Notifications page. |
| 43 | Largest text sizes: Today's header clips, words break mid-word | Sim, 11-22 and 11-25 | **In 1.2.0** (You's rows 12-05; the tab title bars, "Calibrating", a card's confidence, Log's title and Today's identity line 12-06; tests only, since the web has no text-size setting: a simulator or the phone has to see it) | He called it an extreme edge case (11-22); fixed with the redesign. Left: Log's Save footer is tall at the largest size. |
| 2 | Insights as a card is too much for a new user | Owner, 11-25 | **In 1.2.0** (the owner, 12-05: "Sure you can add these"; built 12-05; web only, not on a phone) | Until the score unlocks: the progress bar, its line, and "Your chart and badges show up here once your score unlocks."; from the first scored answer, "See what’s here so far" unfolds today's chart and categories. No Plus card on Insights until then. |
| 3 | Axes on the calibration curve instead of words | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | "What you said" under the chart, "What happened" above its left edge; the key drops "Across… Up…". |
| 4 | The dots don't make sense at a glance | Owner, 11-25 | **In 1.2.0** (built 12-05; web only, not on a phone) | The "n=" labels go (the counts are in the row under the chart); one line under the chart: "Each dot is one range, like 60–80%. On the dashed line, things happened as often as you said." The grey bars stay for now. |
| 5 | Insights: less, or move under You? | Owner, 11-25 | Open, after 1.2.0 | A tab decision (D3), once #2–#4 slim Insights. |
| 21 | Categories replace Insights for now? | Owner, 11-25 | Open, with #5 | |
| 44 | Coach can still say "highest tier", "next tier", "medalist", "trophy" | Review, 11-25 | **In 1.1.3** (built; server side live on his deploy) | Both validators drop tier, rank, medalist, trophy, podium, leaderboard, "level up", "next level". |
| 11b | Subtitle and promotional text to the new slogan | Owner, 11-25 | Owner | Paste at the next submission ("Learn when to trust your gut"; promo line 2, e.g. "Gold in health, Bronze with money?"). |
| 45 | Retake the six App Store screenshots | Owner, 11-26; "before releasing 1.1.3, so we can start the campaign" (11-29) | **Owner; not met on 1.1.3** (it went to review without them, 12-06); **now a gate on 1.2.0's submission**: retaken from the 1.2.0 screens and uploaded on its version page before Add for Review | The six of 2026-12-03 (`screenshots/store/final-1206/`) show 1.1.3's screens; 1.2.0 changes the card, the chart and Insights, so they are retaken. The live set is from 11-21 (no Warm-up intro, the old Sign in, the old badge names). Screenshots can only be changed while a version is being prepared, so the new set goes on the 1.1.3 version page before Add for Review. The campaign no longer starts with 1.1.3: it waits for 1.2.0's You page (#63, 12-04), with a real download showing prices. Shot list: `APP_STORE_LISTING.md` §5. |

**Won't do (for now)**

| # | Note | Why |
|---|---|---|
| 17 | Add a due date for today | His call, 11-25: an answer on the day it's logged isn't scored (D41), so a due-today prediction couldn't count. **Re-raised 12-02** (build 21: "You physically can't make a prediction for the same day, I'm not sure if this is an optimal feature"): unchanged for now; a `/design` pass on D41 (what a same-day prediction could count for without making padding free) is his to call. |

---

## Shipped

"Verified" means he has seen it on his iPhone. Simulator pass 2 (11-25) saw every 1.1.1 item it could
reach working; that isn't a phone check. Phone checks: HUMAN_VERIFICATION "Phase 1 fixes", "Removals",
"Medals and 11:59", "Paywall Try again".

| # | Note | Shipped | Verified | What it became |
|---|---|---|---|---|
| 1 | Due dates clearer (tomorrow, in N days) | 1.1.1 | Sim only | D78: "due tomorrow", "due in 3 days", "due Nov 21 (Friday)" |
| 6 | More generic badge names | 1.1.1 | Sim only | D80: Bronze, Silver, Gold, Platinum; "sharp" gone from the app's text |
| 7a | "Try again" when plans don't load | 1.1.1 | Live on the App Store (seen 11-26, products missing) | "Plans didn't load." over "Try again" |
| 11 | Rework the slogan | 1.1.1 | Sim only | Card footers and the Warm-up card: "Learn when to trust your gut" (D80). Store copy is #11b. |
| 12 | Delete "Got a friend's card?" | 1.1.1 | Sim only | D79 |
| 18 | Custom date shouldn't need a second tap for the calendar | 1.1.1 | Sim only | D78: "Pick a date" opens it at once. Edit on an already-custom date opens folded, a tap away, so "Save changes" stays on the sheet (review 11-25). |
| 19 | "Add and choose it" more concise | 1.1.1 | Sim only | "Add" |
| 20 | Fix the emoji for a new category | 1.1.1 | Sim only | D78 |
| 22 | "Pick a date" should open at once | 1.1.1 | Sim only | With #18 |
| 23 | Remove "Show the words in reminders" | 1.1.1 | Sim only | D79: reminders never show words |
| 24 | Practice: remove, or keep as Trivia (and its reminder) | 1.1.1 | Sim only | D79: Trivia; its reminder gone |
| 28 | "+" only on the Today tab | 1.1.1 | Sim only | D79 |
| 30 | "Hide the words" is redundant | 1.1.1 | Sim only | D79: removed |
| 35 | Annual's free month isn't clear on the paywall | — (no code change) | **Verified on his iPhone, build 19, 2026-11-27** | Not a bug: a new account sees the "1 month free" badge, "after 1 month free", "No free trial" on Monthly, "How the free trial works" and "Start 1 month free, then …". His earlier accounts had already subscribed; on TestFlight the Sandbox Apple Account is used only after signing out of Settings → Media & Purchases. |
| 33 | Default to 11:59 PM | 1.1.1 | Not reachable on a fresh build | D80: "due today by 11:59 PM"; the reminder stays 7 PM (his OK) |

---

## Release plan

1. **1.1.2 (live, build 20):** #7 (products attached), #36, #37, #39–#42, #46–#48, #51.
2. **1.1.3 (build 22, passed review 2026-12-06, without the screenshots):** #54 (You's notifications line), #55 (answering early in one step), #49 (Coach's order and voice), #44, #57 and #58 (the Post card), #60 (Coach's suggestion without a number, replacing #38), #62 (the recap cards in dark mode).
   **Gate: the new App Store screenshots (#45) go in with its submission.**
3. **1.2.0, the You page and Insights for new users:** #8, 9, 10, 13, 14, 15, 16, 25, 26, 27, 29, 31, 32, 34, 43,
   and since 12-05 (his "Sure you can add these") #2, #3 with #4, #61, with #9 and #10 on Insights. **The campaign
   starts after 1.2.0 is live (#63, his call, 12-04).** No release check, TestFlight build or phone checklist until
   right before its submission (his call, 12-05: "pause for now till right before the submission").
4. **Then the tab question:** #5, #21.

## Change log

- **2026-12-06, the gate:** the release gate for 1.2.0 ran (BUILT_LOG 221): one blocker found and fixed (#54's
  switch turned on after allowing notifications in iOS Settings, but nothing was scheduled until a restart), the
  documents brought to 1.2.0, the six screenshots retaken (#45; `screenshots/store/final-1206/`, with an optional
  seventh of the You page for his call). Waiting on him: the exact `eas build` command, the phone checks, the
  screenshots' upload and the policy's publish before Add for Review.

- **2026-12-06, later:** his answer on the two open calls: "Go with your recommendations for my decisions."
  #64 is built for 1.2.0 as a switch, off by default (D87; never while the app lock is on, the main session's
  call); the survey and the Coach work (#49, #50, #52) wait for the version after 1.2.0. #43's rest and the
  curly apostrophes are built. He asked for the steps up to the campaign to go ahead: the release gate next.

- **2026-12-06:** 1.1.3 (build 22) passed review ("ready for distribution", his word) without the six new
  screenshots, so #45 moves to 1.2.0's version page. `submitted-1.1.3` tagged at 47824a4; `master` at
  `builder/1.1.3`, pushed by him. He re-sent four notes: the page before the Warm-up (#51, shipped 1.1.2 and
  verified on his iPhone 11-28; re-checked, nothing to do), the start survey with Coach's focus (#52, D83 still
  waits for his call), Coach more personalized (#49, order and voice in 1.1.3; the richer numbers are D81 (b)) and
  the Coach's cards (#50, D82 waits for his look at a mock). One is new: #64, reminders showing the prediction's
  words, which reverses #23 and #30. For the campaign none of the five is needed; the gate is 1.2.0 live with the
  retaken screenshots.

- **2026-12-05, later:** his answers. Yes to `npx expo install @react-navigation/elements` (declared, 3329f59). #7
  done: the live 1.1.2's Plus page "showed the 3 correct prices", and he won't check again. #2–#4 and #61 join 1.2.0
  ("Sure you can add these"), and with them #9 and #10 on Insights (one Share button above the Plus card, his call of
  11-25); the designs are the main session's, for his look before release. The release check, the TestFlight build
  and his phone checks wait until right before 1.2.0's submission. 1.3.0 is folded into 1.2.0.

- **2026-12-05:** the You page for 1.2.0 is built on `builder/1.2.0` (his "Looks good for now, I will take another
  look before release", 12-04, taken as a yes to the five calls in `YOU_REDESIGN.md`, "Decided, 2026-12-04"): #8, 9
  and 10 (You), 13–16, 25–27, 29, 31, 32, 34, #59 (Categories, iOS-style) and the rest of #54 (one switch) read In
  1.2.0. Seen on the web build only; nothing on a phone. Still open for 1.2.0 by his choice: #61 (the share strip),
  #2–#4 (Insights for new users), #43 on Today.

- **2026-12-04:** 1.1.2 (build 20) is live (his word); its rows read Shipped. New note #63: no installs or
  impressions yet, and the campaign waits for the UI revamp, the You page (1.2.0), not 1.1.3. 1.1.3 (build 22) is
  ready for its version page with the six new screenshots (#45). Next for 1.2.0: his second look at the You mock and
  his four calls (`YOU_REDESIGN.md`, "For the owner").

- **2026-12-02:** his checks on TestFlight build 21 (1.1.3): #54, #55, #57, #58 and #49's order verified; the
  logged-today heads-up, VoiceOver ("I don't care too much about VoiceOver currently"), the largest text size and
  cold start not run. New notes #60 (Coach's suggestion without a number; replaces #38) and #62 (recap cards bright
  in dark mode), both being built on `builder/1.1.3`; #61 (the share card's strip is ambiguous) open for 1.2.0's card
  work. #17 (due today) and #54 (one switch for notifications) re-sent: #17 unchanged, #54's rest planned with
  1.2.0's Notifications page.

- **2026-11-29 (evening):** his live Coach call on the demo account (build 20): #49's order and voice worked (finance
  first, in its own numbers); three defects fixed in the prompt and both validators (a suggestion that was a phrase,
  "actual rate" on the health card, "calibrate worst" on the weekday card). Needs his redeploy and a second call. The
  You mock is built and waits for his review.
- **2026-11-29 (later):** the design pass on the Coach's numbers, its cards and the survey is in (`research/coach-next-2026-11.md`); proposals
  D81–D83 recorded on #49, #50, #52 for his call. Nothing from it goes into 1.1.3.
- **2026-11-29:** #45 is now a gate on 1.1.3's release (his call): new screenshots with its submission, then the
  campaign. Started for 1.2.0: the You page's clickable mock, and a design pass on the Coach's context, its cards (#50)
  and the survey (#52).
- **2026-11-28 (evening):** 1.1.2 (build 20) added for review by him; `submitted-1.1.2` on b8ae3d2. 1.1.3 continues:
  #38 with #49 and #44 (Coach's words) built; deployed by him 11-28 (from 7e9582f); a live call on the demo account judges them.
- **2026-11-28 (later):** build 20's paywall verified by him (prices and the free month, after deleting the test
  customer in RevenueCat). #54 and #55 built on `builder/1.1.3`.
- **2026-11-28:** his checks on TestFlight build 20: the Warm-up intro, resume and fit (#39, #51) and Sign in's words,
  usage row and keyboard (#46–#48) verified. New notes #53–#56: #54 and #55 to 1.1.3, #53's carry-over not done
  (the count waits for data), #56 expected behaviour.
- **2026-11-27 (night):** build 20 for 1.1.2 built from b8ae3d2 and uploaded to App Store Connect by him
  (submission d4ee3111). Next: his TestFlight checks on build 20, then Add for Review with all four products.
- **2026-11-27 (evening):** his new notes #46–#52. #46–#48 and #51 go into 1.1.2 as build 20 (build 19 isn't
  submitted for review); #49 to 1.1.3, #50 to 1.2.0, #52 needs a design pass.
- **2026-11-27 (later):** #35 closed, verified on his phone: the trial shows for a new account once Media &
  Purchases is signed out. His screenshot showed Annual at $79.99 (a slip while resetting Lifetime's price);
  Annual goes back to $34.99 in App Store Connect before Add for Review.
- **2026-11-27:** #35 investigated on build 19 (his screenshot: no trial badge on a new account); platform check
  recorded in its row. Lifetime showed $59.99; he is setting it back to $79.99 in App Store Connect.
- **2026-11-26:** became the living list (was `OWNER_UI_NOTES_2026-11.md`). He re-sent #1–#34: each re-checked
  against the code (removed strings absent, medal names, 11:59, due words, slogan, Try again, Trivia
  present). Added #36–#45 from his earlier Coach notes, simulator findings and today's store finding;
  #7 reopened (products developer-rejected on 1.1.1). 1.1.1 is live.
- **2026-11-25:** first list, #1–#34, with his answers; #35 added 11-26.
