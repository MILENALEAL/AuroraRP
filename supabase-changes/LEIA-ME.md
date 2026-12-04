# Como ativar o login com Discord + painel da equipe

1. **Banco**: peça ao Lovable (chat do projeto): "Aplique a migration `supabase-changes/0003_discord_login_staff_audit.sql`".
   Depois, rode o `insert` do passo 5 do arquivo com o SEU nome e SEU Discord ID (primeiro admin).
2. **Discord Developer Portal** (discord.com/developers/applications) → New Application → OAuth2:
   - Redirect URI: `https://c--9447bba5-94cb-48da-88c8-2a73d45fac78-prod.lovable.cloud/auth/v1/callback`
   - copie Client ID e Client Secret.
3. **Backend → Authentication → Providers → Discord**: ative e cole Client ID/Secret.
   Em **URL Configuration** adicione a URL do seu site (e a do preview) em Redirect URLs.
4. Desative cadastro por e-mail/senha (não é mais usado).
5. Teste: Entrar com Discord → seu menu mostra o selo ADMIN e "Painel da Equipe".
