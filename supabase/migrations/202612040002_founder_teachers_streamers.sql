-- AURORA RP · 05 · Fundadora, personagens docentes e streamers
-- Execute uma vez, após a migration 202612040001. Tudo em uma transação.
begin;
-- Identidade exclusiva protegida, sem novo cargo editável pelo site.
create table private.founder (singleton boolean primary key default true check(singleton), discord_id text not null unique);
revoke all on private.founder from public,anon,authenticated;
do $$
declare founder_id text;
begin
  select min(discord_id) into founder_id from public.role_grants where role='staff' and lower(btrim(name))='fundadora'
  having count(*)=1;
  if founder_id is null then
    select min(discord_id) into founder_id from public.role_grants where role='staff' having count(*)=1;
  end if;
  if founder_id is null then raise exception 'FOUNDER_AMBIGUOUS: confirme no SQL Editor qual conta e a fundadora antes de continuar'; end if;
  insert into private.founder(discord_id) values(founder_id);
end $$;
create or replace function public.is_founder() returns boolean language sql stable security definer set search_path='' as $$
  select public.is_staff() and exists (
    select 1 from private.founder f join public.profiles p on p.discord_id=f.discord_id
    join auth.identities i on i.user_id=p.id and i.provider='discord' and i.provider_id=f.discord_id
    where p.id=auth.uid());
$$;
revoke execute on function public.is_founder() from public,anon;
grant execute on function public.is_founder() to authenticated;
-- A fundadora não pode ser removida; somente ela concede/revoga cargos Staff pelo site.
create or replace function private.guard_founder_grant() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op <> 'INSERT' then
    if old.role='staff' and exists(select 1 from private.founder where discord_id=old.discord_id) then
      raise exception 'FOUNDER_PROTECTED' using errcode='42501';
    end if;
  end if;
  if auth.uid() is not null and not public.is_founder() then
    if tg_op='INSERT' then
      if new.role='staff' then raise exception 'FOUNDER_ONLY' using errcode='42501'; end if;
    elsif old.role='staff' then raise exception 'FOUNDER_ONLY' using errcode='42501'; end if;
  end if;
  if tg_op='DELETE' then return old; end if; return new;
end $$;
revoke execute on function private.guard_founder_grant() from public,anon,authenticated;
create trigger guard_founder_grant before insert or update or delete on public.role_grants for each row execute function private.guard_founder_grant();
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
  if a.applicant_id = uid and not public.is_founder() then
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

  if not public.is_founder() and exists (select 1 from public.applications where id = p_application_id and applicant_id = auth.uid()) then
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
  if j.applicant_id = uid and not public.is_founder() then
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
-- A conta Discord continua sendo a identidade de autenticação. Personagens docentes são registros separados.
create table public.teacher_characters (
  id uuid primary key default gen_random_uuid(),
  discord_id text not null check(discord_id ~ '^[0-9]{17,20}$'),
  name text not null check(char_length(btrim(name)) between 2 and 100),
  created_at timestamptz not null default now()
);
create unique index teacher_characters_name_unique on public.teacher_characters(discord_id,lower(btrim(name)));
alter table public.teacher_characters enable row level security;
revoke all on public.teacher_characters from public,anon,authenticated;
grant select on public.teacher_characters to authenticated;
create policy teacher_characters_staff_read on public.teacher_characters for select to authenticated using(public.is_staff());
-- Preserva todos os professores existentes, inclusive os que ainda não fizeram login.
insert into public.teacher_characters(discord_id,name)
select discord_id,name from public.role_grants where role='professor' on conflict do nothing;
-- Preserva aulas históricas de professores que já perderam o cargo, sem usar o nome Discord como personagem.
insert into public.teacher_characters(discord_id,name)
select distinct p.discord_id,'Personagem anterior (não identificado)' from public.profiles p
where not exists(select 1 from public.teacher_characters c where c.discord_id=p.discord_id)
and (exists(select 1 from public.teacher_subjects t where t.teacher_id=p.id)
 or exists(select 1 from public.lessons l where l.teacher_id=p.id)) on conflict do nothing;
-- Registro atômico de um personagem: permite mais de um por Discord, sem duplicar cargo.
create or replace function public.register_teacher(p_discord_id text,p_name text) returns uuid
language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if p_discord_id is null or p_discord_id !~ '^[0-9]{17,20}$' or p_name is null or char_length(btrim(p_name)) not between 2 and 80 then
    raise exception 'INVALID_TEACHER' using errcode='22023'; end if;
  insert into public.role_grants(discord_id,role,name) values(p_discord_id,'professor',btrim(p_name)) on conflict(discord_id,role) do nothing;
  insert into public.teacher_characters(discord_id,name) values(p_discord_id,btrim(p_name)) on conflict do nothing returning id into cid;
  if cid is null then select id into cid from public.teacher_characters where discord_id=p_discord_id and lower(btrim(name))=lower(btrim(p_name)); end if;
  return cid;
