# Atualização escolar 2.1

Os scripts foram preparados localmente. A execução no PostgreSQL/Supabase ainda precisa ser validada em homologação.

1. Faça um backup completo do banco e confirme que pode restaurá-lo. Guarde também a versão anterior do site.
2. Execute 00-aurora-v21-verificacao.sql no SQL Editor. Se houver pré-requisitos ausentes, interrompa e confira a versão do esquema. A migração pressupõe, entre outros, exam_kind, score e funções acadêmicas anteriores.
3. Execute 01-aurora-v21-captura.sql uma única vez no mesmo banco, antes da migração. A captura fica em private.aurora_v21_restore. Não a apague ou sobrescreva.
4. Em homologação, execute AuroraRP-2.1.sql e teste matrículas, calendário, chamada, notas avulsas, permissões e cartas. A cópia local usa o tipo real da coluna grade na função de lançamento.
5. Somente após validação, backup e janela de manutenção, repita no ambiente de produção e publique o código correspondente.

## Se precisar reverter

Interrompa as escritas e guarde uma cópia dos registros posteriores à migração. Com a captura anterior disponível, execute 03-aurora-v21-reversao.sql e volte a versão anterior do site. A reversão restaura definições anteriores de funções, políticas, gatilhos e permissões capturadas. Mantém as colunas, tabelas e dados novos para recuperação administrativa. Matrículas, notas avulsas e ajustes feitos na versão nova podem não aparecer no código antigo. Confira os dados antes de retomar as escritas.

Os scripts de captura e reversão exigem uma conta com privilégios de administração do esquema. Não execute a reversão sem a captura feita antes da migração. Um backup completo continua necessário para recuperação integral. Alterações de esquema posteriores à captura podem exigir revisão manual antes da reversão.

## Chamada durante a aula

Depois da migração 2.1, execute 04-aurora-chamada-inicio.sql para permitir chamada e inclusão de alunos a partir do início. As notas continuam sujeitas ao término. A correção foi aplicada no banco de homologação. O projeto oficial exige execução separada no SQL Editor. Para desfazer apenas essa correção, use 04-aurora-chamada-inicio-reversao.sql. Antes da reversão geral 03, reverta esta correção 04. Os arquivos SQL continuam ignorados pelo Git.
