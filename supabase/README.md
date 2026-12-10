# Supabase backend

The Postgres mirror and the Edge Functions behind Fairly Sure's accounts, sync, Plus and the
Coach. The phone's SQLite (`src/db/migrations/`) is the source of truth; this directory is
what syncs to the cloud and what runs on the server. The CLI is linked to project ref
`otopheizhjstoeyndcvc`.

Past applications (the 2026-11-18 and 2026-11-19 checklists, test statements T1–T14, the undo
scripts for 010–012) are in git history: `git show 7572efd:supabase/README.md` (the tag
`docs-full-2026-12-06` marks that commit; "the old file" below).

## Standing warnings

- **Never run `npx supabase db push` until the history is repaired.** Migrations 001–012 are
  all applied to the live project, but 010–012 went in through the SQL Editor (2026-11-20),
  so the remote migration history lists 001–009 only. A push would run 010, 011 and 012
  again. Each is re-runnable, but **010 run alone after 011 puts back 010's looser props
  rule** (run 011 again if it happens), and 012 re-run reschedules its jobs and resets the
  ceiling flag from the size at that moment. Repair first: "Applying a new migration", step 6.
- **Apply in numeric order, each after the previous one's checks.** 011 refuses to run
  without 010, and 012 without 011 or without `pg_cron`; each changes nothing if so.
- **Keep `pg_cron` enabled.** Disabling it permanently deletes both jobs: then nothing
  deletes old usage counts (the privacy policy's "kept for 13 months", §6, holds only while
  the purge runs) and the storage ceiling stops updating.
- **Keep "Write audit logs to the database" off** (Authentication → Configuration → Audit
  Logs; off and purged since 2026-11-20). On, `auth.audit_log_entries` keeps each sign-in's
  email, IP and Google name; the privacy policy (§2.1) says that name is removed on arrival.
- **What deletes data:** the daily purge (by design), `delete from auth.audit_log_entries`,
  the sandbox-row clear, and dropping 011's offset columns. None is routine.
- **The two offset columns stay** (`created_utc_offset_min`, `title_edited_utc_offset_min`).
  `UTC_OFFSET_SYNC` (`src/constants/app.ts`) is off; once a build with it on is installed
  anywhere, dropping them fails every sync from it. That build must send only those two
  columns: an upsert naming a column the server lacks fails the whole batch.
- **Never leave `COACH_ALLOW_UNENTITLED` set** on `coach`: it skips the Plus gate, the only
  thing between a signed-in free user and the OpenAI bill. If set for a test, unset it and
  redeploy in the same sitting (`docs/HUMAN_VERIFICATION.md` A4).
- **Deploy functions from `master`** (or a release branch's final commit), never from an old
  review commit such as `6830354`, whose `coach` rejects the app's pattern kinds.
- **RevenueCat's Sandbox Testing Access stays as it is** until RevenueCat confirms in writing
  that App Review's sandbox purchases still grant entitlements under "Allowed App User IDs
  only" (`docs/OWNER_MESSAGES.md` §4). See "Sandbox Plus rows".
- Secrets are set by name only (`npx supabase secrets set NAME=…`); no value is written in
  this repo.

## What is live

### Tables

| Table | What | Who can touch it |
|---|---|---|
| `predictions` | The phone's predictions (001), `title_edited_at` (008), the two offset columns (011). Last write wins by `updated_at`, which the client always writes. | `authenticated`, own rows (RLS): select, insert, update, delete. |
| `coach_usage` | Per-user daily Coach call ledger and `bump_coach_usage` (002). | Service role only (RLS on, no policies). |
| `entitlements` | Server-side Plus mirror (003) with the event cursor `last_event_ms` and `apply_entitlement_event` (004). No row means free. | `authenticated`: select own row. Written by the service role only. |
| `analytics_events` | Signed-in usage counts (005). No column free text could go in. | `authenticated`, own rows: select, insert. |
| `guest_analytics_events` | Guest funnel counts (007): no user, install or device id; ids hashed and times cut to the UTC day (010). Only the eight event names in 007's CHECK. | `anon`: insert. Nobody but the service role reads it. |
| `storage_ceiling` | The one-row ceiling flag (012). | No role but the owner (RLS on, no policies). |

On `auth.users` and `auth.identities`, 009's triggers (`users_strip_provider_profile`,
`identities_strip_provider_profile`) remove the name and picture a sign-in provider sends as
the row is written; the function never raises, so it can't block a sign-in. The four account
tables declare `on delete cascade` from `auth.users`.

