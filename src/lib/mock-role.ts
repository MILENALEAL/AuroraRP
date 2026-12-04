export type MockRole = "none" | "student" | "staff" | "professor";

const KEY = "armada:mock:role";

export function getMockRole(): MockRole {
  if (typeof window === "undefined") return "none";
  const value = localStorage.getItem(KEY);
  // Compatibilidade: versões antigas usavam "admin". Admin agora é exatamente Staff.
  if (value === "admin" || value === "staff") return "staff";
  if (value === "professor") return "professor";
  if (value === "student") return "student";
  return "none";
}

export function setMockRole(role: MockRole) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, role);
  window.dispatchEvent(new Event("armada:mock:role"));
}

export function isStaffRole(role: MockRole) {
  return role === "staff";
}

export function isProfessorRole(role: MockRole) {
  return role === "professor";
}
