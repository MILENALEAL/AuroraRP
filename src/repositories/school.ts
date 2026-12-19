import { schoolDate } from "@/services/schedule";
import { db, result, remove } from "./api";
import type {
  SchoolSubject,
  SchoolClass,
  SchoolNotice,
  LessonPlan,
  TeacherCharacter,
} from "@/lib/models";
// PostgREST returns at most 1,000 rows by default. Preserve old lessons.
function fetchLessonPage(start: number, size: number, year?: number) {
  let query = db().from("lessons").select("*");
  if (year !== undefined) {
    query = query.contains("school_years", [year]).is("cancelled_at", null);
  }
  return result(query.order("starts_at").order("id").range(start, start + size - 1));
}
async function allLessons(year?: number) {
  const rows: Awaited<ReturnType<typeof fetchLessonPage>> = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const page = await fetchLessonPage(start, size, year);
    rows.push(...page);
    if (page.length < size) return rows;
  }
}
async function registrationCounts(
  lessons: { id: string; grade_only?: boolean; cancelled_at?: string | null }[],
) {
  const ids = lessons.filter((l) => !l.grade_only).map((l) => l.id);
  const counts = new Map<string, number>();
  // Small sequential batches avoid a burst of database requests.
  for (let i = 0; i < ids.length; i += 500) {
    const rows = (await result(
      db().rpc("aurora_lesson_counts", { p_ids: ids.slice(i, i + 500) }),
    )) as { lesson_id: string; total: number }[];
    rows.forEach((r) => counts.set(r.lesson_id, r.total));
  }
  return counts;
}
export const schoolRepository = {
  async load(year?: number) {
    const [subjects, links, lessons, notices, characters] = await Promise.all([
      result(db().from("subjects").select("*").order("name")),
      result(db().from("teacher_subjects").select("*")),
      allLessons(year),
      result(db().from("announcements").select("*").order("created_at", { ascending: false })),
      result(db().rpc("list_teacher_characters")),
    ]);
    const counts = await registrationCounts(lessons);
    const teachers = characters as TeacherCharacter[];
    const teacherById = new Map(teachers.map((t) => [t.id, t]));
    const linksBySubject = new Map<string, typeof links>();
    for (const link of links) {
      const list = linksBySubject.get(link.subject_id) ?? [];
      list.push(link);
      linksBySubject.set(link.subject_id, list);
    }

    const characterName = (id: string | null) =>
      (id ? teacherById.get(id)?.name : null) ?? "Não definido";
    const authorName = (id: string | null) => {
      const names = teachers.filter((p) => p.user_id === id && p.active);
      return names.length === 1 ? names[0]!.name : "Equipe escolar";
    };
    const ss: SchoolSubject[] = subjects.map((s) => {
      const subjectLinks = linksBySubject.get(s.id) ?? [];
      const teacherIds = subjectLinks.map((l) => l.teacher_id);
      const teacherCharacterIds = subjectLinks.map((l) => l.teacher_character_id);
      return {
        ...s,
        teacherIds,
        teacherCharacterIds,
        professor:
          teacherCharacterIds
            .filter((id) => teacherById.get(id)?.active)
            .map(characterName)
            .join(" · ") || "Não definido",
      };
    });
    const subjectById = new Map(ss.map((s) => [s.id, s]));
    const classes: SchoolClass[] = lessons.map((l) => {
      const dt = schoolDate(l.starts_at);
      return {
        id: l.id,
        years: l.school_years,
        gradeOnly: l.grade_only,
        cancelledAt: l.cancelled_at,
        subjectId: l.subject_id,
        subject: l.title || subjectById.get(l.subject_id)?.name || "Evento",
        title: l.title ?? "",
        discipline: subjectById.get(l.subject_id)?.name ?? "Sem disciplina",
        professor: characterName(l.teacher_character_id),
        teacherCharacterId: l.teacher_character_id,
        teacherId: l.teacher_id,
        date: dt.date,
        time: dt.time,
        room: l.room ?? "",
        type: l.type === "aula" ? "Aula" : l.type === "prova" ? "Prova" : "Evento",
        description: l.description,
        duration: l.duration_minutes,
        maxStudents: l.max_students ?? null,
        registeredCount: counts.get(l.id) ?? 0,
        startsAt: l.starts_at,
        examKind: l.exam_kind ?? null,
      };
    });
    const nn: SchoolNotice[] = notices.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      author: authorName(n.author_id),
      authorId: n.author_id,
      createdAt: n.created_at,
    }));
    return { subjects: ss, classes, notices: nn, teachers };
  },
  registrations: async (characterId: string) => {
    const rows = await result(
      db().from("lesson_registrations").select("lesson_id").eq("character_id", characterId),
    );
    return (rows ?? []).map((row) => row.lesson_id as string);
  },
  setRegistration: (lessonId: string, characterId: string, join: boolean) =>
    result(
      db().rpc("set_lesson_registration", {
        p_lesson: lessonId,
        p_character: characterId,
        p_join: join,
      }),
    ),
  roster: (lessonId: string) =>
    result(db().rpc("lesson_registration_roster", { p_lesson: lessonId })) as Promise<
      { character_id: string; name: string }[]
    >,
  mySubjects: async (character: string) => {
    const rows = (await result(db().rpc("aurora_my_subjects", { p_character: character }))) as {
      subject_id: string;
    }[];
    return rows.map((r) => r.subject_id);
  },
  subjectRoster: (subject: string, year: number) =>
    result(db().rpc("aurora_subject_roster", { p_subject: subject, p_year: year })) as Promise<
      { character_id: string; name: string; enrolled: boolean; manual: boolean }[]
    >,
  setEnrollment: (subject: string, character: string, enrolled: boolean) =>
    result(
      db().rpc("aurora_set_enrollment", {
        p_subject: subject,
        p_character: character,
        p_enrolled: enrolled,
      }),
    ),
  createSubject: (
    name: string,
    description: string,
    school_years: number[],
    requires_enrollment: boolean,
  ) =>
    result(db().from("subjects").insert({ name, description, school_years, requires_enrollment })),
  updateSubject: (
    id: string,
    name: string,
    description: string,
    school_years: number[],
    requires_enrollment: boolean,
  ) =>
    result(
      db()
        .from("subjects")
        .update({ name, description, school_years, requires_enrollment })
        .eq("id", id)
        .select("id")
        .single(),
    ),
  deleteSubject: (id: string) => remove("subjects", id),
  linkTeacher: (subject_id: string, teacher_id: string, teacher_character_id: string) =>
    result(db().from("teacher_subjects").insert({ subject_id, teacher_id, teacher_character_id })),
  unlinkTeacher: (subject_id: string, teacher_character_id: string) =>
    result(
      db()
        .from("teacher_subjects")
        .delete()
        .eq("subject_id", subject_id)
        .eq("teacher_character_id", teacher_character_id)
        .select()
        .single(),
    ),
  saveLesson: (input: Record<string, unknown>, id?: string) =>
    id
      ? result(db().from("lessons").update(input).eq("id", id).select().single())
      : result(db().from("lessons").insert(input).select().single()),
  saveLessons: (inputs: Record<string, unknown>[]) =>
    result(db().from("lessons").insert(inputs).select("id")),
  cancelClass: (id: string) => result(db().rpc("aurora_cancel_lesson", { p_lesson: id })),
  saveNotice: (title: string, body: string, id?: string) =>
    id
      ? result(db().from("announcements").update({ title, body }).eq("id", id).select().single())
      : result(db().from("announcements").insert({ title, body })),
  deleteNotice: (id: string) => remove("announcements", id),
  plans: () =>
    result(
      db().from("lesson_plans").select("*").order("updated_at", { ascending: false }),
    ) as Promise<LessonPlan[]>,
  savePlan: async (input: Record<string, unknown>, id?: string): Promise<LessonPlan> => {
    const q = id
      ? db().from("lesson_plans").update(input).eq("id", id)
      : db().from("lesson_plans").insert(input);
    const data = await result(q.select().single());
    if (!data) throw new Error("Planejamento não retornado pelo banco.");
    return data as LessonPlan;
  },
  deletePlan: (id: string) => remove("lesson_plans", id),
};
