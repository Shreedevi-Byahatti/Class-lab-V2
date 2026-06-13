-- One-time slug rename: 'robo-big-day-out-v2' → 'robo-big-day-out'.
--
-- Background: 'robo-big-day-out-v2' was the internal codename for the
-- redesigned Robo project while v1 lived in the same folder. v2 is now the
-- canonical (and only) Robo project, so the suffix has been dropped
-- everywhere in the codebase. This migration updates any production rows
-- that were created before the rename so they keep working under the new
-- slug.
--
-- The server has a runtime alias (api/_utils/projectAlias.ts) that maps
-- old → new on output too, so the app keeps working until this is run.
-- Running it permanently makes the alias unnecessary for stored data.
--
-- Run on the production Supabase project once.

-- Rooms (classes table)
update classes
set    project_id = 'robo-big-day-out'
where  project_id = 'robo-big-day-out-v2';

-- Student progress
update student_progress
set    project_id = 'robo-big-day-out'
where  project_id = 'robo-big-day-out-v2';
