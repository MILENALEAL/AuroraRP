import { describe, expect, it } from "vitest";
import { whitelistSchema } from "@/lib/whitelist";

const ok = {
  character_name: "Elara Vance", character_age: 16, real_name: "Ana", real_age: 18,
  discord_username: "ana#1", adult_confirmed: true, character_lore: "x".repeat(60),
  house_preference_1: "Corvinal", house_preference_2: "Lufa-Lufa",
};

describe("whitelist", () => {
  it("aceita inscrição válida", () => expect(whitelistSchema.safeParse(ok).success).toBe(true));
  it("recusa menor de 18", () => expect(whitelistSchema.safeParse({ ...ok, real_age: 17 }).success).toBe(false));
  it("exige confirmação +18", () => expect(whitelistSchema.safeParse({ ...ok, adult_confirmed: false }).success).toBe(false));
  it("lore até 20 mil caracteres", () => {
    expect(whitelistSchema.safeParse({ ...ok, character_lore: "x".repeat(20000) }).success).toBe(true);
    expect(whitelistSchema.safeParse({ ...ok, character_lore: "x".repeat(20001) }).success).toBe(false);
  });
  it("casas diferentes", () => expect(whitelistSchema.safeParse({ ...ok, house_preference_2: "Corvinal" }).success).toBe(false));
});
