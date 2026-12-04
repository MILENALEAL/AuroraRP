-- Aurora RP: entrevistas realizadas pelo Discord, sem agendamento no site.
-- Execute depois de 202612040002_founder_teachers_streamers.sql.
begin;

alter table public.interviews alter column scheduled_at drop not null;

create or replace function public.finish_application_interview(
  p_application_id uuid,
  p_result public.interview_result,
  p_response text default null
) returns public.interviews
language plpgsql security definer set search_path = '' as $$
declare
  a public.applications;
  iv public.interviews;
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_result is null or p_result not in ('passed', 'failed') then
    raise exception 'INVALID_RESULT' using errcode = '22023';
  end if;
  select * into a from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'APPLICATION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if a.applicant_id = auth.uid() and not public.is_founder() then
    raise exception 'SELF_REVIEW_FORBIDDEN' using errcode = '42501';
  end if;
  if a.status not in ('approved', 'interview') then
    raise exception 'INVALID_TRANSITION' using errcode = '22023';
  end if;
  -- Mantém o histórico e o fluxo de admissão original.
  if a.status = 'approved' then
    perform private.transition_application(a.id, 'interview', null);
  end if;
  select * into iv from public.interviews
    where application_id = a.id and result = 'pending' for update;
  if not found then
    insert into public.interviews (application_id, interviewer_id, scheduled_at)
      values (a.id, auth.uid(), null) returning * into iv;
  end if;
  return public.record_interview_result(iv.id, p_result, null, p_response);
end;
$$;

revoke execute on function public.finish_application_interview(uuid, public.interview_result, text)
  from public, anon;
grant execute on function public.finish_application_interview(uuid, public.interview_result, text)
  to authenticated;

-- Desativa o agendamento antigo para clientes da aplicação.
revoke execute on function public.schedule_interview(uuid, timestamptz, uuid)
  from public, anon, authenticated;

commit;
