begin;
-- Notas e presença são independentes. NULL = presença ainda não validada.
alter table public.academic_records alter column attendance drop not null;

create function private.can_assess_lesson(p_lesson uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists (
   select 1 from public.lessons l where l.id=p_lesson and l.type in ('aula','prova')
   and (public.is_staff() or (public.is_professor() and l.teacher_id=auth.uid() and public.teaches_subject(l.subject_id)))
 );
$$;
create function private.check_lesson_assessment(p_lesson uuid,p_character uuid) returns public.lessons
language plpgsql security definer set search_path='' as $$
declare l public.lessons;
begin
 if not private.can_assess_lesson(p_lesson) then raise exception 'Sem permissão para esta aula'; end if;
 select * into l from public.lessons where id=p_lesson for update;
 if not found or not private.can_assess_lesson(p_lesson) then raise exception 'Aula não encontrada ou sem permissão'; end if;
 if l.starts_at + make_interval(mins=>l.duration_minutes) > now() then raise exception 'A aula ainda não terminou'; end if;
 if not exists(select 1 from public.lesson_registrations r where r.lesson_id=p_lesson and r.character_id=p_character) then raise exception 'Personagem não inscrito nesta aula'; end if;
 if exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then raise exception 'Outro membro da equipe deve avaliar seu personagem'; end if;
 return l;
end $$;
create function public.lesson_academic_roster(p_lesson uuid)
returns table(character_id uuid,name text,attendance text,grade text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not private.can_assess_lesson(p_lesson) then raise exception 'Sem permissão para esta aula'; end if;
 return query select c.id,c.name,a.attendance,case when l.type='prova' then a.grade else null end
 from public.lesson_registrations r join public.student_characters c on c.id=r.character_id
 join public.lessons l on l.id=r.lesson_id
 left join public.academic_records a on a.lesson_id=r.lesson_id and a.character_id=r.character_id
 where r.lesson_id=p_lesson order by c.name;
end $$;
create function public.record_lesson_attendance(p_lesson uuid,p_character uuid,p_attendance text)
returns void language plpgsql security definer set search_path='' as $$
begin
 perform private.check_lesson_assessment(p_lesson,p_character);
 if p_attendance is null or p_attendance not in ('presente','ausente') then raise exception 'Selecione presente ou ausente'; end if;
 insert into public.academic_records(character_id,lesson_id,attendance,created_by)
 values(p_character,p_lesson,p_attendance,auth.uid())
 on conflict(character_id,lesson_id) do update set attendance=excluded.attendance,created_by=excluded.created_by,created_at=now();
end $$;
create function public.record_exam_grade(p_lesson uuid,p_character uuid,p_grade text)
returns void language plpgsql security definer set search_path='' as $$
declare l public.lessons;
begin
 l:=private.check_lesson_assessment(p_lesson,p_character);
 if l.type<>'prova' then raise exception 'Notas só podem ser lançadas em provas'; end if;
 if p_grade is null or p_grade not in ('O','E','A','P','D','T') then raise exception 'Nota inválida'; end if;
 insert into public.academic_records(character_id,lesson_id,grade,created_by)
 values(p_character,p_lesson,p_grade,auth.uid())
 on conflict(character_id,lesson_id) do update set grade=excluded.grade,created_by=excluded.created_by,created_at=now();
end $$;
-- A interface antiga não poderá contornar as novas regras.
revoke execute on function public.record_academic_result(uuid,uuid,text,text) from public,anon,authenticated;

-- Semana civil: segunda a domingo, horário de Brasília.
create function private.current_school_week() returns date language sql stable set search_path='' as $$
 select date_trunc('week',now() at time zone 'America/Sao_Paulo')::date;
$$;
create table public.weekly_recovery_tasks (
 id uuid primary key default gen_random_uuid(), week_start date not null unique,
 title text not null check(char_length(btrim(title)) between 2 and 160),
 instructions text not null check(char_length(btrim(instructions)) between 2 and 10000),
 created_by uuid not null references public.profiles(id), created_at timestamptz not null default now(),
 check(extract(isodow from week_start)=1)
);
create table public.weekly_recovery_submissions (
 id uuid primary key default gen_random_uuid(),task_id uuid not null references public.weekly_recovery_tasks(id),
 character_id uuid not null references public.student_characters(id),
 answer text not null check(char_length(btrim(answer)) between 2 and 20000),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 feedback text check(char_length(feedback)<=4000), reviewer_id uuid references public.profiles(id),
 created_at timestamptz not null default now(), reviewed_at timestamptz,
 unique(task_id,character_id)
);
alter table public.weekly_recovery_tasks enable row level security;
alter table public.weekly_recovery_submissions enable row level security;
revoke all on public.weekly_recovery_tasks,public.weekly_recovery_submissions from public,anon,authenticated;
-- Apenas RPCs autenticadas. Sem acesso direto às tabelas.
create function private.has_previous_week_absence(p_character uuid,p_week date) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.academic_records a join public.lessons l on l.id=a.lesson_id
 join public.lesson_registrations r on r.lesson_id=a.lesson_id and r.character_id=a.character_id
 where a.character_id=p_character and a.attendance='ausente' and l.type in ('aula','prova')
 and (l.starts_at at time zone 'America/Sao_Paulo')::date>=p_week-7
 and (l.starts_at at time zone 'America/Sao_Paulo')::date<p_week);
$$;
create function public.publish_weekly_recovery(p_title text,p_instructions text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Área exclusiva da Staff'; end if;
 insert into public.weekly_recovery_tasks(week_start,title,instructions,created_by)
 values(private.current_school_week(),btrim(p_title),btrim(p_instructions),auth.uid());
end $$;
create function public.my_weekly_recovery(p_character uuid)
returns table(id uuid,week_start date,title text,instructions text,submission_id uuid,answer text,status text,feedback text,eligible boolean,is_open boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then raise exception 'Personagem inválido'; end if;
 return query select t.id,t.week_start,t.title,t.instructions,s.id,s.answer,s.status,s.feedback,
 private.has_previous_week_absence(p_character,t.week_start),t.week_start=private.current_school_week()
 from public.weekly_recovery_tasks t left join public.weekly_recovery_submissions s on s.task_id=t.id and s.character_id=p_character
 where t.week_start=private.current_school_week() or s.id is not null order by t.week_start desc;
end $$;
create function public.submit_weekly_recovery(p_task uuid,p_character uuid,p_answer text) returns void
language plpgsql security definer set search_path='' as $$
declare w date;
begin
 if not exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then raise exception 'Personagem inválido'; end if;
 select week_start into w from public.weekly_recovery_tasks where id=p_task;
 if w is null or w<>private.current_school_week() then raise exception 'Prazo de envio encerrado'; end if;
 if not private.has_previous_week_absence(p_character,w) then raise exception 'Não há faltas validadas na semana anterior'; end if;
 insert into public.weekly_recovery_submissions(task_id,character_id,answer) values(p_task,p_character,btrim(p_answer));
end $$;
create function public.staff_weekly_recovery()
returns table(id uuid,week_start date,title text,instructions text,submission_id uuid,character_name text,answer text,status text,feedback text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Área exclusiva da Staff'; end if;
 return query select t.id,t.week_start,t.title,t.instructions,s.id,c.name,s.answer,s.status,s.feedback
 from public.weekly_recovery_tasks t left join public.weekly_recovery_submissions s on s.task_id=t.id
 left join public.student_characters c on c.id=s.character_id order by t.week_start desc,s.created_at;
end $$;
create function public.review_weekly_recovery(p_submission uuid,p_approve boolean,p_feedback text default null) returns void
language plpgsql security definer set search_path='' as $$
declare s public.weekly_recovery_submissions;
begin
 if not public.is_staff() then raise exception 'Área exclusiva da Staff'; end if;
 if p_approve is null then raise exception 'Decisão inválida'; end if;
 select * into s from public.weekly_recovery_submissions where id=p_submission for update;
 if not found or s.status<>'pending' then raise exception 'Envio não encontrado ou já avaliado'; end if;
 if exists(select 1 from public.student_characters c where c.id=s.character_id and c.user_id=auth.uid()) then raise exception 'Outro membro da equipe deve avaliar seu personagem'; end if;
 update public.weekly_recovery_submissions set status=case when p_approve then 'approved' else 'rejected' end,
 feedback=nullif(btrim(p_feedback),''),reviewer_id=auth.uid(),reviewed_at=now() where id=s.id;
end $$;
-- A justificativa é derivada da aprovação; a falta original continua no histórico.
create function public.my_academic_results(p_character uuid)
returns table(id uuid,lesson_id uuid,grade text,attendance text,created_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then raise exception 'Personagem inválido'; end if;
 return query select a.id,a.lesson_id,case when l.type='prova' then a.grade else null end,
 case when r.character_id is null then null when a.attendance='ausente' and exists(
   select 1 from public.weekly_recovery_submissions s join public.weekly_recovery_tasks t on t.id=s.task_id
   where s.character_id=a.character_id and s.status='approved'
   and (l.starts_at at time zone 'America/Sao_Paulo')::date>=t.week_start-7
   and (l.starts_at at time zone 'America/Sao_Paulo')::date<t.week_start
 ) then 'justificada' else a.attendance end,a.created_at
 from public.academic_records a join public.lessons l on l.id=a.lesson_id
 left join public.lesson_registrations r on r.lesson_id=a.lesson_id and r.character_id=a.character_id
 where a.character_id=p_character and l.type in ('aula','prova')
 and (r.character_id is not null or (l.type='prova' and a.grade is not null)) order by a.created_at desc;
end $$;
revoke execute on function private.can_assess_lesson(uuid),private.check_lesson_assessment(uuid,uuid),private.current_school_week(),private.has_previous_week_absence(uuid,date) from public,anon,authenticated;
revoke execute on function public.lesson_academic_roster(uuid),public.record_lesson_attendance(uuid,uuid,text),public.record_exam_grade(uuid,uuid,text),public.publish_weekly_recovery(text,text),public.my_weekly_recovery(uuid),public.submit_weekly_recovery(uuid,uuid,text),public.staff_weekly_recovery(),public.review_weekly_recovery(uuid,boolean,text),public.my_academic_results(uuid) from public,anon;
grant execute on function public.lesson_academic_roster(uuid),public.record_lesson_attendance(uuid,uuid,text),public.record_exam_grade(uuid,uuid,text),public.publish_weekly_recovery(text,text),public.my_weekly_recovery(uuid),public.submit_weekly_recovery(uuid,uuid,text),public.staff_weekly_recovery(),public.review_weekly_recovery(uuid,boolean,text),public.my_academic_results(uuid) to authenticated;
commit;
