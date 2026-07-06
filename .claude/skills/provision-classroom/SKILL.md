---
name: provision-classroom
description: Generate the SQL to provision a paid ClassLab classroom (or demo room) with N students for a teacher — mints real play-link tokens the exact way the app does, emits copy-paste SQL + play links. Use when asked to create a test/real classroom, add students via SQL, or hand a teacher a room.
---

# provision-classroom

Provision a classroom + students **via SQL** (the teacher UI only creates DEMO rooms — a
paid classroom needs `type='classroom'` + `module_id` + seeded `unlocked_projects`, which
the UI deliberately omits). Students have no login: their `/play/<token>` link IS the
credential. So the token must be minted the way the server mints it, or the link won't resolve.

## Ground truth (verify before trusting this)
- Token scheme — `api/_utils/tokens.ts`: `token = randomBytes(16).toString("base64url")`,
  `token_hash = sha256(token)` hex, `token_prefix = token.slice(0,6)`. playAuth looks up by
  `token_hash`, so hash MUST match.
- Student columns (NOT NULL): `class_id`, `name`, `token`, `token_hash` (006c sets not-null),
  `type` (default 'demo'), `grade` smallint 0–12 nullable. (`api/migrations/001_classroom.sql`, `006a`, `012`.)
- Class columns for a classroom: `type='classroom'`, `unlocked_projects text[]`, `module_id`
  (012), `project_id` = active lesson, `kind='group'`.
- **Invariant:** active lesson ∈ `unlocked_projects` (seed unlocked with the first lesson).
- **Phase C must be applied** (`STATE.md` migrations table) before a paid classroom advances
  past lesson 1, or advancing overwrites progress.

## Steps
1. **Mint tokens** — one per student, using the app's exact crypto (run locally, safe, no prod):
   ```bash
   node -e "const {randomBytes,createHash}=require('crypto');const t=randomBytes(16).toString('base64url');console.log('token='+t,'hash='+createHash('sha256').update(t).digest('hex'),'prefix='+t.slice(0,6))"
   ```
   Repeat per student. Never reuse tokens across students.
2. **Emit the SQL** (fill teacher email, room name, first lesson = `tiny-l1-signal`, module
   `coding-fundamentals`, and each student's minted values). Verify-teacher first:
   ```sql
   select id, email from public.teachers where email = '<TEACHER_EMAIL>';   -- expect 1 row
   ```
   Then create room + students in one CTE:
   ```sql
   with new_class as (
     insert into public.classes (teacher_id, name, kind, project_id, type, unlocked_projects, module_id)
     select id, '<ROOM NAME>', 'group', 'tiny-l1-signal', 'classroom', array['tiny-l1-signal'], 'coding-fundamentals'
     from public.teachers where email = '<TEACHER_EMAIL>' returning id
   )
   insert into public.students (class_id, name, token, token_hash, token_prefix, type, grade)
   select nc.id, s.name, s.token, s.token_hash, s.token_prefix, 'paid', s.grade
   from new_class nc cross join (values
     ('Test Kid 1','<TOKEN1>','<HASH1>','<PREFIX1>',1::smallint),
     ('Test Kid 2','<TOKEN2>','<HASH2>','<PREFIX2>',2::smallint)
   ) as s(name, token, token_hash, token_prefix, grade)
   returning id as student_id, class_id, name, token;
   ```
3. **Hand over the play links:** `https://<prod-url>/play/<TOKEN>` per student.
4. **Verify SQL** (roster is `type=paid`, one progress row per (student,lesson) after they play)
   and a **cleanup** `delete from public.classes where id='<class_id>'` (cascades).

For a **demo** room instead: `type='demo'`, drop `unlocked_projects`/`module_id`, students
`type='demo'`, any `project_id`.

Output the verify query, the CTE, the play links, and the cleanup — ready to paste. Do NOT
run it yourself (local `.env` = prod).
