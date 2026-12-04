begin;
-- Apenas personagens admitidos existentes ou cadastrados pela equipe.
create table public.student_characters (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 enrollment_id uuid references public.student_enrollments(id) on delete set null unique,
 name text not null check (char_length(btrim(name)) between 2 and 100), age int check(age between 1 and 200),
 lineage text not null default '' check(char_length(lineage)<=200), story text not null default '' check(char_length(story)<=20000),
 photo_url text check(photo_url is null or (char_length(photo_url)<=1000 and photo_url ~ '^https://')),
 school_year int not null default 1 check(school_year between 1 and 7), house_id uuid references public.houses(id),
 created_at timestamptz not null default now(), unique(user_id,name)
);
create unique index student_characters_name_unique on public.student_characters(user_id,lower(btrim(name)));
create index student_characters_user_idx on public.student_characters(user_id);
create table public.discord_house_memberships (
 user_id uuid not null references public.profiles(id) on delete cascade, house_id uuid not null references public.houses(id),
 synced_at timestamptz not null default now(), primary key(user_id,house_id)
);
create table public.academic_records (
 id uuid primary key default gen_random_uuid(), character_id uuid not null references public.student_characters(id),
 lesson_id uuid not null references public.lessons(id), grade text check(grade in ('O','E','A','P','D','T')),
 attendance text not null check(attendance in ('presente','ausente','justificada')),
 created_by uuid not null references public.profiles(id), created_at timestamptz not null default now(), unique(character_id,lesson_id)
);
create table public.house_point_entries (
 id uuid primary key default gen_random_uuid(), character_id uuid not null references public.student_characters(id), house_id uuid not null references public.houses(id),
 points int not null check(points between -100 and 100 and points<>0), reason text not null check(char_length(btrim(reason)) between 2 and 500),
 created_by uuid not null references public.profiles(id), created_at timestamptz not null default now()
);
create index academic_character_idx on public.academic_records(character_id);
create index points_character_idx on public.house_point_entries(character_id);
create index points_house_idx on public.house_point_entries(house_id);
-- Serialize creation per account to enforce maximum even under simultaneous requests.
create function private.guard_student_character_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.profiles where id=new.user_id for update;
 if (select count(*) from public.student_characters where user_id=new.user_id)>=3 then raise exception 'Limite de três personagens atingido'; end if;
 return new;
end $$;
create trigger student_character_limit before insert on public.student_characters for each row execute function private.guard_student_character_limit();
insert into public.student_characters(user_id,enrollment_id,name,age,story)
select e.user_id,e.id,a.character_name,a.character_age,a.character_lore from public.student_enrollments e join public.applications a on a.id=e.application_id;
create function private.create_admitted_character() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.student_characters(user_id,enrollment_id,name,age,story)
 select new.user_id,new.id,a.character_name,a.character_age,a.character_lore from public.applications a where a.id=new.application_id
 on conflict(user_id,name) do nothing;
 return new;
end $$;
create trigger create_admitted_character after insert on public.student_enrollments for each row execute function private.create_admitted_character();
-- Called ONLY by trusted server, which verifies current Discord membership itself.
create function public.sync_discord_houses(p_user uuid,p_slugs text[]) returns void language plpgsql security definer set search_path='' as $$
begin
 if p_user is null or not exists(select 1 from public.profiles where id=p_user) then raise exception 'Perfil inexistente'; end if;
 perform 1 from public.profiles where id=p_user for update;
 delete from public.discord_house_memberships where user_id=p_user;
 insert into public.discord_house_memberships(user_id,house_id) select p_user,id from public.houses where slug=any(p_slugs);
 update public.student_characters c set house_id=null where c.user_id=p_user and c.house_id is not null and not exists(select 1 from public.discord_house_memberships m where m.user_id=p_user and m.house_id=c.house_id);
 -- A single character and a single verified house can be assigned unambiguously.
 if (select count(*) from public.student_characters where user_id=p_user)=1 and (select count(*) from public.discord_house_memberships where user_id=p_user)=1 then
  update public.student_characters set house_id=(select house_id from public.discord_house_memberships where user_id=p_user) where user_id=p_user;
 end if;
