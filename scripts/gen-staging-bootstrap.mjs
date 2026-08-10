#!/usr/bin/env node
/**
 * gen-staging-bootstrap.mjs — emit ONE ordered SQL script that brings a FRESH,
 * empty Supabase Postgres (a new staging DB) up to prod-parity schema.
 *
 *   node scripts/gen-staging-bootstrap.mjs > bootstrap-staging.sql
 *   node scripts/gen-staging-bootstrap.mjs path/to/out.sql
 *
 * Then paste the output into the STAGING project's Supabase SQL Editor and Run.
 * (There is no psql/pg in this repo; hand-apply in the SQL Editor is how every
 *  migration file says to apply it — CLAUDE.md §3.)
 *
 * The ORDER + the two edits below were derived by reading all 21 migration files
 * (both dirs) and verified against the source:
 *   • migrations/002_user_profiles.sql:4 is the ONLY create of user_profiles, and
 *     api/migrations/006a:132-137 ALTERs it → the two legacy files must lead.
 *   • 006c_tighten.sql is QUARANTINED ("DO NOT APPLY", 006c:1) → EXCLUDED.
 *   • 012 Phase C (the PK swap) is commented out in-file → runs A/B only (safe).
 *   • 006b/006d are SELECT-driven backfills → no-op on an empty DB.
 *   • 017:33-34 enable RLS on two prod-only backup tables that DON'T exist on a
 *     fresh DB → they'd abort the script; we comment those two lines out and keep
 *     :35 (bug_reports RLS, which does exist via 008).
 *
 * Idempotent source: every file uses `if not exists` / `on conflict` / guarded
 * DO-blocks, so re-running the whole script after a fix is safe.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Fresh-apply order (20 files). 006c is intentionally absent (quarantined).
const ORDER = [
  "migrations/001_class_lab_schema.sql",
  "migrations/002_user_profiles.sql",
  "api/migrations/001_classroom.sql",
  "api/migrations/002_rooms.sql",
  "api/migrations/002_slug_rename_robo.sql",
  "api/migrations/003_blocks_by_task.sql",
  "api/migrations/004_library_and_states.sql",
  "api/migrations/005_completed_at_and_slug_fix.sql",
  "api/migrations/006a_org_projects_audit.sql",
  "api/migrations/006b_backfill.sql",
  "api/migrations/006d_role_backfill.sql",
  "api/migrations/007_user_profiles_role_default_fix.sql",
  "api/migrations/008_bug_reports.sql",
  "api/migrations/012_paid_classrooms.sql",
  "api/migrations/013_student_progress_room_id.sql",
  "api/migrations/014_post_reads.sql",
  "api/migrations/015_invite_delivery.sql",
  "api/migrations/016_platform_flags.sql",
  "api/migrations/019_audit_events_hygiene.sql",
  "api/migrations/017_rls_close_public_leaks.sql", // patched below
];

// 017 patch: comment the two ALTERs that target prod-only backup tables absent
// on a fresh DB (would raise "relation does not exist" and abort the batch).
function patch017(sql) {
  const re = /^(\s*alter table public\.student_progress_(?:backup_20260706|bak_013)\s+enable row level security;)\s*$/gim;
  let hits = 0;
  const out = sql.replace(re, (_m, stmt) => {
    hits++;
    return `-- [staging-bootstrap] skipped — backup table absent on a fresh DB:\n-- ${stmt.trim()}`;
  });
  if (hits !== 2) {
    console.error(`✗ 017 patch expected 2 backup-table ALTERs, matched ${hits} — aborting (file changed?)`);
    process.exit(1);
  }
  return out;
}

const banner = `-- ════════════════════════════════════════════════════════════════════
-- ClassLab STAGING schema bootstrap  (GENERATED — do not hand-edit)
-- Regenerate: node scripts/gen-staging-bootstrap.mjs
--
-- Brings a FRESH, EMPTY Supabase Postgres to prod-parity schema.
-- Apply ONCE, in the STAGING project only: Supabase → SQL Editor → paste → Run.
-- Excludes 006c (quarantined). 012 Phase C is inert (commented in-file).
-- 017's two backup-table RLS lines are commented (absent on a fresh DB).
-- Source files are individually idempotent; safe to re-run after a fix.
-- ════════════════════════════════════════════════════════════════════
`;

const chunks = [banner];
for (let i = 0; i < ORDER.length; i++) {
  const rel = ORDER[i];
  let sql = readFileSync(path.join(ROOT, rel), "utf8");
  if (rel.endsWith("017_rls_close_public_leaks.sql")) sql = patch017(sql);
  chunks.push(
    `\n\n-- ═══════════════════ [${String(i + 1).padStart(2, "0")}/${ORDER.length}] ${rel} ═══════════════════\n\n` +
      sql.trimEnd() +
      "\n",
  );
}

// Prod-parity appendix: prod's student_progress has the (student_id, project_id)
// composite PK (012 Phase C, applied out-of-band on prod — see 012:26-36). Our
// bootstrap leaves 012 Phase C commented (correct for the file), so we apply the
// swap explicitly here to match prod. UNCONDITIONALLY SAFE on a fresh/empty DB:
// zero rows, so the drop+add cannot collide. (006c is still excluded — only this
// one out-of-band prod change is reproduced.)
chunks.push(`\n\n-- ═══════════════════ [parity] student_progress composite PK (012 Phase C) ═══════════════════\n
-- Matches prod (composite PK live out-of-band). Safe on empty staging DB.
alter table public.student_progress drop constraint if exists student_progress_pkey;
alter table public.student_progress add primary key (student_id, project_id);
`);

const outSql = chunks.join("");

const outArg = process.argv[2];
if (outArg) {
  writeFileSync(outArg, outSql);
  console.error(`✓ wrote ${outArg}  (${ORDER.length} files, ${outSql.length} bytes)`);
} else {
  process.stdout.write(outSql);
  console.error(`✓ emitted ${ORDER.length} files, ${outSql.length} bytes (006c excluded, 017 patched)`);
}
