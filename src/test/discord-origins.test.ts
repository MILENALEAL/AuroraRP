import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { syncDiscordOrigins } from "@/services/discord-origins.server";
vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
const discord = "123456789012345678";
const roles = {
  blood: "1577892686097027134",
  trait: "1578882221182550127",
  wrong: "1577892344110514347",
  house: "1577740435869143090",
};
const fakeOrigin = { discord_id: discord, bloodline: "half_blood", trait: "seer" };
const catalog = [
  { code: "half_blood", role_id: roles.blood },
  { code: "seer", role_id: roles.trait },
  { code: "pure_blood", role_id: roles.wrong },
];
function setup(origin: unknown = fakeOrigin) {
  const chain = {
    eq: vi.fn(),
    select: vi.fn(),
    single: vi.fn().mockResolvedValue({ data: { discord_id: discord }, error: null }),
  };
  chain.eq.mockReturnValue(chain);
  chain.select.mockReturnValue(chain);
  const update = vi.fn().mockReturnValue(chain);
  const auth = {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "uuid" } }, error: null }) },
    rpc: vi.fn().mockResolvedValue({ data: origin, error: null }),
  };
  const admin = {
    from: vi.fn((table: string) =>
      table === "magic_origin_options"
        ? { select: vi.fn().mockResolvedValue({ data: catalog, error: null }) }
        : { update },
    ),
  };
  vi.mocked(createClient)
    .mockImplementationOnce(() => auth as unknown as ReturnType<typeof createClient>)
    .mockImplementationOnce(() => admin as unknown as ReturnType<typeof createClient>);
  return { update, auth };
}
const req = () =>
  new Request("https://aurorarp.org/api/discord-origins", {
    method: "POST",
    headers: { Authorization: "Bearer valid-session" },
  });
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "public");
  vi.stubEnv("SUPABASE_SECRET_KEY", "secret");
  vi.stubEnv("DISCORD_BOT_TOKEN", "bot");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
describe("Sincronização de origem Discord", () => {
  it("usa o resultado do banco e mantém cargos externos ao catálogo", async () => {
    const { update } = setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ roles: [roles.wrong, roles.house] }))
      .mockImplementation(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    const r = await syncDiscordOrigins(req());
    expect(r.status).toBe(200);
    expect(
      fetchMock.mock.calls.map(([url, opt]) => [String(url).split("/").at(-1), opt.method]),
    ).toEqual([
      [discord, "GET"],
      [roles.blood, "PUT"],
      [roles.trait, "PUT"],
      [roles.wrong, "DELETE"],
    ]);
    expect(update).toHaveBeenCalledOnce();
  });
  it("não registra sincronização quando o bot não consegue atribuir cargo", async () => {
    const { update } = setup();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ roles: [] }))
        .mockResolvedValueOnce(new Response(null, { status: 403 })),
    );
    expect((await syncDiscordOrigins(req())).status).toBe(502);
    expect(update).not.toHaveBeenCalled();
  });
  it("não atribui cargos quando o segundo sorteio está pendente", async () => {
    setup({ ...fakeOrigin, trait: null });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await syncDiscordOrigins(req())).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("rejeita solicitações sem autenticação", async () => {
    expect(
      (
        await syncDiscordOrigins(
          new Request("https://aurorarp.org/api/discord-origins", { method: "POST" }),
        )
      ).status,
    ).toBe(401);
    expect(createClient).not.toHaveBeenCalled();
  });
});
