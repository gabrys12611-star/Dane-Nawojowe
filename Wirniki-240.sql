begin;
create table if not exists public.rotor_folders_240 (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 revision uuid not null,
 projects jsonb not null check (jsonb_typeof(projects)='array')
);
alter table public.rotor_folders_240 enable row level security;
revoke all on public.rotor_folders_240 from public, anon, authenticated;
grant select,insert,update on public.rotor_folders_240 to authenticated;
drop policy if exists rotor_private_240 on public.rotor_folders_240;
create policy rotor_private_240 on public.rotor_folders_240 for all to authenticated
using (owner=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.blocked is not true))
with check (owner=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.blocked is not true));
notify pgrst,'reload schema';
commit;