end $$;
-- Também cobre concessões realizadas diretamente no SQL Editor.
create or replace function private.seed_teacher_character() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.role='professor' then insert into public.teacher_characters(discord_id,name) values(new.discord_id,new.name) on conflict do nothing; end if;
  return new;
end $$;
create trigger seed_teacher_character after insert on public.role_grants for each row execute function private.seed_teacher_character();
revoke execute on function private.seed_teacher_character() from public,anon,authenticated;
-- Lista escolar sem Discord ID, nome Discord ou dados pessoais do perfil.
create or replace function public.list_teacher_characters() returns table(id uuid, user_id uuid, name text, active boolean)
language sql stable security definer set search_path='' as $$
  select c.id,p.id,c.name,exists(select 1 from public.role_grants g where g.discord_id=c.discord_id and g.role='professor')
  from public.teacher_characters c join public.profiles p on p.discord_id=c.discord_id
  where public.can_view_school()
    and exists(select 1 from auth.identities i where i.user_id=p.id and i.provider='discord' and i.provider_id=c.discord_id);
$$;
revoke execute on function public.register_teacher(text,text),public.list_teacher_characters() from public,anon;
grant execute on function public.register_teacher(text,text),public.list_teacher_characters() to authenticated;
-- Migra vínculos e aulas sem apagar registros. Cada disciplina pode ter vários personagens da mesma conta.
alter table public.teacher_subjects add column teacher_character_id uuid references public.teacher_characters(id) on delete restrict;
update public.teacher_subjects t set teacher_character_id=(select c.id from public.teacher_characters c join public.profiles p on p.discord_id=c.discord_id where p.id=t.teacher_id order by c.created_at,c.id limit 1);
alter table public.teacher_subjects alter column teacher_character_id set not null;
alter table public.teacher_subjects drop constraint teacher_subjects_pkey, add primary key(subject_id,teacher_character_id);
grant insert(teacher_character_id) on public.teacher_subjects to authenticated;
alter table public.lessons add column teacher_character_id uuid references public.teacher_characters(id) on delete restrict;
update public.lessons l set teacher_character_id=(select c.id from public.teacher_characters c join public.profiles p on p.discord_id=c.discord_id where p.id=l.teacher_id order by c.created_at,c.id limit 1) where l.teacher_id is not null;
grant insert(teacher_character_id),update(teacher_character_id) on public.lessons to authenticated;
alter table public.lesson_plans add column teacher_character_id uuid references public.teacher_characters(id) on delete restrict;
update public.lesson_plans l set teacher_character_id=(select c.id from public.teacher_characters c join public.profiles p on p.discord_id=c.discord_id where p.id=l.teacher_id order by c.created_at,c.id limit 1);
grant insert(teacher_character_id),update(teacher_character_id) on public.lesson_plans to authenticated;
-- Valida a associação personagem/conta e o vínculo específico de disciplina.
create or replace function private.guard_teacher_character() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if new.teacher_character_id is not distinct from old.teacher_character_id and new.teacher_id is not distinct from old.teacher_id and new.subject_id is not distinct from old.subject_id then return new; end if;
  end if;
  if new.teacher_character_id is null then
    if tg_table_name='teacher_subjects' or (tg_table_name='lessons' and new.teacher_id is not null) then raise exception 'TEACHER_CHARACTER_REQUIRED' using errcode='23514'; end if;
    if tg_table_name='lesson_plans' and not public.is_staff() then raise exception 'TEACHER_CHARACTER_REQUIRED' using errcode='23514'; end if;
    return new;
  end if;
  if not exists(select 1 from public.teacher_characters c join public.profiles p on p.discord_id=c.discord_id
    join public.role_grants g on g.discord_id=c.discord_id and g.role='professor'
    join auth.identities i on i.user_id=p.id and i.provider='discord' and i.provider_id=c.discord_id
    where c.id=new.teacher_character_id and p.id=new.teacher_id) then raise exception 'INVALID_TEACHER_CHARACTER' using errcode='23514'; end if;
  if tg_table_name in ('lessons','lesson_plans') and new.subject_id is not null and not exists(
    select 1 from public.teacher_subjects t where t.subject_id=new.subject_id and t.teacher_character_id=new.teacher_character_id and t.teacher_id=new.teacher_id
  ) then raise exception 'CHARACTER_NOT_LINKED_TO_SUBJECT' using errcode='23514'; end if;
  return new;
end $$;
create trigger guard_teacher_character before insert or update on public.teacher_subjects for each row execute function private.guard_teacher_character();
create trigger guard_teacher_character before insert or update on public.lessons for each row execute function private.guard_teacher_character();
create trigger guard_teacher_character before insert or update on public.lesson_plans for each row execute function private.guard_teacher_character();
revoke execute on function private.guard_teacher_character() from public,anon,authenticated;
-- A listagem antiga usava nomes do Discord; não fica mais disponível no cliente.
revoke execute on function public.list_school_people() from public,anon,authenticated;
insert into public.job_areas(slug,title,description) values('streamer','Streamer','Criação de conteúdo e transmissões do Aurora RP.') on conflict(slug) do nothing;
commit;