### Limits (010–012)

They bind the public key's roles only; the owner's statements in the SQL Editor aren't
limited. `PT413` means too many in one request, `PT429` a cap; the phone keeps what was
refused queued or unsynced and sends it later.

- **Predictions:** at most 100 rows per request (more stops at row 101, before the rest is
  written; an upsert counts each row once as sent, once as changed); 50,000 per account; 25 MB
  of titles and notes per account (a statement adding text past it is refused; an answer adds
  none); a title at most 8,000 bytes, a reflection 20,000; an id 1–128 characters.
- **No answer goes back to open** (`predictions_keep_answer`): an update that would turn an
  answered row (Yes, No, Can't tell) into open, or a Yes or No into Can't tell, lands
  nothing; only `updated_at` moves, past both copies' times, so the stale phone's next pull
  takes the answered row. Yes ↔ No and Can't tell → Yes or No go through. It never raises.
  To change an answer by hand on purpose:
  `begin; alter table public.predictions disable trigger predictions_keep_answer; update …; alter table public.predictions enable trigger predictions_keep_answer; commit;`
- **Offsets** (`predictions_keep_offsets`): each held to −840…840 minutes; a push that sends
  one as null keeps the value stored for the same moment; a push that changes the moment (new
  words with their own date) takes what it brings, null included. To clear a stored offset by
  hand (an update setting it to null for the same moment keeps the stored value), the same with
  `predictions_keep_offsets`; setting one to a number needs no such step.
- **`analytics_events`:** 100 per request, 5,000 per account per UTC day, 100,000 per account
  (012); `received_at` is always the server's clock; id 1–64 characters, name
  `^[a-z][a-z0-9_]{0,47}$`.
- **`guest_analytics_events`:** 100 rows per insert, 20,000 a day, and no inserts once the
  table's estimated rows pass 500,000.
- **`props`, both analytics tables** (`analytics_props_ok`, 011's version): at most 4 keys
  from the list in `src/analytics/events.ts`, each a boolean, a number within ±1e9 written in
  at most 24 characters, or one of the 10 enum words. **A new prop key, string value or guest
  event name needs a migration first**, or the server refuses those events.

### Cron jobs (012, run as `postgres`)

- **`purge-old-usage-counts`**, daily at 09:17 UTC (`call public.purge_old_usage_counts()`):
  deletes rows of both analytics tables received before midnight UTC 13 months ago
  (`usage_counts_cutoff`), in committed batches of 5,000, at most 200 batches or 25 s per
  table a night, so a backlog spreads over days; it also trims the two jobs' rows in
  `cron.job_run_details` to 30 days. A run that fails part-way keeps the batches it committed.
- **`refresh-storage-ceiling`**, every 5 minutes (`select public.refresh_storage_ceiling()`):
  sets `storage_ceiling.reached` from the database's size against **400 MB**, 100 MB under the
  free plan's 500 MB quota (shared by every project in the organization; past it Supabase can
  answer every request with HTTP 402). While it is set, the app's writes that add rows or text
  are refused with `PT429` (new predictions, a longer title or note, usage counts); answers,
  category moves and deletions still go through.

Security Advisor's "Function Search Path Mutable" on `purge_old_usage_counts` (a procedure
that commits can't carry `SET search_path`) and "RLS Enabled No Policy" on `storage_ceiling`
are expected.

### Edge Functions

| Function | JWT | Does | Secrets (names) |
|---|---|---|---|
| `coach` | on | The Plus Coach: 0–3 grounded insights from the app's numbers. | `OPENAI_API_KEY`, `REVENUECAT_READ_KEY`, `REVENUECAT_PROJECT_ID` |
| `revenuecat-webhook` | **off** | Keeps `entitlements` current from RevenueCat's events. | `REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_READ_KEY`, `REVENUECAT_PROJECT_ID`; optional `REVENUECAT_IGNORE_SANDBOX` (leave unset) |
| `delete-account` | on | Deletes the caller's account (`docs/ACCOUNT_SPEC.md` §3). | `APPLE_TEAM_ID`, `APPLE_SIWA_KEY_ID`, `APPLE_SIWA_PRIVATE_KEY`, `APPLE_CLIENT_ID`, `REVENUECAT_DELETE_KEY`, `REVENUECAT_PROJECT_ID` |
| `refine` | on | **Not deployed** (cut from v1, `CLAUDE.md` § AI A). | `OPENAI_API_KEY` |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` come from the platform.
`_shared/revenuecatLookup.ts` is bundled into each function at deploy, so a function keeps the
copy it was deployed with: a change there needs `coach` and `revenuecat-webhook` redeployed.
`supabase-js` is pinned to `npm:@supabase/supabase-js@2.106.2` (the app's version) in all
three; `jose` stays `npm:jose@5` (no lock file records the 5.x it resolves to).

On the free plan the project pauses when idle (`npx supabase projects list` shows
`INACTIVE`); restore it from the dashboard.

## Migrations

Code and docs cite these by number.

| # | File | What it does |
|---|---|---|
| 001 | `001_predictions.sql` | `public.predictions` and its RLS policies (own rows). |
| 002 | `002_coach_usage.sql` | Per-user daily Coach ledger and `bump_coach_usage`; service role only. |
| 003 | `003_entitlements.sql` | Server-side Plus mirror; users read their own row, only the service role writes. |
| 004 | `004_entitlement_event_cursor.sql` | `last_event_ms` and `apply_entitlement_event()`: a late older event can't overwrite a newer one; a deleted user returns normally. |
| 005 | `005_analytics_events.sql` | Signed-in usage counts: insert and select own rows only; `props` a small JSON object. |
| 006 | `006_custom_categories.sql` | The category check also accepts an added category's id (`c-` and 4–24 lowercase letters or digits, D39); never the name. |
| 007 | `007_guest_analytics_events.sql` | Guest funnel counts (D43): no ids, `anon` insert only, eight event names. |
| 008 | `008_title_edited_at.sql` | `predictions.title_edited_at`, when the words last changed (D45). |
| 009 | `009_strip_provider_profile.sql` | Triggers on `auth.users` and `auth.identities` that drop a provider's name and picture (step 192). Its header still says "not applied"; it is. |
| 010 | `010_public_key_limits.sql` | Public-key limits: guest batches and day budget, hashed guest ids, the `props` rule, id and text sizes, table grants cut to what the app uses. |
| 011 | `011_offsets_answers_limits.sql` | The offset columns, `predictions_keep_answer`, per-account write limits, the guest row ceiling, a stricter `props` rule. |
| 012 | `012_usage_counts_retention.sql` | The 13-month purge, 100,000 events per account, the 400 MB storage ceiling. |

Comments in the applied migrations cite this file's old labels; don't edit the SQL for them.
"The README's step 12" (011) → the offsets note under Limits. "Step 5c" (012) → the
`all_databases` size query under "Verify the live schema". "The check at the end of the README
section" (010) and "the README's check" (011) → "Owners" there. "The README's query finds the
rows" (010, 011), "the README's tests" and the props-shape checks (011, 012) → the old file
(T1–T14, checks 1c, 3f).

## Applying a new migration (the checklist)

The SQL Editor (dashboard → SQL Editor → New query) is the route until the history is
repaired. In order:

1. **Write it re-runnable and guarded,** as 011 and 012 are: one transaction,
   `set local lock_timeout = '10s'`, `if not exists` / `drop … if exists` / `create or
   replace`, a guard that raises when the migration before it is missing, a new CHECK added
   `not valid` and validated in its own block (a breaking row then leaves a NOTICE). Mirror
   CHECK changes in `src/types/index.ts` and `src/db/migrations/`.
2. **Look first (read-only):** row counts, the longest values the new rule touches, and the
   rows it would refuse, showing ids only, never a title or reflection.
3. **Export what it rewrites or deletes** (Table Editor → Export to CSV) before running it.
4. **Paste the whole file and run it.** Expect "Success. No rows returned". A NOTICE
   "Constraint … left NOT VALID" means stored rows break that rule (it still holds for new
   rows): find out why before going on. `55P03 … lock timeout`: nothing applied; run it again a
   minute later. A guard's `P0001`: nothing applied; do what it says.
5. **Check it:** "Verify the live schema", then its own checks. A write test is a `do $$ … $$`
   block ending in `raise exception 'PASS: …'`, so it rolls back (as T1–T14 in git history),
   run as the app's roles:
   `set local role anon;`, or for a signed-in phone
   `perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true); set local role authenticated;`.
6. **Record it in the history,** so a later push doesn't run it again:
   `npx supabase migration repair --status applied <version> --remote` (check the flags with
   `npx supabase migration repair --help` first; the CLI targets a local stack unless given
   `--remote`). The same with `010 011 012` closes today's gap. Then
   `npx supabase migration list --remote` must show 001 to the newest on both sides before any
   `db push`.
7. **Only then ship a build that depends on it.** A phone that names a column the server
   doesn't have fails every sync.

## If something goes wrong

- **Undoing a migration:** write the reverse, a job unscheduled first
  (`select cron.unschedule(jobid) from cron.job where jobname = '…';`), never dropping a column
  a shipped build sends. The full undo scripts for 010–012 are in the old file. If 012 is in and
  both are coming off, undo 012 first; if `pg_cron` was disabled since, leave out the first
  statement (the jobs went with it). To pause a job instead:
  `select cron.alter_job(job_id := (select jobid from cron.job where jobname = '…'), active := false);`
  (`true` resumes; a paused ceiling keeps its last value).
- **`permission denied` (`42501`) from the app:** put back only that one grant, e.g.
  `grant update on table public.analytics_events to authenticated;`. Last resort, Supabase's
  defaults (undoes 010's grant cuts):
  `grant all on table public.predictions, public.entitlements, public.coach_usage, public.analytics_events, public.guest_analytics_events to anon, authenticated;`.
  The `execute` grants on `apply_entitlement_event` and `bump_coach_usage` stay either way.
- **Clearing the ceiling flag by hand:** pause `refresh-storage-ceiling`, run
  `update public.storage_ceiling set reached = false;`, resume it; while the size is still over,
  the next check sets it again.
- **Re-purging the audit log** (if the setting was ever turned back on): turn "Write audit logs
  to the database" off first, then `delete from auth.audit_log_entries;`, then
  `select count(*) from auth.audit_log_entries;` must return 0. **Permanent:** it removes the
  whole sign-in audit trail (`docs/PRIVACY_POLICY.notes.md`).

## Verify the live schema (read-only)

**Grants.**

```sql
select t.table_name, r.role_name,
       has_table_privilege(r.role_name, 'public.' || t.table_name, 'select')   as sel,
       has_table_privilege(r.role_name, 'public.' || t.table_name, 'insert')   as ins,
       has_table_privilege(r.role_name, 'public.' || t.table_name, 'update')   as upd,
       has_table_privilege(r.role_name, 'public.' || t.table_name, 'delete')   as del,
       has_table_privilege(r.role_name, 'public.' || t.table_name, 'truncate') as trunc
  from (values ('predictions'), ('entitlements'), ('coach_usage'),
               ('analytics_events'), ('guest_analytics_events'), ('storage_ceiling')) as t(table_name)
 cross join (values ('anon'), ('authenticated')) as r(role_name)
 order by 1, 2;
