export function effectiveAdmissionStatus(status: string, banned: boolean): string {
  return banned ? "banned" : status;
}
export function matchesStatus(filter: string, status: string): boolean {
  return (
    filter === "all" ||
    filter === status ||
    (filter === "awaiting" && (status === "approved" || status === "interview"))
  );
}
