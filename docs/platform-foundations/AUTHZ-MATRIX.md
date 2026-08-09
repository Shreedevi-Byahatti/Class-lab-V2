# Authorization matrix (P0.6, amendment B2)

Every route that reads or mutates `classes` / `students` / `student_progress` /
`room_teacher_progress`, mapped across the four controls. **Fail-closed rule:** any cell
marked ❌TBD is treated as "deny / not-yet-built" and must be resolved deliberately by the
phase that owns it — never left ambiguous. Verified against prod HEAD, 2026-08-07.

Controls:
- **AuthN** — is the caller authenticated? (`requireAuth` teacher JWT · `requireStudent` play-token)
- **Owner-scoped** — does the query filter by the caller's `teacher_id`/`user_id`/`student_id`?
  (service-role bypasses RLS, so this filter IS the tenant boundary — CLAUDE.md §5)
- **Admin gate** — restricted to admins where policy requires (D4: classroom creation)
- **Entitlement** — does the caller hold the course? (P6; nothing enforces this yet)

## rooms.routes.ts  (`router.use(requireAuth)` — all routes authenticated)
| Route | AuthN | Owner-scoped | Admin gate | Entitlement | Notes |
|---|---|---|---|---|---|
| GET `/` (list rooms) | ✅ | ✅ `teacher_id=userId` | n/a | n/a | R10 completedLessons mislabel (P7) |
| POST `/` (create room) | ✅ | ✅ sets `teacher_id=userId` | ❌**P1** for `type:"classroom"` (CF-8) | ❌**P6** (course of projectId) | the two real gaps live here |
| GET `/:id` | ✅ | ✅ `ownedRoom` | n/a | n/a | |
| POST `/:id/students` | ✅ | ✅ `ownedRoom` | ❌**P3** non-admin on classroom (CF-4) | — | B2: roster-add on paid rooms |
| POST `/:id/students/:sid/regenerate` | ✅ | ✅ `ownedRoom`+`class_id` | — | — | token regen (P9 UX note) |
| POST `/:id/archive` | ✅ | ✅ `teacher_id=userId` | ❌**P3** non-admin on classroom | — | |
| POST `/:id/lesson` | ✅ | ✅ `ownedRoom`+`teacher_id` | — | ❌**P6** | owning-teacher control (correct) |
| POST `/:id/unlock` | ✅ | ✅ `ownedRoom`+`teacher_id` | — | ❌**P6** | owning-teacher control (correct) |
| GET `/:id/students/:sid` | ✅ | ✅ `ownedRoom`+`class_id` | — | — | |
| GET `/:id/me/progress` | ✅ | ✅ `room_id`+`teacher_id` | — | — | teacher rehearsal |
| PUT `/:id/me/progress` | ✅ | ✅ `room_id`+`teacher_id` | — | — | idempotency() wrapped |

## state.routes.ts  (`requireAuth` per route — personal sandbox)
| Route | AuthN | Owner-scoped | Notes |
|---|---|---|---|
| GET `/` · GET `/:projectId` · PUT `/:projectId` | ✅ | ✅ `user_id=userId` on every query | wipe-guard (P1) applies to PUT |

## play.routes.ts  (`requireStudent` play-token — the child's own session)
| Route | AuthN | Owner-scoped | Notes |
|---|---|---|---|
| POST `/hello` | token-issue | resolves the caller's own session | PLAY_HELLO rate-limit (ops) |
| POST `/ping` · GET `/progress` · PUT `/progress` | ✅ | ✅ `student_id=req.student.id` | PUT already checks paid-unlock (play.routes.ts:146) — canonicalize (P4/A6.2) |
| POST `/event` · `/report` · `/ai/image` · `/ai/chat` | ✅ | ✅ own student | AI behind spend caps (limits.ts) |

## The four decisions this forces (fail-closed until answered)
1. **Null-course semantics** — a projectId with no course mapping: entitlement check
   returns **deny** (fail-closed), logged, until every live id is mapped (P2/P6).
2. **Classroom roster/archive by non-admin** — **deny** on `type='classroom'` rooms for
   non-admins (P3 adds the 403; today JSX-only, CF-4).
3. **P7 bulk rollups** — the one query that CANNOT use `ownedRoom` (it spans a cohort).
   A single missing `teacher_id`/scope filter there is a cross-tenant child-data leak
   under the service-role key. **Must** carry an explicit scope + a dedicated review. ❌TBD → P7.
4. **Default entitlement** — until P6 backfills grant-all-120, the check is **log-only**
   (never denies); after backfill + soak, unentitled = **deny**. Never default-open post-flip.

## Standing posture (good news)
Ownership scoping is already correct on **every** existing route — `teacher_id`/`user_id`/
`student_id` filters are present throughout, so the tenant boundary holds today. The only
open holes are the two the plan already targets (admin gate → P1, entitlements → P6) plus
the future P7 rollup query. No route is missing its owner filter.
