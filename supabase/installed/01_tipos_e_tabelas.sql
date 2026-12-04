begin;

-- "aluno" não é um cargo, todo usuário logado é aluno. Admin = staff (não existe 'admin').
create type public.app_role as enum ('staff', 'professor');

-- pending = Análise | approved = Aprovada | interview = Entrevista
-- admitted = Admissão Concluída (admissão) | rejected = Reprovada
create type public.application_status as enum ('pending', 'approved', 'interview', 'admitted', 'rejected');

create type public.interview_result as enum ('pending', 'passed', 'failed');
create type public.lesson_type      as enum ('aula', 'prova', 'evento');
create type public.work_status      as enum ('pending', 'approved', 'rejected');

-- Um perfil por usuário autenticado. Criado/atualizado pela função sync_my_profile()
-- usando o Discord ID VERIFICADO (auth.identities). Nunca vem do navegador.
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  discord_id       text not null unique check (discord_id ~ '^[0-9]{17,20}$'),
  discord_username text not null check (char_length(discord_username) between 1 and 64),
  display_name     text not null check (char_length(display_name) between 1 and 100),
  avatar_url       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Pré-autorização por Discord ID: "este Discord ID é staff/professor".
-- Funciona mesmo antes da pessoa fazer o primeiro login.
create table public.role_grants (
  id         uuid primary key default gen_random_uuid(),
  discord_id text not null check (discord_id ~ '^[0-9]{17,20}$'),
  role       public.app_role not null,
  name       text not null check (char_length(name) between 2 and 80),
  granted_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (discord_id, role)
);

