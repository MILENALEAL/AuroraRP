import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Inicio, type Tab } from "@/components/PublicPages";
import { useAuth } from "@/lib/auth";
import { useEffect } from "react";
import { z } from "zod";
const paths = {
  inicio: "/",
  regras: "/regras",
  escola: "/escola",
  inscricao: "/inscricao",
  "painel-aluno": "/painel-aluno",
  "trabalhe-conosco": "/trabalhe-conosco",
} as const;
export const Route = createFileRoute("/")({
  validateSearch: z.object({
    tab: z
      .enum(["inicio", "regras", "escola", "inscricao", "painel-aluno", "trabalhe-conosco"])
      .optional(),
  }),
  component: Home,
});
function Home() {
  const a = useAuth();
  const n = useNavigate();
  const { tab } = Route.useSearch();
  useEffect(() => {
    if (tab && tab !== "inicio") void n({ to: paths[tab as Tab], replace: true });
  }, [tab, n]);
  return <Inicio isLogged={!!a.profile} go={(t: Tab) => void n({ to: paths[t] })} />;
}
