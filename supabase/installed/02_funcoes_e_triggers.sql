
begin;

-- Schema privado (não exposto pela API): funções internas que o navegador nunca chama.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.interviews
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.student_enrollments
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.subjects
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

-- Helpers de permissão (usados pelas policies de RLS)
create or replace function public.has_role(_role public.app_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    join auth.identities i on i.user_id = p.id and i.provider = 'discord' and i.provider_id = p.discord_id
    join public.role_grants g on g.discord_id = p.discord_id
    where p.id = (select auth.uid()) and g.role = _role
  );
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role('staff');
$$;

create or replace function public.is_professor()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.has_role('professor');
$$;

-- professor OU staff: quem pode trabalhar na Gestão Escolar
create or replace function public.can_manage_school()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_staff() or public.is_professor();
$$;

create or replace function public.teaches_subject(_subject_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_professor() and exists (
    select 1 from public.teacher_subjects
    where subject_id = _subject_id and teacher_id = (select auth.uid())
  );
$$;

-- sync_my_profile(): chamada pelo backend após cada login.
-- Lê o provider_id do Discord em auth.identities (não vem de user_metadata),
-- cria/atualiza o perfil e sincroniza cargos a partir de role_grants.
create or replace function public.sync_my_profile()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  uid   uuid := auth.uid();
  idata jsonb;
  did   text;
  uname text;
  dname text;
  av    text;
  rls   public.app_role[];
begin
  if uid is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = '28000';
  end if;

  select i.identity_data, i.provider_id into idata, did
    from auth.identities i
   where i.user_id = uid and i.provider = 'discord'
   limit 1;
  if idata is null or did is null or did !~ '^[0-9]{17,20}$' then
    raise exception 'DISCORD_REQUIRED' using errcode = '42501';
  end if;

  -- Serializa a sincronização e as alterações de concessões.
  perform pg_catalog.pg_advisory_xact_lock(817390, 1);
  -- Não remapear um perfil existente para outra conta Discord.
  if exists (select 1 from public.profiles p where p.id = uid and p.discord_id <> did) then
    raise exception 'DISCORD_ID_CHANGED' using errcode = '42501';
  end if;
  uname := coalesce(nullif(idata->>'preferred_username', ''), nullif(idata->>'user_name', ''),
                    nullif(idata->>'name', ''), nullif(idata->>'full_name', ''), 'viajante');
  dname := coalesce(nullif(idata->'custom_claims'->>'global_name', ''), uname);
  av    := nullif(idata->>'avatar_url', '');

  insert into public.profiles (id, discord_id, discord_username, display_name, avatar_url)
  values (uid, did, left(uname, 64), left(dname, 100), av)
  on conflict (id) do update
     set discord_id       = excluded.discord_id,
         discord_username = excluded.discord_username,
         display_name     = excluded.display_name,
         avatar_url       = excluded.avatar_url;

  delete from public.user_roles
   where user_id = uid
     and role not in (select g.role from public.role_grants g where g.discord_id = did);

  insert into public.user_roles (user_id, role)
  select uid, g.role from public.role_grants g where g.discord_id = did
  on conflict do nothing;

  select coalesce(array_agg(ur.role order by ur.role), '{}') into rls
    from public.user_roles ur where ur.user_id = uid;

  return jsonb_build_object(
    'id', uid,
    'discord_id', did,
    'discord_username', left(uname, 64),
    'display_name', left(dname, 100),
    'avatar_url', av,
    'roles', to_jsonb(rls)
  );
end $$;

-- role_grants -> user_roles: concessão e revogação valem na hora.
-- E trava anti-bloqueio: nunca remover o ÚLTIMO staff.
create or replace function public.apply_role_grant()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.user_roles (user_id, role)
    select p.id, new.role from public.profiles p where p.discord_id = new.discord_id
    on conflict do nothing;
    return new;
  else
    if old.role = 'professor' then
      delete from public.teacher_subjects ts using public.profiles p
       where ts.teacher_id = p.id and p.discord_id = old.discord_id;
    end if;
    delete from public.user_roles ur
     using public.profiles p
     where ur.user_id = p.id and p.discord_id = old.discord_id and ur.role = old.role;
    return old;
  end if;
end $$;

create trigger apply_role_grant after insert or delete on public.role_grants
  for each row execute function public.apply_role_grant();

create or replace function public.guard_last_staff()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(817390, 1);
  if tg_op = 'INSERT' then return new; end if;
  if tg_op = 'UPDATE' then
    if new.discord_id is distinct from old.discord_id or new.role is distinct from old.role then
      raise exception 'REPLACE_GRANT_WITH_INSERT_DELETE' using errcode = '22023';
    end if;
    return new;
  end if;
  if old.role = 'staff'
     and (select count(*) from public.role_grants where role = 'staff') <= 1 then
    raise exception 'LAST_STAFF_PROTECTED' using errcode = '42501';
  end if;
  return old;
end $$;

create trigger guard_last_staff before insert or update or delete on public.role_grants
  for each row execute function public.guard_last_staff();

-- Só quem tem cargo de professor pode ser vinculado a uma disciplina.
create or replace function public.guard_teacher_link()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles p
    join public.role_grants g on g.discord_id = p.discord_id and g.role = 'professor'
    join auth.identities i on i.user_id = p.id and i.provider = 'discord' and i.provider_id = p.discord_id
    where p.id = new.teacher_id) then
    raise exception 'NOT_A_PROFESSOR' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger guard_teacher_link before insert or update on public.teacher_subjects
  for each row execute function public.guard_teacher_link();

