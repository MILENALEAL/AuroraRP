-- 0003 · Login com Discord, staff identificada pelo Discord ID e aprovações ligadas ao candidato
-- Rode UMA vez (peça ao Lovable para aplicar como migration, ou cole no SQL editor do backend).

-- ───────────────────────────────────────────────────────────────
-- 1) Staff passa a ser identificada pelo Discord ID (e-mail vira opcional)
-- ───────────────────────────────────────────────────────────────
alter table public.staff_members alter column email drop not null;
create unique index if not exists staff_members_discord_id_idx on public.staff_members (discord_id);

-- O cadastro antigo por e-mail/senha só aceitava staff pré-cadastrada e bloquearia
-- qualquer candidato que logasse com Discord. Sai de cena.
drop trigger if exists on_auth_user_created_staff on auth.users;
drop function if exists public.handle_staff_signup();

-- ───────────────────────────────────────────────────────────────
-- 2) sync_staff_role(): chamada após cada login. Lê o Discord ID VERIFICADO
--    (auth.identities, que o usuário não consegue editar) e concede/remove o cargo.
-- ───────────────────────────────────────────────────────────────
create or replace function public.sync_staff_role()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  did text;
  m public.staff_members;
begin
  if uid is null then return 'none'; end if;

  select i.identity_data->>'sub' into did
    from auth.identities i
   where i.user_id = uid and i.provider = 'discord'
   limit 1;
  if did is null then return 'none'; end if;

  select * into m from public.staff_members where discord_id = did limit 1;

  delete from public.user_roles where user_id = uid;
  if m.id is null then return 'none'; end if;

  update public.staff_members set user_id = uid where id = m.id;
  insert into public.user_roles (user_id, role) values (uid, m.role);
  if m.role = 'admin' then
    insert into public.user_roles (user_id, role) values (uid, 'staff') on conflict do nothing;
  end if;
  return m.role::text;
end $$;
revoke execute on function public.sync_staff_role() from public, anon;
grant execute on function public.sync_staff_role() to authenticated;

-- ───────────────────────────────────────────────────────────────
-- 3) Candidatura ligada ao candidato (user id + Discord ID)
-- ───────────────────────────────────────────────────────────────
alter table public.whitelist_applications
  add column if not exists applicant_user_id uuid references auth.users(id) on delete set null,
  add column if not exists applicant_discord_id text,
  add column if not exists reviewed_by_name text;

create index if not exists whitelist_applications_applicant_idx on public.whitelist_applications (applicant_user_id);
-- no máximo 1 carta pendente por pessoa (evita spam)
create unique index if not exists whitelist_one_pending_per_user
  on public.whitelist_applications (applicant_user_id) where status = 'pending';

-- Quem é o candidato é decidido AQUI no banco, nunca pelo navegador.
create or replace function public.stamp_application_applicant()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare did text;
begin
  if auth.uid() is null then return new; end if; -- service role / painel do banco
  select i.identity_data->>'sub' into did
    from auth.identities i
   where i.user_id = auth.uid() and i.provider = 'discord'
   limit 1;
  if did is null then raise exception 'DISCORD_REQUIRED'; end if;
  new.applicant_user_id := auth.uid();
  new.applicant_discord_id := did;
  new.status := 'pending';
  new.reviewed_at := null;
  new.reviewed_by := null;
  new.reviewed_by_name := null;
  new.staff_response := null;
  return new;
end $$;
drop trigger if exists stamp_application_applicant on public.whitelist_applications;
create trigger stamp_application_applicant before insert on public.whitelist_applications
  for each row execute function public.stamp_application_applicant();

-- Só quem está logado envia carta; cada pessoa lê as próprias cartas.
drop policy if exists "Anyone can submit a pending application" on public.whitelist_applications;
revoke insert on public.whitelist_applications from anon;
create policy "Logged applicants submit own application" on public.whitelist_applications
  for insert to authenticated
  with check (status = 'pending' and reviewed_at is null and applicant_user_id = (select auth.uid()));
