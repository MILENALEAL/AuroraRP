# Atualizar um clone Git existente

O pacote é uma versão completa do código-fonte sem .git, .env, node_modules ou saídas de build.

Para substituir um projeto já versionado, faça backup ou commit primeiro, e trabalhe numa branch separada. Preserve seu `.git` e suas configurações locais. Copie todos os arquivos e pastas novos, incluindo arquivos que começam com ponto (.github, .gitignore, .env.example). Remova estes itens antigos **do código do clone**, não do banco Supabase:

- `AGENTS.md`, `bun.lock`, `bunfig.toml`, `drizzle.config.ts`, diretório `drizzle/`, `supabase-changes/`.
- Antigos SQL/config em `supabase/` que não estejam no pacote (arquivá-los em outro local se necessário; não reexecutá-los).
- `src/lib/mock-data.ts`, `src/lib/mock-role.ts`, `src/lib/school-mock.ts`, `src/lib/lovable-error-reporting.ts`.
- `src/integrations/supabase/auth-attacher.ts`, `auth-middleware.ts`, `client.server.ts`, `cron-auth.ts`, `previewAuthStorage.ts`, `types.ts`.
- `src/test/app-routing.test.tsx`, `src/test/whitelist.test.ts`, `src/repositories/README.md`, `src/routes/README.md`.

Se uma versão anterior tiver mais arquivos não presentes, compare antes de excluir. Não execute comandos de limpeza que apaguem arquivos não rastreados indiscriminadamente. Guarde as credenciais localmente em `.env.local`, que está ignorado pelo Git. Reinstale com `npm ci` para remover dependências obsoletas. Confira `git status` antes do commit.
