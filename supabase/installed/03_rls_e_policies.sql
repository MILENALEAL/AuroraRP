-- AURORA RP · 03 · RLS e privilégios de coluna
-- Execute depois de 01 e 02, uma vez só, no SQL Editor.
-- RLS controla linhas; GRANT controla operações e colunas. Ambas são necessárias.
begin;

-- Reforço explícito; não depende da configuração automática do painel.
alter table public.profiles enable row level security;
revoke all on table public.profiles from public, anon, authenticated;
alter table public.role_grants enable row level security;
revoke all on table public.role_grants from public, anon, authenticated;
alter table public.user_roles enable row level security;
revoke all on table public.user_roles from public, anon, authenticated;
alter table public.houses enable row level security;
revoke all on table public.houses from public, anon, authenticated;
alter table public.applications enable row level security;
revoke all on table public.applications from public, anon, authenticated;
alter table public.application_reviews enable row level security;
revoke all on table public.application_reviews from public, anon, authenticated;
alter table public.interviews enable row level security;
revoke all on table public.interviews from public, anon, authenticated;
alter table public.student_enrollments enable row level security;
revoke all on table public.student_enrollments from public, anon, authenticated;
alter table public.subjects enable row level security;
revoke all on table public.subjects from public, anon, authenticated;
alter table public.teacher_subjects enable row level security;
revoke all on table public.teacher_subjects from public, anon, authenticated;
alter table public.lessons enable row level security;
revoke all on table public.lessons from public, anon, authenticated;
alter table public.announcements enable row level security;
revoke all on table public.announcements from public, anon, authenticated;
alter table public.job_areas enable row level security;
revoke all on table public.job_areas from public, anon, authenticated;
alter table public.job_applications enable row level security;
revoke all on table public.job_applications from public, anon, authenticated;
alter table public.job_application_reviews enable row level security;
revoke all on table public.job_application_reviews from public, anon, authenticated;

-- Perfis: somente o titular e a staff. Escrita pela RPC sync_my_profile().
grant select on public.profiles to authenticated;
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));

-- Concessões: somente staff pode consultar/conceder/revogar.
-- Não há UPDATE: mudança de cargo = nova concessão + revogação da antiga.
grant select, delete on public.role_grants to authenticated;
grant insert (discord_id, role, name) on public.role_grants to authenticated;
create policy grants_read on public.role_grants for select to authenticated
  using ((select public.is_staff()));
create policy grants_insert on public.role_grants for insert to authenticated
  with check ((select public.is_staff()) and granted_by = (select auth.uid()));
create policy grants_delete on public.role_grants for delete to authenticated
  using ((select public.is_staff()));

-- Espelho de cargos: jamais editável pelo cliente.
grant select on public.user_roles to authenticated;
create policy roles_read on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));

-- Casas: leitura necessária antes de enviar a carta; catálogo administrado no SQL.
grant select on public.houses to authenticated;
create policy houses_read on public.houses for select to authenticated using (true);

-- Cartas: envio novo, sem permissão para escrever status, resposta, datas ou revisor.
-- O Discord é preenchido automaticamente pelo trigger.
grant select on public.applications to authenticated;
grant insert (applicant_id, real_name, real_age, adult_confirmed, character_name,
  character_age, character_lore, house_preference_1_id, house_preference_2_id)
  on public.applications to authenticated;
create policy applications_read on public.applications for select to authenticated
  using (applicant_id = (select auth.uid()) or (select public.is_staff()));
create policy applications_insert on public.applications for insert to authenticated
  with check (applicant_id = (select auth.uid()) and status = 'pending'
    and reviewed_by is null and reviewed_at is null and staff_response is null);
-- Nenhum UPDATE/DELETE direto, inclusive staff: review_application, schedule_interview,
-- record_interview_result fazem a transição, registram a auditoria e validam o cargo.

grant select on public.application_reviews to authenticated;
create policy application_reviews_read on public.application_reviews for select to authenticated
  using ((select public.is_staff()) or exists (
    select 1 from public.applications a where a.id = application_id
      and a.applicant_id = (select auth.uid())
  ));

-- Entrevistas contêm notas internas. Alunos usam a RPC my_interviews().
grant select on public.interviews to authenticated;
create policy interviews_staff_read on public.interviews for select to authenticated
  using ((select public.is_staff()));

-- Admissões: titular e staff; casa via assign_house(). Arcane não é editável pelo cliente.
grant select on public.student_enrollments to authenticated;
create policy enrollments_read on public.student_enrollments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));

-- ESCOLA: admitidos consultam; professores e staff têm acesso mesmo sem admissão.
-- Professores criam disciplinas e editam as próprias/atribuídas; staff vincula docentes.
-- Exclusão física de disciplinas somente pela staff (FK protege aulas existentes).
grant select, delete on public.subjects to authenticated;
grant insert (name, description, is_active) on public.subjects to authenticated;
grant update (name, description, is_active) on public.subjects to authenticated;
create policy subjects_read on public.subjects for select to authenticated
  using ((select public.can_manage_school()) or ((select public.can_view_school()) and is_active));