-- Cargos efetivos do usuário (espelho de role_grants, sincronizado no login).
-- Espelho para consultas da interface; autorização usa role_grants e identidade Discord verificada.
create table public.user_roles (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.houses (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  slug       text not null unique,
  created_at timestamptz not null default now()
);

-- Cada envio é uma linha nova. Cartas reprovadas ficam como histórico.
-- Ninguém edita carta: o status só muda pelas funções (RPC) de staff.
create table public.applications (
  id                   uuid primary key default gen_random_uuid(),
  applicant_id         uuid not null references public.profiles (id) on delete cascade,

  real_name            text not null check (char_length(real_name) between 2 and 100),
  real_age             int  not null check (real_age between 18 and 120),
  adult_confirmed      boolean not null check (adult_confirmed),
  character_name       text not null check (char_length(character_name) between 2 and 100),
  character_age        int  not null check (character_age between 1 and 200),
  discord_username     text not null check (char_length(discord_username) between 2 and 64),
  character_lore       text not null check (char_length(character_lore) between 50 and 20000),
  house_preference_1_id uuid not null references public.houses (id),
  house_preference_2_id uuid not null references public.houses (id),

  status               public.application_status not null default 'pending',
  staff_response       text check (staff_response is null or char_length(staff_response) <= 4000),
  reviewed_by          uuid references public.profiles (id) on delete set null,
  reviewed_at          timestamptz,

  created_at           timestamptz not null default now(),

  check (house_preference_1_id <> house_preference_2_id),
  -- carta pendente nunca foi revisada; qualquer outro status já foi
  check ((status = 'pending') = (reviewed_at is null))
);
-- no máximo UMA carta "viva" por pessoa (pendente/aprovada/entrevista/admitida).
-- Só depois de reprovada a pessoa pode reenviar (sem tempo de espera).
create unique index applications_one_active_per_applicant
  on public.applications (applicant_id) where status <> 'rejected';
create index applications_status_created_idx on public.applications (status, created_at desc);
create index applications_applicant_created_idx on public.applications (applicant_id, created_at desc);
create index applications_reviewed_by_idx on public.applications (reviewed_by);

-- Auditoria imutável de cada decisão.
create table public.application_reviews (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid not null references public.applications (id) on delete cascade,
  reviewer_id     uuid references public.profiles (id) on delete set null,
  previous_status public.application_status not null,
  new_status      public.application_status not null,
  response        text,
  created_at      timestamptz not null default now()
);
create index application_reviews_application_idx on public.application_reviews (application_id, created_at desc);

-- Entrevista (sempre conduzida por staff): data/horário e resultado.
create table public.interviews (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  interviewer_id uuid references public.profiles (id) on delete set null,
  scheduled_at   timestamptz not null,
  result         public.interview_result not null default 'pending',
  notes          text check (notes is null or char_length(notes) <= 4000),
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check ((result = 'pending') = (completed_at is null))
);
create unique index interviews_one_pending_per_application
  on public.interviews (application_id) where result = 'pending';
create index interviews_application_idx on public.interviews (application_id);
create index interviews_scheduled_idx on public.interviews (scheduled_at);
create index interviews_interviewer_idx on public.interviews (interviewer_id);

-- Aluno admitido. Criada quando a carta vira 'admitted'.
-- A casa é atribuída DEPOIS, separadamente, só pela staff (house_id começa nulo).
create table public.student_enrollments (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null unique references public.profiles (id) on delete cascade,
  application_id     uuid not null unique references public.applications (id) on delete cascade,
  house_id           uuid references public.houses (id) on delete restrict,
  house_assigned_by  uuid references public.profiles (id) on delete set null,
  house_assigned_at  timestamptz,
  admitted_by        uuid references public.profiles (id) on delete set null,
  admitted_at        timestamptz not null default now(),
  arcane_connected    boolean not null default false,
  arcane_connected_at timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check ((arcane_connected_at is not null) = arcane_connected),
  check ((house_id is not null) = (house_assigned_at is not null))
);
create index student_enrollments_house_idx on public.student_enrollments (house_id);

create table public.subjects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(name) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  is_active   boolean not null default true,
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Quais professores ministram quais disciplinas (N:N). Só staff vincula.
create table public.teacher_subjects (
  subject_id uuid not null references public.subjects (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (subject_id, teacher_id)
);
create index teacher_subjects_teacher_idx on public.teacher_subjects (teacher_id);

-- Aulas, provas e eventos (evento único, sem recorrência). Sala é texto livre.
create table public.lessons (
  id               uuid primary key default gen_random_uuid(),
  type             public.lesson_type not null default 'aula',
  subject_id       uuid references public.subjects (id) on delete restrict,
  teacher_id       uuid references public.profiles (id) on delete set null,
  title            text check (title is null or char_length(title) between 2 and 160),
  starts_at        timestamptz not null,
  duration_minutes int not null default 60 check (duration_minutes between 5 and 600),
  room             text check (room is null or char_length(room) <= 80),
  description      text not null default '' check (char_length(description) <= 4000),
  created_by       uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- toda aula/prova tem disciplina; só "evento" pode existir sem ela (mas precisa de título)
  check (subject_id is not null or (type = 'evento' and title is not null))
);
create index lessons_starts_at_idx on public.lessons (starts_at);
create index lessons_subject_idx   on public.lessons (subject_id);
create index lessons_teacher_idx   on public.lessons (teacher_id);

-- Mural da escola.
create table public.announcements (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid default auth.uid() references public.profiles (id) on delete set null,
  title      text not null check (char_length(title) between 2 and 160),
  body       text not null check (char_length(body) between 1 and 10000),
  pinned     boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index announcements_created_idx on public.announcements (pinned desc, created_at desc);
create index announcements_author_idx  on public.announcements (author_id);

-- Futuro (não criado agora): grades (notas), assignments (atividades).

create table public.job_areas (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title       text not null,
  description text not null default '',
  is_open     boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.job_applications (
  id             uuid primary key default gen_random_uuid(),
  area_id        uuid not null references public.job_areas (id) on delete restrict,
  applicant_id   uuid not null references public.profiles (id) on delete cascade,
  answers        jsonb not null check (jsonb_typeof(answers) = 'object'),
  status         public.work_status not null default 'pending',
  staff_response text check (staff_response is null or char_length(staff_response) <= 4000),
  reviewed_by    uuid references public.profiles (id) on delete set null,
  reviewed_at    timestamptz,
  created_at     timestamptz not null default now(),
  check ((status = 'pending') = (reviewed_at is null))
);
-- uma candidatura ativa por pessoa por área (reprovada libera reenviar)
create unique index job_applications_one_active
  on public.job_applications (applicant_id, area_id) where status <> 'rejected';
create index job_applications_area_status_idx on public.job_applications (area_id, status, created_at desc);
create index job_applications_reviewed_by_idx on public.job_applications (reviewed_by);

create table public.job_application_reviews (
  id                 uuid primary key default gen_random_uuid(),
  job_application_id uuid not null references public.job_applications (id) on delete cascade,
  reviewer_id        uuid references public.profiles (id) on delete set null,
  previous_status    public.work_status not null,
  new_status         public.work_status not null,
  response           text,
  created_at         timestamptz not null default now()
);
create index job_application_reviews_idx on public.job_application_reviews (job_application_id, created_at desc);

-- Segurança desde a primeira migração: nenhuma tabela fica aberta entre scripts.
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

commit;
