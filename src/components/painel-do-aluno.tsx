import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CircleUserRound,
  History,
  LogOut,
  MessageCircle,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { LetterDesk } from "@/components/WhitelistForm";
import type { Application } from "@/lib/models";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { QueryState, report } from "@/lib/feedback";
import { appLabel } from "@/lib/models";
import { admissionsRepository, schoolRepository } from "@/repositories";
import type { SchoolClass, SchoolNotice, SchoolSubject } from "@/lib/models";
import { SchoolCalendar } from "@/components/SchoolCalendar";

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
  const stats = { envio: apps.length, etapa: latest ? appLabel[latest.status] : "Sem inscrição" };
  if (q.isPending || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  return (
    <div className="min-h-[calc(100vh-80px)] px-4 py-10 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-5 rounded-sm border border-border bg-card/70 p-6 backdrop-blur-xl md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <img
              src={a.profile?.avatar ?? "/logo.png"}
              alt=""
              className="h-16 w-16 rounded-full border border-gold/40"
            />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gold">Painel do aluno</p>
              <h1 className="mt-1 text-3xl text-foreground">{a.profile?.displayName}</h1>
              <p className="text-sm text-muted-foreground">
                @{a.profile?.handle} · conta Discord vinculada
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSection("inscricao")}
              className={`px-4 py-2 text-xs uppercase tracking-wider ${section === "inscricao" ? "border-b border-gold text-gold" : "text-muted-foreground"}`}
            >
              <ScrollText className="mr-2 inline h-4 w-4" />
              Minha inscrição
            </button>
            <button
              onClick={() => setSection("historico")}
              className={`px-4 py-2 text-xs uppercase tracking-wider ${section === "historico" ? "border-b border-gold text-gold" : "text-muted-foreground"}`}
            >
              <History className="mr-2 inline h-4 w-4" />
              Histórico
            </button>
            {admitted && (
              <button
                onClick={() => setSection("escola")}
                className={`px-4 py-2 text-xs uppercase tracking-wider ${section === "escola" ? "border-b border-gold text-gold" : "text-muted-foreground"}`}
              >
                <BookOpen className="mr-2 inline h-4 w-4" />
                Escola
              </button>
            )}
            <button
              onClick={() => void a.signOut().catch(report)}
              className="px-3 py-2 text-muted-foreground hover:text-red-300"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="mb-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-sm border border-border bg-card/60 p-5">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Inscrições</p>
            <p className="mt-2 text-2xl text-gold">{stats.envio}</p>
          </div>
          <div className="rounded-sm border border-border bg-card/60 p-5">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Etapa atual</p>
            <p className="mt-2 text-lg text-foreground">{stats.etapa}</p>
          </div>
        </div>
        {section === "inscricao" && <LetterDesk />}
        {section === "historico" && <HistoryView apps={apps} />}
        {section === "escola" && <SchoolDashboard />}
      </div>
    </div>
  );
}

