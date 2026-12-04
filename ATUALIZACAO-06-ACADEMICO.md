# Aurora RP — Vida acadêmica e casas

Atualização feita sobre o ZIP AuroraRP(1).zip. As telas de inscrição, textos personalizados, autenticação, Staff, entrevistas, Trabalhe Conosco, calendário e planejamento em PDF foram preservados. Não inclui credenciais, .git, node_modules ou arquivos compilados.

## 1. Banco

No SQL Editor do projeto AuroraRP, execute SOMENTE `supabase/migrations/202612040004_academico.sql` (uma vez). Pressupõe que 001, 002 e 003 já foram instaladas; a 003 foi incluída no ZIP apenas para manter o histórico. Se aparecer erro, pare e copie o erro. Não execute novamente as migrations antigas. Não foram excluídas tabelas ou registros. Alunos admitidos existentes recebem automaticamente o primeiro personagem com nome, idade e história da carta. Não são criados dados fictícios.

## 2. Atualizar o código local

Extraia o ZIP em uma pasta temporária. Copie os arquivos novos e alterados para a pasta original do projeto que já possui `.git` e `.env.local`. Preserve ambos. Os arquivos principais alterados são `src/components/painel-do-aluno.tsx`, `src/components/SchoolManagement.tsx`, `src/server.ts`, `vite.config.ts` e `.env.example`. O pacote também contém os novos componentes, serviços, repository, testes, símbolos SVG e migration. Nenhuma dependência npm nova foi adicionada. Se houver alterações locais posteriores ao ZIP que foi enviado, compare-as antes de substituir arquivos.

## 3. Discord — leitura de cargos

1. Acesse https://discord.com/developers/applications e abra a aplicação Aurora RP já usada no login.
2. Na aba Bot, configure um token de bot (Reset Token se ainda não houver um disponível). Não altere o Client Secret OAuth. Não envie o token em mensagens ou ao GitHub.
3. Em Installation, habilite instalação no servidor (Guild Install), com escopo `bot` e nenhuma permissão administrativa. Use o link de instalação para adicionar o bot ao servidor Aurora RP. A API REST consulta um membro pelo ID; o bot não precisa ficar rodando um processo separado nem atribuir cargos. Se o Discord exigir configuração adicional para a leitura de membros, confira as permissões e os logs antes de ativar qualquer intent.
4. Os IDs do servidor e das quatro casas já estão configurados em `src/services/academic-rules.ts`. Não altere os cargos do login.

## 4. Variáveis de ambiente

No Supabase, Settings > API Keys > Secret keys, crie uma chave de backend exclusiva para esta integração. Adicione ao `.env.local` sem substituir as outras variáveis:

```env
DISCORD_BOT_TOKEN=COLE_O_TOKEN_DO_BOT
SUPABASE_SECRET_KEY=COLE_A_CHAVE_SB_SECRET
```

As duas chaves são privadas. Não prefixe com VITE_, não coloque no frontend, não comite o .env.local. As variáveis SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY existentes continuam necessárias ao servidor. O backend valida a sessão Supabase e consulta somente o próprio membro Discord, com a identidade verificada; o navegador não pode enviar IDs de outros usuários nem casas arbitrárias para a sincronização. A secret key ignora RLS, por isso permanece exclusivamente no backend. Na Hostinger, adicione as mesmas duas variáveis na configuração de ambiente do servidor. Não use chaves de teste ou placeholders no deploy real.

## 5. Testar localmente

`npm run typecheck`, `npm test` e `npm run dev`. Faça login. No painel do aluno admitido, abra Escola. O bot consulta o cargo quando o painel é aberto e a cada 5 minutos enquanto estiver aberto. Há também um botão Sincronizar casa (limite de uma consulta por minuto por conta no processo do servidor). Se a consulta falhar, a casa anterior continua salva. Com uma casa verificada e um personagem, a atribuição é automática. Se o Discord informar que a conta saiu do servidor ou não possui cargos de casa, os vínculos são removidos na próxima sincronização. Se houver vários personagens ou várias casas, o jogador confirma qual casa verificada corresponde ao personagem ainda não vinculado; não é prova de qual personagem pertence à casa no jogo. A Staff pode liberar o vínculo para nova confirmação, mas não escolher uma casa arbitrária. O seletor aparece apenas com 2 ou 3 personagens. A Staff cadastra os personagens adicionais em Gestão Escolar > Vida acadêmica; eles são vinculados a uma conta já admitida. O limite de 3 é imposto no banco. Personagens professores continuam sendo registrados no fluxo existente, separado dos personagens alunos.

O painel usa símbolos SVG próprios das quatro casas (não são os brasões oficiais). O perfil aceita URL HTTPS de imagem; não há upload de imagem nesta versão. O tema muda apenas dentro do Painel do Aluno. A hotbar e o restante do site mantêm a aparência original. O ano vai de 1 a 7 e a Staff controla a progressão.

Professor registra nota e presença de alunos nas suas aulas/provas vinculadas a disciplinas; Staff pode gerenciar todas. A frequência exclui faltas justificadas do denominador e mostra traço sem resultados. Notas: O (Ótimo), E (Excede Expectativas), A (Aceitável), P (Péssimo), D (Deplorável), T (Trasgo). Professores e Staff concedem/retiram de 1 a 100 pontos por operação, com motivo obrigatório e histórico. Não podem pontuar ou avaliar os próprios personagens. A Taça agrega somente pontos registrados no site, não pontos diretamente do jogo. O histórico conserva a casa registrada no momento da pontuação. A sincronização consulta cargos somente quando o painel do usuário está aberto; não recebe eventos de mudança em tempo real. Aulas que têm resultados acadêmicos não podem ser excluídas enquanto houver resultados associados, para preservar o boletim.

## 6. Publicar somente após testar

Configure também as duas variáveis privadas na Hostinger. Confira `git status` e `git diff` antes do commit; não inclua credenciais. Depois `git add .`, `git commit -m "Vida academica e casas Discord"`, `git push origin main`. Confira o deploy na Hostinger e teste o login de aluno, professor e Staff em produção.

## Validação desta entrega

TypeScript sem erros; 21 testes unitários passaram. O build de produção não pôde ser executado completamente no ambiente Linux de preparação porque o node_modules do ZIP Windows não contém o binário nativo Linux do LightningCSS. Não foram usados token do bot, chave secreta ou banco real para executar testes; a migration, o endpoint e a experiência visual devem ser testados localmente antes do push. Os scripts anteriores foram preservados.
