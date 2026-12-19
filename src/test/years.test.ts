import { it, expect } from "vitest";
import { forYear, readYears } from "@/services/years";
import type { SchoolClass, SchoolSubject } from "@/lib/models";
const subjects = [
  { id: "voo", school_years: [1] },
  { id: "pocoes", school_years: [1, 2] },
] as SchoolSubject[];
const classes = [
  { id: "a", subjectId: "voo", years: [1, 2] },
  { id: "b", subjectId: "pocoes", years: [2] },
  { id: "c", subjectId: null, years: [1, 2, 3, 4] },
] as SchoolClass[];
it("filtra por personagem, disciplina e público do evento", () => {
  expect(forYear(subjects, classes, 1).classes.map((x) => x.id)).toEqual(["a", "c"]);
  expect(forYear(subjects, classes, 2).classes.map((x) => x.id)).toEqual(["b", "c"]);
  expect(forYear(subjects, classes, 2).subjects.map((x) => x.id)).toEqual(["pocoes"]);
  expect(forYear(subjects, classes, 4).classes.map((x) => x.id)).toEqual(["c"]);
  expect(forYear(subjects, classes, 0).classes).toEqual([]);
});
it("exige ao menos um dos quatro anos", () => {
  const form = new FormData();
  expect(() => readYears(form)).toThrow();
  form.append("years", "2");
  expect(readYears(form)).toEqual([2]);
  form.append("years", "5");
  expect(() => readYears(form)).toThrow();
});