create policy "Applicants read own applications" on public.whitelist_applications
  for select to authenticated
  using (applicant_user_id = (select auth.uid()));

-- Staff só pode mexer em status/resposta; o banco carimba quem revisou e impede
-- que alguém aprove a própria carta.
create or replace function public.guard_application_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare rname text;
begin
  if auth.uid() is null then return new; end if;
  if (new.character_name, new.character_age, new.real_name, new.real_age, new.discord_username,
      new.adult_confirmed, new.character_lore, new.house_preference_1, new.house_preference_2,
      new.created_at, new.applicant_user_id, new.applicant_discord_id)
     is distinct from
     (old.character_name, old.character_age, old.real_name, old.real_age, old.discord_username,
      old.adult_confirmed, old.character_lore, old.house_preference_1, old.house_preference_2,
      old.created_at, old.applicant_user_id, old.applicant_discord_id)
  then raise exception 'APPLICATION_LOCKED'; end if;

  if old.applicant_user_id is not null and old.applicant_user_id = auth.uid() then
    raise exception 'SELF_REVIEW_FORBIDDEN';
  end if;

  select name into rname from public.staff_members where user_id = auth.uid() limit 1;
  new.reviewed_by := auth.uid();
  new.reviewed_by_name := rname;
  if new.status is distinct from old.status then new.reviewed_at := now(); else new.reviewed_at := old.reviewed_at; end if;
  return new;
end $$;
drop trigger if exists guard_application_update on public.whitelist_applications;
create trigger guard_application_update before update on public.whitelist_applications
  for each row execute function public.guard_application_update();

-- ───────────────────────────────────────────────────────────────
-- 4) Registro de auditoria: quem (Discord ID) decidiu sobre quem (Discord ID)
-- ───────────────────────────────────────────────────────────────
create table if not exists public.application_reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  application_id uuid not null references public.whitelist_applications(id) on delete cascade,
  applicant_user_id uuid,
  applicant_discord_id text,
  applicant_character text,
  reviewer_user_id uuid not null,
  reviewer_discord_id text,
  reviewer_name text,
  previous_status application_status,
  decision application_status not null,
  response text
);
create index if not exists application_reviews_application_idx on public.application_reviews (application_id, created_at desc);
grant select on public.application_reviews to authenticated;
grant all on public.application_reviews to service_role;
alter table public.application_reviews enable row level security;
create policy "Staff read reviews" on public.application_reviews for select to authenticated
  using ((select public.has_role((select auth.uid()), 'staff')) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.log_application_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare did text;
begin
  if auth.uid() is null then return new; end if;
  if new.status is not distinct from old.status and new.staff_response is not distinct from old.staff_response then
    return new;
  end if;
  select i.identity_data->>'sub' into did
    from auth.identities i
   where i.user_id = auth.uid() and i.provider = 'discord'
   limit 1;
  insert into public.application_reviews
    (application_id, applicant_user_id, applicant_discord_id, applicant_character,
     reviewer_user_id, reviewer_discord_id, reviewer_name, previous_status, decision, response)
  values
    (new.id, new.applicant_user_id, new.applicant_discord_id, new.character_name,
     auth.uid(), did, new.reviewed_by_name, old.status, new.status, new.staff_response);
  return new;
end $$;
drop trigger if exists log_application_review on public.whitelist_applications;
create trigger log_application_review after update on public.whitelist_applications
  for each row execute function public.log_application_review();

-- ───────────────────────────────────────────────────────────────
-- 5) PRIMEIRO ADMIN (obrigatório, senão ninguém consegue entrar no painel)
--    Troque pelos seus dados e rode. Seu Discord ID: Discord → Configurações →
--    Avançado → Modo desenvolvedor, depois clique no seu perfil → "Copiar ID do usuário".
-- ───────────────────────────────────────────────────────────────
-- insert into public.staff_members (name, discord_id, role)
-- values ('SEU NOME', 'SEU_DISCORD_ID_AQUI', 'admin');
