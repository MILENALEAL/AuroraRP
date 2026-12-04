import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import type { Role } from "@/services/permissions";
export type { Role } from "@/services/permissions";
export type DiscordProfile = {
  id: string;
  discordId: string;
  displayName: string;
  handle: string;
  avatar: string | null;
};
type AuthState = {
  loading: boolean;
  session: Session | null;
  profile: DiscordProfile | null;
  roles: Role[];
  isStaff: boolean;
  isFounder: boolean;
  isProfessor: boolean;
  isBanned: boolean;
  banReason: string | null;
  error: string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => void;
};
const Ctx = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [boot, setBoot] = useState(true);
  const [synced, setSynced] = useState<{
    profile: DiscordProfile;
    roles: Role[];
    founder: boolean;
  } | null>(null);
  const [restriction, setRestriction] = useState<{
    uid: string;
    reason: string | null;
    professor: boolean;
  } | null>(null);
  const [restrictionError, setRestrictionError] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [configError, setConfigError] = useState("");
  useEffect(() => {
    try {
      const c = getSupabase();
      setConfigError("");
      const { data } = c.auth.onAuthStateChange((_event, s) => {
        setSession(s);
        setBoot(false);
      });
      return () => data.subscription.unsubscribe();
    } catch (e) {
      setConfigError(String(e));
      setBoot(false);
      return undefined;
    }
  }, [version]);
  const uid = session?.user.id;
  useEffect(() => {
    setSynced(null);
    setReady(false);
    qc.clear();
    if (!uid) {
      setError("");
      setReady(true);
      return;
    }
    let active = true;
    setError("");
    getSupabase()
      .rpc("sync_my_profile")
      .then(async (r) => {
        if (r.error || !r.data) return { ...r, founder: false };
        const f = await getSupabase().rpc("is_founder");
        if (f.error) throw new Error(f.error.message);
        return { ...r, founder: f.data === true };
      })
      .then(
        ({ data, error, founder }) => {
          if (!active) return;
          if (error || !data) {
            setError(error?.message ?? "Perfil não disponível");
            setReady(true);
            return;
          }
          setSynced({
            profile: {
              id: data.id,
              discordId: data.discord_id,
              displayName: data.display_name,
              handle: data.discord_username,
              avatar: data.avatar_url,
            },
            roles: data.roles ?? [],
            founder,
          });
          setReady(true);
        },
        (e) => {
          if (active) {
            setError(String(e));
            setReady(true);
          }
        },
      );
    return () => {
      active = false;
    };
  }, [uid, version, qc]);
  useEffect(() => {
    setRestriction(null);
    setRestrictionError("");
    if (!uid || !ready) return;
    let active = true;
    const check = async () => {
      try {
        const [b, p] = await Promise.all([
          getSupabase().rpc("my_site_ban"),
          getSupabase().rpc("is_professor"),
        ]);
        if (b.error || p.error) throw new Error(b.error?.message ?? p.error?.message);
        if (active) {
          setRestriction({
            uid,
            reason: typeof b.data === "string" ? b.data : null,
            professor: p.data === true,
          });
          setRestrictionError("");
        }
      } catch (e) {
        if (active) {
          setRestriction(null);
          setRestrictionError(String(e));
        }
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 15000);
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [uid, version, ready]);
  const profile = synced?.profile.id === uid ? (synced?.profile ?? null) : null;
  const currentRestriction = restriction?.uid === uid ? restriction : null;
  const banReason = currentRestriction?.reason ?? null;
  const isBanned = banReason !== null;
  const roles =
    profile && currentRestriction && !isBanned
      ? (synced?.roles ?? []).filter((role) => role !== "professor" || currentRestriction.professor)
      : [];
  const signIn = async () => {
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: window.location.origin + "/auth/callback" },
    });
    if (error) throw error;
  };
  const signOut = async () => {
    const { error } = await getSupabase().auth.signOut();
    if (error) throw error;
    qc.clear();
  };
  return (
    <Ctx.Provider
      value={{
        loading:
          boot ||
          !ready ||
          Boolean(uid && !profile && !error && !configError) ||
          Boolean(uid && !currentRestriction && !restrictionError),
        session,
        profile,
        roles,
        isStaff: roles.includes("staff"),
        isFounder: !!profile && !isBanned && synced?.founder === true,
        isProfessor: roles.includes("professor"),
        isBanned,
        banReason,
        error: configError || error || restrictionError,
        signIn,
        signOut,
        refresh: () => setVersion((v) => v + 1),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
export function useAuth() {
  const a = useContext(Ctx);
  if (!a) throw new Error("AuthProvider ausente");
  return a;
}
