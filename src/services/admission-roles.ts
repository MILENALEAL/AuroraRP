/** Somente estes dois cargos são gerenciados por esta integração. */
export const INTERVIEW_ROLE_ID = "1577740465346846740";
export const STUDENT_ROLE_ID = "1577740453439217845";

export function admissionRoleChanges(statuses: readonly string[], roles: readonly string[]) {
  const admitted = statuses.includes("admitted");
  const interview = !admitted && statuses.some((s) => s === "approved" || s === "interview");
  const add: string[] = [];
  const remove: string[] = [];
  if (admitted && !roles.includes(STUDENT_ROLE_ID)) add.push(STUDENT_ROLE_ID);
  if (interview && !roles.includes(INTERVIEW_ROLE_ID)) add.push(INTERVIEW_ROLE_ID);
  if (!interview && roles.includes(INTERVIEW_ROLE_ID)) remove.push(INTERVIEW_ROLE_ID);
  // Nunca revoga Aluno por uma carta reprovada: pode existir um cargo manual legítimo.
  return { add, remove };
}
