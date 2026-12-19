import { createClient } from "@supabase/supabase-js";
import { DISCORD_GUILD_ID } from "./academic-rules";
import { admissionRoleChanges, STUDENT_ROLE_ID } from "./admission-roles";

const RESULTS_CHANNEL_ID = "1579235254894596218";
const outcomes = {
  "letter-changes": {
    title: "Sua carta precisa de ajustes",
    description:
      "Confira as orientações no Painel do Aluno e reenvie sua carta. Seu sorteio continua válido.",
    color: 0xd99d49,
  },
  "letter-approved": {
    title: "✉️ Sua carta foi aprovada!",
    color: 0x57a773,
    description:
      "Sua história foi aceita pela nossa equipe. Sua próxima etapa é a entrevista. Verifique os horários disponíveis.",
  },
  "letter-rejected": {
    title: "Sua carta não foi aprovada",
    color: 0xd95454,
    description:
      "Sua carta não foi aprovada nesta etapa. Consulte a resposta da Staff no Painel do Aluno para entender os próximos passos.",
  },
  "interview-approved": {
    title: "✨ Bem-vindo(a) a Hogwarts!",
    color: 0xd4af37,
    description:
      "Você foi aprovado(a) na entrevista e está oficialmente admitido(a) no Aurora RP! O próximo capítulo da sua história começa agora.",
  },
  "interview-rejected": {
    title: "Sua entrevista não foi aprovada",
    color: 0xd95454,
    description:
      "Sua admissão não foi aprovada nesta etapa. Consulte a resposta da Staff no Painel do Aluno.",
  },
} as const;
type Decision = keyof typeof outcomes;
const isDecision = (value: unknown): value is Decision =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(outcomes, value);

// Repetição curta para falhas transitórias; nunca repete erros de permissão.
async function discordFetch(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
    } catch (e) {
      if (attempt >= 1) throw e;
      await new Promise((resolve) => setTimeout(resolve, 400));
      continue;
    }
    if (attempt >= 1 || (response.status !== 429 && response.status < 500)) return response;
    const retryAfter = response.headers.get("Retry-After");
    const seconds = retryAfter === null ? NaN : Number(retryAfter);
    if (response.status === 429 && (!Number.isFinite(seconds) || seconds > 2)) return response;
    await new Promise((resolve) =>
      setTimeout(resolve, response.status === 429 ? Math.max(0, seconds * 1000) + 100 : 400),
    );
  }
}

