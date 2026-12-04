import { describe, it, expect } from "vitest";
import { curriculum, gradeForScore, coreSubjects, electiveSubjects } from "@/content/curriculum";
import { ruleSections } from "@/content/rules";
describe("Diretrizes 2001", () => {
  it("tem quatro etapas, sete matérias base e sete opções", () => {
    expect(curriculum.map((x) => x.year)).toEqual([1, 2, 3, 4]);
    expect(coreSubjects).toHaveLength(7);
    expect(electiveSubjects).toHaveLength(7);
  });
  it("converte notas inteiras de 0 a 10", () =>
    expect(Array.from({ length: 11 }, (_, i) => gradeForScore(i))).toEqual([
      "T",
      "T",
      "D",
      "D",
      "I",
      "I",
      "A",
      "A",
      "E",
      "E",
      "O",
    ]));
  it("rejeita notas inválidas", () => {
    for (const n of [-1, 11, 8.5, NaN]) expect(() => gradeForScore(n)).toThrow();
  });
  it("preserva seis categorias de regras", () => expect(ruleSections).toHaveLength(6));
});