create policy subjects_insert on public.subjects for insert to authenticated
  with check ((select public.can_manage_school()) and created_by = (select auth.uid()));
create policy subjects_update on public.subjects for update to authenticated
  using ((select public.is_staff()) or ((select public.is_professor()) and
    (created_by = (select auth.uid()) or public.teaches_subject(id))))
  with check ((select public.is_staff()) or ((select public.is_professor()) and
    (created_by = (select auth.uid()) or public.teaches_subject(id))));
create policy subjects_delete on public.subjects for delete to authenticated
  using ((select public.is_staff()));

grant select, delete on public.teacher_subjects to authenticated;
grant insert (subject_id, teacher_id) on public.teacher_subjects to authenticated;
create policy teacher_subjects_read on public.teacher_subjects for select to authenticated
  using ((select public.can_view_school()));
create policy teacher_subjects_insert on public.teacher_subjects for insert to authenticated
  with check ((select public.is_staff()));
create policy teacher_subjects_delete on public.teacher_subjects for delete to authenticated
  using ((select public.is_staff()));

-- Aulas, provas e eventos. Staff gere todos. Professor agenda para si mesmo nas
-- disciplinas atribuídas (ou evento sem disciplina) e só edita/exclui as próprias aulas.
-- created_by nunca pode ser escolhido/alterado pelo cliente.
grant select, delete on public.lessons to authenticated;
grant insert (type, subject_id, teacher_id, title, starts_at, duration_minutes, room, description)
  on public.lessons to authenticated;
grant update (type, subject_id, teacher_id, title, starts_at, duration_minutes, room, description)
  on public.lessons to authenticated;
create policy lessons_read on public.lessons for select to authenticated
  using ((select public.can_view_school()));
create policy lessons_insert on public.lessons for insert to authenticated
  with check (created_by = (select auth.uid()) and (
    (select public.is_staff()) or ((select public.is_professor()) and teacher_id = (select auth.uid())
      and ((type = 'evento' and subject_id is null) or public.teaches_subject(subject_id)))
  ));
create policy lessons_update on public.lessons for update to authenticated
  using ((select public.is_staff()) or ((select public.is_professor()) and teacher_id = (select auth.uid())))
  with check ((select public.is_staff()) or ((select public.is_professor()) and teacher_id = (select auth.uid())
    and ((type = 'evento' and subject_id is null) or public.teaches_subject(subject_id))));
create policy lessons_delete on public.lessons for delete to authenticated
  using ((select public.is_staff()) or ((select public.is_professor()) and teacher_id = (select auth.uid())));

-- Mural: equipe publica; professor gerencia apenas os próprios comunicados.
grant select, delete on public.announcements to authenticated;
grant insert (title, body, pinned) on public.announcements to authenticated;
grant update (title, body, pinned) on public.announcements to authenticated;
create policy announcements_read on public.announcements for select to authenticated
  using ((select public.can_view_school()));
create policy announcements_insert on public.announcements for insert to authenticated
  with check ((select public.can_manage_school()) and author_id = (select auth.uid()));
create policy announcements_update on public.announcements for update to authenticated
  using ((select public.is_staff()) or ((select public.is_professor()) and author_id = (select auth.uid())))
  with check ((select public.is_staff()) or ((select public.is_professor()) and author_id = (select auth.uid())));
create policy announcements_delete on public.announcements for delete to authenticated
  using ((select public.is_staff()) or ((select public.is_professor()) and author_id = (select auth.uid())));

-- Trabalhe Conosco: visitante pode ver áreas abertas, mas não enviar formulários.
-- Staff administra catálogo. Reprovação libera nova candidatura.
grant select on public.job_areas to anon, authenticated;
grant insert (slug, title, description, is_open) on public.job_areas to authenticated;
grant update (slug, title, description, is_open) on public.job_areas to authenticated;
create policy job_areas_public_read on public.job_areas for select to anon using (is_open);
create policy job_areas_read on public.job_areas for select to authenticated
  using (is_open or (select public.is_staff()));
create policy job_areas_insert on public.job_areas for insert to authenticated
  with check ((select public.is_staff()));
create policy job_areas_update on public.job_areas for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

grant select on public.job_applications to authenticated;
grant insert (area_id, applicant_id, answers) on public.job_applications to authenticated;
create policy job_applications_read on public.job_applications for select to authenticated
  using (applicant_id = (select auth.uid()) or (select public.is_staff()));
create policy job_applications_insert on public.job_applications for insert to authenticated
  with check (applicant_id = (select auth.uid()) and status = 'pending'
    and reviewed_at is null and reviewed_by is null and staff_response is null
    and exists (select 1 from public.job_areas j where j.id = area_id and j.is_open));
-- Avaliação só via review_job_application(). Aprovação não concede cargo automaticamente.
grant select on public.job_application_reviews to authenticated;
create policy job_reviews_staff_read on public.job_application_reviews for select to authenticated
  using ((select public.is_staff()));

commit;
