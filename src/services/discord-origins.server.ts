import { createClient } from "@supabase/supabase-js";
import { DISCORD_GUILD_ID } from "./academic-rules";
import type { MagicOption, MagicOrigin } from "@/lib/origins";
const inFlight = new Set<string>();
export async function syncDiscordOrigins(request: Request): Promise<Response> {
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return reply({ error: "Método inválido" }, 405);
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return reply({ error: "Sessão necessária" }, 401);
  const env = globalThis.process.env;
  const url = env["SUPABASE_URL"],
    pub = env["SUPABASE_PUBLISHABLE_KEY"],
    key = env["SUPABASE_SECRET_KEY"] || env["SUPABASE_SERVICE_ROLE_KEY"],
    bot = env["DISCORD_BOT_TOKEN"];
  if (!url || !pub || !key || !bot)
    return reply({ error: "Sincronização do Discord não configurada. Avise a Staff." }, 503);
  let locked: string | undefined;
  try {
    const auth = createClient(url, pub, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await auth.auth.getUser(token);
    if (error || !data.user) return reply({ error: "Sessão inválida" }, 401);
    const { data: origin, error: oe } = await auth.rpc("my_magic_origin");
    const o = origin as MagicOrigin | null;
    if (oe || !o?.trait)
      return reply({ error: "Conclua as duas revelações antes de sincronizar." }, 403);
    const discordId = o.discord_id;
    if (!/^\d{17,20}$/.test(discordId)) return reply({ error: "Discord inválido" }, 403);
    if (inFlight.has(discordId))
      return reply({ error: "Sincronização em andamento. Tente novamente." }, 429);
    inFlight.add(discordId);
    locked = discordId;
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: opts, error: ce } = await db.from("magic_origin_options").select("*");
    if (ce) return reply({ error: "Catálogo indisponível" }, 500);
    const options = opts as MagicOption[];
    const desired = options
      .filter((x) => x.code === o.bloodline || x.code === o.trait)
      .map((x) => x.role_id);
    if (desired.length !== 2) return reply({ error: "Cargos de origem inválidos" }, 500);
    const endpoint = `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${discordId}`;
    const call = (suffix = "", method = "GET") =>
      fetch(endpoint + suffix, {
        method,
        headers: { Authorization: `Bot ${bot}` },
        signal: AbortSignal.timeout(8000),
      });
    const member = await call();
    if (member.status === 404)
      return reply({ error: "Entre no Discord do Aurora RP antes de sincronizar." }, 409);
    if (!member.ok)
      return reply(
        { error: "Discord indisponível ou bot sem acesso. Tente novamente." },
        member.status === 429 ? 429 : 502,
      );
    const m = await member.json();
    if (!Array.isArray(m.roles)) return reply({ error: "Resposta inválida do Discord" }, 502);
    for (const role of desired.filter((id) => !m.roles.includes(id))) {
      const r = await call(`/roles/${role}`, "PUT");
      if (!r.ok)
        return reply(
          {
            error:
              "Não foi possível atribuir os cargos. Verifique a permissão Gerenciar Cargos e a hierarquia do bot.",
          },
          r.status === 429 ? 429 : 502,
        );
    }
    // Somente cargos de origem deste catálogo. Nunca remove casas, WL ou Staff.
    for (const opt of options.filter(
      (x) => !desired.includes(x.role_id) && m.roles.includes(x.role_id),
    )) {
      const r = await call(`/roles/${opt.role_id}`, "DELETE");
      if (!r.ok)
        return reply(
          { error: "Não foi possível remover um cargo de origem conflitante. Tente novamente." },
          r.status === 429 ? 429 : 502,
        );
    }
    const { data: saved, error: se } = await db
      .from("magic_origins")
      .update({ roles_applied_at: new Date().toISOString() })
      .eq("discord_id", discordId)
      .eq("bloodline", o.bloodline)
      .eq("trait", o.trait)
      .select("discord_id")
      .single();
    if (se || !saved)
      return reply({ error: "Não foi possível registrar a sincronização. Tente novamente." }, 500);
    return reply({ ok: true });
  } catch {
    return reply({ error: "Falha de comunicação com o Discord. Tente novamente." }, 502);
  } finally {
    if (locked) inFlight.delete(locked);
  }
}
