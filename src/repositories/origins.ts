import { db, result } from "./api";
import type { MagicOption, MagicOrigin } from "@/lib/origins";
export const origins = {
  options: () =>
    result(
      db().from("magic_origin_options").select("*").order("kind").order("sort_order"),
    ) as Promise<MagicOption[]>,
  mine: () => result(db().rpc("my_magic_origin")) as Promise<MagicOrigin | null>,
  roll: (step: "blood" | "trait") =>
    result(db().rpc("roll_magic_origin", { p_step: step })) as Promise<MagicOrigin>,
  async sync() {
    const { data } = await db().auth.getSession();
    if (!data.session) throw new Error("Sessão expirada. Entre novamente.");
    const r = await fetch("/api/discord-origins", {
      method: "POST",
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error ?? "Não foi possível sincronizar os cargos.");
  },
};
