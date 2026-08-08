# Supabase production ground truth — 2026-08-07 (read-only introspection)

Source: PostgREST OpenAPI spec + per-table exact counts + targeted value-distribution
reads. NO writes performed. Full machine dump: `schema.json` beside this file.

## Tables, rows, primary keys

| table | rows | PK | API refs | verdict |
|---|---|---|---|---|
| students | 1043 | id | 10 | LIVE |
| library_assets | 426 | id | 9 | LIVE |
| student_progress | 875 | **(student_id, project_id) COMPOSITE** | 8 | LIVE |
| classes | 797 | id | 8 | LIVE (this is "rooms") |
| teacher_invites | 219 | email | 7 | LIVE |
| student_events | 5384 | id | 7 | LIVE (telemetry) |
| project_states | 227 | id | 4 | LIVE (sandbox saves) |
| teachers | 120 | id | 3 | LIVE |
| room_teacher_progress | 670 | (room_id, teacher_id) | 3 | LIVE |
| idempotency_keys | 0 | key | 3 | WIRED BUT EMPTY — code path never fires |
| post_reads | 32 | (teacher_id, post_slug) | 2 | LIVE (whats-new acks) |
| user_profiles | 220 | id | 1 | LIVE — but created only in LEGACY migrations dir |
| bug_reports | 79 | id | 1 | LIVE |
| audit_events | 261,451 | id | 1 | WRITE-ONLY log, no reader, growing unbounded |
| organizations | 5 | id | 0 | **DORMANT SKELETON** (soft-delete cols ready) |
| org_memberships | 5 | (org_id, user_id) | 0 | **DORMANT SKELETON** |
| projects (DB) | 1 | id | 0 | **STILLBORN catalog-in-DB** (robo-big-day-out, 'published', 2026-06-15) |
| people | 1163 | none (VIEW, from 006d) | 0 | admin roster view |
| student_progress_backup_20260706 | 215 | none | 0 | BACKUP — drop candidate |
| student_progress_bak_013 | 242 | none | 0 | BACKUP (from 013) — drop candidate |

## Q1 ANSWERED: migration 012 Phase C (per-lesson composite PK) **WAS APPLIED**
`student_progress` PK is `(student_id, project_id)`. The one-way door is behind us.
`student_progress` also already has: `room_id -> classes.id`, `completed_task_ids[]`,
`blocks_by_task jsonb`, `version int`, `completed_at`. Per-lesson progress infra EXISTS.

## Value distributions (the type system that already exists)

- `classes.kind`: {'group': 797} — SINGLE-VALUED, dormant column.
- `classes.type`: {'demo': 794, 'classroom': 3} — the paid concept exists; 3 real
  classroom rows (the July test classrooms). API maps 'classroom' -> client "paid".
- `classes.module_id`: set on some rows, value 'coding-fundamentals' — a module
  concept was already seeded.
- `classes.organization_id`: SET on some rows, multiple distinct org uuids — the
  dormant org layer is partially wired from the classes side.
- `students.type`: {'demo': 995, 'paid': 5} (+43 null) — the 5 paid are July test kids.
- `students` also has: `grade smallint`, `token_hash/prefix/expires_at` (hashed-token
  auth infra), soft-delete cols.
- `user_profiles.role`: {'teacher': 219, 'admin': 1}. Also holds per-user `fal_key`,
  `openai_key`. NOTE: 220 user_profiles vs 120 teachers — two identity tables, 100
  profiles have no teachers row.
- `teachers`: THIN (id, email, display_name, created_at). No course, no grade, no org.
- `teacher_invites`: email PK, `sent_at`, `send_error`, `claimed_by` (delivery
  tracking from 015).

## Drift & hygiene facts

- `user_profiles` exists ONLY in the legacy `migrations/` dir (002) — a fresh apply of
  `api/migrations/` alone fails. Known CLAUDE.md gotcha, confirmed still true.
- Two backup tables total 457 rows; neither in any migrations dir.
- `audit_events` at 261k rows with zero readers is an unbounded append log.
- `people` view created in `api/migrations/006d_role_backfill.sql`.
- Org layer (006a) created organizations/org_memberships/projects(DB)/audit_events/
  idempotency_keys — of those five, only audit_events is written and NONE are read.

## What does NOT exist anywhere

- No course/subject field on any table or in the lesson JSON schema.
- No teacher→course entitlement of any shape.
- No module table (module_id on classes points at nothing).
- No curriculum/catalog table in real use (DB `projects` is 1 stillborn row;
  the real catalog is `client/src/data/projects/index.json` + hardcoded
  `PROJECT_OPTIONS` in NewRoomDialog.tsx with display-string course labels).