```

Exactly these `true`s, every other cell `false`:

| table | anon | authenticated |
|---|---|---|
| analytics_events | — | sel, ins |
| coach_usage | — | — |
| entitlements | — | sel |
| guest_analytics_events | ins | — |
| predictions | — | sel, ins, upd, del |
| storage_ceiling | — | — |

**Triggers.** Expect 19 rows, each `tgenabled` `O`: on `analytics_events`,
`analytics_events_account_cap`, `_ceiling`, `_count_rows`, `_limits`, `_reset_count`,
`_stamp_received`; on `guest_analytics_events`, `guest_analytics_events_ceiling`,
`_count_rows`, `_limits`, `_normalize`, `_reset_count`; on `predictions`,
`predictions_count_rows`, `_insert_ceiling`, `_insert_limits`, `_keep_answer`,
`_keep_offsets`, `_reset_counts`, `_update_ceiling`, `_update_limits`.

```sql
select tgrelid::regclass as on_table, tgname, tgenabled
  from pg_trigger
 where tgrelid in ('public.predictions'::regclass, 'public.analytics_events'::regclass,
                   'public.guest_analytics_events'::regclass)
   and not tgisinternal
 order by tgrelid::regclass::text, tgname;
```

**Constraints.** Expect 11 rows, every `convalidated` `true`.

```sql
select conrelid::regclass as on_table, conname, convalidated
  from pg_constraint
 where conname in ('guest_analytics_events_props_allowed', 'analytics_events_id_length',
                   'analytics_events_name_shape', 'analytics_events_props_allowed',
                   'predictions_id_length', 'predictions_title_length',
                   'predictions_reflection_length', 'predictions_title_bytes',
                   'predictions_reflection_bytes', 'predictions_created_utc_offset_min_range',
                   'predictions_title_edited_utc_offset_min_range')
 order by conrelid::regclass::text, conname;
