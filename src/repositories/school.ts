import { schoolDate } from "@/services/schedule";
import { db, result, remove } from "./api";
import type {
  SchoolSubject,
  SchoolClass,
  SchoolNotice,
  LessonPlan,
  TeacherCharacter,
} from "@/lib/models";
export const schoolRepository = {
  async load() {
    const [subjects, links, lessons, notices, characters, counts] = await Promise.all([
      result(db().from("subjects").select("*").order("name")),
      result(db().from("teacher_subjects").select("*")),
      result(db().from("lessons").select("*").order("starts_at")),
      result(db().from("announcements").select("*").order("created_at", { ascending: false })),
      result(db().rpc("list_teacher_characters")),
      result(db().rpc("lesson_registration_counts")),
    ]);
    const teachers = characters as TeacherCharacter[];
    const characterName = (id: string | null) =>
      teachers.find((p) => p.id === id)?.name ?? "Não definido";
    const authorName = (id: string | null) => {
      const names = teachers.filter((p) => p.user_id === id && p.active);
      return names.length === 1 ? names[0]!.name : "Equipe escolar";
    };
    const ss: SchoolSubject[] = subjects.map((s) => {
      const teacherIds = links.filter((l) => l.subject_id === s.id).map((l) => l.teacher_id);
      const teacherCharacterIds = links
        .filter((l) => l.subject_id === s.id)
        .map((l) => l.teacher_character_id);
      return {
        ...s,
        teacherIds,
        teacherCharacterIds,
        professor:
          teacherCharacterIds
            .filter((id) => teachers.some((t) => t.id === id && t.active))
            .map(characterName)
            .join(" · ") || "Não definido",
      };
    });
    const classes: SchoolClass[] = lessons.map((l) => {
      const dt = schoolDate(l.starts_at);
      return {
        id: l.id,
        subjectId: l.subject_id,
        subject: l.title || ss.find((s) => s.id === l.subject_id)?.name || "Evento",
        title: l.title ?? "",
        discipline: ss.find((s) => s.id === l.subject_id)?.name ?? "Sem disciplina",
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
        registeredCount:
          (counts as { lesson_id: string; total: number }[]).find((x) => x.lesson_id === l.id)
            ?.total ?? 0,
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
  createSubject: (name: string, description: string) =>
    result(db().from("subjects").insert({ name, description })),
  updateSubject: (id: string, name: string, description: string) =>
    result(db().from("subjects").update({ name, description }).eq("id", id).select("id").single()),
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
  deleteClass: (id: string) => remove("lessons", id),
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
