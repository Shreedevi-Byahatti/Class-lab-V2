-- ClassLab migration 002 — per-user API key storage (mirrors BAD's ma_user_profiles)
-- Run this AFTER 001_class_lab_schema.sql.

create table if not exists public.user_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null unique,
  role        text not null default 'user' check (role in ('user', 'admin', 'teacher')),
  fal_key     text,          -- user's fal.ai key (server-side only; client never reads it)
  openai_key  text,          -- user's OpenAI key (used for gpt-image-1 + all AI assists)
  created_at  timestamptz default now() not null,
  updated_at  timestamptz default now() not null
);

create index if not exists user_profiles_email_idx on public.user_profiles(email);
alter table public.user_profiles enable row level security;

-- Users can read their OWN profile only.
drop policy if exists "profiles read own" on public.user_profiles;
drop policy if exists "profiles update own" on public.user_profiles;
drop policy if exists "profiles insert own" on public.user_profiles;
create policy "profiles read own"   on public.user_profiles for select using (auth.uid() = id);
create policy "profiles update own" on public.user_profiles for update using (auth.uid() = id);
create policy "profiles insert own" on public.user_profiles for insert with check (auth.uid() = id);

-- Trigger: auto-create a row in user_profiles whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill existing users
insert into public.user_profiles (id, email)
select id, email from auth.users
where email is not null
on conflict (id) do nothing;