-- Fluxo da carta (interno). Nada de UPDATE direto, tudo passa por aqui.
create or replace function private.transition_application(
  p_id uuid, p_to public.application_status, p_response text
) returns public.applications
language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  a    public.applications;
  prev public.application_status;
  ok   boolean;
  resp text := nullif(btrim(coalesce(p_response, '')), '');
begin
  if not public.is_staff() then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if p_to is null then raise exception 'INVALID_TRANSITION' using errcode = '22023'; end if;
  select * into a from public.applications where id = p_id for update;
  if not found then
    raise exception 'APPLICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if a.applicant_id = uid then
    raise exception 'SELF_REVIEW_FORBIDDEN' using errcode = '42501';
  end if;

  prev := a.status;
  ok := (prev = 'pending'   and p_to in ('approved', 'rejected'))
     or (prev = 'approved'  and p_to in ('interview', 'rejected'))
     or (prev = 'interview' and p_to in ('admitted', 'rejected'));
  if not ok then
    raise exception 'INVALID_TRANSITION: % -> %', prev, p_to using errcode = '22023';
  end if;
  if p_to = 'rejected' and resp is null then
    raise exception 'RESPONSE_REQUIRED' using errcode = '22023';
  end if;

  update public.applications
     set status         = p_to,
         staff_response = coalesce(resp, staff_response),
         reviewed_by    = uid,
         reviewed_at    = now()
   where id = p_id
   returning * into a;

  insert into public.application_reviews (application_id, reviewer_id, previous_status, new_status, response)
  values (p_id, uid, prev, p_to, resp);

  if p_to = 'admitted' then
    insert into public.student_enrollments (user_id, application_id, admitted_by)
    values (a.applicant_id, a.id, uid);
  end if;

  return a;
end $$;

-- RPCs de staff (o navegador/servidor chama estas)
-- Aprovar ou reprovar a carta (Análise -> Aprovada / Reprovada).
create or replace function public.review_application(
  p_application_id uuid, p_status public.application_status, p_response text default null
) returns public.applications
language plpgsql security definer set search_path = '' as $$
declare st public.application_status;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('approved', 'rejected') then
    raise exception 'INVALID_TRANSITION' using errcode = '22023';
  end if;
  select status into st from public.applications where id = p_application_id for update;
  if not found then raise exception 'APPLICATION_NOT_FOUND' using errcode = 'P0002'; end if;
  if st = 'interview' then raise exception 'USE_RECORD_INTERVIEW_RESULT' using errcode = '22023'; end if;
  return private.transition_application(p_application_id, p_status, p_response);
end $$;