```

**Owners.** The counting, cap and ceiling functions are SECURITY DEFINER and must belong to
their table's owner (`postgres`; for the ceiling, `storage_ceiling`'s), or an owner that bypasses
RLS: otherwise "the day's budget counts nothing" or "that count misses rows". The purge must have
no `SET` clause and not be SECURITY DEFINER, or it can't commit between batches. Expect every
`owner` `postgres`, `prosecdef` `true` on all but the purge, and the purge `false` with
`proconfig` null (fuller forms: checks 2e, 3e and 7b in the old file).

```sql
select p.oid::regprocedure as fn, p.proowner::regrole as owner, p.prosecdef, p.proconfig
  from pg_proc p
 where p.oid in ('public.guest_analytics_events_limits()'::regprocedure,
                 'public.guest_analytics_events_count_rows()'::regprocedure,
                 'public.predictions_write_limits()'::regprocedure,
                 'public.analytics_events_limits()'::regprocedure,
                 'public.analytics_events_account_cap()'::regprocedure,
                 'public.storage_ceiling_refuse_rows()'::regprocedure,
                 'public.predictions_storage_ceiling()'::regprocedure,
                 'public.purge_old_usage_counts()'::regprocedure);
```

**The jobs.** Expect two rows, each `username` `postgres` and `active` `true`:
`purge-old-usage-counts` (`17 9 * * *`, `call public.purge_old_usage_counts()`) and
`refresh-storage-ceiling` (`*/5 * * * *`, `select public.refresh_storage_ceiling()`).

```sql
select * from cron.job;
```

**The ceiling.** Expect `reached` `false`, `threshold_bytes` `400000000`, `checked_at` within
the last 5 minutes, `size_now` well under 400 MB and `all_databases` under 500 MB. No row, or
an older `checked_at`, means the job isn't running.

```sql
select s.reached,
       s.threshold_bytes,
       pg_size_pretty(s.database_bytes) as size_at_check,
       s.checked_at,
       pg_size_pretty(pg_database_size(current_database())) as size_now,
       (select pg_size_pretty(sum(pg_database_size(datname))) from pg_database) as all_databases
  from public.storage_ceiling as s;
