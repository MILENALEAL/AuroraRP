# Aurora RP

Portal oficial do Aurora RP, uma comunidade de roleplay ambientada no universo mágico.

🌐 https://aurorarp.org

## Funcionalidades

- Autenticação pelo Discord
- Sistema de whitelist e admissões
- Gestão de personagens
- Sincronização de casas pelo Discord
- Painel estudantil
- Gestão escolar e calendário de aulas
- Inscrições, notas e frequência
- Recuperação semanal
- Taça das Casas
- Painel administrativo

## Tecnologias

- React
- TypeScript
- Tailwind CSS
- Vite
- Nitro
- Supabase / PostgreSQL
- Discord API
- Hostinger

## Executar localmente

Instalar as dependências:

```bash
npm ci
```

Configurar o arquivo `.env.local` utilizando o `.env.example` como referência.

Iniciar o projeto:

```bash
npm run dev
```

## Validação

```bash
npm run typecheck
npm run build
```

## Publicação

O projeto está integrado ao GitHub e à Hostinger, com deploy automático pela branch `main`.

As alterações no banco de dados são gerenciadas através das migrations disponíveis em `supabase/migrations`.

## Segurança

As credenciais privadas devem permanecer nas variáveis de ambiente e nunca ser enviadas ao repositório.

## Projeto

Aurora RP © 2026 — Todos os direitos reservados ao projeto.