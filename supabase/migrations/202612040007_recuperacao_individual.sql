begin;
-- Execute após 006. Mantém os trabalhos, envios e resultados anteriores.
alter table public.weekly_recovery_tasks drop constraint weekly_recovery_tasks_week_start_key;
alter table public.weekly_recovery_tasks add column attachment_path text unique, add column attachment_name text;
alter table public.weekly_recovery_tasks add constraint recovery_attachment_pair check ((attachment_path is null) = (attachment_name is null));
create table public.weekly_recovery_recipients (
 task_id uuid not null references public.weekly_recovery_tasks(id),
 character_id uuid not null references public.student_characters(id),
 week_start date not null,
 primary key(task_id,character_id), unique(character_id,week_start)
);
-- Preserva todos os trabalhos já entregues. Trabalhos gerais sem envio não são atribuídos automaticamente.
insert into public.weekly_recovery_recipients(task_id,character_id,week_start)
select s.task_id,s.character_id,t.week_start from public.weekly_recovery_submissions s join public.weekly_recovery_tasks t on t.id=s.task_id;
alter table public.weekly_recovery_recipients enable row level security;
revoke all on public.weekly_recovery_recipients from public,anon,authenticated;

create function private.can_assign_weekly_recovery(p_character uuid,p_week date) returns boolean
language sql stable security definer set search_path='' as $$
 select public.can_manage_school() and exists (
   select 1 from public.student_characters c join public.academic_records a on a.character_id=c.id
   join public.lessons l on l.id=a.lesson_id
   join public.lesson_registrations r on r.lesson_id=l.id and r.character_id=c.id
   where c.id=p_character and c.user_id<>auth.uid() and a.attendance='ausente'
   and l.type in ('aula','prova')
   and (l.starts_at at time zone 'America/Sao_Paulo')::date>=p_week-7
   and (l.starts_at at time zone 'America/Sao_Paulo')::date<p_week
   and private.can_assess_lesson(l.id)
 );
$$;
create function public.recovery_eligible_students() returns table(id uuid,name text,school_year int)
language sql stable security definer set search_path='' as $$
 select c.id,c.name,c.school_year from public.student_characters c
 where private.can_assign_weekly_recovery(c.id,private.current_school_week())
 and not exists(select 1 from public.weekly_recovery_recipients r where r.character_id=c.id and r.week_start=private.current_school_week()) order by c.name;