-- Agendar (ou reagendar) a entrevista: Aprovada -> Entrevista.
create or replace function public.schedule_interview(
  p_application_id uuid, p_scheduled_at timestamptz, p_interviewer_id uuid default null
) returns public.interviews
language plpgsql security definer set search_path = '' as $$
declare
  st public.application_status;
  iv public.interviews;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;

  if p_scheduled_at is null then raise exception 'SCHEDULE_REQUIRED' using errcode = '22023'; end if;
  if p_interviewer_id is not null and not exists (
    select 1 from public.profiles p join public.role_grants g on g.discord_id = p.discord_id and g.role = 'staff'
    join auth.identities i on i.user_id = p.id and i.provider = 'discord' and i.provider_id = p.discord_id
    where p.id = p_interviewer_id
  ) then raise exception 'INTERVIEWER_NOT_STAFF' using errcode = '23514'; end if;
  select status into st from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'APPLICATION_NOT_FOUND' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.applications where id = p_application_id and applicant_id = auth.uid()) then
    raise exception 'SELF_REVIEW_FORBIDDEN' using errcode = '42501';
  end if;
  if st = 'interview' then
    update public.interviews
       set scheduled_at   = p_scheduled_at,
           interviewer_id = coalesce(p_interviewer_id, interviewer_id)
     where application_id = p_application_id and result = 'pending'
     returning * into iv;
    if not found then
      raise exception 'INTERVIEW_NOT_FOUND' using errcode = 'P0002';
    end if;
  else
    perform private.transition_application(p_application_id, 'interview', null);
    insert into public.interviews (application_id, interviewer_id, scheduled_at)
    values (p_application_id, coalesce(p_interviewer_id, auth.uid()), p_scheduled_at)
    returning * into iv;
  end if;

  return iv;
end $$;

-- Registrar o resultado: passed -> carta vira "admitted" (admissão); failed -> "rejected".
create or replace function public.record_interview_result(
  p_interview_id uuid, p_result public.interview_result,
  p_notes text default null, p_response text default null
) returns public.interviews
language plpgsql security definer set search_path = '' as $$
declare
  iv public.interviews;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_result is null or p_result not in ('passed', 'failed') then
    raise exception 'INVALID_RESULT' using errcode = '22023';
  end if;

  -- Mesma ordem de bloqueios de schedule_interview: carta antes da entrevista.
  perform 1 from public.applications a join public.interviews i on i.application_id = a.id
   where i.id = p_interview_id for update of a;
  select * into iv from public.interviews where id = p_interview_id for update;
  if not found then
    raise exception 'INTERVIEW_NOT_FOUND' using errcode = 'P0002';
  end if;
  if iv.result <> 'pending' then
    raise exception 'INTERVIEW_ALREADY_CLOSED' using errcode = '22023';
  end if;

  -- valida e aplica a transição da carta primeiro (se falhar, nada é gravado)
  perform private.transition_application(
    iv.application_id,
    case when p_result = 'passed' then 'admitted'::public.application_status
         else 'rejected'::public.application_status end,
    p_response
  );

  update public.interviews
     set result = p_result, notes = p_notes, completed_at = now()
   where id = p_interview_id
   returning * into iv;

  return iv;
end $$;

-- Atribuir (ou trocar) a casa de um aluno admitido. Só staff.
create or replace function public.assign_house(p_user_id uuid, p_house_id uuid)
returns public.student_enrollments
language plpgsql security definer set search_path = '' as $$
declare
  e public.student_enrollments;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_house_id is null then raise exception 'HOUSE_REQUIRED' using errcode = '22023'; end if;
  update public.student_enrollments
     set house_id = p_house_id, house_assigned_by = auth.uid(), house_assigned_at = now()
   where user_id = p_user_id
   returning * into e;
  if not found then
    raise exception 'ENROLLMENT_NOT_FOUND' using errcode = 'P0002';
  end if;
  return e;
end $$;

-- Avaliar candidatura do Trabalhe Conosco.
create or replace function public.review_job_application(
  p_id uuid, p_status public.work_status, p_response text default null
) returns public.job_applications
language plpgsql security definer set search_path = '' as $$
declare
  uid  uuid := auth.uid();
  j    public.job_applications;
  prev public.work_status;
  resp text := nullif(btrim(coalesce(p_response, '')), '');
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('approved', 'rejected') then
    raise exception 'INVALID_TRANSITION' using errcode = '22023';
  end if;

  select * into j from public.job_applications where id = p_id for update;
  if not found then
    raise exception 'JOB_APPLICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if j.applicant_id = uid then
    raise exception 'SELF_REVIEW_FORBIDDEN' using errcode = '42501';
  end if;
  if j.status <> 'pending' then
    raise exception 'INVALID_TRANSITION: % -> %', j.status, p_status using errcode = '22023';
  end if;
  if p_status = 'rejected' and resp is null then
    raise exception 'RESPONSE_REQUIRED' using errcode = '22023';
  end if;

  prev := j.status;
  update public.job_applications
     set status = p_status, staff_response = resp, reviewed_by = uid, reviewed_at = now()
   where id = p_id
   returning * into j;

  insert into public.job_application_reviews (job_application_id, reviewer_id, previous_status, new_status, response)
  values (p_id, uid, prev, p_status, resp);

  return j;
