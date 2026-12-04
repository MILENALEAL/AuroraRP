import { describe, expect, it } from "vitest";
import { attendancePercentage, verifiedHouseSlugs } from "@/services/academic-rules";
describe("Casas verificadas pelo Discord", () => {
  it("reconhece apenas os quatro IDs configurados, preservando precisão", () => {
    expect(
      verifiedHouseSlugs([
        "1577740435869143090",
        "1577740436968177794",
        "1577740437899321476",
        "1577740438994030713",
      ]),
    ).toEqual(["grifinoria", "lufa-lufa", "corvinal", "sonserina"]);
  });
  it("ignora cargos não reconhecidos, números e valores manipulados", () => {
    expect(verifiedHouseSlugs(["staff", "__proto__", 1577740438994030713, null])).toEqual([]);
  });
  it("preserva várias casas e elimina duplicatas", () => {
    expect(
      verifiedHouseSlugs(["1577740438994030713", "1577740437899321476", "1577740438994030713"]),
    ).toEqual(["sonserina", "corvinal"]);
  });
});
describe("Frequência", () => {
  it("não inventa presença na ausência de registros", () =>
    expect(attendancePercentage([])).toBeNull());
  it("desconsidera faltas justificadas do denominador", () =>
    expect(
      attendancePercentage([
        { attendance: "presente" },
        { attendance: "ausente" },
        { attendance: "justificada" },
      ]),
    ).toBe(50));
  it("ignora presença ainda não validada quando só a nota foi lançada", () => {
    expect(attendancePercentage([{ attendance: null }])).toBeNull();
    expect(attendancePercentage([{ attendance: "presente" }, { attendance: null }])).toBe(100);
  });
  it("diferencia ausência total de nenhum registro", () =>
    expect(attendancePercentage([{ attendance: "ausente" }])).toBe(0));
});