```

### The weekly check (step 7f)

Every week, for as long as the project runs. The purge: 7 rows, one a day, each `succeeded`.
The ceiling's job: 7 rows from the last half hour or so, each `succeeded`. Then the ceiling
query above.

```sql
select status, start_time from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'purge-old-usage-counts') order by start_time desc limit 7;
select status, start_time from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'refresh-storage-ceiling') order by start_time desc limit 7;
```

- A `failed` row, no rows, or a newest row older than its schedule: add `return_message,
  end_time` and look at why.
- `size_now` over about 300 MB, or tens of MB more than last week: a fill, or time to grow the
  plan and the ceiling (real use is a few MB a year per heavy account).
- `all_databases` near 500 MB with `size_now` under 400 MB: something else uses the quota.

### If the ceiling is reached

Nothing breaks on the phones: what was refused waits there. Don't delete anything before
knowing what grew:

```sql
select c.oid::regclass as table_name, pg_size_pretty(pg_total_relation_size(c.oid)) as total_size
  from pg_class as c join pg_namespace as n on n.oid = c.relnamespace
 where c.relkind in ('r', 'm') and n.nspname not in ('pg_catalog', 'information_schema')
 order by pg_total_relation_size(c.oid) desc
 limit 10;
```

The flag clears at the first check under the threshold. Deleting rows seldom gets there
(Postgres keeps the room until `VACUUM FULL` of the tables that grew, which locks each one).
To raise it after a plan upgrade (never past the new quota), edit `refresh_storage_ceiling`
(`012_usage_counts_retention.sql`, section 3b) and run that `create or replace function` again;
`select public.refresh_storage_ceiling();` then sets the flag at once.

## Edge Functions

Deploy each from `master`; confirm with `npx supabase functions list` (one version higher,
updated today). Undo a deploy by deploying again from the commit the previous version came from
(`HANDOFF.md` records it).

### The RevenueCat read key (step 189)

`coach` and `revenuecat-webhook` ask RevenueCat directly whether a user has Plus
(`functions/_shared/revenuecatLookup.ts`): the Coach when its `entitlements` row is missing or
not active Plus, the webhook for the events it looks up. It is a **v2 secret key with two read
permissions and no write access** (RevenueCat → Project settings → API keys → + New secret API
key, API version 2; if the dashboard sets access per section, Customer information and Project
configuration read-only):

- `customer_information:customers:read`: the customer's active entitlements.
- `project_configuration:entitlements:read`: an active entitlement names RevenueCat's own id
  for `plus`, so the function reads the project's entitlements once to match it. Only after
  that call succeeds does a customer 404 mean "no Plus" (RevenueCat also answers 404 for a
  wrong project id, which would otherwise write free over real subscribers).

```sh
npx supabase secrets set REVENUECAT_READ_KEY=…
npx supabase functions deploy coach
npx supabase functions deploy revenuecat-webhook --no-verify-jwt
```

It is kept apart from `REVENUECAT_DELETE_KEY` (which can write). Without it, or a permission,
both fail closed: the Coach answers 403 to anyone without a Plus row, and the webhook 500 to
every event it looks up (RevenueCat retries and shows the failure). It is never logged.

### coach

`COACH_AGENT.md` is the authoritative spec; read its §5 before changing anything here.
`src/ai/coach.ts` turns every failure into an empty result. The output rules are written
twice on purpose, in `functions/coach/contract.ts` and `src/ai/coachValidate.ts` (Deno can't
import the app bundle); `src/ai/coachLockstep.test.ts` runs one fixture set through both.
Change a rule in one, change the other.

```sh
npx supabase functions deploy coach
```

Cost protection, in layers: a signed-in user (JWT); a **server-side Plus check** against
`entitlements`, and when that row doesn't say Plus, RevenueCat itself (a yes writes the row);
4 calls a minute per isolate; **25 calls per user per day** in `coach_usage`; an 8,000-byte
body cap; a parser that takes only numbers and enum values. The Plus check and the daily
ceiling **fail closed** (500) when their lookup is unreachable. Needs 002 and 003.

Verify: with no token, `curl -i -X POST https://<project-ref>.functions.supabase.co/coach`
answers 401; in the app, signed in with Plus and at least one scored answer, Insights → Get
feedback answers.

