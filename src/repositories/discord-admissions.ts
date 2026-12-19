import { db } from "./api";

async function request(path: string, body?: object) {
  const { data } = await db().auth.getSession();
  if (!data.session) throw new Error("Sessão expirada. Entre novamente.");
  const response = await fetch(path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : null,
    cache: "no-store",
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error ?? "Não foi possível sincronizar o Discord.");
  return value;
}
export type AdmissionDecision =
  | "letter-changes"
  | "letter-approved"
  | "letter-rejected"
  | "interview-approved"
  | "interview-rejected";
export const discordAdmissions = {
  decide: (
    applicationId: string,
    decision: AdmissionDecision,
    response: string,
    version?: number,
  ): Promise<{ ok: true; discordWarnings: string[] }> =>
    request("/api/discord-admissions", {
      applicationId,
      action: "decision",
      decision,
      response,
      version,
    }),
  syncNickname: (applicationId: string) =>
    request("/api/discord-admissions", { applicationId, action: "nickname-on-submit" }),
  sync: (applicationId: string) => request("/api/discord-admissions", { applicationId }),
  student: async (): Promise<boolean> => (await request("/api/discord-student")).student === true,
};
