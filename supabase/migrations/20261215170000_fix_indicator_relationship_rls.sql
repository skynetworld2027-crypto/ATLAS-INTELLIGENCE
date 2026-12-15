drop policy if exists "indicator_relationships_insert_owned" on public.indicator_relationships;
create policy "indicator_relationships_insert_owned" on public.indicator_relationships
for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.investigations i
    where i.id = indicator_relationships.investigation_id
      and i.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.indicators a
    where a.id = indicator_relationships.left_indicator_id
      and a.investigation_id = indicator_relationships.investigation_id
      and a.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.indicators b
    where b.id = indicator_relationships.right_indicator_id
      and b.investigation_id = indicator_relationships.investigation_id
      and b.owner_id = (select auth.uid())
  )
);

drop policy if exists "indicator_relationships_update_owned" on public.indicator_relationships;
create policy "indicator_relationships_update_owned" on public.indicator_relationships
for update to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.investigations i
    where i.id = indicator_relationships.investigation_id
      and i.owner_id = (select auth.uid())
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.investigations i
    where i.id = indicator_relationships.investigation_id
      and i.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.indicators a
    where a.id = indicator_relationships.left_indicator_id
      and a.investigation_id = indicator_relationships.investigation_id
      and a.owner_id = (select auth.uid())
  )
  and exists (
    select 1 from public.indicators b
    where b.id = indicator_relationships.right_indicator_id
      and b.investigation_id = indicator_relationships.investigation_id
      and b.owner_id = (select auth.uid())
  )
);
