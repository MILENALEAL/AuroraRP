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

React, TypeScript, Vite, TanStack Start, Nitro, Supabase e Discord. Deploy pela branch `main` na Hostinger. Preserve a pasta `.git`, `.env.local` e os brasões PNG locais ao atualizar por ZIP.

As migrations em `supabase/` são mantidas em backup privado, fora do Git. Consulte `ATUALIZACAO-09-DIRETRIZES.md` para a versão atual.
