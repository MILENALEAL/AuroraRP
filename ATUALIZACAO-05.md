# Aurora RP — atualização 05

**Não recrie o banco.** Esta versão parte das quatro instalações originais e da migration `202612040001_preferences_and_planning.sql`, já aplicadas no seu Supabase.

1. Faça uma cópia da pasta atual do site (incluindo seu `.env.local`, que não está no ZIP).
2. No Supabase, abra SQL Editor > New query. Execute somente `supabase/migrations/202612040002_founder_teachers_streamers.sql`. O script usa uma transação e preserva as cartas, usuários, aulas e candidaturas existentes. Se houver erro, pare e copie a mensagem.
3. Confira a conta fundadora com a consulta abaixo (somente no SQL Editor):

```sql
select f.discord_id, g.name, g.role
from private.founder f join public.role_grants g on g.discord_id=f.discord_id and g.role='staff';
```

Deve retornar exatamente sua conta. A migration identifica a concessão única Staff chamada `Fundadora`, ou, na ausência dela, a única Staff existente. Se houver ambiguidade, aborta; não tente escolher uma conta aleatória. O privilégio de fundadora não é um cargo selecionável pela aplicação e não pode ser concedido pela Staff. A fundadora pode revisar suas próprias cartas/entrevistas e candidaturas, com registro de auditoria; as outras Staff não podem. Apenas a fundadora concede/revoga Staff pelo site; a Staff continua podendo cadastrar docentes.

4. Extraia o ZIP em uma pasta nova. Copie o `.env.local` da versão anterior para a raiz (ao lado de `package.json`). Não publique o `.env.local` no GitHub. Rode `npm ci` (se as dependências ainda não estiverem instaladas), e depois `npm run dev`. Saia do site e entre novamente com Discord.
5. Na área Staff > Cargos, registre professores com o nome do personagem, não o nome da conta Discord. Para cadastrar outro personagem do mesmo professor, repita o ID Discord e informe o outro nome. O cargo professor continua sendo único por conta. Os vínculos com matérias e aulas são feitos por personagem. Os professores precisam ter entrado pelo Discord pelo menos uma vez para poder vinculá-los às disciplinas. Revogar Professor remove o acesso docente e os vínculos de disciplina da conta inteira; os nomes e aulas históricas permanecem. As antigas aulas e vínculos recebem o personagem cadastrado anteriormente, quando possível.
6. Em Gestão Escolar, cadastre/edite uma aula, selecione o personagem professor vinculado à disciplina e confira as informações no calendário. Clique no dia para ver os detalhes completos. Os horários são de Brasília.
7. Em Planejamento, salve e baixe o PDF privado. Também pode exportar novamente ou gerar o material dos alunos, que exclui o campo de anotações privadas. Revise o conteúdo e os materiais antes de compartilhar. O PDF é gerado localmente e não precisa de uma dependência nova; usa fonte padrão com acentos portugueses, mas símbolos/alfabetos fora da codificação ocidental podem virar `?`.
8. Em Trabalhe Conosco, teste a área Streamer. Ela não concede cargo administrativo automaticamente.

Validação: TypeScript e 15 testes passaram no ambiente de desenvolvimento; PDF de exemplo aberto e extraído com Poppler. O build completo continua bloqueado por ausência do binário nativo Linux do lightningcss nas dependências disponíveis. A migration e os fluxos autenticados precisam ser testados no Supabase real. Não execute os scripts de instalação antigos de novo.
