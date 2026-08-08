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
