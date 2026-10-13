# Batch 8.0 design: the buddy ledger, route and fake provider

Written 2026-10-13, before code, as CLAUDE.md asks for a contract and
data-model change. Source of truth for scope: `step-by-step.md` Part A2, A3, A5
and Part D batch 8.0, with ⟲R3 and ⟲R4; review `step-by-step-review-r3.md`
("ready to build 8.0 at the plan level").

**What 8.0 is:** server storage, a student route, a teacher deletion route, a
fake provider and fake moderation, the client mirror of the buddy ledger, one
packet and the exact L1-L3 case texts. **What it is not:** any lesson, board or
art; any recording; any paid or live AI call; any deploy. It is not live-AI
certified and not classroom-ready.

## Confidence block

**Verified (with source):**
- Student auth is a play token resolved to `StudentCtx` with `id`, `classId`,
  `teacherId` (`api/_utils/playAuth.ts:14-33, 106-115`).
- Teacher auth sets `req.userId` (`api/_utils/auth.ts:127-169`).
- The established pattern for an atomic, keyed, per-owner write is a
  `security definer` SQL function with `pg_advisory_xact_lock`
  (`api/migrations/021_student_credits.sql:73-115`), called through
  `supabaseAdmin.rpc` (`api/_utils/studentCredits.ts:57-79`).
- Route tests run the real router on express with the database replaced by an
  in-memory stand-in and a fetch guard that fails on any network call
  (`api/_routes/playCredits.test.ts:1-80`).
- Hourly AI counters are in memory (`api/_utils/limits.ts:39-40`), so they
  cannot enforce a class budget across instances.
- Per-lesson client ledgers ride the project progress blob and need explicit
  merge rules (`client/src/store.ts:1856-1889`, doodle at 1878).
- Postgres 16 binaries exist locally (`/opt/homebrew/opt/postgresql@16/bin`), so
  the migration can be rehearsed on a throwaway local database.

**Inferred (believed, not checked):**
- PostgREST passes `uuid`, `jsonb` and `text[]` RPC arguments the way it does
  for migration 021. The TypeScript ↔ RPC glue (`supabaseStore.ts`) can only be
  exercised against a real Supabase (staging), which 8.0 does not touch.
- An advisory lock per class is cheap enough for a classroom of about 30.

