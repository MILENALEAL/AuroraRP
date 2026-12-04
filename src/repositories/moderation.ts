import { db, result } from "./api";
export type SiteBan = {
  id: string;
  discord_id: string;
  reason: string;
  evidence: string | null;
  created_by: string | null;
  created_at: string;
  revoked_at: string | null;
  revoked_by: string | null;
  revocation_reason: string | null;
};
export type StaffTeacher = {
  id: string;
  discord_id: string;
  name: string;
  is_active: boolean;
  account_has_role: boolean;
  subject_ids: string[];
  lesson_count: number;
};
export const moderation = {
  bans: () =>
    result(db().from("site_bans").select("*").order("created_at", { ascending: false })) as Promise<
      SiteBan[]
    >,
  ban: (discord: string, reason: string, evidence: string) =>
    result(
      db().rpc("ban_site_account", {
        p_discord: discord,
        p_reason: reason,
        p_evidence: evidence || null,
      }),
    ),
  unban: (id: string, reason: string) =>
    result(db().rpc("unban_site_account", { p_id: id, p_reason: reason })),
  teachers: () => result(db().rpc("staff_teacher_directory")) as Promise<StaffTeacher[]>,
  subjects: () =>
    result(db().from("subjects").select("id,name,is_active").order("name")) as Promise<
      { id: string; name: string; is_active: boolean }[]
    >,
  updateTeacher: (id: string, name: string, active: boolean, subjects: string[]) =>
    result(
      db().rpc("update_teacher_character", {
        p_id: id,
        p_name: name,
        p_active: active,
        p_subjects: subjects,
      }),
    ),
};
