import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { discordAdmissions } from "@/services/discord-admissions.server";
import {
  admissionRoleChanges,
  INTERVIEW_ROLE_ID as interview,
  STUDENT_ROLE_ID as student,
} from "@/services/admission-roles";
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
const discord = "123456789012345678";
const applicationId = "11111111-1111-4111-8111-111111111111";
const unrelated = "1577740435869143090";
const req = (path = "discord-admissions") =>
  new Request(`https://aurorarp.org/api/${path}`, {
    method: "POST",
    headers: { Authorization: "Bearer session" },
    body: JSON.stringify({ applicationId }),
  });
function setup(
  statuses: string[] = ["approved"],
  opts: { staff?: boolean; banned?: boolean; targetBanned?: boolean } = {},
) {
  const auth = {
    auth: {
      getUser: vi
        .fn()
        .mockResolvedValue({
          data: {
            user: {
              id: "user",
              identities: [{ provider: "discord", identity_data: { sub: discord } }],
            },
          },
          error: null,
        }),
    },
    rpc: vi.fn((name: string) =>
      Promise.resolve({
        data: name === "is_staff" ? opts.staff !== false : opts.banned ? "banido" : null,
        error: null,
      }),
    ),
    from: vi.fn((table: string) => ({
      select: (columns: string) => ({
        eq: () => ({
          single: async () => ({
            data:
              table === "profiles"
                ? { discord_id: discord }
                : { applicant_id: "user", status: statuses[0] },
            error: null,
          }),
          is: () => ({
            limit: async () => ({ data: opts.targetBanned ? [{ id: "ban" }] : [], error: null }),
          }),
          then: (resolve: (v: unknown) => void) =>
            resolve({
              data: columns === "status" ? statuses.map((status) => ({ status })) : [],
              error: null,
            }),
        }),
      }),
    })),
  };
  vi.mocked(createClient).mockReturnValue(auth as unknown as ReturnType<typeof createClient>);
  return auth;
}
function mockDiscord(roles: string[], mutationStatus = 204) {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ roles }))
    .mockImplementation(() => Promise.resolve(new Response(null, { status: mutationStatus })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "public");
  vi.stubEnv("DISCORD_BOT_TOKEN", "fake");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Cargos de admissão", () => {
  it("aprovação da carta atribui apenas Entrevista", async () => {
    setup();
    const f = mockDiscord([unrelated]);
    expect((await discordAdmissions(req())).status).toBe(200);
    expect(f.mock.calls.map(([url, o]) => [String(url).split("/").at(-1), o.method])).toEqual([
      [discord, "GET"],
      [interview, "PUT"],
    ]);
  });
  it("admissão concede Aluno e remove Entrevista sem tocar em outros cargos", async () => {
    setup(["admitted"]);
    const f = mockDiscord([unrelated, interview]);
    expect((await discordAdmissions(req())).status).toBe(200);
    expect(f.mock.calls.map(([url, o]) => [String(url).split("/").at(-1), o.method])).toEqual([
      [discord, "GET"],
      [student, "PUT"],
      [interview, "DELETE"],
    ]);
  });
  it("reprovação remove Entrevista, mas nunca um cargo Aluno manual", () => {
    expect(admissionRoleChanges(["rejected"], [student, interview, unrelated])).toEqual({
      add: [],
      remove: [interview],
    });
  });
  it("histórico de reprovação não revoga uma admissão válida", () => {
    expect(admissionRoleChanges(["rejected", "admitted"], [student])).toEqual({
      add: [],
      remove: [],
    });
  });
  it("repetição é idempotente", () => {
    expect(admissionRoleChanges(["approved"], [interview])).toEqual({ add: [], remove: [] });
  });
  it("não permite que jogador comum sincronize cargo de terceiro", async () => {
    setup(["approved"], { staff: false });
    const f = mockDiscord([]);
    expect((await discordAdmissions(req())).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });
  it("não sincroniza candidato banido", async () => {
    setup(["approved"], { targetBanned: true });
    const f = mockDiscord([]);
    expect((await discordAdmissions(req())).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });
  it("não concede cargo antes da avaliação", async () => {
    setup(["pending"]);
    const f = mockDiscord([]);
    expect((await discordAdmissions(req())).status).toBe(409);
    expect(f).not.toHaveBeenCalled();
  });
  it("falha na atribuição de Aluno não retira Entrevista", async () => {
    setup(["admitted"]);
    const f = mockDiscord([interview], 403);
    expect((await discordAdmissions(req())).status).toBe(502);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("consulta o cargo da própria conta, sem depender da WL", async () => {
    const auth = setup(["pending"], { staff: false });
    mockDiscord([student]);
    const res = await discordAdmissions(req("discord-student"));
    expect(await res.json()).toEqual({ student: true });
    expect(auth.from).not.toHaveBeenCalled();
  });
  it("oculta o acesso quando o cargo Aluno foi retirado", async () => {
    setup(["admitted"]);
    mockDiscord([interview]);
    expect(await (await discordAdmissions(req("discord-student"))).json()).toEqual({
      student: false,
    });
  });
  it("bloqueia banidos mesmo que possuam Aluno", async () => {
    setup(["admitted"], { banned: true });
    const f = mockDiscord([student]);
    expect(await (await discordAdmissions(req("discord-student"))).json()).toEqual({
      student: false,
    });
    expect(f).not.toHaveBeenCalled();
  });
  it("rejeita sessão ausente", async () => {
    expect(
      (
        await discordAdmissions(
          new Request("https://aurorarp.org/api/discord-student", { method: "POST" }),
        )
      ).status,
    ).toBe(401);
  });
});
