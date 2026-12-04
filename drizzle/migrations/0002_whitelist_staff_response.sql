alter table public.whitelist_applications
  add column staff_response text check (staff_response is null or char_length(staff_response) <= 4000),
  add column reviewed_by uuid;

-- Applicants check their result with the protocol code + Discord username, without reading the table.
create or replace function public.check_application(_id uuid, _discord text)
returns table (character_name text, status application_status, staff_response text, reviewed_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select character_name, status, staff_response, reviewed_at
  from public.whitelist_applications
  where id = _id and lower(discord_username) = lower(trim(_discord))
$$;
revoke execute on function public.check_application(uuid, text) from public;
grant execute on function public.check_application(uuid, text) to anon, authenticated;