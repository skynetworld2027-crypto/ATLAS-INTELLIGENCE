drop policy if exists "Indicators own rows" on public.indicators;

create policy "Indicators own investigations" on public.indicators
for all to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.investigations i
    where i.id = indicators.investigation_id
      and i.owner_id = (select auth.uid())
  )
)
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1 from public.investigations i
    where i.id = indicators.investigation_id
      and i.owner_id = (select auth.uid())
  )
);
