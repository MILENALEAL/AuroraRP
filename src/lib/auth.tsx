import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type StaffRole = "none" | "staff";

export type DiscordProfile = {
  discordId: string;
  /** nome de exibição (apelido global) */
  displayName: string;
  /** @usuário do Discord (é o que vai para a carta) */
  handle: string;
  avatar: string | null;
};

type AuthState = {
  /** true até sabermos se há sessão E qual é o cargo */
  loading: boolean;
  session: Session | null;
  profile: DiscordProfile | null;
  role: StaffRole;
  isStaff: boolean;
  signIn: (returnTab?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function toProfile(session: Session | null): DiscordProfile | null {
  const user = session?.user;
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const identity = user.identities?.find((i) => i.provider === "discord");
  const idData = (identity?.identity_data ?? {}) as Record<string, unknown>;
  const claims = (meta["custom_claims"] ?? {}) as Record<string, unknown>;
  const discordId = str(idData["sub"]) || str(meta["provider_id"]) || str(meta["sub"]);
  const handle = str(meta["full_name"]) || str(meta["name"]) || str(idData["full_name"]) || "viajante";
  return {
    discordId,
    handle,
    displayName: str(claims["global_name"]) || handle,
    avatar: str(meta["avatar_url"]) || str(idData["avatar_url"]) || null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);
  const [role, setRole] = useState<StaffRole>("none");
  const [roleReady, setRoleReady] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setBooting(false);
    });
    supabase.auth.getSession().then(({ data: d }) => {
      setSession(d.session);
      setBooting(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Após logar, o banco confere o Discord ID verificado contra a lista da equipe.
  // (Não dá para fazer dentro do onAuthStateChange: chamar o supabase ali pode travar.)
  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (booting) return;
    if (!userId) {
      setRole("none");
      setRoleReady(true);
      return;
    }
    let alive = true;
    setRoleReady(false);
    supabase.rpc("sync_staff_role").then(({ data, error }) => {
      if (!alive) return;
      // Admin e Staff possuem exatamente o mesmo nível de acesso no site.
      setRole(!error && (data === "admin" || data === "staff") ? "staff" : "none");
      setRoleReady(true);
    });
    return () => {
      alive = false;
    };
  }, [booting, userId]);

  const signIn = useCallback(async (returnTab?: string) => {
    try {
      if (returnTab) sessionStorage.setItem("armada:tab", returnTab);
    } catch {
      /* ignora */
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}${window.location.pathname}` },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      loading: booting || !roleReady,
      session,
      profile: toProfile(session),
      role,
      isStaff: role === "staff",
      signIn,
      signOut,
    }),
    [booting, roleReady, session, role, signIn, signOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  return v;
}
