# Aurora RP — Diretrizes, moderação e corpo docente

## Antes de publicar

Esta versão incorpora a recuperação individual (007), as alterações visuais, a correção de compatibilidade Node/Hostinger (`globalThis.process`), o botão Entre no Castelo e as novas diretrizes. Os scripts SQL estão no ZIP como backup privado; a pasta `supabase/` continua ignorada pelo Git. Não publique chaves, IDs privados ou arquivos `.env.local`. Preserve `.git`, `.env.local` e seus brasões PNG em `public/houses/`.

1. Faça um backup dos dados de produção e da pasta local. Extraia este ZIP sobre o projeto atual, sem apagar os arquivos privados. Se houver mudanças locais posteriores, compare antes de substituir.
2. Confirme no SQL Editor, em uma consulta nova: `select to_regclass('public.weekly_recovery_recipients'), to_regprocedure('public.lesson_academic_roster(uuid)');`. Os dois resultados devem ser não nulos. Não execute as migrations 001–007 novamente se já estiverem instaladas.
3. Execute **uma única vez**, integralmente e sem seleção parcial, `supabase/migrations/202612040008_diretrizes_moderacao.sql` no Supabase SQL Editor. A transação `begin/commit` evita aplicar apenas parte da atualização. Se houver erro, pare e envie a mensagem completa; não tente remover tabelas nem executar antigas migrations.
4. Execute `npm ci` se necessário, `npm run typecheck`, `npm run test` e `npm run build`. Rode `npm run dev` para testar. As novas RPCs de restrição de acesso são necessárias para que o login funcione; faça a instalação do SQL antes de abrir esta versão.
5. Em produção, mantenha `DISCORD_BOT_TOKEN` e `SUPABASE_SECRET_KEY` exclusivamente no backend e `VITE_GAME_URL=arcanemp://172.237.50.173:27015` na Hostinger. Nenhuma senha do jogo está embutida.
6. Depois dos testes, `git status`, `git add .`, `git status` (verificar que não há segredos), `git commit -m "Diretrizes, moderacao e corpo docente"` e `git push origin main`. Acompanhe o deploy e os logs da Hostinger.

**Atenção à janela de publicação:** a migration revoga a função antiga de registrar notas por conceito, portanto a interface antiga não conseguirá lançar notas durante a transição. O restante das alterações preserva as tabelas e registros. Faça backup e publique em horário de manutenção. Não reverta migrations automaticamente ao reverter o código.

## Moderação

- STAFF > Moderação: selecione por nome/ID Discord ou informe o ID diretamente, motivo obrigatório, provas/observações internas opcionais. Sem automação de ADV e sem banimento temporário ou integração externa.
- A restrição é por conta Discord verificada, não pelo nome do personagem. A whitelist fica efetivamente revogada enquanto o ban estiver ativo; o status histórico da carta não é apagado. RLS, RPCs de aluno e permissões de equipe são protegidas. A sessão aberta verifica o estado periodicamente (15 segundos) e ao voltar à janela; o banco impede operações protegidas imediatamente nas consultas seguintes. Não se bloqueia a leitura de páginas públicas nem o login em si.
- A Fundadora não pode ser banida; apenas ela pode banir outra Staff ou revogar um banimento. A própria conta não pode ser banida. Ao desbanir, o acesso anterior é restaurado sem apagar o histórico. Se for desejada nova carta obrigatória após desbanimento, é uma regra distinta ainda não implementada.
- Não revoga cargos do Discord, nem impede conexão pelo IP/launcher. O jogo precisa ter sua própria whitelist/ban. É possível contornar bloqueio por conta usando outro Discord, o que requer política externa.

## Professores

- STAFF > Professores: pesquisar, cadastrar, editar nome e disciplinas, desativar/reativar personagem. Não há exclusão destrutiva de histórico. O acesso à Gestão Escolar por cargo professor exige pelo menos um personagem docente ativo. Para trocar o Discord de um docente, cadastre outro personagem na conta correta e desative o anterior, preservando a autoria dos registros antigos.
- Um professor sem login anterior pode ser cadastrado, mas para vincular disciplinas ele precisa entrar uma vez. Cadastro pela aba Cargos permanece disponível.

## Escola

- Quatro anos: Fundamentos, Exploração, Domínio e Estágio. Não convertemos automaticamente registros antigos do 5º ao 7º ano: Staff deve revisá-los e corrigi-los. O novo limite de 1–4 é aplicado a novos registros e alterações. 
- Professores marcam prova regular, N.O.M.s ou N.I.E.M.s. Notas inteiras 0–10 somente em provas após conclusão; a letra é calculada no banco. P antigo torna-se I, e os valores numéricos históricos não são inventados.
- Grade do aluno: matérias obrigatórias, duas optativas escolhidas no segundo ano, matérias qualificadas pelos N.O.M.s (nota >= 8), e contagem de disciplinas qualificadas nos N.I.E.M.s. O catálogo geral de disciplinas e calendário continuam acessíveis; a inscrição ainda não é automaticamente filtrada por ano ou qualificação.
- Staff > Personagens: revisão das notas, optativas e frequência antes de confirmar manualmente a progressão, com justificativa. As diretrizes não determinam a frequência mínima numérica, as regras de cálculo da nota final por matéria nem as matérias de todas as carreiras: não foi inventada aprovação automática.
- Staff > Personagens: estágio, supervisor, avaliação prática e status de graduação. O diploma é representado pelo status de graduação aprovado; não há arquivo de diploma assinado nesta versão.
- Mantidos limite de vagas, chamada por aula, recuperação individual e anexos, planejamento em PDF, Taça das Casas, sincronização de casas e múltiplos personagens.

## Verificação após aplicar a 008

```sql
select to_regclass('public.site_bans') is not null as moderacao,
       to_regclass('public.student_electives') is not null as optativas,
       to_regclass('public.school_internships') is not null as estagio,
       to_regprocedure('public.record_exam_score(uuid,uuid,integer)') is not null as notas,
       to_regprocedure('public.staff_teacher_directory()') is not null as docentes;
```

Teste em contas separadas e preferencialmente em um ambiente de homologação: banir uma conta não fundadora, verificar bloqueio mesmo com sessão já aberta, tentativa de nova carta e acesso ao painel, desbanir como fundadora; confirmar restrições de professor e aluno; editar/desativar docente sem perder histórico; criar prova, validar presença e lançar nota 0 e 10; selecionar duas optativas e revisar o avanço; aprovar estágio de personagem de 4º ano. Teste também as funcionalidades preexistentes e a sincronização em produção. Os testes unitários não substituem os testes de RLS/RPC no Supabase real.