function HistoryView({ apps }: { apps: Application[] }) {
  return (
    <div className="rounded-sm border border-border bg-card/70 p-6">
      <div className="mb-6 flex items-center gap-3">
        <History className="h-5 w-5 text-gold" />
        <h2 className="text-2xl text-gold">Histórico de inscrições</h2>
      </div>
      <div className="space-y-3">
        {apps.map((app) => (
          <div key={app.id} className="rounded-sm border border-border/70 bg-background/30 p-5">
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

function SchoolDashboard() {
  const a = useAuth();
  const q = useQuery({ queryKey: ["school", a.profile?.id], queryFn: schoolRepository.load });
  const [tab, setTab] = useState<"overview" | "calendar" | "subjects" | "professors" | "wall">(
    "overview",
  );
  const subjects = q.data?.subjects ?? [],
    classes = q.data?.classes ?? [],
    notices = q.data?.notices ?? [];
  if (q.isPending || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  return (
    <div className="rounded-sm border border-border bg-card/70 p-6 md:p-8">
      <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">Pergaminho estudantil</p>
          <h2 className="mt-2 text-4xl text-foreground">
            Todo grande bruxo começa com uma história.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Seu espaço escolar. Aqui estão cronograma, grade curricular, professores, aulas, mural e
            os demais recursos da escola.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SchoolCard
          icon={CalendarDays}
          title="Cronograma"
          text={`${classes.length} aulas e eventos cadastrados`}
          onClick={() => setTab("calendar")}
        />
        <SchoolCard
          icon={BookOpen}
          title="Grade curricular"
          text={`${subjects.length} matérias disponíveis`}
          onClick={() => setTab("subjects")}
        />
        <SchoolCard
          icon={CircleUserRound}
          title="Professores"
          text={`${q.data?.teachers.filter((p) => p.active).length ?? 0} docentes cadastrados`}
          onClick={() => setTab("professors")}
        />
        <SchoolCard
          icon={ShieldCheck}
          title="Mural da escola"
          text={`${notices.length} comunicados publicados`}
          onClick={() => setTab("wall")}
        />
      </div>
      {tab !== "overview" && (
        <div className="mt-8 border-t border-border pt-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-2xl text-gold">
              {tab === "calendar"
                ? "Cronograma"
                : tab === "subjects"
                  ? "Grade curricular"
                  : tab === "professors"
                    ? "Professores"
                    : "Mural da escola"}
            </h3>
            <button
              onClick={() => setTab("overview")}
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-gold"
            >
              Voltar
            </button>
          </div>
          {tab === "calendar" && <StudentCalendar classes={classes} />}{" "}
          {tab === "subjects" && <StudentSubjects subjects={subjects} />}{" "}
          {tab === "professors" && (
            <div className="grid gap-3 md:grid-cols-2">
              {q.data?.teachers
                .filter((p) => p.active)
                .map((p) => (
                  <div key={p.id} className="border border-border p-4">
                    <p className="font-display">{p.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {subjects
                        .filter((s) => s.teacherCharacterIds.includes(p.id))
                        .map((s) => s.name)
                        .join(" · ") || "Sem disciplinas vinculadas"}
                    </p>
                  </div>
                ))}
            </div>
          )}{" "}
          {tab === "wall" && <StudentWall notices={notices} />}
        </div>
      )}
    </div>
  );
}

function SchoolCard({
  icon: Icon,
  title,
  text,
  onClick,
}: {
  icon: typeof CalendarDays;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded-sm border border-border/70 bg-background/20 p-5 text-left transition hover:border-gold/50 hover:bg-gold/5"
    >
      <Icon className="h-5 w-5 text-gold" />
      <h3 className="mt-4 text-lg text-foreground">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <span className="mt-4 inline-block text-xs uppercase tracking-widest text-gold/80">
        Abrir →
      </span>
    </button>
  );
}
function StudentCalendar({ classes }: { classes: SchoolClass[] }) {
  return <SchoolCalendar classes={classes} />;
}
function StudentSubjects({ subjects }: { subjects: SchoolSubject[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {subjects.map((s) => (
        <div key={s.id} className="rounded-sm border border-border/70 bg-background/20 p-5">
          <p className="font-display text-lg">{s.name}</p>
          <p className="mt-1 text-xs text-gold">{s.professor}</p>
          <p className="mt-3 text-sm text-muted-foreground">{s.description}</p>
        </div>
      ))}
    </div>
  );
}
function StudentProfessors({ subjects }: { subjects: SchoolSubject[] }) {
  const grouped = subjects.reduce<Record<string, string[]>>((acc, s) => {
      (acc[s.professor] ??= []).push(s.name);
      return acc;
    }, {}),
    entries = Object.entries(grouped);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {entries.map(([professor, matters]) => (
        <div key={professor} className="rounded-sm border border-border/70 bg-background/20 p-5">
          <p className="font-display text-lg">{professor}</p>
          <p className="mt-2 text-sm text-muted-foreground">{matters.join(" · ")}</p>
        </div>
      ))}
    </div>
  );
}
function StudentWall({ notices }: { notices: SchoolNotice[] }) {
  return (
    <div className="space-y-3">
      {notices.map((n) => (
        <article key={n.id} className="rounded-sm border border-border/70 bg-background/20 p-5">
          <div className="flex items-start gap-3">
            <MessageCircle className="mt-1 h-4 w-4 text-gold" />
            <div>
              <h4 className="font-display text-lg">{n.title}</h4>
              <p className="text-xs text-muted-foreground">
                {n.author} · {new Date(n.createdAt).toLocaleString("pt-BR")}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{n.body}</p>
            </div>
          </div>
        </article>
      ))}
      {!notices.length && (
        <p className="py-8 text-center text-muted-foreground">Nenhum comunicado publicado.</p>
      )}
    </div>
  );
}
