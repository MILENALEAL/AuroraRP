# Atualização 08 — Frequência, provas e recuperação semanal

Esta versão incorpora o patch de frequência e recuperação à versão Visual Moderno + Lore. Não é necessário aplicar o patch manualmente.

## Instalação

1. Faça backup da pasta local e confira `git status`.
2. Extraia o ZIP e copie o conteúdo de `AuroraRP` para a raiz do projeto atual. Preserve `.git`, `.env.local` e os brasões PNG que você adicionou. Compare eventuais alterações locais posteriores à versão Visual Moderno + Lore antes de substituir arquivos.
3. No Supabase, execute somente `supabase/migrations/202612040006_frequencia_recuperacao.sql` (SQL Editor > New query > Run), se ainda não foi executada. As migrations 001–005 precisam estar instaladas. Não execute a 006 duas vezes. Se ocorrer erro, não continue até resolvê-lo.
4. No terminal, `npm run typecheck`, `npm run dev`. Caso faltem dependências, execute `npm ci` antes.
5. Valide o fluxo abaixo. A migration revoga a antiga RPC de lançamento de resultados, portanto coordene a atualização do site publicado para minimizar a indisponibilidade das funções acadêmicas.
6. Após validar, confira `git status` e `git diff`, proteja `.env.local` e envie ao GitHub com `git add .`, `git commit -m "Frequencia por aula e recuperacao semanal"` e `git push origin main`.

## Regras e testes manuais

- Inscreva um personagem em uma aula e em uma prova, com contas diferentes para avaliação. Após o término, o docente responsável ou Staff valida a presença dos inscritos na Gestão Escolar > Vida Acadêmica.
- Notas são lançadas somente em provas. Eventos não contam para frequência.
- A frequência é calculada pelas presenças validadas; pendências não são faltas.
- Staff publica uma recuperação por semana (segunda a domingo, horário de Brasília). Personagens com faltas validadas na semana anterior podem enviar um trabalho. Uma aprovação justifica essas faltas sem substituir notas de prova.
- A avaliação do próprio personagem é bloqueada nessa nova rotina; teste com outro membro autorizado.
- A ausência original continua registrada. A justificativa é calculada a partir da aprovação do trabalho.

## Validação

TypeScript e os 27 testes automatizados passaram na versão empacotada. Não foi executada a migration no Supabase de produção, nem validado o build de produção nesta etapa. O pacote não contém credenciais nem node_modules.
