export type Role = "staff" | "professor";
export type Area = "user" | "school" | "staff";
/** Apenas controla a navegação. O banco valida cada operação por RLS/RPC. */
export function canAccess(area: Area, authenticated: boolean, roles: readonly Role[]) {
  return (
    authenticated &&
    (area === "user" ||
      roles.includes("staff") ||
      (area === "school" && roles.includes("professor")))
  );
}
