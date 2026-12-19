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
  if (a.isBanned) return <BannedNotice />;
  if (!a.profile)
    return (
      <div className="p-12 text-center">
        <h1 className="mb-5 text-3xl text-gold">Entre com o Discord</h1>
        <Link to="/" className="mr-5 text-gold">
          Voltar ao site
        </Link>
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
  return <div key={a.profile.id}>{children}</div>;
}

export function BannedNotice() {
  const a = useAuth();
  return (
    <section className="mx-auto my-16 max-w-xl rounded-2xl border border-red-400/25 bg-card/80 p-8 space-y-4 text-center">
      <p className="text-xs uppercase tracking-widest text-red-300">Acesso revogado</p>
      <h1 className="text-3xl">Sua admissão está suspensa.</h1>
      <p className="text-muted-foreground">
        Sua conta foi banida do portal. Não é possível enviar outra carta ou acessar a escola
        enquanto o banimento estiver ativo.
      </p>
      {a.banReason && (
        <p className="whitespace-pre-wrap rounded-xl border border-border p-4">{a.banReason}</p>
      )}
      <p className="text-sm text-muted-foreground">
        Caso queira contestar a decisão, entre em contato com a Staff pelo sistema de tickets do
        Discord.
      </p>
      <button className={btnPrimary} onClick={() => void a.signOut().catch(report)}>
        Sair
      </button>
    </section>
  );
}
