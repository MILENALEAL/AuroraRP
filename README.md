# Aurora RP

Portal da comunidade: React 19, TanStack Start/Router, Tailwind CSS 4, Nitro (Node.js 22), Supabase PostgreSQL e Discord OAuth.

## 1. Atualizar o banco existente (antes de testar o site)

Você já instalou os quatro scripts originais e cadastrou sua primeira Staff. **Não execute novamente os arquivos em `supabase/installed/`.** Eles são apenas o registro da estrutura já instalada.

No Dashboard Supabase > projeto AuroraRP > SQL Editor > New query, abra e copie integralmente o arquivo:

`supabase/migrations/202612040001_preferences_and_planning.sql`

Clique em Run uma única vez. Essa migration não apaga as cartas, usuários ou casas. As preferências antigas passam a ser opcionais e não podem mais ser fornecidas pela aplicação. O RPC de atribuição de casa perde a permissão de execução pelos usuários do site. A tabela `lesson_plans` e suas policies são criadas na mesma transação. Se ocorrer erro, não continue até verificar a mensagem.

## 2. Configurar as URLs do login

No Supabase > Authentication > URL Configuration:
- Para desenvolvimento: Site URL `http://localhost:8080` (até possuir endereço definitivo).
- Redirect URLs: `http://localhost:8080/auth/callback`.
- Ao publicar, adicionar `https://SEU-DOMINIO/auth/callback` e trocar Site URL para `https://SEU-DOMINIO`.
- Manter a Callback URL do Supabase (`https://REFERENCIA.supabase.co/auth/v1/callback`) nos Redirects do Discord Developer Portal. Ela não é a mesma rota de retorno do site.
- O provedor Discord deve estar ativo no Supabase com Client ID/Secret. O Secret fica lá, não neste repositório.

## 3. Testar no computador

Instale Node.js 22 (uma versão atualizada da série 22) e abra esta pasta no VS Code. No PowerShell:

```powershell
Copy-Item .env.example .env.local
npm ci
npm run typecheck
npm test
npm run dev
```

Antes de `npm run dev`, preencha os valores do arquivo `.env.local`:
- `SUPABASE_PROJECT_ID` e `VITE_SUPABASE_PROJECT_ID`: referência do projeto, não o nome AuroraRP.
- `SUPABASE_URL` e `VITE_SUPABASE_URL`: URL HTTPS do projeto.
- `SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PUBLISHABLE_KEY`: mesma chave pública `sb_publishable_...`.
- `VITE_DISCORD_INVITE`, `VITE_INSTAGRAM_URL`, `VITE_YOUTUBE_URL`, `VITE_GAME_URL`: opcionais; links HTTPS reais. Sem link o botão correspondente fica oculto ou aparece aviso de indisponibilidade.

Os campos VITE_ são públicos e incorporados no build. Não use chave secret/service_role, senha do PostgreSQL ou segredo OAuth em nenhum campo VITE_. Nunca envie `.env.local` ao Git.

Abra http://localhost:8080 e use Entrar. O login real deve criar/atualizar `profiles` via `sync_my_profile` e recuperar os cargos autorizados. O usuário Discord cadastrado em `role_grants` deve ver STAFF na navegação.

Para testar produção localmente: `npm run build` e `npm start`. O Nitro gera `.output/server/index.mjs`. O comando `npm run dev` é o modo de desenvolvimento.

## 4. Fluxos e permissões

- Aluno: conta Discord, enviar carta sem preferências, acompanhar status e histórico, candidatura por área. A escola acadêmica abre após admissão.
- Professor: experiência normal do aluno e rota Gestão Escolar. Cria disciplinas, edita as próprias/atribuídas, agenda as próprias aulas nas matérias vinculadas, publica e gerencia os próprios avisos. Staff vincula o professor às matérias. Professores podem criar eventos sem disciplina. Planejamentos são privados (professor proprietário e Staff); não publicam automaticamente aulas.
- Staff: mesmo menu público e opção STAFF, cartas, entrevistas, candidaturas, concessões de cargo, Gestão Escolar. Cargos são concedidos manualmente pelo Discord ID. Não se avalia a própria inscrição. Não se revoga o último Staff. Não existe um cargo admin separado.
- Casa: definida dentro do jogo. Campos antigos mantidos para futura integração, sem opção de alteração no site.
- O acesso ao jogo depende do link real configurado. O portal não sincroniza cargos de Discord por bot ou Arcane nesta versão.

As permissões da interface são apenas para navegação; o PostgreSQL valida as operações via RLS, grants de coluna e RPCs. Dados de conta e cartas não são obtidos por chave privilegiada. Sessões do Supabase usam o armazenamento padrão de autenticação do SDK; a preferência de música permanece local. Nenhum registro funcional é simulado pelo armazenamento local.

## 5. GitHub e Hostinger — deploy contínuo

