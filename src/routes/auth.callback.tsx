import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";
export const Route = createFileRoute("/auth/callback")({ component: Callback });
function Callback() {
  const a = useAuth();
  const n = useNavigate();
  useEffect(() => {
    if (a.profile) void n({ to: "/painel-aluno", replace: true });
  }, [a.profile, n]);
  return (
    <div className="p-12 text-center text-gold">
      {a.error ||
        (!a.loading && !a.profile ? "Login não concluído." : "Vinculando sua conta Discord…")}
      <div>
        <Link to="/">Voltar ao início</Link>
      </div>
    </div>
  );
}
