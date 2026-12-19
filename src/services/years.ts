import type { SchoolSubject, SchoolClass } from "@/lib/models";
export const schoolYears = [1, 2, 3, 4];
export function forYear(
  subjects: SchoolSubject[],
  classes: SchoolClass[],
  year: number,
  enrolled?: ReadonlySet<string>,
) {
  const available = subjects.filter(
    (s) =>
      s.is_active !== false && s.school_years?.includes(year) && (!enrolled || enrolled.has(s.id)),
  );
  const ids = new Set(available.map((s) => s.id));
  return {
    subjects: available,
    classes: classes.filter(
      (l) =>
        !l.gradeOnly &&
        !l.cancelledAt &&
        l.years?.includes(year) &&
        (!l.subjectId || ids.has(l.subjectId)),
    ),
  };
}
export function readYears(data: FormData) {
  const years = data.getAll("years").map(Number);
  if (!years.length || years.some((y) => !schoolYears.includes(y)))
    throw new Error("Escolha pelo menos um ano.");
  return years;
}