end $$;
create function public.bind_character_house(p_character uuid,p_house uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 -- Self-reported mapping among VERIFIED account roles, not verified character-level game data.
 perform 1 from public.profiles where id=auth.uid() for update;
 if not exists(select 1 from public.student_characters where id=p_character and user_id=auth.uid()) or not exists(select 1 from public.discord_house_memberships where user_id=auth.uid() and house_id=p_house and synced_at>now()-interval '15 minutes') then raise exception 'Casa não verificada ou personagem inválido'; end if;
 update public.student_characters set house_id=p_house where id=p_character and house_id is null;
 if not found then raise exception 'Personagem já vinculado; solicite correção à Staff'; end if;
end $$;
create function public.register_student_character(p_discord text,p_name text,p_age int,p_year int) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid; c uuid;
begin
 if not public.is_staff() then raise exception 'Sem permissão'; end if;
 select id into u from public.profiles where discord_id=p_discord;
 if not exists(select 1 from public.student_enrollments where user_id=u) then raise exception 'Conta ainda não admitida'; end if;
 insert into public.student_characters(user_id,name,age,school_year) values(u,btrim(p_name),p_age,p_year) returning id into c;
 return c;
end $$;
create function public.reset_character_house(p_character uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Sem permissão'; end if;
 update public.student_characters set house_id=null where id=p_character;
end $$;
create function public.update_character_year(p_character uuid,p_year int) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_staff() then raise exception 'Sem permissão'; end if;
 update public.student_characters set school_year=p_year where id=p_character;
end $$;
create function public.school_student_directory() returns table(id uuid,name text,school_year int,house_id uuid) language sql stable security definer set search_path='' as $$
 select c.id,c.name,c.school_year,c.house_id from public.student_characters c where public.can_manage_school() order by c.name;
$$;
create function public.record_academic_result(p_character uuid,p_lesson uuid,p_grade text,p_attendance text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.lessons where id=p_lesson and type in ('aula','prova')) then raise exception 'Selecione uma aula ou prova'; end if;
 if not (public.is_staff() or (public.is_professor() and exists(select 1 from public.lessons l where l.id=p_lesson and l.teacher_id=auth.uid() and public.teaches_subject(l.subject_id)))) then raise exception 'Sem permissão para esta aula'; end if;
 if exists(select 1 from public.student_characters where id=p_character and user_id=auth.uid()) then raise exception 'Não é permitido avaliar seu próprio personagem'; end if;
 insert into public.academic_records(character_id,lesson_id,grade,attendance,created_by) values(p_character,p_lesson,p_grade,p_attendance,auth.uid()) on conflict(character_id,lesson_id) do update set grade=excluded.grade,attendance=excluded.attendance,created_by=excluded.created_by,created_at=now();
end $$;
create function public.award_house_points(p_character uuid,p_points int,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare c public.student_characters;
begin
 if not public.can_manage_school() then raise exception 'Sem permissão'; end if;
 select * into c from public.student_characters where id=p_character for update;
 if c.id is null or c.house_id is null or not exists(select 1 from public.discord_house_memberships m where m.user_id=c.user_id and m.house_id=c.house_id) then raise exception 'Personagem sem casa vinculada'; end if;
 if c.user_id=auth.uid() then raise exception 'Não é permitido pontuar seu próprio personagem'; end if;
 insert into public.house_point_entries(character_id,house_id,points,reason,created_by) values(c.id,c.house_id,p_points,btrim(p_reason),auth.uid());
end $$;
create function public.house_leaderboard() returns table(slug text,name text,total bigint) language sql stable security definer set search_path='' as $$
 select h.slug,h.name,coalesce(sum(p.points),0)::bigint from public.houses h left join public.house_point_entries p on p.house_id=h.id where public.can_view_school() group by h.id,h.slug,h.name order by 3 desc,h.name;
$$;
alter table public.student_characters enable row level security;
alter table public.discord_house_memberships enable row level security;
alter table public.academic_records enable row level security;
alter table public.house_point_entries enable row level security;
revoke all on public.student_characters,public.discord_house_memberships,public.academic_records,public.house_point_entries from public,anon,authenticated;
grant select on public.student_characters,public.discord_house_memberships,public.academic_records,public.house_point_entries to authenticated;
grant update(photo_url,lineage,story) on public.student_characters to authenticated;
create policy char_read on public.student_characters for select to authenticated using(user_id=auth.uid() or public.is_staff());
create policy char_edit on public.student_characters for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy memberships_read on public.discord_house_memberships for select to authenticated using(user_id=auth.uid());
create policy academic_read on public.academic_records for select to authenticated using(public.is_staff() or exists(select 1 from public.student_characters c where c.id=character_id and c.user_id=auth.uid()) or (public.is_professor() and exists(select 1 from public.lessons l where l.id=lesson_id and l.teacher_id=auth.uid() and public.teaches_subject(l.subject_id))));
create policy points_read on public.house_point_entries for select to authenticated using(public.is_staff() or exists(select 1 from public.student_characters c where c.id=character_id and c.user_id=auth.uid()) or (public.is_professor() and created_by=auth.uid()));
revoke execute on function private.guard_student_character_limit(),private.create_admitted_character(),public.sync_discord_houses(uuid,text[]) from public,anon,authenticated;
grant execute on function public.sync_discord_houses(uuid,text[]) to service_role;
revoke execute on function public.bind_character_house(uuid,uuid),public.register_student_character(text,text,int,int),public.update_character_year(uuid,int),public.reset_character_house(uuid),public.school_student_directory(),public.record_academic_result(uuid,uuid,text,text),public.award_house_points(uuid,int,text),public.house_leaderboard() from public,anon;
grant execute on function public.bind_character_house(uuid,uuid),public.register_student_character(text,text,int,int),public.update_character_year(uuid,int),public.reset_character_house(uuid),public.school_student_directory(),public.record_academic_result(uuid,uuid,text,text),public.award_house_points(uuid,int,text),public.house_leaderboard() to authenticated;
commit;
