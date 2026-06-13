-- ClassLab schema migration 001
-- Run this once against the Supabase Postgres database.
-- Then enable Anonymous Sign-Ins in: Supabase dashboard → Authentication → Providers.

-- ──────────────────────────────────────────────────────────────────────────────
-- Cross-project asset library — every asset the student has ever made
-- ──────────────────────────────────────────────────────────────────────────────
create table if not exists public.library_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  filename text not null,
  storage_path text not null,
  public_url text not null,
  mime_type text not null,
  kind text not null check (kind in ('image','video','audio','design','code','pdf','document','other')),
  source text not null check (source in ('ai-image','ai-video','ai-audio','design-export','code-output','upload')),
  source_project_id text,
  cost_cents int default 0 not null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz default now() not null
);
create index if not exists library_assets_user_id_idx on public.library_assets(user_id);
create index if not exists library_assets_user_kind_idx on public.library_assets(user_id, kind);
create index if not exists library_assets_user_project_idx on public.library_assets(user_id, source_project_id);
alter table public.library_assets enable row level security;
drop policy if exists "lib read own" on public.library_assets;
drop policy if exists "lib insert own" on public.library_assets;
drop policy if exists "lib delete own" on public.library_assets;
create policy "lib read own"   on public.library_assets for select using (auth.uid() = user_id);
create policy "lib insert own" on public.library_assets for insert with check (auth.uid() = user_id);
create policy "lib delete own" on public.library_assets for delete using (auth.uid() = user_id);

-- ──────────────────────────────────────────────────────────────────────────────
-- Per-project work state
-- ──────────────────────────────────────────────────────────────────────────────
create table if not exists public.project_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  project_id text not null,
  state jsonb not null default '{}'::jsonb,
  started_at timestamptz default now() not null,
  completed_at timestamptz,
  total_cost_cents int default 0 not null,
  unique(user_id, project_id)
);
create index if not exists project_states_user_idx on public.project_states(user_id);
alter table public.project_states enable row level security;
drop policy if exists "ps read own" on public.project_states;
drop policy if exists "ps insert own" on public.project_states;
drop policy if exists "ps update own" on public.project_states;
create policy "ps read own"   on public.project_states for select using (auth.uid() = user_id);
create policy "ps insert own" on public.project_states for insert with check (auth.uid() = user_id);
create policy "ps update own" on public.project_states for update using (auth.uid() = user_id);

-- ──────────────────────────────────────────────────────────────────────────────
-- Storage bucket: public read so portfolio share URLs work; auth write only
-- ──────────────────────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('class-lab', 'class-lab', true)
on conflict (id) do update set public = true;

drop policy if exists "class-lab public read" on storage.objects;
drop policy if exists "class-lab auth write" on storage.objects;
drop policy if exists "class-lab auth update" on storage.objects;
drop policy if exists "class-lab auth delete" on storage.objects;

create policy "class-lab public read"
  on storage.objects for select
  using (bucket_id = 'class-lab');

create policy "class-lab auth write"
  on storage.objects for insert
  with check (bucket_id = 'class-lab' and auth.role() = 'authenticated');

create policy "class-lab auth update"
  on storage.objects for update
  using (bucket_id = 'class-lab' and auth.role() = 'authenticated');

create policy "class-lab auth delete"
  on storage.objects for delete
  using (bucket_id = 'class-lab' and auth.role() = 'authenticated');