---

## Addendum — P0.1 measurements (2026-08-07, read-only)

### A6.1 · project_id distribution — the v2-slug risk is MEASURED AWAY
Zero `robo-big-day-out-v2` rows in `classes` (809 rows — **+12 since introspection hours
earlier; the product is live and creating rooms**), `student_progress` (875), or
`room_teacher_progress` (681→670 at introspection). The 005 backfill evidently ran.
Remaining landmine: the `classes.project_id` column DEFAULT is still the v2 slug — any
future insert omitting project_id would resurrect it. A6.3 shrinks to: **drop the DEFAULT**
(plus guard in code); no data migration needed.

Distributions (top): classes = robo-big-day-out 687 · world-cup-penalties 100 ·
robo-junior 10 · archery-game 9 · tiny-l1 2 · tiny-l4 1. student_progress adds
pizza-fractions 39. `unlocked_projects` arrays reference tiny-l1/l2/l3/l4 only.

### Canary fixtures (the July 6 test cohort) — designated
Classrooms (stay `type='classroom'` — the only paid-shaped rows in prod; P6 smoke needs them):
- `117827b1-fea8-4b4d-a2e2-7285af169251` "Test Classroom" (tiny-l4-events)
- `28c6ce5f-468f-42a2-89a1-57008edf780e` "Test Classroom (Vineet)" (tiny-l1-signal)
- `1efa49ff-9e4f-4dbe-a12f-ddd0db8a57d6` "Test Classroom (Preeti)" (tiny-l1-signal)

Students — EXCLUDED FROM METRICS BY THIS DOCUMENTED ID SET (not a DB flag: `students.type`
has a `demo|paid` CHECK constraint, so no prod write is needed; these are the July rows that
polluted paid metrics):
- `233d9e5e-e934-4ea3-9295-3a9fcae2734a` Test Kid (g1) · `b4e71a01-0cb2-477f-b238-380bbd822363`
  Test Kid 1 (g1) · `28c5f14c-dc80-4c9b-83e7-4f6c432c045e` Test Kid 2 (g2) ·
  `414a664e-69f9-40f2-9c02-bfe17d61077b` Test Kid 1 (g1) · `ab13638d-40c4-416c-8102-0b1b400ea169` Test Kid 2 (g2)

Design note (refines the plan text): students get `type='test'`; classrooms keep
`type='classroom'` with their ids as repo constants — inventing a third value in the
demo/paid axis for classes would change how those rooms render for the two real teacher
accounts involved, for zero exclusion benefit the constants file doesn't already give.

### Pending numbers only the dashboard can give (Suneet)
Plan tier · Realtime peak concurrent connections · table sizes (paste-ready SQL below).

---

## Addendum — A7 platform envelope, MEASURED (2026-08-07)

**Tier:** Pro (confirmed — org badge + Pro-only reports visible). **Region:** prod is
`ap-northeast-1` (Tokyo) — SAME as staging, so rehearsal timings transfer. **Compute:**
NANO (t4g.nano); at rest CPU 5%, RAM 60%, disk 25%, 18/60 DB connections, 99.9% success
over 82k req/24h. **Realtime cap on Pro = 500 concurrent** (vs 200 Free) ≈ ~20 concurrent
25-kid classes before the wall — relaxed from the audit's Free-tier worry, still the first
ceiling to watch.

### Table sizes — the audit log IS the database
| table | total | note |
|---|---|---|
| **audit_events** | **146 MB** | **89% of the entire DB** — reader-less write-only log; 72MB of that is indexes on a table nobody reads |
| student_progress | 8.2 MB | the real workhorse |
| room_teacher_progress | 2.3 MB | |
| student_events | 1.5 MB | |
| student_progress_bak_013 / _backup_20260706 | 1.4 + 1.3 MB | dead backups (drop P9) |
| everything else | <1 MB each | |

**Live data excluding the dead audit log + backups ≈ 15 MB = 0.19% of Pro's 8 GB.**
Storage is a non-issue for years; the proof dossier's "scale is not the architecture"
holds with numbers. The ONE oversized thing is self-inflicted: the reader-less audit log.

### What this sharpens
- **P1's audit_events work (A5) is now clearly the highest-value hygiene item** — silencing
  the 3 autosave writers + retention-deleting non-policy rows + the `(action, at desc)`
  index reclaims ~146 MB AND makes the table usable as the P0.4 policy sink (we're about to
  become its first reader, so an index it never had matters).
- Backups reclaim only ~2.7 MB — so the P9 drop is about hygiene/exposure, not space.
