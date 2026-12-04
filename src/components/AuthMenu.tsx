import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { report } from "@/lib/feedback";
import { LogIn, LogOut } from "lucide-react";
export function AuthMenu() {
  const a = useAuth();
  if (a.loading) return <span className="text-xs text-muted-foreground">Carregando…</span>;
  if (a.error)
    return (
      <span className="flex gap-2 text-xs text-red-200">
        <button title={a.error} onClick={a.refresh}>
          Falha na sessão · tentar novamente
        </button>
        {a.session && <button onClick={() => void a.signOut().catch(report)}>Sair</button>}
      </span>
    );
  if (!a.profile)
    return (
      <button
        onClick={() => void a.signIn().catch(report)}
        className="sparkle rounded-xl border border-gold/50 px-3 py-2 text-xs text-gold"
      >
        <LogIn className="mr-1 inline h-4 w-4" />
        Entrar
      </button>
    );
  return (
    <div className="flex items-center gap-2">
      <Link to="/painel-aluno" className="flex items-center gap-2 text-xs text-gold">
        {a.profile.avatar && <img src={a.profile.avatar} alt="" className="h-7 w-7 rounded-full" />}
        <span className="max-w-24 truncate">
          {a.isBanned ? "Conta banida" : a.profile.displayName}
        </span>
      </Link>
      <button
        aria-label="Sair"
        onClick={() => void a.signOut().catch(report)}
        className="rounded-xl p-2 text-gold hover:bg-gold/10"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}
