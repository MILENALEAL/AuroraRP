create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 255),
  discord_id text not null check (discord_id ~ '^[0-9]{17,20}$'),
  role app_role not null default 'staff',
  user_id uuid
);
create unique index staff_members_email_idx on public.staff_members (lower(email));
create index staff_members_user_id_idx on public.staff_members (user_id);
grant select, insert, update, delete on public.staff_members to authenticated;
grant all on public.staff_members to service_role;
alter table public.staff_members enable row level security;
create policy "Admins read staff" on public.staff_members for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add staff" on public.staff_members for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')) and user_id is null);
create policy "Admins edit staff" on public.staff_members for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove staff" on public.staff_members for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Only pre-registered staff (matching email AND Discord ID) can create an account.
create or replace function public.handle_staff_signup()
returns trigger language plpgsql security definer set search_path = public
as $$
declare m public.staff_members;
begin
  select * into m from public.staff_members
   where lower(email) = lower(new.email)
     and discord_id = coalesce(new.raw_user_meta_data->>'discord_id', '')
     and user_id is null
   limit 1;
  if m.id is null then
    raise exception 'STAFF_NOT_REGISTERED';
  end if;
  update public.staff_members set user_id = new.id where id = m.id;
  insert into public.user_roles (user_id, role) values (new.id, m.role) on conflict do nothing;
  if m.role = 'admin' then
    insert into public.user_roles (user_id, role) values (new.id, 'staff') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_staff_signup() from public, anon, authenticated;
create trigger on_auth_user_created_staff after insert on auth.users
  for each row execute function public.handle_staff_signup();

-- Removing a staff member removes their panel access.
create or replace function public.handle_staff_removed()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.user_id is not null then
    delete from public.user_roles where user_id = old.user_id;
  end if;
  return old;
end $$;
revoke execute on function public.handle_staff_removed() from public, anon, authenticated;
create trigger on_staff_member_removed after delete on public.staff_members
  for each row execute function public.handle_staff_removed();