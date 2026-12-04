# Aurora RP — refinamento visual

Base: AuroraRP-vida-academica.zip + patches de inscrições nas aulas e separação de Staff/Professor já entregues. A edição de perfil "Meu personagem" foi retirada, como solicitado anteriormente. Os textos da carta presentes nessa base foram preservados. Se você fez outras alterações locais após o último ZIP, compare com o Git antes de substituir os arquivos.

## Instalação
1. Na pasta atual do projeto, salve as mudanças e faça um commit local de segurança (não precisa publicar).
2. Extraia este ZIP. Copie o conteúdo da pasta AuroraRP para a pasta do projeto existente, substituindo os arquivos que coincidirem. Não apague `.git`, `.env.local`, nem eventuais brasões PNG próprios em `public/houses`.
3. Não há dependências novas. Se necessário, rode `npm ci`.
4. Se a migration `202612040005_inscricoes_aulas.sql` já foi executada, não rode SQL novamente. Ela está incluída aqui apenas para manter o histórico versionado. Caso ainda não tenha sido aplicada, execute somente essa migration no SQL Editor do Supabase.
5. Rode `npm run typecheck`, `npm test` e `npm run dev`. Confira os perfis Professor, Staff e Aluno.
6. Confira `git diff` e `git status`, teste o build com `npm run build` e só então faça `git add .`, `git commit -m "Refinamento visual e lore"` e `git push origin main`.

## O que mudou
- Paletas, fontes, logo, música, imagens existentes e layout geral preservados. Raios consistentes, superfícies, estados de foco e componentes de navegação refinados.
- Lore: texto integral de loree.txt dividido em três capítulos, sumário e formatação de leitura. O menu agora mostra Lore; a URL existente `/escola` permanece para evitar links quebrados.
- Calendário: cards de aula com horário, disciplina, professor, sala, descrição, ocupação e ação de inscrição. Mantém as regras do banco e o filtro Minhas aulas por personagem.
- Gestão Escolar: formulários e listas com cantos arredondados, ações mais claras e filtro de professor pelo vínculo com a disciplina no formulário de aula.
- Staff > Personagens: cadastro de personagem adicional, alteração do ano e correção da casa. A Gestão Escolar mostra apenas notas, frequência e pontos na aba Vida acadêmica; as funções SQL existentes já exigem Staff para alterações de personagem.
- Brasões: se você adicionou os PNGs originais em `public/houses` com os nomes `grifinoria.png`, `lufa-lufa.png`, `corvinal.png`, `sonserina.png`, eles têm preferência; caso não existam, permanecem os SVGs já fornecidos. Não foram acrescentadas imagens de terceiros.

## Validação
TypeScript sem erros e 26 testes automatizados passaram (incluindo cinco testes de calendário). O build de produção não foi concluído no ambiente de trabalho porque falta o módulo nativo Linux do LightningCSS. A aparência final no navegador e os fluxos com o banco real devem ser conferidos localmente.
