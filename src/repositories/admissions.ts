import { db, result } from "./api";
import type { Application, ApplicationStatus, WorkApplication, WorkArea } from "@/lib/models";
import type { WhitelistInput } from "@/lib/whitelist";
export const admissionsRepository = {
  getApplication: (id: string) =>
    result(db().from("applications").select("*").eq("id", id).single()) as Promise<Application>,
  listApplications: () =>
    result(
      db()
        .from("applications")
        .select(
          "id,applicant_id,status,character_name,real_name,discord_username,created_at,magic_bloodline,magic_trait,adjustment_note,revision_no",
        )
        .order("created_at", { ascending: false }),
    ) as Promise<
      Omit<
        Application,
        | "character_lore"
        | "real_age"
        | "character_age"
        | "adult_confirmed"
        | "staff_response"
        | "reviewed_at"
      >[]
    >,
  listMyApplications: (uid: string) =>
    result(
      db()
        .from("applications")
        .select("*")
        .eq("applicant_id", uid)
        .order("created_at", { ascending: false }),
    ) as Promise<Application[]>,
  createApplication: (uid: string, input: WhitelistInput) =>
    result(
      db()
        .from("applications")
        .insert({ ...input, applicant_id: uid })
        .select()
        .single(),
    ) as Promise<Application>,
  async resubmit(app: Application, v: WhitelistInput) {
    const id = await result(
      db().rpc("aurora_resubmit", {
        p_id: app.id,
        p_version: app.revision_no,
        p_lore: v.character_lore,
        p_character_name: v.character_name,
        p_character_age: v.character_age,
        p_real_name: v.real_name,
        p_real_age: v.real_age,
        p_adult: v.adult_confirmed,
      }),
    );
    return { id: String(id) };
  },
  audit: () =>
    result(db().from("aurora_staff_log").select("*").order("id", { ascending: false }).limit(100)),
  reviews: (id: string) =>
    result(
      db().from("application_reviews").select("*").eq("application_id", id).order("created_at"),
    ),
  review: (id: string, status: ApplicationStatus, response: string) =>
    result(
      db().rpc("review_application", {
        p_application_id: id,
        p_status: status,
        p_response: response || null,
      }),
    ),
  finish: (id: string, passed: boolean, response: string) =>
    result(
      db().rpc("finish_application_interview", {
        p_application_id: id,
        p_result: passed ? "passed" : "failed",
        p_response: response || null,
      }),
    ),
  areas: (includeClosed = false) => {
    const q = db().from("job_areas").select("*");
    return result(includeClosed ? q : q.eq("is_open", true));
  },
  listWorkApplications: () =>
    result(
      db().from("job_applications").select("*").order("created_at", { ascending: false }),
    ) as Promise<WorkApplication[]>,
  myWork: (uid: string) =>
    result(db().from("job_applications").select("*").eq("applicant_id", uid)) as Promise<
      WorkApplication[]
    >,
  createWorkApplication: (uid: string, areaId: string, answers: Record<string, string>) =>
    result(
      db()
        .from("job_applications")
        .insert({ applicant_id: uid, area_id: areaId, answers })
        .select()
        .single(),
    ),
  reviewWork: (id: string, passed: boolean, response: string) =>
    result(
      db().rpc("review_job_application", {
        p_id: id,
        p_status: passed ? "approved" : "rejected",
        p_response: response || null,
      }),
    ),
  grants: () => result(db().from("role_grants").select("*").order("created_at")),
  teacherRegistrations: () =>
    result(
      db()
        .from("teacher_characters")
        .select("id,discord_id,name")
        .eq("is_active", true)
        .order("name"),
    ),
  profiles: () =>
    result(db().from("profiles").select("id,display_name,discord_username,discord_id")),
  grant: (discord_id: string, role: "staff" | "professor", name: string) =>
    role === "professor"
      ? result(db().rpc("register_teacher", { p_discord_id: discord_id, p_name: name }))
      : result(db().from("role_grants").insert({ discord_id, role, name })),
  revoke: async (id: string) => {
    const rows = await result(db().from("role_grants").delete().eq("id", id).select("id"));
    if (!rows?.length) throw new Error("Sem permissão para remover o cargo.");
  },
};
