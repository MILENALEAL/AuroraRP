import { createClient } from "@supabase/supabase-js";
import { DISCORD_GUILD_ID, verifiedHouseSlugs } from "./academic-rules";
const recent = new Map<string, number>();
export async function syncDiscordHouses(request: Request): Promise<Response> {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return reply({ error: "Método inválido" }, 405);
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return reply({ error: "Sessão necessária" }, 401);
  const url = globalThis.process.env["SUPABASE_URL"],
    key =
      globalThis.process.env["SUPABASE_SECRET_KEY"] ||
      globalThis.process.env["SUPABASE_SERVICE_ROLE_KEY"],
    bot = globalThis.process.env["DISCORD_BOT_TOKEN"],
    pub = globalThis.process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key || !bot || !pub)
    return reply({ error: "Sincronização Discord ainda não configurada" }, 503);
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const auth = createClient(url, pub, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await auth.auth.getUser(token);
    if (error || !data.user) return reply({ error: "Sessão inválida" }, 401);
    const now = Date.now();
    for (const [id, t] of recent) if (now - t > 60000) recent.delete(id);
    if (recent.has(data.user.id))
      return reply({ error: "Aguarde um minuto antes de sincronizar novamente" }, 429);
    recent.set(data.user.id, now);
    const identity = data.user.identities?.find((i) => i.provider === "discord");
    const discordId = identity?.identity_data?.["sub"];
    if (typeof discordId !== "string" || !/^\d{17,20}$/.test(discordId))
      return reply({ error: "Identidade Discord indisponível" }, 403);
    const r = await fetch(
      `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${discordId}`,
      { headers: { Authorization: `Bot ${bot}` }, signal: AbortSignal.timeout(8000) },
    );
    let slugs: string[] = [];
    if (r.ok) {
      const m = await r.json();
      if (!Array.isArray(m.roles)) return reply({ error: "Resposta Discord inválida" }, 502);
      slugs = verifiedHouseSlugs(m.roles);
    } else if (r.status === 404) {
      const m = await r.json();
      if (m.code !== 10007) return reply({ error: "Servidor Discord não acessível" }, 502);
    } else
      return reply(
        { error: "Discord indisponível; tente novamente mais tarde" },
        r.status === 429 ? 429 : 502,
      );
    const { error: se } = await db.rpc("sync_discord_houses", {
      p_user: data.user.id,
      p_slugs: slugs,
    });
    if (se) return reply({ error: "Falha ao salvar casas verificadas" }, 500);
    return reply({ houses: slugs });
  } catch {
    return reply({ error: "Falha de sincronização" }, 502);
  }
}
