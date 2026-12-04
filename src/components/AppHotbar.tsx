import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { AuthMenu } from "./AuthMenu";
import { links } from "@/lib/links";
import { GraduationCap, Shield, Castle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { admissionsRepository } from "@/repositories";

export function AppHotbar() {
  const a = useAuth();

  const applications = useQuery({
    queryKey: ["my-apps", a.profile?.id],
    queryFn: () =>
      admissionsRepository.listMyApplications(a.profile!.id),
    enabled: !!a.profile,
  });

  const admitted =
    !!a.profile &&
    applications.data?.some(
      (app) => app.status === "admitted"
    );

  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/90 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 font-display text-gold"
        >
          <img
            src="/logo.png"
            alt=""
            className="h-10 w-10 rounded-full"
          />
          Aurora RP
        </Link>

        <div className="order-last flex w-full flex-wrap items-center justify-center gap-1 lg:order-none lg:w-auto">
          {(
            [
              { to: "/", label: "Início" },
              { to: "/regras", label: "Regras" },
              { to: "/escola", label: "Lore" },
              {
                to: a.profile ? "/painel-aluno" : "/inscricao",
                label: a.profile ? "Painel do Aluno" : "Inscrição",
              },
              {
                to: "/trabalhe-conosco",
                label: "Trabalhe Conosco",
              },
            ] as const
          ).map((i) => (
            <Link
              key={i.to}
              to={i.to}
              activeOptions={{ exact: true }}
              activeProps={{
                className: "bg-gold/10 text-gold",
              }}
              className="rounded-xl px-3 py-2 text-sm hover:bg-gold/10 hover:text-gold"
            >
              {i.label}
            </Link>
          ))}

          {a.isProfessor && !a.isStaff && (
            <Link
              to="/gestao-escolar"
              className="rounded-xl border border-gold/40 px-3 py-2 text-xs text-gold"
            >
              <GraduationCap className="mr-1 inline h-4 w-4" />
              Gestão Escolar
            </Link>
          )}

          {a.isStaff && (
            <Link
              to="/staff"
              className="rounded-xl border border-gold/40 px-3 py-2 text-xs text-gold"
            >
              <Shield className="mr-1 inline h-4 w-4" />
              STAFF
            </Link>
          )}

          {admitted && links.game && (
            <a
              href={links.game}
              className="ml-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-medium text-background transition-all hover:brightness-110"
            >
              <Castle className="h-4 w-4" />
              Entre no Castelo
            </a>
          )}
        </div>

        <div className="flex items-center gap-2">
          <AuthMenu />
        </div>
      </nav>
    </header>
  );
}