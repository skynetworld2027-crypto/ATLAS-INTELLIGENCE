create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_language text not null default 'ar' check (preferred_language in ('ar','fr','en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.investigations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open' check (status in ('open','in_progress','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.indicators (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  indicator_type text not null check (indicator_type in ('domain','url','ip','email','hash','keyword','other')),
  indicator_value text not null,
  risk_level text not null default 'unknown' check (risk_level in ('unknown','low','medium','high','critical')),
  source_url text,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.analysis_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  indicator_id uuid references public.indicators(id) on delete set null,
  input_value text not null,
  analysis_type text not null default 'domain_reputation',
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table if not exists public.source_records (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  investigation_id uuid references public.investigations(id) on delete cascade,
  source_name text not null,
  source_url text not null,
  source_type text not null default 'web',
  title text,
  excerpt text,
  published_at timestamptz,
  captured_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists investigations_owner_created_idx on public.investigations(owner_id, created_at desc);
create index if not exists indicators_owner_created_idx on public.indicators(owner_id, created_at desc);
create index if not exists indicators_investigation_idx on public.indicators(investigation_id);
create index if not exists analysis_runs_owner_created_idx on public.analysis_runs(owner_id, created_at desc);
create index if not exists source_records_owner_created_idx on public.source_records(owner_id, captured_at desc);
alter table public.profiles enable row level security;
alter table public.investigations enable row level security;
alter table public.indicators enable row level security;
alter table public.analysis_runs enable row level security;
alter table public.source_records enable row level security;
create policy "Profiles select own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Profiles insert own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Profiles update own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "Investigations own rows" on public.investigations for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Indicators own rows" on public.indicators for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Analysis runs own rows" on public.analysis_runs for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "Source records own rows" on public.source_records for all to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create or replace function public.handle_new_user()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.investigations to authenticated;
grant select, insert, update, delete on public.indicators to authenticated;
grant select, insert, update, delete on public.analysis_runs to authenticated;
grant select, insert, update, delete on public.source_records to authenticated;
