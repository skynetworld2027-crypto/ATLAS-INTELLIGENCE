drop policy if exists "Source records own rows" on public.source_records;
create policy "Source records own investigations" on public.source_records
for all to authenticated
using (
  owner_id = (select auth.uid())
  and (
    investigation_id is null
    or exists (select 1 from public.investigations i where i.id = source_records.investigation_id and i.owner_id = (select auth.uid()))
  )
)
with check (
  owner_id = (select auth.uid())
  and (
    investigation_id is null
    or exists (select 1 from public.investigations i where i.id = source_records.investigation_id and i.owner_id = (select auth.uid()))
  )
);

drop policy if exists "Analysis runs own rows" on public.analysis_runs;
create policy "Analysis runs own indicators" on public.analysis_runs
for all to authenticated
using (
  owner_id = (select auth.uid())
  and (
    indicator_id is null
    or exists (select 1 from public.indicators d where d.id = analysis_runs.indicator_id and d.owner_id = (select auth.uid()))
  )
)
with check (
  owner_id = (select auth.uid())
  and (
    indicator_id is null
    or exists (select 1 from public.indicators d where d.id = analysis_runs.indicator_id and d.owner_id = (select auth.uid()))
  )
);