### revenuecat-webhook

```sh
npx supabase functions deploy revenuecat-webhook --no-verify-jwt
```

`--no-verify-jwt` is required (RevenueCat has no Supabase session). The gate is the shared
secret in the `Authorization` header (`REVENUECAT_WEBHOOK_SECRET`, e.g. `openssl rand -hex
32`), compared in length-independent time; unset, every request gets 500. RevenueCat →
Project settings → Integrations → Webhooks holds the URL
(`https://<project-ref>.functions.supabase.co/revenuecat-webhook`) and the same secret.
Verify: **Send test event** answers 200 `{"ok":true,"action":"ignored"}` and writes nothing.

What each event does (`entitlementFromEvent.ts`, a closed list; `TEST`, `SUBSCRIPTION_PAUSED`
and every type not named here are answered 200 and write nothing, so a new type can't grant
Plus):

- **Grants, decided by the expiry:** `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION`,
  `NON_RENEWING_PURCHASE`, `PRODUCT_CHANGE`, `BILLING_ISSUE` (access runs through the grace
  period), `SUBSCRIPTION_EXTENDED`. A past expiry writes free. No expiry is believed only on
  `NON_RENEWING_PURCHASE` (Lifetime); on the others it is looked up.
- **Revokes:** `EXPIRATION`.
- **Looked up in RevenueCat and written as it says now:** `CANCELLATION` (a refund is a
  `CANCELLATION` with `cancel_reason` `CUSTOMER_SUPPORT`, and a refunded Lifetime has no
  expiry; only the lookup tells a refund from auto-renew turned off), `REFUND_REVERSED`,
  `TEMPORARY_ENTITLEMENT_GRANT`, `PURCHASE_REDEEMED`, and `TRANSFER` (each Supabase user id in
  `transferred_from` and `transferred_to`; anonymous ids skipped). A failed lookup answers 500
  so RevenueCat retries; a `CANCELLATION` that reads as the end of access writes free first.

