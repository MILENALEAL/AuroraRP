export const btnPrimary =
  "sparkle inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-display text-sm tracking-wider text-primary-foreground hover:bg-primary/90";
export const btnOutline =
  "sparkle inline-flex items-center justify-center gap-2 rounded-xl border border-gold/40 px-6 py-3 font-display text-sm tracking-wider text-gold hover:bg-gold/10";

export function protocolCode(id: string) {
  return id.slice(0, 8).toUpperCase();
}

export function discordAvatar(url: string | null | undefined) {
  return url && /^https:\/\//.test(url) ? url : null;
}
