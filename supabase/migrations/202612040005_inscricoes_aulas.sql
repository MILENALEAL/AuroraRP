begin;
-- NULL conserva as aulas existentes como ilimitadas.
alter table public.lessons add column max_students integer
  check (max_students between 1 and 500);
grant insert(max_students), update(max_students) on public.lessons to authenticated;

create table public.lesson_registrations (
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  character_id uuid not null references public.student_characters(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lesson_id, character_id)
);
create index lesson_registrations_character_idx on public.lesson_registrations(character_id);
alter table public.lesson_registrations enable row level security;
revoke all on public.lesson_registrations from public, anon, authenticated;
grant select on public.lesson_registrations to authenticated;
create policy lesson_registrations_read on public.lesson_registrations for select to authenticated
using (exists (select 1 from public.student_characters c where c.id=character_id and c.user_id=(select auth.uid()))
  or (select public.is_staff())
  or ((select public.is_professor()) and exists(select 1 from public.lessons l where l.id=lesson_id and l.teacher_id=(select auth.uid()))));

-- Todas as alterações de vagas bloqueiam a mesma linha da aula.
create function public.set_lesson_registration(p_lesson uuid, p_character uuid, p_join boolean)
returns void language plpgsql security definer set search_path='' as $$
declare l public.lessons;
begin
  if auth.uid() is null or not exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then
    raise exception 'Personagem inválido ou sem permissão' using errcode='42501';
  end if;
  if not public.can_view_school() then raise exception 'Sem acesso à escola' using errcode='42501'; end if;
  if p_join is null then raise exception 'Operação inválida'; end if;
  select * into l from public.lessons where id=p_lesson for update;
  if not found then raise exception 'Aula não encontrada'; end if;
  if l.type not in ('aula','prova') then raise exception 'Este evento não recebe inscrições'; end if;
  if l.starts_at <= now() then raise exception 'As inscrições foram encerradas'; end if;
  if not p_join then
    delete from public.lesson_registrations where lesson_id=p_lesson and character_id=p_character;
    return;
  end if;
  if exists(select 1 from public.lesson_registrations where lesson_id=p_lesson and character_id=p_character) then return; end if;
  if l.max_students is not null and (select count(*) from public.lesson_registrations where lesson_id=p_lesson)>=l.max_students then
    raise exception 'Todas as vagas desta aula foram preenchidas';
  end if;
  insert into public.lesson_registrations(lesson_id,character_id) values(p_lesson,p_character);
end $$;

-- O aluno vê apenas contagens, sem acessar inscrições de outros jogadores.
create function public.lesson_registration_counts()
returns table(lesson_id uuid, total integer) language sql stable security definer set search_path='' as $$
  select l.id, count(r.character_id)::integer from public.lessons l
  left join public.lesson_registrations r on r.lesson_id=l.id
  where auth.uid() is not null and public.can_view_school()
  group by l.id;
$$;
create function public.lesson_registration_roster(p_lesson uuid)
returns table(character_id uuid, name text) language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not (public.is_staff() or (public.is_professor() and exists(select 1 from public.lessons l where l.id=p_lesson and l.teacher_id=auth.uid()))) then
    raise exception 'Sem permissão para consultar inscritos' using errcode='42501';
  end if;
  return query select c.id,c.name from public.lesson_registrations r join public.student_characters c on c.id=r.character_id where r.lesson_id=p_lesson order by c.name;
end $$;

create function private.guard_lesson_capacity() returns trigger language plpgsql security definer set search_path='' as $$
declare n bigint;
begin
  select count(*) into n from public.lesson_registrations where lesson_id=old.id;
  if new.max_students is not null and new.max_students<n then
    raise exception 'O limite não pode ser menor que a quantidade de inscritos';
  end if;
  if new.type='evento' and n>0 then raise exception 'Não é possível transformar uma aula com inscritos em evento'; end if;
  return new;
end $$;
create trigger guard_lesson_capacity before update of max_students,type on public.lessons
for each row execute function private.guard_lesson_capacity();
revoke execute on function private.guard_lesson_capacity() from public, anon, authenticated;
revoke execute on function public.set_lesson_registration(uuid,uuid,boolean), public.lesson_registration_counts(), public.lesson_registration_roster(uuid) from public,anon;
grant execute on function public.set_lesson_registration(uuid,uuid,boolean), public.lesson_registration_counts(), public.lesson_registration_roster(uuid) to authenticated;
commit;
