import { Portal } from "./Portal";
import { useState } from "react";
import {
  Home,
  History,
  ScrollText,
  CalendarDays,
  GraduationCap,
  BookOpen,
  Trophy,
  Users,
  ClipboardList,
  MessageSquare,
  UserRound,
} from "lucide-react";
import { LetterDesk } from "@/components/WhitelistForm";
import type { Application } from "@/lib/models";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { QueryState } from "@/lib/feedback";
import { appLabel } from "@/lib/models";
import { admissionsRepository } from "@/repositories";

import { AcademicDashboard, houseStyle } from "@/components/AcademicDashboard";

export function PainelDoAluno() {
  const a = useAuth();
  const q = useQuery({
    queryKey: ["my-apps", a.profile?.id],
    queryFn: () => admissionsRepository.listMyApplications(a.profile!.id),
    enabled: !!a.profile,
    staleTime: 15000,
  });
  const apps = q.data ?? [];
  const admitted = apps.some((x) => x.status === "admitted") || a.isStaff || a.isProfessor;
  const [character, selectCharacter] = useState("");
  const [selected, setSelected] = useState<string>();
  const [identity, setIdentity] = useState({
    slug: "default",
    name: "",
    photo: null as string | null,
  });
  const tab = selected ?? (apps.some((x) => x.status === "admitted") ? "home" : "letter");
  const menu = [
    ...(admitted
      ? ([
          ["home", "Início", Home],
          ["profile", "Meu personagem", UserRound],
          ["calendar", "Agenda", CalendarDays],
          ["grades", "Boletim", GraduationCap],
          ["recovery", "Atividades", ClipboardList],
          ["subjects", "Grade curricular", BookOpen],
          ["ranking", "Copa das Casas", Trophy],
          ["wall", "Avisos", MessageSquare],
          ["teachers", "Professores", Users],
          ["history", "Histórico escolar", History],
        ] as const)
      : []),
    ["letter", "Minha inscrição", ScrollText],
    ["letters", "Histórico de cartas", History],
  ] as const;
  if (q.isPending || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  return (
    <Portal
      area="Aluno"
      style={houseStyle(identity.slug)}
      menu={menu.map(([id, label, Icon]) => (
        <button key={id} aria-pressed={tab === id} onClick={() => setSelected(id)}>
          <Icon />
          {label}
        </button>
      ))}
    >
      <h1 className="mb-5 text-2xl font-semibold">
        {tab === "home" ? "Meu painel" : menu.find(([id]) => id === tab)?.[1]}
      </h1>
      {tab === "letter" ? (
        <LetterDesk />
      ) : tab === "letters" ? (
        <HistoryView apps={apps} />
      ) : (
        admitted && (
          <AcademicDashboard
            selected={character}
            setSelected={selectCharacter}
            tab={tab}
            setTab={setSelected}
            onIdentityChange={setIdentity}
          />
        )
      )}
    </Portal>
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
                {app.adjustment_note ? "Ajustes solicitados" : appLabel[app.status]}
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
