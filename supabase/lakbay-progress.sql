begin;

create table if not exists public.lakbay_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  save_code text not null check (octet_length(save_code) between 1 and 262144),
  revision uuid not null default gen_random_uuid()
);

alter table public.lakbay_progress enable row level security;
revoke all on table public.lakbay_progress from public, anon, authenticated;
grant select, insert on table public.lakbay_progress to authenticated;
grant update (save_code, revision) on table public.lakbay_progress to authenticated;

drop policy if exists "Read own progress" on public.lakbay_progress;
create policy "Read own progress" on public.lakbay_progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Create own progress" on public.lakbay_progress;
create policy "Create own progress" on public.lakbay_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update own progress" on public.lakbay_progress;
create policy "Update own progress" on public.lakbay_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
