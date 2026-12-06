import { db, result } from "./api";
import type { Application, ApplicationStatus, WorkApplication, WorkArea } from "@/lib/models";
import type { WhitelistInput } from "@/lib/whitelist";
export const admissionsRepository = {
  listApplications: () =>
    result(
      db().from("applications").select("*").order("created_at", { ascending: false }),
    ) as Promise<Application[]>,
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
