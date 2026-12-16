create table public.learning_progress (
  owner uuid primary key references auth.users (id) on delete cascade,
  revision integer not null check (revision > 0),
  payload text not null check (
    octet_length(payload) <= 500000 and jsonb_typeof(payload::jsonb) = 'object'
  )
);

alter table public.learning_progress enable row level security;

revoke all on table public.learning_progress from public, anon, authenticated;
grant select, insert on table public.learning_progress to authenticated;
grant update (revision, payload) on table public.learning_progress to authenticated;

create policy "Read own learning progress" on public.learning_progress
  for select to authenticated using ((select auth.uid()) = owner);
create policy "Create own learning progress" on public.learning_progress
  for insert to authenticated with check ((select auth.uid()) = owner);
create policy "Update own learning progress" on public.learning_progress
  for update to authenticated using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);
