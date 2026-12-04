import { describe, it, expect } from "vitest";
import { whitelistSchema } from "@/lib/whitelist";
import { canAccess } from "@/services/permissions";
import { schoolDate, schoolDateTime } from "@/services/schedule";
const valid = {
  real_name: "Teste Pessoa",
  real_age: 25,
  adult_confirmed: true,
  character_name: "Personagem de teste",
  character_age: 16,
  character_lore: "Uma história de teste suficientemente longa para verificar a validação.",
};
describe("Carta", () => {
  it("aceita carta sem preferência de casa", () =>
    expect(whitelistSchema.safeParse(valid).success).toBe(true));
  it("não permite menor de idade", () =>
    expect(whitelistSchema.safeParse({ ...valid, real_age: 17 }).success).toBe(false));
  it("não permite lore curta", () =>
    expect(whitelistSchema.safeParse({ ...valid, character_lore: "curta" }).success).toBe(false));
  it("exige confirmação de idade", () =>
    expect(whitelistSchema.safeParse({ ...valid, adult_confirmed: false }).success).toBe(false));
  it("descarta campos de cargo e casa não previstos", () =>
    expect(whitelistSchema.parse({ ...valid, role: "staff", house_preference_1_id: "id" })).toEqual(
      valid,
    ));
});
describe("Navegação por cargo", () => {
  it("deslogado não entra em áreas restritas", () =>
    expect(canAccess("staff", false, ["staff"])).toBe(false));
  it("aluno não tem acesso à gestão", () => expect(canAccess("school", true, [])).toBe(false));
  it("professor não entra na staff", () =>
    expect(canAccess("staff", true, ["professor"])).toBe(false));
  it("professor entra na escola", () =>
    expect(canAccess("school", true, ["professor"])).toBe(true));
  it("staff tem acesso às três áreas", () =>
    expect(
      ["user", "school", "staff"].every((x) =>
        canAccess(x as "user" | "school" | "staff", true, ["staff"]),
      ),
    ).toBe(true));
});
describe("Calendário de Brasília", () => {
  it("converte para UTC e retorna o mesmo horário", () => {
    const iso = schoolDateTime("2026-12-04", "23:30");
    expect(iso).toBe("2026-12-05T02:30:00.000Z");
    expect(schoolDate(iso)).toEqual({ date: "2026-12-04", time: "23:30" });
  });
  it("rejeita data inexistente", () =>
    expect(() => schoolDateTime("2026-02-30", "19:00")).toThrow());
});
