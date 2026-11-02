-- ════════════════════════════════════════════════════════════════════
-- NNN — portfolio, ROLLBACK. DRAFT: NOT APPLIED ANYWHERE.
--
-- Drops only what NNN_portfolio.sql adds. DESTRUCTIVE: every wall, version,
-- report and frozen image is lost. Back up first (CLAUDE.md §3: name what
-- could be lost and confirm before running). Turn the API flag off
-- (PORTFOLIO_API unset) and deploy that BEFORE running this, or the routes
-- error on missing tables.
--
-- The bucket must be empty to be dropped: delete its objects first (Storage
-- UI or API), then run this.
-- ════════════════════════════════════════════════════════════════════

begin;
drop function if exists public.portfolio_commit(uuid, uuid, integer, jsonb, jsonb, jsonb, jsonb, jsonb);
drop table if exists public.portfolio_reports;
drop table if exists public.portfolio_pieces;
drop table if exists public.portfolio_versions;
drop table if exists public.portfolio_retired_links;
drop table if exists public.portfolio_walls;
delete from storage.buckets where id = 'portfolio-frozen';
commit;