$$;
create function public.publish_targeted_recovery(p_title text,p_instructions text,p_characters uuid[],p_attachment_path text default null,p_attachment_name text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare w date:=private.current_school_week(); tid uuid; cid uuid;
begin
 if not public.can_manage_school() then raise exception 'Sem permissão'; end if;
 if coalesce(cardinality(p_characters),0)=0 then raise exception 'Selecione pelo menos um aluno'; end if;
 if cardinality(p_characters)>200 then raise exception 'Máximo de 200 alunos por publicação'; end if;
 if p_attachment_path is not null then
   if p_attachment_name is null or char_length(p_attachment_name) not between 1 and 255 then raise exception 'Nome de anexo inválido'; end if;
   if split_part(p_attachment_path,'/',1)<>auth.uid()::text or not exists(select 1 from storage.objects o where o.bucket_id='weekly-recovery' and o.name=p_attachment_path and o.owner_id=auth.uid()::text) then raise exception 'Anexo inválido'; end if;
 elsif p_attachment_name is not null then raise exception 'Anexo inválido'; end if;
 foreach cid in array p_characters loop
   if cid is null or not private.can_assign_weekly_recovery(cid,w) then raise exception 'Aluno sem falta elegível ou fora das suas aulas'; end if;
 end loop;
 insert into public.weekly_recovery_tasks(week_start,title,instructions,created_by,attachment_path,attachment_name)
 values(w,btrim(p_title),btrim(p_instructions),auth.uid(),p_attachment_path,p_attachment_name) returning id into tid;
 insert into public.weekly_recovery_recipients(task_id,character_id,week_start)
 select tid,c,w from (select distinct unnest(p_characters) as c) x;
 return tid;
end $$;
create function public.my_targeted_recovery(p_character uuid)
returns table(id uuid,week_start date,title text,instructions text,submission_id uuid,answer text,status text,feedback text,eligible boolean,is_open boolean,attachment_path text,attachment_name text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then raise exception 'Personagem inválido'; end if;
 return query select t.id,t.week_start,t.title,t.instructions,s.id,s.answer,s.status,s.feedback,private.has_previous_week_absence(p_character,t.week_start),t.week_start=private.current_school_week(),t.attachment_path,t.attachment_name
 from public.weekly_recovery_recipients r join public.weekly_recovery_tasks t on t.id=r.task_id
 left join public.weekly_recovery_submissions s on s.task_id=t.id and s.character_id=r.character_id
 where r.character_id=p_character order by t.week_start desc;
end $$;
create function public.manage_targeted_recovery()
returns table(id uuid,week_start date,title text,instructions text,submission_id uuid,character_id uuid,character_name text,answer text,status text,feedback text,attachment_path text,attachment_name text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.can_manage_school() then raise exception 'Sem permissão'; end if;
 return query select t.id,t.week_start,t.title,t.instructions,s.id,c.id,c.name,s.answer,s.status,s.feedback,t.attachment_path,t.attachment_name
 from public.weekly_recovery_recipients r join public.weekly_recovery_tasks t on t.id=r.task_id
 join public.student_characters c on c.id=r.character_id
 left join public.weekly_recovery_submissions s on s.task_id=t.id and s.character_id=r.character_id
 where public.is_staff() or t.created_by=auth.uid() order by t.week_start desc,t.created_at desc,c.name;
end $$;
create or replace function public.submit_weekly_recovery(p_task uuid,p_character uuid,p_answer text) returns void
language plpgsql security definer set search_path='' as $$
declare w date;
begin
 if not exists(select 1 from public.student_characters c where c.id=p_character and c.user_id=auth.uid()) then raise exception 'Personagem inválido'; end if;
 select r.week_start into w from public.weekly_recovery_recipients r where r.task_id=p_task and r.character_id=p_character;
 if w is null then raise exception 'Trabalho não atribuído a este personagem'; end if;
 if w<>private.current_school_week() then raise exception 'Prazo de envio encerrado'; end if;
 if not private.has_previous_week_absence(p_character,w) then raise exception 'Não há faltas validadas na semana anterior'; end if;
 insert into public.weekly_recovery_submissions(task_id,character_id,answer) values(p_task,p_character,btrim(p_answer));
end $$;
create or replace function public.review_weekly_recovery(p_submission uuid,p_approve boolean,p_feedback text default null) returns void
language plpgsql security definer set search_path='' as $$
declare s public.weekly_recovery_submissions;
begin
 if not public.can_manage_school() then raise exception 'Sem permissão'; end if;
 if p_approve is null then raise exception 'Decisão inválida'; end if;
 select x.* into s from public.weekly_recovery_submissions x join public.weekly_recovery_tasks t on t.id=x.task_id where x.id=p_submission and (public.is_staff() or t.created_by=auth.uid()) for update of x;
 if not found or s.status<>'pending' then raise exception 'Envio não encontrado ou já avaliado'; end if;
 if exists(select 1 from public.student_characters c where c.id=s.character_id and c.user_id=auth.uid()) then raise exception 'Outro membro da equipe deve avaliar seu personagem'; end if;
 update public.weekly_recovery_submissions set status=case when p_approve then 'approved' else 'rejected' end,feedback=nullif(btrim(p_feedback),''),reviewer_id=auth.uid(),reviewed_at=now() where id=s.id;
end $$;
-- Arquivo privado: crie o bucket weekly-recovery no painel Storage (10 MB; PDF, PNG, JPEG, DOCX).
create function public.can_read_recovery_attachment(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and (
   (public.can_manage_school() and split_part(p_path,'/',1)=auth.uid()::text)
   or exists(select 1 from public.weekly_recovery_tasks t where t.attachment_path=p_path and (
      public.is_staff() or (public.can_manage_school() and t.created_by=auth.uid()) or exists(
        select 1 from public.weekly_recovery_recipients r join public.student_characters c on c.id=r.character_id where r.task_id=t.id and c.user_id=auth.uid()
      )
   ))
 );
$$;
create function public.can_delete_recovery_upload(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
 select public.can_manage_school() and split_part(p_path,'/',1)=auth.uid()::text and not exists(select 1 from public.weekly_recovery_tasks t where t.attachment_path=p_path);
$$;
create policy weekly_recovery_upload on storage.objects for insert to authenticated with check(bucket_id='weekly-recovery' and public.can_manage_school() and (storage.foldername(name))[1]=auth.uid()::text);
create policy weekly_recovery_read on storage.objects for select to authenticated using(bucket_id='weekly-recovery' and public.can_read_recovery_attachment(name));
create policy weekly_recovery_cleanup on storage.objects for delete to authenticated using(bucket_id='weekly-recovery' and public.can_delete_recovery_upload(name));
revoke execute on function private.can_assign_weekly_recovery(uuid,date) from public,anon,authenticated;
revoke execute on function public.publish_weekly_recovery(text,text),public.my_weekly_recovery(uuid),public.staff_weekly_recovery() from public,anon,authenticated;
revoke execute on function public.recovery_eligible_students(),public.publish_targeted_recovery(text,text,uuid[],text,text),public.my_targeted_recovery(uuid),public.manage_targeted_recovery(),public.can_read_recovery_attachment(text),public.can_delete_recovery_upload(text) from public,anon;
grant execute on function public.recovery_eligible_students(),public.publish_targeted_recovery(text,text,uuid[],text,text),public.my_targeted_recovery(uuid),public.manage_targeted_recovery(),public.can_read_recovery_attachment(text),public.can_delete_recovery_upload(text) to authenticated;
commit;
