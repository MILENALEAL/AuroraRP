-- Execute UMA VEZ no projeto AuroraRP existente, após os quatro scripts originais.
-- Mantém as antigas preferências (se houver dados), tornando-as opcionais e não editáveis pelo cliente.
begin;
alter table public.applications alter column house_preference_1_id drop not null, alter column house_preference_2_id drop not null;
revoke insert (house_preference_1_id,house_preference_2_id) on public.applications from authenticated, anon, public;
-- Casa passa a ser determinada pelo jogo; preserve a coluna para futura integração autenticada.
revoke execute on function public.assign_house(uuid,uuid) from public,anon,authenticated;
create table public.lesson_plans (
 id uuid primary key default gen_random_uuid(), teacher_id uuid not null references public.profiles(id) on delete cascade,
 subject_id uuid references public.subjects(id) on delete set null,
 title text not null check(char_length(btrim(title)) between 2 and 160),
 objectives text not null default '' check(char_length(objectives)<=10000),
 content text not null default '' check(char_length(content)<=10000),
 materials text not null default '' check(char_length(materials)<=10000),
 notes text not null default '' check(char_length(notes)<=10000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index lesson_plans_teacher_idx on public.lesson_plans(teacher_id);
create index lesson_plans_subject_idx on public.lesson_plans(subject_id);
create trigger set_updated_at before update on public.lesson_plans for each row execute function public.set_updated_at();
alter table public.lesson_plans enable row level security;
revoke all on public.lesson_plans from public,anon,authenticated;
grant select,delete on public.lesson_plans to authenticated;
grant insert(teacher_id,subject_id,title,objectives,content,materials,notes) on public.lesson_plans to authenticated;
grant update(subject_id,title,objectives,content,materials,notes) on public.lesson_plans to authenticated;
create policy plans_read on public.lesson_plans for select to authenticated using (public.is_staff() or (public.is_professor() and teacher_id=auth.uid()));
create policy plans_insert on public.lesson_plans for insert to authenticated with check (teacher_id=auth.uid() and (public.is_staff() or (public.is_professor() and (subject_id is null or public.teaches_subject(subject_id)))));
create policy plans_update on public.lesson_plans for update to authenticated using (public.is_staff() or (public.is_professor() and teacher_id=auth.uid())) with check(public.is_staff() or (public.is_professor() and teacher_id=auth.uid() and (subject_id is null or public.teaches_subject(subject_id))));
create policy plans_delete on public.lesson_plans for delete to authenticated using (public.is_staff() or (public.is_professor() and teacher_id=auth.uid()));
commit;
