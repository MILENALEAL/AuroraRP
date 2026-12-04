function safe(value: string | undefined, protocol = "https:") {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === protocol ? url.href : "";
  } catch {
    return "";
  }
}
export const links = {
  discord: safe(import.meta.env["VITE_DISCORD_INVITE"]),
  instagram: safe(import.meta.env["VITE_INSTAGRAM_URL"]),
  youtube: safe(import.meta.env["VITE_YOUTUBE_URL"]),
  game: safe(import.meta.env["VITE_GAME_URL"], "arcanemp:"),
};
