import { useEffect, useState } from "react";
import { BookOpen, History, LogOut, ScrollText } from "lucide-react";
import { LetterDesk } from "@/components/WhitelistForm";
import type { Application } from "@/lib/models";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { QueryState, report } from "@/lib/feedback";
import { appLabel } from "@/lib/models";
import { admissionsRepository } from "@/repositories";
import { HouseCrest } from "./HouseCrest";
import { AcademicDashboard, houseStyle } from "@/components/AcademicDashboard";

export function PainelDoAluno({ onLogout }: { onLogout?: () => void }) {
  const a = useAuth();
  const q = useQuery({
    queryKey: ["my-apps", a.profile?.id],
    queryFn: () => admissionsRepository.listMyApplications(a.profile!.id),
    enabled: !!a.profile,
  });
  const apps = q.data ?? [];
  const [section, setSection] = useState<"inscricao" | "historico" | "escola">("inscricao");
  const latest = apps[0];
  const admitted = latest?.status === "admitted" || a.isStaff || a.isProfessor;
  const [identity, setIdentity] = useState({
    slug: "default",
    name: "",
    photo: null as string | null,
  });
  const [openedSchool, setOpenedSchool] = useState(false);
  useEffect(() => {
    if (latest?.status === "admitted" && !openedSchool) {
      setSection("escola");
      setOpenedSchool(true);
    }
  }, [latest?.status, openedSchool]);
  const stats = { envio: apps.length, etapa: latest ? appLabel[latest.status] : "Sem inscrição" };
  if (q.isPending || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  return (
    <div
      style={admitted ? houseStyle(identity.slug) : undefined}
      className={`min-h-[calc(100vh-80px)] px-4 py-10 md:px-8 text-foreground ${admitted ? "bg-background/80" : ""}`}
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-5 rounded-xl border border-border bg-card/70 p-6 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            {admitted && identity.slug !== "default" && !identity.photo ? (
              <HouseCrest
                slug={identity.slug}
                alt=""
                className="h-16 w-16 rounded-full border border-gold/40 object-contain p-1"
              />
            ) : (
              <img
                src={
                  identity.photo ?? (admitted ? "/logo.png" : (a.profile?.avatar ?? "/logo.png"))
                }
                referrerPolicy="no-referrer"
                alt=""
                className="h-16 w-16 rounded-full border border-gold/40 object-cover"
              />
            )}
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gold">Pergaminho do aluno</p>
              <h1 className="mt-1 text-3xl text-foreground">
                {identity.name || latest?.character_name || a.profile?.displayName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {admitted
                  ? "Sua jornada mágica"
                  : `@${a.profile?.handle} · conta Discord vinculada`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSection("inscricao")}
              className={`rounded-xl px-4 py-2 text-sm font-medium ${section === "inscricao" ? "bg-gold/10 ring-1 ring-gold/25 text-gold" : "text-muted-foreground"}`}
            >
              <ScrollText className="mr-2 inline h-4 w-4" />
              Minha inscrição
            </button>
            <button
              onClick={() => setSection("historico")}
              className={`rounded-xl px-4 py-2 text-sm font-medium ${section === "historico" ? "bg-gold/10 ring-1 ring-gold/25 text-gold" : "text-muted-foreground"}`}
            >
              <History className="mr-2 inline h-4 w-4" />
              Histórico
            </button>
            {admitted && (
              <button
                onClick={() => setSection("escola")}
                className={`rounded-xl px-4 py-2 text-sm font-medium ${section === "escola" ? "bg-gold/10 ring-1 ring-gold/25 text-gold" : "text-muted-foreground"}`}
              >
                <BookOpen className="mr-2 inline h-4 w-4" />
                Escola
              </button>
            )}
            <button
              onClick={() => void a.signOut().catch(report)}
              className="rounded-xl px-3 py-2 text-muted-foreground hover:bg-gold/5 hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div hidden={section === "escola"} className="mb-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card/60 p-5">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Inscrições</p>
            <p className="mt-2 text-2xl text-gold">{stats.envio}</p>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-5">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Etapa atual</p>
            <p className="mt-2 text-lg text-foreground">{stats.etapa}</p>
          </div>
        </div>
        {section === "inscricao" && <LetterDesk />}
        {section === "historico" && <HistoryView apps={apps} />}
        {admitted && (
          <div hidden={section !== "escola"}>
            <AcademicDashboard onIdentityChange={setIdentity} />
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryView({ apps }: { apps: Application[] }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 p-6">
      <div className="mb-6 flex items-center gap-3">
        <History className="h-5 w-5 text-gold" />
        <h2 className="text-2xl text-gold">Histórico de inscrições</h2>
      </div>
      <div className="space-y-3">
        {apps.map((app) => (
          <div key={app.id} className="rounded-xl border border-border/70 bg-background/30 p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-display text-foreground">{app.character_name}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(app.created_at).toLocaleString("pt-BR")}
                </p>
              </div>
              <span className="text-xs uppercase tracking-widest text-gold">
                {app.status === "admitted"
                  ? "Admissão Concluída"
                  : app.status === "interview"
                    ? "Entrevista"
                    : app.status === "approved"
                      ? "Carta aprovada"
                      : app.status === "rejected"
                        ? "Reprovada"
                        : "Em análise"}
              </span>
            </div>
            {app.staff_response && (
              <div className="mt-4 border-l border-gold/40 pl-4">
                <p className="text-xs uppercase tracking-widest text-gold">Resposta da equipe</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {app.staff_response}
                </p>
              </div>
            )}
          </div>
        ))}
        {!apps.length && (
          <p className="py-10 text-center text-muted-foreground">
            Você ainda não enviou uma carta.
          </p>
        )}
      </div>
    </div>
  );
}
