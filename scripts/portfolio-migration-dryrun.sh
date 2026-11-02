#!/usr/bin/env bash
# portfolio-migration-dryrun.sh — apply the PR-6 migration DRAFT to a throwaway
# LOCAL Postgres and test it. Never touches staging or production: it starts
# its own cluster in a temp folder on a private socket, and deletes it after.
#
#   bash scripts/portfolio-migration-dryrun.sh
#
# Needs the Postgres 16 server binaries (initdb, pg_ctl) and a non-root OS user
# `postgres` to run them as (Postgres refuses to run as root).
#
# What it proves (and what it does not):
#   - the draft applies on Postgres 16, twice (re-running is safe);
#   - NNN_portfolio.test.sql: the save's conflict check, one pending and one
#     live per piece, unique wall names, no foreign rows, the checks, and that
#     anon reads nothing and cannot execute the save;
#   - the rollback drops exactly what it added, and the draft re-applies.
#   NOT proven: Supabase itself. The roles, `students`/`classes` and
#   `storage.buckets` are minimal stubs here; a staging rehearsal plus a
#   schema diff against prod remain required before any prod apply (CLAUDE.md §2 C).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN=/usr/lib/postgresql/16/bin
DIR="$(mktemp -d /tmp/pf-dryrun.XXXXXX)"
chown postgres:postgres "$DIR"
cleanup() { su postgres -c "$BIN/pg_ctl -D $DIR/data stop -m fast" >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT

su postgres -c "$BIN/initdb -D $DIR/data -A trust -U postgres" >/dev/null
su postgres -c "$BIN/pg_ctl -D $DIR/data -o '-p 54329 -k $DIR -c listen_addresses=' -l $DIR/log start -w" >/dev/null
PSQL=(su postgres -c)
run() { su postgres -c "psql -h $DIR -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q $*"; }

cp "$ROOT"/docs/portfolio/drafts/NNN_portfolio{,.down,.test}.sql "$DIR"/ && chown postgres "$DIR"/*.sql

echo "== stub the Supabase pieces the draft depends on"
run "-c \"
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create table public.teachers (id uuid primary key default gen_random_uuid());
create table public.classes (id uuid primary key default gen_random_uuid());
create table public.students (id uuid primary key default gen_random_uuid(), class_id uuid references public.classes(id) on delete cascade);
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false);
grant usage on schema public, storage to service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
\""

echo "== apply the draft (twice: re-running must be safe)"
run "-f $DIR/NNN_portfolio.sql"
run "-f $DIR/NNN_portfolio.sql"
run "-c \"grant all on all tables in schema public to service_role;\""

echo "== tests"
run "-f $DIR/NNN_portfolio.test.sql" 2>&1 | sed 's/^psql:[^ ]* NOTICE:  /  /'

echo "== rollback, then apply again"
run "-f $DIR/NNN_portfolio.down.sql"
left=$(su postgres -c "psql -h $DIR -p 54329 -U postgres -d postgres -tAc \"select count(*) from pg_tables where tablename like 'portfolio_%'\"")
[ "$left" = "0" ] || { echo "rollback left $left portfolio tables"; exit 1; }
echo "  rollback removed every portfolio table"
run "-f $DIR/NNN_portfolio.sql"
echo "  re-applied after rollback"
echo "✓ portfolio migration dry-run passed (local throwaway Postgres 16)"
