# Aurora RP

Portal oficial da comunidade de roleplay Aurora RP. https://aurorarp.org

## Desenvolvimento

```bash
npm ci
npm run dev
```

Configure `.env.local` a partir de `.env.example`. Não envie credenciais ao GitHub.

## Validação

```bash
npm run typecheck
npm run test
npm run build
```

## Publicação

React, TypeScript, Vite, TanStack Start, Nitro, Supabase e Discord. Deploy pela branch `main` na Hostinger. Preserve a pasta `.git`, `.env.local` e os arquivos de configuração locais ao atualizar por ZIP.

## Atualização 2.1 (inclui a 2.0)

- Extraia em uma pasta de teste. Use o seu .env.local apenas localmente. O exemplo não contém segredos.
- Faça backup do banco e aplique o arquivo separado AuroraRP-2.1.sql no SQL Editor, primeiro em homologação. O script incremental pressupõe o esquema Aurora já instalado. Se houver erro, não publique a nova versão.
- Em Staff → Disciplinas, edite os anos de cada matéria. Em Gestão Escolar → Cronograma, edite as aulas e provas compartilhadas que devem ficar restritas. Registros anteriores começam nos quatro anos, valendo a interseção entre disciplina e aula. As inscrições antigas não são apagadas. Confira a lista de inscritos ao restringir uma turma. Para um evento geral marque os quatro anos e deixe a disciplina vazia.
- Confira um personagem do 1º ano e outro do 2º, incluindo troca de personagem, calendário, inscrição, histórico e permissões. A progressão continua em Staff → Personagens. Alunos veem a agenda do personagem selecionado. A gestão tem acesso conforme os papéis e as políticas existentes.
- Média usa notas numéricas disponíveis, frequência exclui faltas justificadas e pendências contam recuperações abertas, elegíveis e sem envio. O histórico inclui registros anteriores disponíveis, sem inventar o ano da aula quando não foi preservado.
- No painel da Staff abra a carta e escreva a orientação antes de solicitar ajustes. O candidato edita em Minha inscrição e confirma a maioridade novamente. O status técnico continua pending. O canal recebe somente um aviso, sem o texto privado. Teste com bot e servidor isolados antes de publicar. Avisos do Discord dependem da configuração e permissões do bot.
- O histórico da carta consulta application_reviews. O novo registro interno mostra as últimas 100 ações a partir da instalação, nas tabelas listadas no SQL, feitas em sessão Staff. Não cobre edições diretas de administrador sem sessão do portal. Não há central de notificações.
- Ao transferir para sua cópia Git, preserve .git, .env.local e configurações externas. Não publique credenciais, node_modules ou .output. Instale com npm ci e execute npm run typecheck, npm test e npm run build antes do deploy.


## Gestão Escolar 2.1

- A migração 2.1 inclui todos os campos e operações da 2.0. Não precisa executar a 2.0 separadamente. A versão foi preparada para instalações com ou sem a migração 2.0 anterior. Se houver falha, a transação não deve ser publicada; confira a mensagem do SQL Editor antes de continuar.
- O localhost conectado pelo .env.local ao banco oficial usa os dados reais. Para testar a migração e os fluxos de escrita, use um projeto de teste com o esquema e usuários adequados; não teste com candidaturas reais por engano.
- Staff → Disciplinas: selecione os anos de cada disciplina. Marque **Optativa / matrícula individual** para matérias com acesso por matrícula. As disciplinas existentes não são reclassificadas automaticamente. A opção de escolher duas optativas do 2º ano continua disponível, e as escolhas com nome correspondente ao cadastro continuam válidas na falta de decisão manual. Uma matrícula ou desmatrícula da equipe tem prioridade e é específica daquele ano acadêmico.
- Gestão Escolar → Matrículas: a Staff acessa todas as disciplinas optativas, e os professores somente as optativas a que estão vinculados. Selecione disciplina e ano, pesquise o aluno e matricule/desmatricule. As notas e inscrições anteriores são preservadas; remover a matrícula impede a inscrição futura e a visualização na agenda.
- Gestão Escolar → Cronograma: os filtros do calendário não mudam a programação. A lista de gestão tem abas Próximas / em andamento, Histórico de aulas e Canceladas, busca, ano, mês e páginas de 10 itens. Aulas antigas não são excluídas; futuras podem ser canceladas sem apagar os inscritos. Somente aulas futuras ainda não iniciadas podem ser editadas. A função Replicar cria nova postagem com os dados anteriores e sem copiar inscritos ou avaliações.
- Gestão Escolar → Marcar aula: opção Repetir em outras datas (até 12 datas únicas por publicação, com o mesmo horário de Brasília). Cada data tem inscrições/chamada independentes.
- Gestão Escolar → Lançamento de notas: crie uma avaliação avulsa (disciplina, ano, título, data e categoria), escolha a avaliação e salve cada nota de 0 a 10 por nome. Ela não aparece no calendário, e não cria presença, falta ou inscrição. O boletim inclui notas avulsas e as provas agendadas anteriores. Professores só avaliam suas turmas; avaliação do próprio personagem é bloqueada.
- Gestão Escolar → Chamada e provas: a seção Incluir aluno não inscrito é opcional e aparece depois do término. Escolha um aluno elegível e depois valide presença normalmente. O limite de vagas continua valendo para inscrições antes da aula; a inclusão posterior pode ultrapassá-lo para registrar quem realmente compareceu. Nenhuma presença é marcada automaticamente.
- O tema do Aluno acompanha a casa do personagem selecionado (fundo, menu, superfície e acentos), enquanto Staff, Gestão Escolar e páginas públicas preservam a identidade Aurora.
- A programação e a consulta de contagens foram paginadas/em lotes e os vínculos usam mapas de busca. Não foi realizado benchmark de tráfego real; o ganho depende do volume de dados e da infraestrutura.
