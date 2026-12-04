create type public.app_role as enum ('admin', 'staff');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create type public.application_status as enum ('pending', 'approved', 'rejected');
create table public.whitelist_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  character_name text not null check (char_length(character_name) between 2 and 100),
  character_age int not null check (character_age between 1 and 200),
  real_name text not null check (char_length(real_name) between 2 and 100),
  real_age int not null check (real_age between 18 and 120),
  discord_username text not null check (char_length(discord_username) between 2 and 64),
  adult_confirmed boolean not null check (adult_confirmed),
  character_lore text not null check (char_length(character_lore) between 50 and 20000),
  house_preference_1 text not null check (house_preference_1 in ('Grifinória','Sonserina','Corvinal','Lufa-Lufa')),
  house_preference_2 text not null check (house_preference_2 in ('Grifinória','Sonserina','Corvinal','Lufa-Lufa') and house_preference_2 <> house_preference_1),
  status application_status not null default 'pending',
  reviewed_at timestamptz
);
create index whitelist_applications_status_created_idx on public.whitelist_applications (status, created_at desc);
grant insert on public.whitelist_applications to anon, authenticated;
grant select, update on public.whitelist_applications to authenticated;
grant all on public.whitelist_applications to service_role;
alter table public.whitelist_applications enable row level security;
create policy "Anyone can submit a pending application" on public.whitelist_applications for insert to anon, authenticated
  with check (status = 'pending' and reviewed_at is null);
create policy "Staff can read applications" on public.whitelist_applications for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Staff can review applications" on public.whitelist_applications for update to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or (select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'staff')) or (select public.has_role((select auth.uid()), 'admin')));