end $$;

-- A escola é visível a admitidos e à equipe, mesmo antes da admissão da equipe.
create or replace function public.can_view_school()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.can_manage_school() or exists (
    select 1 from public.student_enrollments e where e.user_id = (select auth.uid())
  );
$$;

-- Leituras seguras para o aluno (sem expor a tabela inteira)
-- Professores/staff visíveis na escola (só nome e avatar, nunca Discord ID).
create or replace function public.list_school_people()
returns table (id uuid, display_name text, avatar_url text, roles public.app_role[])
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.avatar_url, array_agg(g.role order by g.role)
    from public.profiles p
    join public.role_grants g on g.discord_id = p.discord_id
    join auth.identities i on i.user_id = p.id and i.provider = 'discord' and i.provider_id = p.discord_id
   where public.can_view_school()
   group by p.id, p.display_name, p.avatar_url;
$$;

-- Data/horário e resultado da própria entrevista (sem as anotações internas).
create or replace function public.my_interviews()
returns table (id uuid, application_id uuid, scheduled_at timestamptz, result public.interview_result)
language sql stable security definer set search_path = '' as $$
  select i.id, i.application_id, i.scheduled_at, i.result
    from public.interviews i
    join public.applications a on a.id = i.application_id
   where a.applicant_id = (select auth.uid());
$$;

-- Valida novos vínculos de aula; não invalida aulas históricas se um professor sair.
create or replace function public.guard_lesson_teacher()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.teacher_id is not distinct from old.teacher_id and new.subject_id is not distinct from old.subject_id then return new; end if;
  end if;
  if new.teacher_id is null then return new; end if;
  if not exists (select 1 from public.profiles p
    join public.role_grants g on g.discord_id = p.discord_id and g.role = 'professor'
    join auth.identities i on i.user_id = p.id and i.provider = 'discord' and i.provider_id = p.discord_id
    where p.id = new.teacher_id) then
    raise exception 'NOT_A_PROFESSOR' using errcode = '23514';
  end if;
  if new.subject_id is not null and not exists (select 1 from public.teacher_subjects ts
    where ts.teacher_id = new.teacher_id and ts.subject_id = new.subject_id) then
    raise exception 'TEACHER_NOT_LINKED_TO_SUBJECT' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger guard_lesson_teacher before insert or update of teacher_id, subject_id on public.lessons
  for each row execute function public.guard_lesson_teacher();

-- Identidade Discord de uma carta vem do perfil; não é fornecida pelo navegador.
create or replace function public.fill_application_discord()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select p.discord_username into new.discord_username from public.profiles p where p.id = new.applicant_id;
  return new;
end $$;
create trigger fill_application_discord before insert on public.applications
  for each row execute function public.fill_application_discord();

-- Permissões de execução: nada é público; só usuários logados chamam as RPCs.
revoke execute on function
  public.has_role(public.app_role), public.is_staff(), public.is_professor(),
  public.can_manage_school(), public.teaches_subject(uuid), public.sync_my_profile(),
  public.review_application(uuid, public.application_status, text),
  public.schedule_interview(uuid, timestamptz, uuid),
  public.record_interview_result(uuid, public.interview_result, text, text),
  public.assign_house(uuid, uuid),
  public.review_job_application(uuid, public.work_status, text),
  public.list_school_people(), public.my_interviews(), public.can_view_school()
from public, anon;

grant execute on function
  public.has_role(public.app_role), public.is_staff(), public.is_professor(),
  public.can_manage_school(), public.teaches_subject(uuid), public.sync_my_profile(),
  public.review_application(uuid, public.application_status, text),
  public.schedule_interview(uuid, timestamptz, uuid),
  public.record_interview_result(uuid, public.interview_result, text, text),
  public.assign_house(uuid, uuid),
  public.review_job_application(uuid, public.work_status, text),
  public.list_school_people(), public.my_interviews(), public.can_view_school()
to authenticated;

-- funções de trigger e internas: ninguém chama pela API
revoke execute on function
  public.set_updated_at(), public.apply_role_grant(), public.guard_last_staff(),
  public.guard_teacher_link(), public.guard_lesson_teacher(), public.fill_application_discord(),
  private.transition_application(uuid, public.application_status, text)
from public, anon, authenticated;

commit;