Every write carries the event's `event_timestamp_ms` as the cursor (004), so a retry is
idempotent. User ids are accepted in lowercase only, as Supabase writes them. A deleted user's
event answers 200 (`"reason":"no such user"`): a retry can never succeed.
`REVENUECAT_IGNORE_SANDBOX=true` would skip every sandbox event; keep it unset: with it on, the
webhook writes no sandbox event at all, revocations included.

### delete-account

Spec: `docs/ACCOUNT_SPEC.md` §3.

```sh
npx supabase functions deploy delete-account
```

JWT verification stays on. A burst limit of 3 a minute; a body over 4,000 bytes is refused
before or while reading (400). The Apple and RevenueCat legs run at the same time, each cut
off at 20 s (each upstream call 8 s), and the user is deleted only after both have settled;
`auth.admin.deleteUser` then cascades through the four account tables. A 200 always means the
auth user is gone; anything else means it isn't, and the app leaves the phone untouched. The
body's `skipped` lists any best-effort leg that didn't run, and why.

- **Apple revoke** runs only with a code and only for the account's own Apple ID (the `sub` in
  Apple's id_token must match the account's Apple identity; otherwise `skipped` says so, and an
  account with no Apple identity never sends the code). Needs the four `APPLE_*` secrets (a key
  with Sign in with Apple enabled, not the In-App Purchase key; the owner handles the `.p8`;
  `APPLE_CLIENT_ID` is the bundle id).
- **RevenueCat customer deletion** needs `REVENUECAT_DELETE_KEY` (v2, customers write) and
  `REVENUECAT_PROJECT_ID`. A 404 counts as done. It doesn't cancel an App Store subscription.
- A leg whose secrets are missing, or misspelled, is skipped and logged; the deletion still
  works.

Verify: the same `curl` with no token answers 401; then delete a throwaway Apple account (You
→ Delete account): its `auth.users` row and rows are gone and the logs show no skipped leg.

## Sandbox Plus rows (step 11, after App Store approval)

