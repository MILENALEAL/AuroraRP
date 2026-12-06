import { createClient } from "@supabase/supabase-js";
import { DISCORD_GUILD_ID } from "./academic-rules";
import { admissionRoleChanges, STUDENT_ROLE_ID } from "./admission-roles";

const inFlight = new Set<string>();
const validDiscordId = (id: unknown): id is string =>
  typeof id === "string" && /^\d{17,20}$/.test(id);
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Consulta o cargo próprio ou sincroniza os cargos de uma inscrição já avaliada pela Staff.
 * Nenhuma escrita no Supabase: as RPCs de admissão existentes permanecem inalteradas.
 */
export async function discordAdmissions(request: Request): Promise<Response> {
  if (request.method !== "POST") return reply({ error: "Método inválido" }, 405);
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return reply({ error: "Sessão necessária" }, 401);
  const env = globalThis.process.env;
  const url = env["SUPABASE_URL"],
    pub = env["SUPABASE_PUBLISHABLE_KEY"],
    bot = env["DISCORD_BOT_TOKEN"];
  if (!url || !pub || !bot) return reply({ error: "Integração Discord não configurada." }, 503);
  let locked: string | undefined;
  try {
    const auth = createClient(url, pub, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data, error } = await auth.auth.getUser(token);
    if (error || !data.user) return reply({ error: "Sessão inválida" }, 401);
    const ban = await auth.rpc("my_site_ban");
    if (ban.error) return reply({ error: "Não foi possível verificar o acesso ao portal." }, 503);
    const call = (id: string, suffix = "", method = "GET") =>
      fetch(`https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${id}${suffix}`, {
        method,
        headers: { Authorization: `Bot ${bot}` },
        signal: AbortSignal.timeout(8000),
      });
    const path = new URL(request.url).pathname;
    if (path === "/api/discord-student") {
      if (ban.data != null) return reply({ student: false });
      const id = data.user.identities?.find((i) => i.provider === "discord")?.identity_data?.[
        "sub"
      ];
      if (!validDiscordId(id)) return reply({ error: "Identidade Discord indisponível" }, 403);
      const member = await call(id);
      if (member.status === 404) return reply({ student: false });
      if (!member.ok)
        return reply(
          { error: "Não foi possível consultar o cargo Aluno." },
          member.status === 429 ? 429 : 502,
        );
      const m = await member.json();
      if (!Array.isArray(m.roles)) return reply({ error: "Resposta Discord inválida" }, 502);
      return reply({ student: m.roles.includes(STUDENT_ROLE_ID) });
    }
    if (path !== "/api/discord-admissions") return reply({ error: "Rota inválida" }, 404);
    const staff = await auth.rpc("is_staff");
    if (ban.data != null || staff.error || staff.data !== true)
      return reply({ error: "Somente a Staff pode sincronizar admissões." }, 403);
    const body = await request.json().catch(() => null);
    const applicationId = body?.applicationId;
    if (
      typeof applicationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(applicationId)
    )
      return reply({ error: "Inscrição inválida" }, 400);
    const app = await auth
      .from("applications")
      .select("applicant_id,status")
      .eq("id", applicationId)
      .single();
    if (app.error || !app.data) return reply({ error: "Inscrição indisponível" }, 404);
    if (!["approved", "interview", "admitted", "rejected"].includes(app.data.status))
      return reply({ error: "A carta ainda não foi avaliada." }, 409);
    const profile = await auth
      .from("profiles")
      .select("discord_id")
      .eq("id", app.data.applicant_id)
      .single();
    const id = profile.data?.discord_id;
    if (profile.error || !validDiscordId(id))
      return reply({ error: "Discord do candidato indisponível" }, 409);
    if (inFlight.has(id))
      return reply({ error: "Sincronização em andamento. Tente novamente." }, 429);
    inFlight.add(id);
    locked = id;
    const [applications, targetBan] = await Promise.all([
      auth
  .from("applications")
  .select("status,character_name")
  .eq("applicant_id", app.data.applicant_id)
  .order("created_at", { ascending: true }),
      auth.from("site_bans").select("id").eq("discord_id", id).is("revoked_at", null).limit(1),
    ]);
    if (applications.error || targetBan.error)
      return reply({ error: "Não foi possível verificar a situação do candidato." }, 503);
    if (targetBan.data?.length) return reply({ error: "Conta banida no portal." }, 403);
    const member = await call(id);
    if (member.status === 404)
      return reply({ error: "Candidato não encontrado no servidor Discord." }, 409);
    if (!member.ok)
      return reply(
        { error: "Discord indisponível ou bot sem acesso." },
        member.status === 429 ? 429 : 502,
      );
    const m = await member.json();
    if (!Array.isArray(m.roles)) return reply({ error: "Resposta Discord inválida" }, 502);
    const plan = admissionRoleChanges(
      (applications.data ?? []).map((x) => x.status),
      m.roles,
    );
    // Adiciona Aluno antes de retirar Entrevista para não deixar o jogador sem acesso em caso de falha.
    for (const [method, roles] of [
      ["PUT", plan.add],
      ["DELETE", plan.remove],
    ] as const) {
      for (const role of roles) {
        const response = await call(id, `/roles/${role}`, method);
        if (!response.ok)
          return reply(
            {
              error:
                "Falha ao sincronizar cargos. Verifique Gerenciar Cargos e a hierarquia do bot, depois tente novamente.",
            },
            response.status === 429 ? 429 : 502,
          );
      }
    }
        const mainCharacter =
      applications.data?.find((x) => x.status === "admitted") ??
      applications.data?.find(
        (x) => x.status === "approved" || x.status === "interview",
      );

    const nickname = mainCharacter?.character_name?.trim();

    if (nickname && nickname !== m.nick) {
      if (nickname.length > 32) {
        return reply({
          error: "Cargos sincronizados, mas o nome excede 32 caracteres.",
        }, 409);
      }

      const nicknameResponse = await fetch(
        `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${id}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bot ${bot}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ nick: nickname }),
          signal: AbortSignal.timeout(8000),
        },
      );

      if (!nicknameResponse.ok) {
        return reply({
          error: "Cargos sincronizados, mas não foi possível alterar o apelido. Verifique as permissões do bot.",
        }, 502);
      }
    }

    return reply({ ok: true });
  } catch {
    return reply({ error: "Falha de comunicação. Tente novamente." }, 502);
  } finally {
    if (locked) inFlight.delete(locked);
  }
}