**Guessing (needs Suneet's OK before 8.2, not before 8.0):**
- The default cap numbers below (D5 sets the real ones).
- The UTC day boundary for "per day" caps (Indian classrooms are IST).

## Decisions

1. **The server is the authority for all buddy data.** Cards, conversations,
   turns, retry actions, facts and tombstones live in new tables. The client
   keeps a mirror (`client/src/lib/buddy/`) for display and offline-pending
   writes. **The buddy ledger never rides the project progress blob**, so child
   text is not copied into cloud-saved lesson state (A2 "Where text lives"),
   and the `...serverState` overwrite hazard in `store.ts` does not apply. The
   explicit merge rule is server snapshot ⇄ local mirror
   (`client/src/lib/buddy/mirror.ts`). `store.ts` is **not touched in 8.0**; the first
   board (8.1) wires the mirror into the store.
2. **The route is dark by default.** `BUDDY_MODE` unset or `off` answers 503
   `BUDDY_OFF`. `simulation` uses the fake provider and fake moderation and
   badges every reply `simulation`. `live` answers 503
   `LIVE_NOT_CERTIFIED`: there is no live provider in 8.0 and **no fallback to
   simulation** (P16). Merging this code therefore changes nothing a child can
   reach.
3. **Routes** (all Zod `.strict()`, so extra fields such as client history,
   system text or source text are rejected, P19):
   - `GET  /api/play/buddy/state`: the student's cards, conversations, turns,
     facts and current deletion generation, text removed where tombstoned or
     older than 30 days.
   - `POST /api/play/buddy/card`: save a card; mints a revision only when the
     fingerprint changes; applies D6 caps, input moderation and the lineage
     rule.
   - `POST /api/play/buddy/turn`: the ⟲R4 retry contract below.
   - `POST /api/play/buddy/facts`: notes, checks, test runs, cases,
     observations; field-classified; lineage rule; sentence ids must exist in
     the packet (P16).
   - `DELETE /api/buddy-teacher/students/:studentId/text`: teacher deletion
     (requireAuth; the teacher must own the student's class).
4. **Retry contract (⟲R4), exactly:**
   - The key is looked up **first**, before moderation, the head check or any
     template resolution.
   - Existing key: compare message (by digest), conversation (or `new`),
     card and `expectedHistoryHead` to the stored action. Any difference: 409
     `IDEMPOTENCY_CONFLICT`. Text removed: 409 `ACTION_EXPIRED`. Pending or
     unknown: 202 `ACTION_PENDING`. Finished: the **same saved outcome**,
     marked `replay: true`, carrying the original action and turn ids, even
     if the chat has advanced.
   - New key: input moderation, then one atomic reservation (SQL function /
     memory critical section) that checks the key is unused, no other action is
     in flight on the conversation (409 `ACTION_IN_FLIGHT`), the head matches
     (409 `STALE_CONVERSATION`), and the persistent caps (429 `LIMIT_REACHED`),
     then stores the immutable request snapshot with the **pre-call** head.
   - Completion is a compare-and-set from `pending` (or `unknown`): a late
     result cannot overwrite an abandoned or newer action. A provider deadline
     marks the action `unknown`; it is never sent to the provider twice. An
     unknown action older than 120 s is marked `abandoned` when the next action
     on that conversation asks, so a conversation cannot stay blocked forever.
5. **Deletion lineage (⟲R3).** A per-owner `generation` is bumped by every
   deletion under the owner's advisory lock. A card or fact write with
   `baseGeneration` older than the current generation whose lineage (the card
   and its `basedOn` ancestors, and the conversation) has a tombstone newer
   than `baseGeneration` is stored with **all personal-text fields removed**.
   Teacher deletion of a card also removes the text of its descendants and of
   facts on them; deletion of a conversation removes its turns, the cached
   request text of its actions and the quoted spans of facts that point at it.
   Nothing compares against deleted words.
   **Tightened after the adversarial review:** after ANY newer *teacher*
   deletion a stale write keeps no child text, linked or not (retention
   tombstones keep the precise lineage); a deletion abandons any in-flight
   action it touches and completion refuses removed text, so a finishing reply
   can never write deleted words back; a `baseGeneration` ahead of the server's
   is refused (409 `BAD_GENERATION`); a card fingerprint (a hash of the
   wording) is replaced by `removed:<id>` when the wording goes.
6. **Retention (D4).** Text older than 30 days is never served or sent to a
   provider (read-time guards) and is tombstoned by `buddy_expire_text()`
   through `expireBuddyText()`. It is **not** run from a child's request (the
   review showed that made deletion depend on traffic and put a multi-student
   lock in a child's request). **A daily scheduled job must call it before any
   live child use: an 8.2 blocker.** Replay of an expired action: 409
   `ACTION_EXPIRED`.
7. **Caps (D5 sets the numbers).** Counted from `buddy_actions` inside the
   reservation, per student and per class, per UTC day: turns and cents.
   Defaults: student 40 turns / 20 cents, class 800 turns / 400 cents
   (`BUDDY_*` env vars). The fake provider costs 0 cents unless a test sets
   `BUDDY_SIM_COST_CENTS`.
8. **Fake moderation is a stub, not a safety system.** It is keyword and
   pattern rules that make the nine D3 cases testable. Its false positives and
   negatives are not measured. The real service is D3, chosen before 8.2.

## Schema (migration 022, pure expand)

`buddy_owners`, `buddy_cards`, `buddy_conversations`, `buddy_turns`,
`buddy_actions`, `buddy_facts`, `buddy_tombstones`, `buddy_safety_events`;
functions `buddy_save_card`, `buddy_insert_fact`, `buddy_reserve_action`,
`buddy_complete_action`, `buddy_delete_text`, `buddy_expire_text`. RLS on with no
policies; functions executable by `service_role` only. Foreign keys cascade
from `students`, so deleting a student deletes their buddy data (D4).
Rollback: drop the functions, then the tables (written in the migration
header). A code rollback does not undo the migration; the tables are unused by
any other code.

## What is deliberately left for later

- Teacher **viewing** of submitted work (D9, before L4).
- The live provider, real moderation, recordings and their manifest capture
  (8.2).
- Wiring the client mirror into `store.ts` and any UI (8.1).
- Packets 2 and 3 (water cycle, light) and L4-L8 cases (8.3-8.4). **R7 uses
  the plants packet**: A5 item 2 already names "plants-with-conflict"; the
  matrix's "water cycle p1-conflict" contradicted it and would need a second
  packet in 8.0.

## Deviations from the plan text (decided while building, 2026-10-13)

- **R6 (L2 "Two Asks That Clash").** The A5 matrix puts the clash in the
  *request* and offers three *card* fixes, so a fixed card would still be sent
  a clashing request. Built instead: the clash is in the practice card's task
  wording (`pc-l2-clash`), the request is neutral ("Can you help me learn
  about roots?"), and R6a-c are the three repaired cards with that same
  request.
- **R7 (L3 "Two Notes Disagree").** Uses the plants packet's planted practice
  copy (`plants-conflict@p1`, sentence S5B), as A5 item 2 says, not the
  matrix's "water cycle p1-conflict", which would need a second packet in 8.0.
  The request is "How does water get from the roots to the leaves?".
- **The L1-L3 case manifest** (`l1-l3-cases-manifest.json`, 16 recordings,
  none captured) is generated by `api/_buddy/manifest.ts` and drift-checked in
  `content.test.ts`. R11 and R18 (static fixtures) are L4/L8 and not in it.
- **Learner-test purpose** (L8) is not in the ⟲R4 request shape, which lists
  exactly five fields; every 8.0 conversation is `purpose: "project"`. 8.5
  adds the purpose when the L8 board exists.

## Verification (2026-10-13, this worktree, fake provider only, no network)

| Gate | Result |
|---|---|
| `pnpm typecheck` (api + client) | exit 0 |
| `pnpm -F @class-lab/api test` (all api suites, incl. the existing ones: P20) | 117/117 pass |
| of which `_buddy/buddy.routes.test.ts` (R4, D3 ×9, A2, P14-P19, 11 + 4 review regressions) | 47/47 |
| of which `_buddy/content.test.ts` (packet, cases, manifest drift, D3 copy, P19 escaping) | 10/10 |
| `pnpm test:client` (all client suites + `lib/buddy/mirror.test.ts` 8/8) | 223/223 pass |
| `pnpm validate:lessons` | all 63 projects valid |
| `pnpm build` | built |
| `node scripts/check-api-esm-imports.mjs` | every relative specifier has an extension |
| `tsc --module nodenext --moduleResolution nodenext` | exit 0 |
| Compiled boot (`scripts/buddy-sql/esm-boot.mjs`, real HTTP) | ESM BOOT OK, 8/8 |
| Migration 022 on a LOCAL throwaway Postgres 16 (`scripts/buddy-sql/run-rehearsal.sh`) | applies, re-applies; 60/60 behaviour assertions; 7/7 two-session races |

One combined api-test run early on failed most buddy route tests and its error
was not captured. A probable cause (the test read the server port before
`listen` had bound it) was fixed; every run since (12+) passed. Cause not proven.

## Adversarial review (Gate C critic pass, 2026-10-13)

A separate reviewer read the real files and reported 16 findings; each fixed one
has a failing-first regression test (route and SQL).

| # | Finding | Disposition |
|---|---|---|
| 1 | High: a deletion during an in-flight or unknown turn let the finishing reply write the deleted text back | Fixed: deletion abandons in-flight actions; completion refuses removed text |
| 2 | Production `/state` read the generation in parallel with the rows | Fixed: generation first |
| 3 | Card wording past 30 days was sent to the provider | Fixed |
| 4 | A client `baseGeneration` above the server's skipped the lineage rule; >2^31 → 500 | Fixed: 409 `BAD_GENERATION`; schema max int32 |
| 5 | Expiry depended on traffic; multi-student locks in a child's request; deadlock claim false | Partly: sweep out of the request path, fixed lock order, header corrected. **Daily job = 8.2 blocker** |
| 6 | Production reads silently capped at 1000 rows | Fixed: paged reads |
| 7 | The card fingerprint kept a guessable hash of deleted wording | Fixed: replaced on removal; withheld in `/state` |
| 8 | A check claim was compared against expired text | Fixed |
| 9 | Uppercase ids broke exact retries in production | Fixed: ids normalised |
| 10 | Late replies after a deadline probably never land on serverless | Accepted and documented: the 120 s abandonment covers it; late provider cost is not recorded (8.2) |
| 11 | Provider failures use up the daily turn cap | Accepted on purpose: caps count provider calls, which cost money even when they fail |
| 12 | Lineage gaps (unlinked notes, `basedOn: null`) | Fixed: any newer teacher deletion strips a stale write |
| 13 | Distress text on a reused key got a bare 409 | Fixed: still screened, help path returned, no call |
| 14 | NUL characters and a foreign id gave 500 | Fixed: 400 / 409 `ID_IN_USE` |
| 15 | The global error handler logged malformed bodies (possible child text) | Fixed: `entity.parse.failed` → 400, not logged. **Touches every route** (was a 500) |
| 16 | Client mirror: replay placement, no owner id | Fixed: server `seq`; one mirror per student |

## Codex review of `9b3660ca` (2026-10-13)

| Severity | Finding | Fix (failing-first test) |
|---|---|---|
| High | Card deletion left in-flight replies on that card's conversations running; a reply could repeat the deleted wording | Card deletion now covers every conversation run on the card or its descendants: in-flight actions abandoned, turn text, cached request text and quoted spans removed (route test + 4 SQL assertions) |
| High | "Option ids" (`choices`, `reasonId`, `scenario`, `items`) accepted any slug, so a child could store text such as `home-42-lake-road` in permanent data | Server-owned catalogs in `content.ts` (`NOTE_CHOICES`, `CHECK_REASONS`, `CASE_SCENARIOS`, `OBSERVATION_ITEMS`); anything else is a 400 (route test). The guard is in the service; the database stores only what the service passes, so there is no separate SQL test for it |
| Medium | A test run with `operationalStatus: "timeout"` could carry a `met` result | A non-`ok` run must have no rule results and no spans: 400 `OPERATIONAL_FAILURE_UNJUDGED` (route test) |

## Not run here, and what is left

- **Unrun Gate C steps:** migration rehearsal on **staging** Supabase, schema
  diff vs prod, preview `verify-release`, a human review. The SQL was
  rehearsed only on a local Postgres with stub `students`/`classes`.
- **Untested glue:** `supabaseStore.ts` ↔ PostgREST (argument passing, paging,
  `text[]`) can only be exercised against a real Supabase.
- **AI gate:** fake-provider contract checks only. No real model, no real
  moderation, no child-safety or quality eval of model output, no cost eval.
  The fake moderator is a keyword stub with unmeasured error rates.
- **Before live (8.2):** D1 provider, D3 moderation vendor and policy owner,
  D5 cap numbers, the daily retention job, late-cost accounting, recordings.
- **Rollback:** the route is dark unless `BUDDY_MODE=simulation`; reverting the
  code removes the routes; the migration's own header lists the drops (they
  delete all Module 8 buddy data and nothing else). A code rollback does not
  undo the migration.

**Not live-AI certified. Not classroom-ready.**
