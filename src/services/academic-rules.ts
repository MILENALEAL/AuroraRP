/** IDs de cargos são strings: snowflakes Discord excedem a precisão de Number. */
export const DISCORD_GUILD_ID = "1577740086936608808";
export const HOUSE_ROLES = {
  "1577740435869143090": "grifinoria",
  "1577740436968177794": "lufa-lufa",
  "1577740437899321476": "corvinal",
  "1577740438994030713": "sonserina",
} as const;
export function verifiedHouseSlugs(roles: unknown[]): string[] {
  return [
    ...new Set(
      roles.flatMap((id) =>
        typeof id === "string" && Object.hasOwn(HOUSE_ROLES, id)
          ? [HOUSE_ROLES[id as keyof typeof HOUSE_ROLES]]
          : [],
      ),
    ),
  ];
}
export function attendancePercentage(records: { attendance: string | null }[]): number | null {
  const assessed = records.filter((x) => x.attendance === "presente" || x.attendance === "ausente");
  return assessed.length
    ? Math.round(
        (assessed.filter((x) => x.attendance === "presente").length / assessed.length) * 100,
      )
    : null;
}
