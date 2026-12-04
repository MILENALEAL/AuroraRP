import { canAccess } from "@/services/permissions";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { report } from "@/lib/feedback";
import { btnPrimary } from "@/lib/ui";
import { Link } from "@tanstack/react-router";
export function AccessGate({
  kind = "user",
  children,
}: {
  kind?: "user" | "staff" | "school";
  children: ReactNode;
}) {
  const a = useAuth();
  if (a.loading) return <p className="p-12 text-center text-gold">Carregando sessão…</p>;
  if (a.error)
    return (
      <div className="p-10 text-center" role="alert">
        {a.error}
        <div>
          <button className={btnPrimary} onClick={a.refresh}>
            Tentar novamente
          </button>
          {a.session && (
            <button className="p-4" onClick={() => void a.signOut().catch(report)}>
              Sair
            </button>
          )}
        </div>
      </div>
    );
  if (!a.profile)
    return (
      <div className="p-12 text-center">
        <h1 className="mb-5 text-3xl text-gold">Entre com o Discord</h1>
        <button className={btnPrimary} onClick={() => void a.signIn().catch(report)}>
          Entrar
        </button>
      </div>
    );
  if (!canAccess(kind, !!a.profile, a.roles))
    return (
      <div className="p-12 text-center">
        <h1 className="text-3xl text-gold">Acesso restrito</h1>
        <Link to="/">Voltar ao início</Link>
      </div>
    );
  return <>{children}</>;
}
