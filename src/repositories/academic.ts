import { db, result } from "./api";
export type Character = {
  id: string;
  name: string;
  age: number | null;
  lineage: string;
  magic_bloodline?: string | null;
  magic_trait?: string | null;
  story: string;
  photo_url: string | null;
  school_year: number;
  house_id: string | null;
};
export type House = { id: string; slug: string; name: string };
export type AcademicRecord = {
  id: string;
  lesson_id: string;
  grade: string | null;
  score: number | null;
  attendance: string | null;
};
export type PointEntry = { id: string; points: number; reason: string; created_at: string };
export type Ranking = { slug: string; name: string; total: number };
export type LessonAcademicRow = {
  character_id: string;
  name: string;
  attendance: string | null;
  grade: string | null;
  score: number | null;
};
export type RecoveryTask = {
  id: string;
  week_start: string;
  title: string;
  instructions: string;
  submission_id: string | null;
  answer: string | null;
  status: string | null;
  feedback: string | null;
  attachment_path: string | null;
  attachment_name: string | null;
  eligible: boolean;
  is_open: boolean;
};
export type StaffRecoveryTask = Omit<RecoveryTask, "eligible" | "is_open"> & {
  character_id: string;
  character_name: string | null;
};
export const academic = {
  async load() {
    const { data, error } = await db().auth.getUser();
    if (error || !data.user) throw Error("Sessão expirada");
    const [characters, houses, memberships, ranking] = await Promise.all([
      result(
        db().from("student_characters").select("*").eq("user_id", data.user.id).order("created_at"),
      ),
      result(db().from("houses").select("id,slug,name")),
      result(db().from("discord_house_memberships").select("house_id")),
      result(db().rpc("house_leaderboard")),
    ]);
    return {
      characters: characters as Character[],
      houses: houses as House[],
      memberships: memberships as { house_id: string }[],
      ranking: ranking as Ranking[],
    };
  },
  async sync() {
    const { data } = await db().auth.getSession();
    if (!data.session) throw Error("Sessão expirada");
    const r = await fetch("/api/discord-houses", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.error ?? "Falha ao sincronizar");
  },
  bind: (id: string, house: string) =>
    result(db().rpc("bind_character_house", { p_character: id, p_house: house })),
  profile: (id: string, values: { photo_url: string | null; lineage: string; story: string }) =>
    result(db().from("student_characters").update(values).eq("id", id).select("id").single()),
  async records(id: string) {
    const [records, points] = await Promise.all([
      result(db().rpc("my_academic_results_v2", { p_character: id })),
      result(
        db()
          .from("house_point_entries")
          .select("*")
          .eq("character_id", id)
          .order("created_at", { ascending: false }),
      ),
    ]);
    return { records: records as AcademicRecord[], points: points as PointEntry[] };
  },
  staffOrigins: () =>
    result(db().from("student_characters").select("id,magic_bloodline,magic_trait")) as Promise<
      Pick<Character, "id" | "magic_bloodline" | "magic_trait">[]
    >,
  directory: () =>
    result(db().rpc("school_student_directory")) as Promise<
      Pick<Character, "id" | "name" | "school_year" | "house_id">[]
    >,
  register: (discord: string, name: string, age: number, year: number) =>
    result(
      db().rpc("register_student_character", {
        p_discord: discord,
        p_name: name,
        p_age: age,
        p_year: year,
      }),
    ),
  resetHouse: (id: string) => result(db().rpc("reset_character_house", { p_character: id })),
  year: (id: string, year: number, reason: string) =>
    result(db().rpc("confirm_school_year", { p_character: id, p_year: year, p_reason: reason })),
  lessonRoster: (lesson: string) =>
    result(db().rpc("lesson_academic_roster_v2", { p_lesson: lesson })) as Promise<
      LessonAcademicRow[]
    >,
  attendance: (lesson: string, character: string, value: string) =>
    result(
      db().rpc("record_lesson_attendance", {
        p_lesson: lesson,
        p_character: character,
        p_attendance: value,
      }),
    ),
  examGrade: (lesson: string, character: string, score: number) =>
    result(
      db().rpc("record_exam_score", { p_lesson: lesson, p_character: character, p_score: score }),
    ),
  myRecovery: (character: string) =>
    result(db().rpc("my_targeted_recovery", { p_character: character })) as Promise<RecoveryTask[]>,
  submitRecovery: (task: string, character: string, answer: string) =>
    result(
      db().rpc("submit_weekly_recovery", {
        p_task: task,
        p_character: character,
        p_answer: answer,
      }),
    ),
  staffRecovery: () => result(db().rpc("manage_targeted_recovery")) as Promise<StaffRecoveryTask[]>,
  recoveryStudents: () =>
    result(db().rpc("recovery_eligible_students")) as Promise<
      Pick<Character, "id" | "name" | "school_year">[]
    >,
  async publishRecovery(title: string, instructions: string, characters: string[], file?: File) {
    const client = db();
    let path: string | null = null;
    if (file) {
      const types: Record<string, string> = {
        "application/pdf": "pdf",
        "image/png": "png",
        "image/jpeg": "jpg",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
      };
      const ext = types[file.type];
      if (!ext || file.size > 10 * 1024 * 1024)
        throw new Error("Use PDF, PNG, JPG ou DOCX de até 10 MB.");
      const { data, error } = await client.auth.getUser();
      if (error || !data.user) throw new Error("Sessão expirada");
      path = `${data.user.id}/${crypto.randomUUID()}.${ext}`;
      await result(
        client.storage
          .from("weekly-recovery")
          .upload(path, file, { upsert: false, contentType: file.type }),
      );
    }
    try {
      return await result(
        client.rpc("publish_targeted_recovery", {
          p_title: title,
          p_instructions: instructions,
          p_characters: characters,
          p_attachment_path: path,
          p_attachment_name: file?.name ?? null,
        }),
      );
    } catch (error) {
      if (path)
        await client.storage
          .from("weekly-recovery")
          .remove([path])
          .catch(() => undefined);
      throw error;
    }
  },
  async downloadRecovery(path: string, name: string) {
    const blob = await result(db().storage.from("weekly-recovery").download(path));
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  reviewRecovery: (submission: string, approve: boolean, feedback: string) =>
    result(
      db().rpc("review_weekly_recovery", {
        p_submission: submission,
        p_approve: approve,
        p_feedback: feedback,
      }),
    ),
  award: (id: string, points: number, reason: string) =>
    result(db().rpc("award_house_points", { p_character: id, p_points: points, p_reason: reason })),
};
