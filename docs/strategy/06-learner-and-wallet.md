# 06 — The Learner and the Wallet (the proposed model)

**Status: proposal, not a decision.** This is the shape the six audits converge
on. It is written to be argued with, then turned into ADR-002 before any SQL.

---

## 1. Why one model answers six separate problems

Every finding in this folder traces back to two absences. Not features — *nouns*
the system has never had.

| Problem (source doc) | Root absence |
|---|---|
| Same child in coding + math = two identities that evict each other (`03`) | no **Learner** |
| 122 duplicate names; progress abandoned every new room (`01`) | no **Learner** |
| Room reuse impossible → 724 rooms, continuity severed weekly (`02`) | no **Learner** / no **Session** |
| Trial outcome unrecorded; conversion orphans the trial history (`02`) | no **Learner** / no **Session** |
| Parent has no identity, no view, no consent home (`03`, `04`) | no **Learner** |
| Erasure request = hand-written SQL across 5 tables + a bucket (`04`) | no **Learner** (nothing *owns* the data) |
| Credits are devtools-editable theater (`03`) | no **Wallet** |
| No per-lesson pricing, top-up, or entitlement-by-purchase (`03`) | no **Wallet** |
| Cross-sell structurally impossible (`03`) | no **Learner** (no one to target) |

**Two nouns. Nine problems.**

---

## 2. The Learner

### The idea

Today `students` is simultaneously *a person*, *a roster entry*, and *an access
credential* — one row doing three jobs, scoped to one class, cascade-deleted with
it (`001_classroom.sql:40-47`).

Split it:

- **`learners`** — the person. Name, grade, optional parent contact, consent
  state, created once, never tied to a room.
- **`enrollments`** — the relationship. `learner_id × class_id × course`, with
  its own play token. This is what `students` becomes.
- Progress, XP, portfolio, wallet, and consent hang off the **learner**.
- Rooms and classes stay exactly as they are.

### What it unlocks immediately

- **Dual enrollment**: coding *and* math side by side, one identity, one session
  — instead of two tokens that evict each other in localStorage.
- **Cross-sell targeting**: "this learner has coding, not math" becomes a
  query. Today it is unanswerable (`03`).
- **Continuity across rooms**: the weekly new-room pattern (`02`) stops
  resetting the child to zero — the 122 duplicate names become one learner each.
- **Trial → paid without amnesia**: conversion keeps the trial's work, which is
  the most persuasive artifact in the renewal conversation.
- **A parent to talk to**: consent, progress emails, and the showcase loop all
  need a person to attach to.
- **Tractable erasure**: one owner for the graph (`04` F1).

### Migration shape (expand-only, additive)

1. Create `learners` + `enrollments`; backfill one learner per existing student
   row (identity mapping, zero behavior change).
2. Views/aliases so existing queries keep working while routes migrate.
3. Migrate reads route by route; `students` becomes a compatibility view last.

**Deliberately deferred:** merging the 122 duplicate names into single learners.
That is a data-cleanup project with judgment calls ("is this the same Priyanka?")
— do it after the model exists, with a human in the loop, never as part of the
migration.

---

## 3. The Wallet

### The idea

Today the client knows *credits, wallets, lessons*; the server knows *cents,
teachers, caps*. **Nothing in `api/` has ever heard the word "credit"** (`03`).
Balances live in a child's localStorage and are editable three ways.

Make the server authoritative:

- **`wallets`** — `learner_id`, `balance`, updated only by ledger writes.
- **`wallet_ledger`** — append-only: `delta`, `reason` (`grant` / `lesson_unlock`
  / `ai_spend` / `topup` / `refund`), `ref` (lesson or op id), `idempotency_key`.
  Balance is a materialized sum, never a free-floating number.
- **Debit at the server**, behind the existing idempotency middleware — whose
  own header comment already anticipates exactly this
  (`idempotency.ts:8-10`), and which needs one fix first: it keys on
  `req.userId`, `undefined` for students (`05` A4).
- **Client credits become a read-only view** of the server balance.
- **Price moves onto catalog data** — the same artifact as the Phase-2
  catalog-as-data decision (`07` D2). One build, two needs.

### What must be true before credits are money

From the abuse surface in `03`, in order:

1. **Reject client-written `ai_call` events** — today any student can forge one
   and exhaust the teacher's shared $6/day cap for the whole class.
2. **Meter teacher text-AI** — `reserveTeacherAi(userId, 0)` with a discarded
   settle handle books $0 today (`ai.routes.ts:16`).
3. **Entitlement checks on the AI endpoints**, not just on progress save — a
   locked lesson is currently unsaveable but fully *spendable*.
4. **Move spend counters out of per-instance memory** (`05` B4), or accept that
   every cap is `cap × N instances`.
5. Only then: real balances, real prices, real top-ups.

### Staging (matches your own prior thinking)

`docs/paid-experience/cohort-experience-concept.md:106` already recommends:
*"Subscription can start as a simple entitlement flag (admin-granted) — real
billing/Stripe is a separate, later track."* That is the right call. Wallet +
ledger + admin-granted grants first; a payment provider only once the ledger has
been running honestly for a while.

---

## 4. What about the Session?

`02` argues for a third noun — **`sessions`** (room × scheduled_at × taught_at ×
attendees × outcome) — and the client types for it already exist and are already
unrendered (`api.ts:541-548`).

It is genuinely the highest-leverage addition for the *operation* (today's
classes, reuse, attendance, trial outcomes, ops reporting all at once). But it is
**separable** from Learner/Wallet, and it serves the delivery team rather than
the monetization path. Recommendation: **Learner first** (it unblocks the most),
**Session second**, **Wallet third** — unless the business needs credits sooner,
in which case Learner → Wallet → Session.

---

## 5. What this explicitly does *not* require

To keep the blast radius honest:

- **No change to rooms/classes.** They keep their shape, their tokens, their
  routes.
- **No change to the lesson engine, stages, or content schema.**
- **No payment integration** in the first phase.
- **No big-bang cutover.** Every step is expand-only and reversible until the
  compatibility views are dropped — which should be the *last* step, months
  later.

---

## 6. Open questions for ADR-002

1. Does a **parent** get their own auth account, or is the parent just contact
   fields on a learner (plus magic-link views)? Cheapest useful version is
   almost certainly the latter.
2. Is the wallet **per learner** or **per parent/family**? Family wallets are
   friendlier to sell but harder to reason about with siblings.
3. Do credits **expire**? (Affects ledger design; easier to add now than later.)
4. What happens to a learner's balance when an **enrollment ends**?
5. Does the **school/org** ever hold the wallet instead of the family (B2B vs
   B2C)? `organizations` exists and is unused (`02` §6) — this decides whether
   it stays unused.
6. **Consent model**: who grants it, what does it gate, and is it per-course?
   (`04` F8 — there is no consent capture anywhere today.)
