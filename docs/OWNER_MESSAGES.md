# Messages for the owner to send

Drafted 2026-11-19. Each is the owner's to send from his own address; nothing here has been
sent. Replace the bracketed parts. When an answer comes back, tell the agent and it updates
the app and the docs. Messages 1 to 3 (ThroughLine and two US hotlines, about the Coach's
support card) are gone: the card was removed (D73, 2026-11-20), so there is nothing to ask;
they are in `git show 7572efd:docs/OWNER_MESSAGES.md`. Still to send or do: **4** and **5**.

## 4. RevenueCat support: sandbox access and App Review

To: RevenueCat support, from the dashboard. Why: `supabase/README.md` ("Sandbox Plus rows" and its standing warnings)
says not to restrict Sandbox Testing Access until RevenueCat confirms this in writing.

> Subject: Does "Allowed App User IDs only" affect App Review's purchases?
>
> Hello,
>
> Under Project settings → Sandbox Testing Access, I'd like to switch from "Anybody" to
> "Allowed App User IDs only" once my app is live, so sandbox purchases can't grant
> entitlements to ordinary accounts.
>
> Two questions before I do:
> 1. Apple's App Review buys in the sandbox, signed in to accounts I can't know in
>    advance. With "Allowed App User IDs only", would their purchases still grant the
>    entitlement in the SDK and in webhooks, or would review see a purchase that unlocks
>    nothing?
> 2. Does the setting change what the REST API v2 returns for active entitlements, and what
>    webhooks send, for sandbox purchases by IDs that aren't on the list?
>
> Thank you,
> [name]

## 5. OpenAI: the Data Processing Addendum

Not a message: a form. Sign in to the OpenAI platform account that holds the Coach's API key
and execute the DPA (openai.com/policies/data-processing-addendum; older versions were
signed through a form linked there). Keep the signed copy. Then tell the agent, and the
privacy policy's sentence about companies that process data "on our behalf" gains OpenAI
(note (a) in `docs/PRIVACY_POLICY.notes.md`; the policy was published 2026-11-20 without
waiting on it).

**It may already apply** (the policy audit, 2026-11-19, from search results: it could not open
OpenAI's page). The current addendum is reported to be incorporated into OpenAI's services
agreement. So first confirm in the platform account whether it already applies; the form gives
a countersigned copy if you want one on file. Either way, tell the agent what you found before
the policy's sentence changes.
