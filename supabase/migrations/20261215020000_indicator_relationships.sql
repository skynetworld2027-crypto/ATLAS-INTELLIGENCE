create table if not exists public.indicator_relationships (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  left_indicator_id uuid not null references public.indicators(id) on delete cascade,
  right_indicator_id uuid not null references public.indicators(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('same_value','shared_domain','shared_source','shared_ip','shared_fingerprint')),
  confidence numeric(5,2) not null default 0 check (confidence >= 0 and confidence <= 100),
  explanation text not null,
  evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint indicator_relationships_distinct_pair check (left_indicator_id < right_indicator_id),
  constraint indicator_relationships_unique unique (investigation_id,left_indicator_id,right_indicator_id,relationship_type)
);
create index if not exists indicator_relationships_investigation_idx on public.indicator_relationships(investigation_id, confidence desc);
create index if not exists indicator_relationships_left_idx on public.indicator_relationships(left_indicator_id);
create index if not exists indicator_relationships_right_idx on public.indicator_relationships(right_indicator_id);
alter table public.indicator_relationships enable row level security;
grant select, insert, update, delete on public.indicator_relationships to authenticated;
drop policy if exists "indicator_relationships_select_owned" on public.indicator_relationships;\ncreate policy "indicator_relationships_select_owned" on public.indicator_relationships for select to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.investigations i where i.id = investigation_id and i.owner_id = (select auth.uid())));
drop policy if exists "indicator_relationships_insert_owned" on public.indicator_relationships;\ncreate policy "indicator_relationships_insert_owned" on public.indicator_relationships for insert to authenticated
with check (owner_id = (select auth.uid()) and exists (select 1 from public.investigations i where i.id = investigation_id and i.owner_id = (select auth.uid())) and exists (select 1 from public.indicators a where a.id = left_indicator_id and a.investigation_id = investigation_id and a.owner_id = (select auth.uid())) and exists (select 1 from public.indicators b where b.id = right_indicator_id and b.investigation_id = investigation_id and b.owner_id = (select auth.uid())));
drop policy if exists "indicator_relationships_update_owned" on public.indicator_relationships;\ncreate policy "indicator_relationships_update_owned" on public.indicator_relationships for update to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.investigations i where i.id = investigation_id and i.owner_id = (select auth.uid())))
with check (owner_id = (select auth.uid()) and exists (select 1 from public.investigations i where i.id = investigation_id and i.owner_id = (select auth.uid())) and exists (select 1 from public.indicators a where a.id = left_indicator_id and a.investigation_id = investigation_id and a.owner_id = (select auth.uid())) and exists (select 1 from public.indicators b where b.id = right_indicator_id and b.investigation_id = investigation_id and b.owner_id = (select auth.uid())));
drop policy if exists "indicator_relationships_delete_owned" on public.indicator_relationships;\ncreate policy "indicator_relationships_delete_owned" on public.indicator_relationships for delete to authenticated
using (owner_id = (select auth.uid()) and exists (select 1 from public.investigations i where i.id = investigation_id and i.owner_id = (select auth.uid())));