TestFlight testers keep sandbox Plus through the beta (owner, 2026-11-19). Restricting
**Sandbox Testing Access** to "Allowed App User IDs only" removes sandbox entitlements in
RevenueCat, not the webhook's rows; a sandbox subscription's row lapses with `expires_at`, a
sandbox **Lifetime** row (`is_plus`, no `expires_at`) never does. **Switch only on RevenueCat's
written confirmation that App Review's purchases still grant entitlements**; either way, clear
leftover Lifetime rows only by explicit list:

1. List them: `select user_id, source, updated_at, last_event_ms from public.entitlements where is_plus and expires_at is null order by updated_at;`
2. Check each in RevenueCat → Customers (App User ID = Supabase user id). **Keep every real
   Lifetime buyer off the list**, and any id RevenueCat still shows as active (the Coach would
   write Plus back); only sandbox-only ids go on it.
3. Clear those ids (the cursor moves to now, so a retried sandbox event can't write Plus back;
   with the placeholder left in it changes nothing). Check the returned ids.

```sql
update public.entitlements as e
   set is_plus = false, source = 'none', expires_at = null, updated_at = now(),
       last_event_ms = greatest(coalesce(e.last_event_ms, 0), (extract(epoch from now()) * 1000)::bigint)
 where e.user_id = any (array['PASTE-USER-ID-HERE']::uuid[])
   and e.is_plus and e.expires_at is null
returning e.user_id, e.is_plus, e.source, e.last_event_ms;
```

A mistake is undone by RevenueCat (a real buyer's next Coach request writes the row again) or
by `update public.entitlements set is_plus = true, source = 'lifetime' where user_id = '…';`.

## 2026-11-18 and 2026-11-19 checklists (done)

Done 2026-11-20 (010–012, `pg_cron`, the audit-log purge, three redeploys). Their numbered
steps ("Every owner step, in order") are in git history (`7572efd`, tag
`docs-full-2026-12-06`). What recurs is above: the weekly check (step 7f), the sandbox rows
(step 11), the warnings. 7e (the purge's first run) was never recorded; the weekly check covers
it.

## Appendix: a new project from scratch

1. Create the project; `npx supabase link --project-ref <ref>`.
2. Enable `pg_cron` (dashboard → Integrations → Cron, or `create extension pg_cron with schema
   pg_catalog; grant usage on schema cron to postgres; grant all privileges on all tables in
   schema cron to postgres;`).
3. Apply 001–012 in order: `npx supabase db push --remote` on the empty history. If 012 stops
   with the message about the role, run 012 in the SQL Editor (role `postgres`) and record it
   (checklist step 6). Then "Verify the live schema".
4. Auth: turn off "Write audit logs to the database"; set up Apple and Google sign-in and the
   email decision (`docs/ACCOUNT_SPEC.md` §1); a custom mail sender before email sign-up.
5. Secrets, by name: `OPENAI_API_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_READ_KEY`,
   `REVENUECAT_DELETE_KEY`, `REVENUECAT_PROJECT_ID`, `APPLE_TEAM_ID`, `APPLE_SIWA_KEY_ID`,
   `APPLE_SIWA_PRIVATE_KEY`, `APPLE_CLIENT_ID`.
6. Deploy `coach`, `revenuecat-webhook --no-verify-jwt` and `delete-account`; point
   RevenueCat's webhook at the new URL with the secret; run each function's verify.
7. Point the app at it: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (EAS
   environment variables, the owner's).

## Notes for future schema changes

- The CHECKs in `001_predictions.sql` (the category check now in `006_custom_categories.sql`)
  mirror the union types in `src/types/index.ts` and the SQLite CHECKs in
  `src/db/migrations/`. All three move together.
- Stats (`user_stats`, `category_stats`) don't live here: they are derived from predictions
  and rebuilt on the phone by `recomputeForUser` after every pull (`src/supabase/sync.ts`).
- The app sends at most 100 rows per request (`src/supabase/sync.ts`,
  `src/analytics/flush.ts`), matching 011's limit; raise both together or neither.