// Mesmo nonce em uma repetição da requisição, para reduzir mensagens duplicadas.
async function announcementNonce(applicationId: string, decision: Decision) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${applicationId}:${decision}`),
  );
  return Array.from(new Uint8Array(digest).slice(0, 12), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

const inFlight = new Set<string>();
const validDiscordId = (id: unknown): id is string =>
  typeof id === "string" && /^\d{17,20}$/.test(id);
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Consulta o cargo próprio, atualiza o apelido ao enviar a carta e sincroniza
 * admissões avaliadas pela Staff. As decisões usam as RPCs já existentes,
 * com a sessão da Staff e todas as validações do Supabase.
 */
export async function discordAdmissions(request: Request): Promise<Response> {
  if (request.method !== "POST") return reply({ error: "Método inválido" }, 405);
  const token = request.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return reply({ error: "Sessão necessária" }, 401);
  const env = globalThis.process.env;
  const url = env["SUPABASE_URL"],
    pub = env["SUPABASE_PUBLISHABLE_KEY"],
    bot = env["DISCORD_BOT_TOKEN"];
  if (!url || !pub) return reply({ error: "Integração Discord não configurada." }, 503);
  let locked: string | undefined;
  let decisionSaved = false;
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
      discordFetch(
        `https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${id}${suffix}`,
        {
          method,
          headers: { Authorization: `Bot ${bot}` },
          signal: AbortSignal.timeout(8000),
        },
      );
    const setNickname = (id: string, nickname: string) =>
      discordFetch(`https://discord.com/api/v10/guilds/${DISCORD_GUILD_ID}/members/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bot ${bot}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ nick: nickname }),
        signal: AbortSignal.timeout(8000),
      });
    const ownDiscordId = data.user.identities?.find((i) => i.provider === "discord")
      ?.identity_data?.["sub"];
    const path = new URL(request.url).pathname;
    if (path === "/api/discord-student") {
      if (!bot) return reply({ error: "Bot Discord não configurado." }, 503);
      if (ban.data != null) return reply({ student: false });
      if (!validDiscordId(ownDiscordId))
        return reply({ error: "Identidade Discord indisponível" }, 403);
      const member = await call(ownDiscordId);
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
    const body = await request.json().catch(() => null);
    const applicationId = body?.applicationId;
    if (
      typeof applicationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(applicationId)
    )
      return reply({ error: "Inscrição inválida" }, 400);

    // O candidato só pode sincronizar seu próprio apelido, nunca cargos.
    if (body?.action === "nickname-on-submit") {
      if (!bot) return reply({ error: "Bot Discord não configurado." }, 503);
      if (ban.data != null) return reply({ error: "Conta banida." }, 403);
      if (!validDiscordId(ownDiscordId)) return reply({ error: "Discord indisponível." }, 403);
      if (inFlight.has(ownDiscordId))
        return reply({ error: "Sincronização em andamento. Tente novamente." }, 429);
      inFlight.add(ownDiscordId);
      locked = ownDiscordId;

      const { data: letters, error: lettersError } = await auth
        .from("applications")
        .select("id,status,character_name")
        .eq("applicant_id", data.user.id)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      if (lettersError) return reply({ error: "Carta indisponível." }, 502);
      const submitted = letters?.find((x) => x.id === applicationId && x.status === "pending");
      if (!submitted) return reply({ error: "Carta inválida." }, 403);
      const mainCharacter =
        letters?.find((x) => x.status === "admitted") ??
        letters?.find((x) => x.status === "approved" || x.status === "interview") ??
        letters?.find((x) => x.status === "pending");
      if (mainCharacter?.id !== submitted.id) return reply({ ok: true, skipped: true });
      const nickname = submitted.character_name.trim();
      if (!nickname || nickname.length > 32)
        return reply({ error: "Nome incompatível com o Discord (máximo 32 caracteres)." }, 409);
      const response = await setNickname(ownDiscordId, nickname);
      if (!response.ok)
        return reply(
          { error: "Falha ao atualizar apelido. Verifique o acesso e as permissões do bot." },
          response.status === 429 ? 429 : 502,
        );
      return reply({ ok: true });
    }

    // Qualquer sincronização de cargos continua exclusiva da Staff.
    const staff = await auth.rpc("is_staff");
    if (ban.data != null || staff.error || staff.data !== true)
      return reply({ error: "Somente a Staff pode sincronizar admissões." }, 403);
    const app = await auth
      .from("applications")
      .select("applicant_id,status,adjustment_note,revision_no")
      .eq("id", applicationId)
      .single();
    if (app.error || !app.data) return reply({ error: "Inscrição indisponível" }, 404);
    const decision = body?.action === "decision" ? body.decision : null;
    if (body?.action === "decision" && !isDecision(decision))
      return reply({ error: "Decisão inválida." }, 400);
    if (body?.action && body.action !== "decision") return reply({ error: "Ação inválida." }, 400);
    if (!decision && !["approved", "interview", "admitted", "rejected"].includes(app.data.status))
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
    const targetBan = await auth
      .from("site_bans")
      .select("id")
      .eq("discord_id", id)
      .is("revoked_at", null)
      .limit(1);
    if (targetBan.error)
      return reply({ error: "Não foi possível verificar a situação do candidato." }, 503);
    if (targetBan.data?.length) return reply({ error: "Conta banida no portal." }, 403);

    let resultDecision: Decision | null = null;
    if (isDecision(decision)) {
      if (
        app.data.adjustment_note ||
        (decision.startsWith("letter-") && body.version !== app.data.revision_no)
      )
        return reply({ error: "Esta carta mudou. Atualize o painel." }, 409);
      const letter = decision.startsWith("letter-");
      const passed = decision.endsWith("-approved");
      if (
        letter
          ? app.data.status !== "pending"
          : !["approved", "interview"].includes(app.data.status)
      )
        return reply({ error: "A etapa da carta mudou. Atualize o painel." }, 409);
      if (
        typeof body.response !== "string" ||
        body.response.length > 4000 ||
        (!passed && !body.response.trim())
      )
        return reply(
          { error: "Resposta inválida. Informe o motivo dos ajustes ou da reprovação." },
          400,
        );
      const response = body.response.trim() || null;
      const saved =
        decision === "letter-changes"
          ? await auth.rpc("aurora_request_changes", {
              p_id: applicationId,
              p_note: response,
              p_version: body.version,
            })
          : letter
            ? await auth.rpc("review_application", {
                p_application_id: applicationId,
                p_status: passed ? "approved" : "rejected",
                p_response: response,
              })
            : await auth.rpc("finish_application_interview", {
                p_application_id: applicationId,
                p_result: passed ? "passed" : "failed",
                p_response: response,
              });
      if (saved.error) return reply({ error: saved.error.message }, 409);
      decisionSaved = true;
      resultDecision = decision;
      // A etapa real da reprovação vem do histórico persistido, não do cliente.
      if (!passed && decision !== "letter-changes") {
        const audit = await auth
          .from("application_reviews")
          .select("previous_status")
          .eq("application_id", applicationId)
          .eq("new_status", "rejected")
          .order("created_at", { ascending: false })
          .limit(1);
        const previous = audit.data?.[0]?.previous_status;
        if (!audit.error && previous === "pending") resultDecision = "letter-rejected";
        else if (!audit.error && ["approved", "interview"].includes(previous ?? ""))
          resultDecision = "interview-rejected";
      }
    }

    if (!bot) {
      if (decisionSaved)
        return reply({
          ok: true,
          discordWarnings: ["Bot Discord não configurado. Cargos e aviso não enviados."],
        });
      return reply({ error: "Bot Discord não configurado." }, 503);
    }

    const warnings: string[] = [];
    // Cargos e apelidos usam o estado atual de todas as cartas da conta.
    if (resultDecision !== "letter-changes")
      try {
        const applications = await auth
          .from("applications")
          .select("status,character_name")
          .eq("applicant_id", app.data.applicant_id)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true });
        if (applications.error) throw new Error("Não foi possível consultar as cartas do jogador.");
        const member = await call(id);
        if (member.status === 404) throw new Error("Candidato não encontrado no servidor Discord.");
        if (!member.ok) throw new Error(`Falha ao consultar membro Discord (${member.status}).`);
        const m = await member.json();
        if (!Array.isArray(m.roles)) throw new Error("Resposta Discord inválida.");
        const plan = admissionRoleChanges(
          (applications.data ?? []).map((x) => x.status),
          m.roles,
        );
        // Adiciona Aluno antes de retirar Entrevista.
        for (const [method, roles] of [
          ["PUT", plan.add],
          ["DELETE", plan.remove],
        ] as const) {
          for (const role of roles) {
            const response = await call(id, `/roles/${role}`, method);
            if (!response.ok)
              throw new Error(
                `Falha ao sincronizar cargos (${response.status}). Verifique as permissões e a hierarquia do bot.`,
              );
          }
        }
        const mainCharacter =
          applications.data?.find((x) => x.status === "admitted") ??
          applications.data?.find((x) => x.status === "approved" || x.status === "interview");
        const nickname = mainCharacter?.character_name?.trim();
        if (nickname && nickname !== m.nick) {
          if (nickname.length > 32)
            warnings.push("Nome excede 32 caracteres; apelido não atualizado.");
          else {
            const nicknameResponse = await setNickname(id, nickname);
            if (!nicknameResponse.ok)
              warnings.push(`Não foi possível atualizar o apelido (${nicknameResponse.status}).`);
          }
        }
      } catch (e) {
        warnings.push(e instanceof Error ? e.message : "Falha na sincronização de cargos/apelido.");
      }

    // Aviso de resultado independente do sucesso na sincronização dos cargos.
    // A rota antiga de sincronização nunca gera novos anúncios.
    if (resultDecision) {
      try {
        const outcome = outcomes[resultDecision];
        const message = await discordFetch(
          `https://discord.com/api/v10/channels/${RESULTS_CHANNEL_ID}/messages`,
          {
            method: "POST",
            headers: { Authorization: `Bot ${bot}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              content: `<@${id}>`,
              allowed_mentions: { parse: [], users: [id] },
              nonce: await announcementNonce(
                resultDecision === "letter-changes"
                  ? applicationId + ":" + app.data.revision_no
                  : applicationId,
                resultDecision,
              ),
              enforce_nonce: true,
              embeds: [
                {
                  title: outcome.title,
                  description:
                    outcome.description +
                    "\n\n[Painel do Aluno](https://aurorarp.org/painel-aluno)",
                  color: outcome.color,
                  footer: { text: "Aurora RP • Processo de admissão" },
                },
              ],
            }),
          },
        );
        if (!message.ok)
          warnings.push(
            `Não foi possível publicar o resultado (${message.status}). Verifique as permissões do canal.`,
          );
      } catch {
        warnings.push("Falha de comunicação ao publicar o resultado no Discord.");
      }
    }
    if (decisionSaved) return reply({ ok: true, discordWarnings: warnings });
    if (warnings.length) return reply({ error: warnings.join(" ") }, 502);
    return reply({ ok: true });
  } catch {
    if (decisionSaved)
      return reply({
        ok: true,
        discordWarnings: ["Decisão salva, mas a integração com o Discord não foi concluída."],
      });
    return reply(
      { error: "Falha de comunicação. Verifique o estado da carta antes de tentar novamente." },
      502,
    );
  } finally {
    if (locked) inFlight.delete(locked);
  }
}
