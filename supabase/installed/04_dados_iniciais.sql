-- AURORA RP · 04 · Dados iniciais reais (sem jogadores ou cartas fictícias).
-- Pode ser reexecutado: não sobrescreve dados já cadastrados.
begin;
insert into public.houses (name, slug) values
  ('Grifinória', 'grifinoria'),
  ('Sonserina', 'sonserina'),
  ('Corvinal', 'corvinal'),
  ('Lufa-Lufa', 'lufa-lufa')
on conflict (slug) do nothing;

insert into public.job_areas (slug, title, description) values
  ('professor', 'Professor', 'Candidatura para a equipe docente.'),
  ('moderacao', 'Moderação', 'Candidatura para a equipe de moderação.'),
  ('lore-maker', 'Lore Maker', 'Candidatura para criação de histórias e eventos.')
on conflict (slug) do nothing;
commit;

-- PRIMEIRA STAFF — instrução separada, NÃO é executada automaticamente.
-- Obtenha o ID numérico da SUA conta Discord (não o ID do servidor).
-- Discord > Configurações > Avançado > Modo desenvolvedor > Copiar ID de usuário.
-- Após executar os quatro scripts, abra outra consulta no SQL Editor, copie
-- o INSERT abaixo SEM os dois hífens iniciais e substitua SEU_DISCORD_ID.
-- Pode ser feito antes do primeiro login Discord. Não conceda a ID desconhecido.
-- insert into public.role_grants (discord_id, role, name) values ('SEU_DISCORD_ID', 'staff', 'Fundadora') on conflict (discord_id, role) do nothing;
