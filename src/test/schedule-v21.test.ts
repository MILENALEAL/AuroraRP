import { describe, it, expect } from "vitest";
import { batchTimes, scheduleStatus } from "@/services/lesson-schedule";
import { forYear } from "@/services/years";
import type { SchoolClass, SchoolSubject } from "@/lib/models";
describe("programação 2.1", () => {
  it("publica datas únicas no horário de Brasília", () => {
    expect(batchTimes("2026-12-20", ["2026-12-21", "2026-12-20"], "19:30")).toEqual([
      "2026-12-20T22:30:00.000Z",
      "2026-12-21T22:30:00.000Z",
    ]);
    expect(() => batchTimes("2026-02-30", [], "18:00")).toThrow();
    expect(() =>
      batchTimes(
        "2026-12-01",
        Array.from({ length: 12 }, (_, i) => `2026-12-${String(i + 2).padStart(2, "0")}`),
        "10:00",
      ),
    ).toThrow();
  });
  it("preserva sessão em andamento, realizada e cancelada", () => {
    const startsAt = "2026-12-20T19:00:00Z";
    const lesson = { startsAt, duration: 60 } as SchoolClass;
    expect(scheduleStatus(lesson, Date.parse("2026-12-20T19:30:00Z"))).toBe("upcoming");
    expect(scheduleStatus(lesson, Date.parse("2026-12-20T20:00:00Z"))).toBe("past");
    expect(scheduleStatus({ ...lesson, cancelledAt: startsAt })).toBe("cancelled");
  });
  it("filtra personagem, matrícula, ano, avaliações avulsas e aulas canceladas", () => {
    const subjects = [
      { id: "core", school_years: [2] },
      { id: "opt", school_years: [2] },
      { id: "voo", school_years: [1] },
    ] as SchoolSubject[];
    const classes = [
      { id: "a", subjectId: "core", years: [2] },
      { id: "b", subjectId: "opt", years: [2] },
      { id: "c", subjectId: "voo", years: [1] },
      { id: "d", subjectId: "core", years: [2], gradeOnly: true },
      { id: "e", subjectId: "core", years: [2], cancelledAt: "2026-12-20" },
      { id: "f", subjectId: null, years: [2] },
    ] as unknown as SchoolClass[];
    expect(
      forYear(subjects, classes, 2, new Set(["core", "voo"])).classes.map((l) => l.id),
    ).toEqual(["a", "f"]);
    expect(
      forYear(subjects, classes, 2, new Set(["core", "opt"])).classes.map((l) => l.id),
    ).toEqual(["a", "b", "f"]);
    expect(forYear(subjects, classes, 1, new Set(["voo"])).classes.map((l) => l.id)).toEqual(["c"]);
  });
});
