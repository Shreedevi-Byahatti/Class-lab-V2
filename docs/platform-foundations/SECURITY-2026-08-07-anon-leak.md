# Security finding — public anon key could read 3 tables (2026-08-07)

**Found:** during P0, probing prod with the **public anon key** (the one that ships in
the client JS bundle — anyone can extract it). Supabase's own advisor flagged the same
under "RLS Disabled in Public".

**Severity:** medium. Child-data-adjacent but pseudonymous; the leaky rows carry
`student_id` UUIDs + progress JSON, **not** names or emails (those live in `students`,
which is protected). No live app table leaked.

## Exposed (readable by anyone with the anon key)
| table | rows | contents |
|---|---|---|
| `student_progress_backup_20260706` | ~215 | child progress + student UUIDs (dead backup) |
| `student_progress_bak_013` | ~242 | same (dead backup) |
| `bug_reports` | ~79 | user-submitted bug content |

## Verified safe (RLS on, anon gets `[]`)
students · student_progress · room_teacher_progress · student_events · teachers ·
teacher_invites · user_profiles · classes · organizations · org_memberships ·
project_states · library_assets · audit_events · post_reads · idempotency_keys.
(`people` is a view; anon gets a permission error, not data.)

## Fix — `api/migrations/017_rls_close_public_leaks.sql`
`enable row level security` on the three tables. RLS-on with no policy = deny-all to
anon; the service-role app **bypasses RLS**, so nothing in the product changes.

**Verified safe before recommending:**
- `bug_reports` written only by `supabaseAdmin` (service role), `api/_utils/bugReport.ts:62`.
- backup tables referenced nowhere in client/api/scripts.
- client makes zero direct anon table reads (everything goes through the API).

**Rehearsed on staging** (on `platform_flags`): before → anon reads; after enable → anon
`[]` + service-role still reads; disable → anon reads again (reversible); re-enable → secure.

Also folded into `016_platform_flags.sql`: RLS enabled on the new `platform_flags` table so
it isn't a fresh instance of the same leak.

## Status
- [ ] **Suneet: hand-apply `017` to prod** (3 lines; non-destructive; reversible). Recommended today.
- [ ] Re-run the anon sweep after applying → all three flip to `[]`.
- The two backup tables remain slated for DROP in P9; 017 secures them until then.

## RESOLVED 2026-08-07
017 hand-applied to prod by Suneet. Independently verified from the client side:
all three tables now return `[]` to the public anon key; the `students` control
table stays protected. Leak closed. (Backup tables still slated for DROP in P9.)
