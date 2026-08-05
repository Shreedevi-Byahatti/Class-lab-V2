# 08 — Decisions and Sequence

**The working plan.** Everything here is a proposal awaiting Suneet's call; this
file is the one to argue with and then execute from. Keep it updated as things
ship — it is the folder's living index of *what we decided and why*.

---

## 1. Verify first (blocks several decisions)

**V1 — Was `012_paid_classrooms.sql` Phase C ever applied to production?**
Everything about per-lesson progress, paid classrooms, and module progress
depends on the answer, and it cannot be known from the repo.

```sql
select pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.student_progress'::regclass and contype = 'p';
```

`(student_id)` alone → **not applied**; it is the root cause of the demo-roam
data destruction (`03`), the paid lesson-2 overwrite (`05` A7), and unmeasurable
module progress (`07`). `(student_id, project_id)` → applied, and several
findings downgrade immediately.

---

## 2. Phase 0 — stop the bleeding (small, independent, ship now)

None of these need a strategic decision. All are Class A/B.

| # | Fix | Why | Source |
|---|---|---|---|
| P0.1 | Apply Phase C per-lesson PK (after V1) | ends silent progress destruction for demo roamers and paid students | `03`, `05` A7 |
| P0.2 | Reject client-written `ai_call` events | one student can currently kill the whole class's AI for 24h | `03` #F1 |
| P0.3 | Settle teacher text-AI reservations | chat/code/explain book $0 against the cap today | `03` #F2 |
| P0.4 | Entitlement check on the two student AI endpoints | locked lessons are unsaveable but fully spendable | `03` #F3 |
| P0.5 | Add the `comic-` clause to the workspace route gate | Grades 7-8 Python + AI spend reachable by any 6-year-old by URL | `03` |
| P0.6 | Timeout the AI paint call + don't burn an attempt on provider failure | today a fal wobble hard-locks every child out with no teacher override | `05` A1 |
| P0.7 | Distinguish 429 from 404 in `PlayPage` | a rate limit currently tells the teacher to destroy a working token | `05` B1 |
| P0.8 | Guard the student `api.ts` JSON parse | children see raw `Unexpected token '<'` parser errors | `05` A2 |
| P0.9 | Surface failed saves (toast + retry) | silent loss; the teacher sees the child as "active and stuck" | `05` A3 |

**Also cheap, high trust value** (`04` §3): write `token_expires_at` on mint;
enable RLS on `bug_reports`; stop returning the full class roster to every child;
sanitise the student image filename.

**Already-known production bugs** (from `07`, still live): room cards report
*unlocked* lessons as *completed*; `PARKED.md` says the flagship demo is parked;
`/rooms` has no student guard.

---

## 3. The five real decisions

**D1 — Where does course/grade tagging live?**
→ Proposal: on **enrollments** (learner × course), with a teaching-assignment
layer for teachers. Supersedes the earlier teacher-only recommendation in `07`.

**D2 — Does the catalog become data?**
→ Yes. It is the root cause of ten catalog gaps (`07` C1) *and* carries `price`
for the wallet (`06`) *and* kills the 84-reference hardcoding tax that makes
every lesson a code review (`02` §7). One artifact, three payoffs.

**D3 — Learner model: now or later?**
→ Proposal: **now**, expand-only. Nine problems collapse into it (`06` §1).

**D4 — Wallet: when do credits become real?**
→ After Learner, and only after the four money holes are closed (`06` §3).
Admin-granted grants first; payment provider later — matching
`cohort-experience-concept.md:106`.

**D5 — Sessions: model the scheduled class?**
→ Highest leverage for the *operation* (`02`), separable from monetization. The
client types already exist. Recommend third in line, unless delivery pain
outweighs revenue pain.

**Standing question — is the product 1:1 or classroom?**
75% of rooms are single-student while every room is stamped `kind:"group"`
(`01`, `02`). This is not a schema question, it is a product-identity question,
and it changes the roadmap more than any item above.

---

## 4. Proposed order of work

1. **V1 verification** (Suneet, 10 seconds).
2. **Phase 0** — one or two small PRs (me).
3. **ADR-002: Learner + Wallet** (me, reviewable before any SQL).
4. **Catalog-as-data (D2)** — unblocks the Phase-2 board *and* pricing.
5. **Learner migration** (expand-only, backfill 1:1, routes migrated gradually).
6. **Showcase flip** (`03` Phase 1) — capture primitive, share re-enable, route
   the parent brief, parent-framed play-link landing, fix Portfolio. This is the
   highest leverage-per-line in the codebase: the machinery is built and dark.
7. **Wallet + prices**, admin-granted first.
8. **Funnel instrumentation** — emit the 7 dead event types, nightly rollup, one
   ops page. Cheap, parallel, and it makes every later decision measurable.
9. **Sessions** (D5) and the 1:1 view, driven by the product-identity answer.

---

## 5. How to use this folder

- `01` is the evidence base — argue with the numbers first.
- `02`-`05` are the four teardowns (operating model · paid architecture · child
  data · reliability). Each ends with implications, not just findings.
- `06` is the proposed model, `07` the UI-layer gap audit, `08` (this file) the
  plan.
- **When something ships, update this file** — tick the Phase 0 row, record the
  decision made, and link the PR. This folder should stay the single place where
  "what we know and what we decided" lives.
