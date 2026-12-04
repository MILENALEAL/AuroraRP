import { createFileRoute } from "@tanstack/react-router";
import { Inscricao } from "@/components/PublicPages";
import { useAuth } from "@/lib/auth";
import { report } from "@/lib/feedback";
export const Route = createFileRoute("/inscricao")({ component: Page });
function Page() {
  const a = useAuth();
  return <Inscricao isLogged={!!a.profile} onLogin={() => void a.signIn().catch(report)} />;
}
