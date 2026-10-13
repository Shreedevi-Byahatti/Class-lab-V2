#!/bin/bash
# One-command rehearsal of migration 022 on a LOCAL THROWAWAY Postgres:
# apply twice (re-runnable), run the behaviour assertions, run the two-session
# races. It drops and recreates the database `buddy_rehearsal`; it refuses any
# host other than a local socket/localhost. Never point it at staging or prod.
#
#   PGBIN=/opt/homebrew/opt/postgresql@16/bin PGHOST=/tmp PGPORT=55432 bash scripts/buddy-sql/run-rehearsal.sh
set -euo pipefail
PGBIN="${PGBIN:-/opt/homebrew/opt/postgresql@16/bin}"
PGHOST="${PGHOST:-/tmp}"; PGPORT="${PGPORT:-55432}"
case "$PGHOST" in /*|localhost|127.0.0.1) ;; *) echo "refusing: PGHOST must be local"; exit 1 ;; esac
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ADMIN="$PGBIN/psql -h $PGHOST -p $PGPORT -U postgres -v ON_ERROR_STOP=1 -q"
export PSQL="$PGBIN/psql -h $PGHOST -p $PGPORT -U postgres -d buddy_rehearsal"

$ADMIN -c "drop database if exists buddy_rehearsal;" -c "create database buddy_rehearsal;"
$PSQL -v ON_ERROR_STOP=1 -q <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
-- minimal stand-ins for the prod tables 022 references (real ones: 001/012)
create table public.classes (id uuid primary key, teacher_id uuid not null);
create table public.students (id uuid primary key, class_id uuid references public.classes(id) on delete cascade);
SQL
$PSQL -v ON_ERROR_STOP=1 -q -f "$ROOT/api/migrations/022_buddy.sql" && echo "022 applied"
$PSQL -v ON_ERROR_STOP=1 -q -f "$ROOT/api/migrations/022_buddy.sql" 2>/dev/null && echo "022 re-applied (idempotent)"
$PSQL -v ON_ERROR_STOP=1 -q -f "$ROOT/scripts/buddy-sql/rehearsal.sql" 2>&1 | sed 's/^psql:[^:]*:[0-9]*: NOTICE:  //'
# fresh database for the races so the behaviour fixtures do not interfere
$ADMIN -c "drop database buddy_rehearsal;" -c "create database buddy_rehearsal;"
$PSQL -v ON_ERROR_STOP=1 -q -c "create table public.classes (id uuid primary key, teacher_id uuid not null);
  create table public.students (id uuid primary key, class_id uuid references public.classes(id) on delete cascade);"
$PSQL -v ON_ERROR_STOP=1 -q -f "$ROOT/api/migrations/022_buddy.sql"
bash "$ROOT/scripts/buddy-sql/race.sh"
