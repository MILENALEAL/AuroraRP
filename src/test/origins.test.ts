import { describe, expect, it } from "vitest";
import { effectiveAdmissionStatus, matchesStatus } from "@/lib/admission-filters";
import { originName } from "@/lib/origins";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
const migration = resolve(process.cwd(), "supabase/migrations/202612050009_origens_magicas.sql");
const sql = existsSync(migration) ? readFileSync(migration, "utf8") : "";
describe("Filtros de admissão", () => {
  it("separa banimento da admissão original", () => {
    expect(effectiveAdmissionStatus("admitted", true)).toBe("banned");
    expect(matchesStatus("admitted", effectiveAdmissionStatus("admitted", true))).toBe(false);
    expect(matchesStatus("banned", effectiveAdmissionStatus("admitted", true))).toBe(true);
  });
  it("inclui somente os dois estados de entrevista no filtro combinado", () => {
    expect(
      ["pending", "approved", "interview", "admitted", "rejected", "banned"].filter((s) =>
        matchesStatus("awaiting", s),
      ),
    ).toEqual(["approved", "interview"]);
  });
  it("todos os estados individuais correspondem apenas a si mesmos", () => {
    const states = ["pending", "approved", "interview", "admitted", "rejected", "banned"];
    for (const s of states) expect(states.filter((x) => matchesStatus(s, x))).toEqual([s]);
    expect(states.filter((x) => matchesStatus("all", x))).toEqual(states);
  });
});
describe.skipIf(!sql)("Catálogo de origens", () => {
  const seed = Array.from(
    sql.matchAll(/\('(blood|trait)','([^']+)','([^']+)','(\d{17,20})',(\d+),\d+\)/g),
  ).map((m) => ({ kind: m[1], code: m[2]!, label: m[3], role: m[4], weight: Number(m[5]) }));
  it("mantém as probabilidades exatas e os 11 IDs distintos", () => {
    expect(seed.filter((x) => x.kind === "blood").map((x) => x.weight)).toEqual([25, 70, 5]);
    expect(seed.filter((x) => x.kind === "trait").map((x) => x.weight)).toEqual([
      85, 4, 4, 2, 2, 1, 1, 1,
    ]);
    for (const k of ["blood", "trait"])
      expect(seed.filter((x) => x.kind === k).reduce((s, x) => s + x.weight, 0)).toBe(100);
    expect(new Set(seed.map((x) => x.role)).size).toBe(11);
  });
  it("exibe os mesmos nomes do banco", () => {
    for (const x of seed) expect(originName(x.code)).toBe(x.label);
  });
});