Se você já possui um repositório conectado à Hostinger, preserve o diretório `.git` do seu clone. Faça uma branch de desenvolvimento antes de copiar o conteúdo deste pacote por cima. Remova do clone os arquivos obsoletos que não estão neste pacote (veja `MIGRACAO-DO-CODIGO.md`). Não inclua node_modules, .env, .output ou credenciais no Git.

No repositório clonado:

```bash
git switch -c develop
# Copie os arquivos e remova os antigos conforme o guia.
git add -A
git commit -m "Integra Aurora RP ao Supabase e reorganiza arquitetura"
git push -u origin develop
```

Se develop já existe, use `git switch develop`. Abra um pull request de develop para main, confira os testes da Action `Validar Aurora RP` e faça merge quando estiver pronto. Se houver `.env` antigo versionado, remova-o do índice (`git rm --cached .env`) e troque qualquer credencial privada que tenha sido publicada no histórico. Não apague a pasta `.git` do seu clone.

Na Hostinger, vincule o repositório GitHub ao aplicativo Node.js, selecione a branch `main` e habilite deploy automático se disponível no seu painel/plano. Configuração esperada:

| Campo | Valor |
|---|---|
| Preset | Nitro |
| Node | 22.x |
| Diretório raiz | ./ (se package.json estiver na raiz) |
| Gerenciador | npm |
| Build | npm run build |
| Saída | .output |
| Entrada | server/index.mjs |

Preencha os seis campos do Supabase com os valores do seu projeto; os VITE_ devem estar disponíveis durante a compilação. Links opcionais são configurados do mesmo modo. O arquivo de CI verifica TypeScript, testes e build, mas não faz deploy por conta própria. Configure a integração automática pelo painel da Hostinger. Antes de liberar o site, confirme o build na Hostinger e ajuste a URL de retorno do Discord no Supabase.

Daí em diante, um push/merge em main pode atualizar o site automaticamente, conforme a configuração da Hostinger. Você pode usar VS Code ou outro editor, inclusive editar pelo GitHub. Mantenha alterações do banco em migrations separadas: o deploy do frontend não executa SQL automaticamente. Para uma alteração incompatível, aplique primeiro uma migration compatível e depois publique o código.

## 6. Estrutura do código

- `src/routes/`: rotas independentes (`/`, `/regras`, `/escola`, `/inscricao`, `/painel-aluno`, `/trabalhe-conosco`, `/staff`, `/gestao-escolar`, `/auth/callback`). Os links legados `/?tab=...` são redirecionados.
- `src/components/`: componentes visuais, menu compartilhado e módulos.
- `src/services/`: regras de navegação e conversão de datas escolares.
- `src/repositories/`: consultas e escritas no Supabase, RPCs e tratamento de falhas.
- `src/integrations/supabase/client.ts`: cliente público no navegador; a autenticação e as permissões reais são do banco.
- `src/lib/auth.tsx`: sessão e perfil centralizados.
- `supabase/installed/`: histórico das quatro consultas instaladas anteriormente.
- `supabase/migrations/`: alterações incrementais que devem ser aplicadas manualmente por enquanto.

## 7. Teste de aceitação (antes de publicar)

- [ ] Login Discord com Staff: aparece STAFF e abre Gestão Escolar; voltar ao Início pelo menu.
- [ ] Conceder cargo professor a outro Discord ID. Entrar nessa segunda conta: Gestão Escolar aparece, /staff nega acesso.
- [ ] Criar disciplina pela Staff, vincular professor, marcar aula pela conta professor. Aluno admitido vê o evento no calendário.
- [ ] Professor criar/editar planejamento; aluno não consegue consultar nem por API. Staff consegue consultar.
- [ ] Aluno enviar carta real de teste sem casas; Staff aprovar, agendar entrevista e aprovar resultado. Casa continua nula.
- [ ] Reprovar uma carta com resposta, reenviar pela conta aluno, consultar histórico com datas reais.
- [ ] Enviar candidatura, avaliar pela Staff, conferir que aprovação não concede cargo automaticamente.
- [ ] Revogar cargo, atualizar sessão da conta correspondente, conferir bloqueio. Não revogar o último Staff.
- [ ] Verificar erros em celular, navegação e saída de conta; inspecionar console e rede.
- [ ] Usar contas/registros autorizados para testes; preferir projeto de teste separado para não poluir produção.

## Validação realizada nesta entrega

TypeScript e 12 testes unitários passaram no ambiente de edição. Não foi possível compilar o build completo porque o ZIP original trazia dependências nativas de Windows e faltava o binário Linux do lightningcss. O pacote não inclui node_modules; instale com npm ci. A migration, o OAuth e as políticas de acesso ainda precisam ser exercitados no Supabase real. Os testes de unidade não substituem testes de integração do banco, da Hostinger ou do Discord.
