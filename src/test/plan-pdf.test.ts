import { describe, it, expect } from "vitest";
import { makeLessonPlanPdf } from "@/services/plan-pdf";
import type { LessonPlan } from "@/lib/models";
const plan: LessonPlan = {
  id: "test",
  teacher_id: "test",
  teacher_character_id: null,
  subject_id: null,
  title: "Poções e proteção",
  objectives: "Aprender técnicas de proteção.",
  content: "Conteúdo público",
  materials: "Pergaminho",
  notes: "segredo",
  updated_at: "2026-12-04",
};
const opts = { discipline: "Poções", teacher: "Professor Teste", student: false };
describe("PDF de planejamento", () => {
  it("gera PDF com acentos e offsets válidos", () => {
    const pdf = makeLessonPlanPdf(plan, opts);
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf).toContain("506fe7f56573");
    const xref = Number(pdf.match(/startxref\n(\d+)/)?.[1]);
    expect(pdf.slice(xref, xref + 4)).toBe("xref");
  });
  it("não inclui anotações privadas no material dos alunos", () => {
    const secret = "7365677265646f";
    expect(makeLessonPlanPdf(plan, opts)).toContain(secret);
    expect(makeLessonPlanPdf(plan, { ...opts, student: true })).not.toContain(secret);
  });
  it("pagina planejamentos longos", () => {
    const pdf = makeLessonPlanPdf(
      { ...plan, content: "Parágrafo de conteúdo.\n".repeat(120) },
      opts,
    );
    expect((pdf.match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThan(1);
  });
});
