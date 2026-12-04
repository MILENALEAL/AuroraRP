import { createFileRoute } from "@tanstack/react-router";
import { Inscricao } from "@/components/PublicPages";
import { useAuth } from "@/lib/auth";
import { BannedNotice } from "@/components/AccessGate";
import { report } from "@/lib/feedback";
export const Route = createFileRoute("/inscricao")({ component: Page });
function Page() {
  const a = useAuth();
  if (a.isBanned) return <BannedNotice />;
  if (a.profile && (a.loading || a.error))
    return <p className="p-10 text-center text-gold">{a.error || "Verificando acesso…"}</p>;
  return <Inscricao isLogged={!!a.profile} onLogin={() => void a.signIn().catch(report)} />;
}
