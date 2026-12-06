import { OriginTags } from "./OriginRitual";
import { useEffect, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Trophy,
  ScrollText,
  Users,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { academic } from "@/repositories/academic";
import { schoolRepository } from "@/repositories/school";
import { QueryState, report } from "@/lib/feedback";
import { HouseCrest } from "./HouseCrest";
import { SchoolCalendar } from "./SchoolCalendar";
import { StudentCurriculum } from "./AcademicCurriculum";
import { StudentRecovery } from "./WeeklyRecovery";
import { toast } from "sonner";
import { schoolDate } from "@/services/schedule";
import { attendancePercentage } from "@/services/academic-rules";
export const houseThemes: Record<string, [string, string, string, string]> = {
  sonserina: ["#151D1A", "#212C27", "#9AB5A5", "#E3EBE5"],
  grifinoria: ["#231A1B", "#332527", "#CCAB7F", "#F3E6DD"],
  corvinal: ["#19202B", "#263141", "#A0B3CE", "#E6EDF6"],
  "lufa-lufa": ["#23211A", "#322E23", "#D0BD80", "#F3ECDA"],
  default: ["#1F1C22", "#2E2638", "#D2B165", "#F6EDD5"],
};
export function houseStyle(slug: string): CSSProperties {
  const [bg, surface, accent, fg] = houseThemes[slug] ?? houseThemes["default"]!;
  return {
    "--background": bg,
    "--card": surface,
    "--gold": accent,
    "--foreground": fg,
    "--muted-foreground": accent,
    "--border": `${accent}40`,
    "--primary": accent,
    "--primary-foreground": bg,
    "--accent": surface,
    "--secondary": surface,
    "--muted": surface,
    "--input": `${accent}55`,
    "--ring": accent,
    "--radius": "0.9rem",
    "--card-foreground": fg,
    "--popover": surface,
    "--popover-foreground": fg,
    "--secondary-foreground": fg,
    "--accent-foreground": fg,
    "--plum": surface,
    "--plum-deep": bg,
  } as CSSProperties;
}
export const gradeNames: Record<string, string> = {
  O: "Ótimo",
  E: "Excede Expectativas",
  A: "Aceitável",
  I: "Insatisfatório",
  P: "Insatisfatório (legado)",
  D: "Deplorável",
  T: "Trasgo",
};
const card = "aurora-surface rounded-2xl border border-border bg-card p-5";
const field = "w-full rounded-lg border border-border bg-background p-3 text-foreground";
const button =
  "rounded-lg border border-gold/40 px-4 py-2 text-gold hover:bg-gold/10 disabled:opacity-50";
export function AcademicDashboard({
  onIdentityChange,
}: {
  onIdentityChange?: (identity: { slug: string; name: string; photo: string | null }) => void;
}) {
  const a = useAuth(),
    qc = useQueryClient(),
    uid = a.profile!.id;
  const q = useQuery({
    queryKey: ["academic", uid],
    queryFn: academic.load,
    refetchInterval: 60000,
  });
  const school = useQuery({
    queryKey: ["school", uid],
    queryFn: schoolRepository.load,
    refetchInterval: 15000,
  });
  const [selected, setSelected] = useState(""),
    [tab, setTab] = useState("home"),
    [busy, setBusy] = useState(false),
    [syncError, setSyncError] = useState("");
  const c = q.data?.characters.find((x) => x.id === selected) ?? q.data?.characters[0];
  const house = q.data?.houses.find((h) => h.id === c?.house_id);
  const slug = house?.slug ?? "default";
  useEffect(() => {
    onIdentityChange?.({ slug, name: c?.name ?? "", photo: c?.photo_url ?? null });
  }, [slug, c?.name, c?.photo_url, onIdentityChange]);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      academic.sync().then(
        () => {
          if (active) {
            setSyncError("");
            void qc.invalidateQueries({ queryKey: ["academic", uid] });
          }
        },
        (e) => {
          if (active) setSyncError(String(e.message ?? e));
        },
      );
    const start = window.setTimeout(refresh, 300);
    const timer = window.setInterval(refresh, 300000);
    return () => {
      active = false;
      window.clearTimeout(start);
      window.clearInterval(timer);
    };
  }, [uid, qc]);
  const [onlyMine, setOnlyMine] = useState(false);
  const registrations = useQuery({
    queryKey: ["lesson-registrations", uid, c?.id],
    queryFn: () => schoolRepository.registrations(c!.id),
    enabled: !!c,
    refetchInterval: 15000,
  });
  const records = useQuery({
    queryKey: ["academic-records", uid, c?.id],
    queryFn: () => academic.records(c!.id),
    enabled: !!c,
    refetchInterval: 30000,
  });
  const act = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["academic"] }),
        qc.invalidateQueries({ queryKey: ["lesson-registrations"] }),
        qc.invalidateQueries({ queryKey: ["school"] }),
      ]);
      toast.success("Alteração salva.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  if (q.isPending || q.error || school.isPending || school.error)
    return (
      <QueryState loading={q.isPending || school.isPending} error={q.error ?? school.error}>
        {null}
      </QueryState>
    );
  const style = houseStyle(slug);
  const d = school.data!,
    r = records.data;
  const attendance = attendancePercentage(r?.records ?? []);
  const registeredIds = registrations.data ?? [];
  const myClasses = d.classes.filter((x) => registeredIds.includes(x.id));
  const next = myClasses
    .filter(
      (x) =>
        `${x.date}T${x.time}` >=
        `${schoolDate(new Date().toISOString()).date}T${schoolDate(new Date().toISOString()).time}`,
    )
    .sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time))[0];
  const allTabs = [
    ["calendar", "Cronograma", "Suas próximas aulas", CalendarDays],
    ["grades", "Boletim", "Notas e frequência", GraduationCap],
    ["recovery", "Recuperação semanal", "Justifique suas faltas", ScrollText],
    ["subjects", "Grade curricular", "Disciplinas", BookOpen],
    ["ranking", "Taça das Casas", "Classificação geral", Trophy],
    ["wall", "Mural", "Comunicados", ScrollText],
    ["teachers", "Professores", "Corpo docente", Users],
  ] as const;
  const tabs = allTabs.filter(([id]) => !!c || (id !== "grades" && id !== "recovery"));
  return (
    <section
      style={style}
      className="space-y-5 rounded-2xl border border-border bg-background p-4 text-foreground md:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs tracking-widest text-gold">AURORA RP / PERGAMINHO ESTUDANTIL</p>
        <button
          disabled={busy}
          className={button}
          onClick={() =>
            void act(async () => {
              await academic.sync();
              setSyncError("");
            })
          }
        >
          <RefreshCw className="mr-2 inline h-4 w-4" />
          Sincronizar casa
        </button>
      </div>
      {syncError && (
        <p role="status" className="text-sm text-gold">
          {syncError}. Exibindo a última sincronização salva.
        </p>
      )}
      {!c ? (
        <div className={card}>
          Seu pergaminho será criado após a admissão. Personagens adicionais são cadastrados pela
          Staff.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4">
            {house && (
              <HouseCrest
                className="h-20 w-20 object-contain"
                slug={slug}
                alt={`Símbolo ${house.name}`}
              />
            )}
            <div className="flex-1">
              <p className="text-sm text-gold">Bem-vindo ao seu pergaminho,</p>
              <h2 className="text-3xl">{c.name}</h2>
              <p className="text-gold">
                {house?.name ?? "Aguardando seleção"} · {c.school_year}º ano
              </p>
            </div>
            {(q.data?.characters.length ?? 0) > 1 && (
              <select
                aria-label="Personagem"
                className={`${field} md:w-auto`}
                value={c.id}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setTab("home");
                }}
              >
                {q.data!.characters.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <OriginTags blood={c.magic_bloodline ?? null} trait={c.magic_trait ?? null} />
          {!house && !!q.data?.memberships.length && (
            <div className={card}>
              <p className="mb-2">
                Confirme a casa que este personagem recebeu no jogo, entre os cargos verificados no
                Discord. O vínculo é individual e só poderá ser corrigido pela equipe.
              </p>
              <div className="flex flex-wrap gap-2">
                {q.data.houses
                  .filter((h) => q.data!.memberships.some((m) => m.house_id === h.id))
                  .map((h) => (
                    <button
                      key={h.id}
                      className={button}
                      disabled={busy}
                      onClick={() => {
                        if (confirm(`Vincular ${c.name} a ${h.name}?`))
                          void act(() => academic.bind(c.id, h.id));
                      }}
                    >
                      {h.name}
                    </button>
                  ))}
              </div>
            </div>
          )}
          {records.error && (
            <p role="alert">Não foi possível carregar o boletim: {records.error.message}</p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ["Meus pontos", r ? String(r.points.reduce((n, x) => n + x.points, 0)) : "—"],
              ["Presença", attendance !== null ? `${attendance}%` : "—"],
              [
                "Última nota",
                r?.records.find((x) => x.grade)?.score ??
                  r?.records.find((x) => x.grade)?.grade ??
                  "—",
              ],
            ].map(([label, value]) => (
              <div key={label} className={card}>
                <p className="text-xs text-gold">{label}</p>
                <p className="mt-2 text-2xl">{value}</p>
              </div>
            ))}
          </div>
        </>
      )}
      <h3 className="text-xl">Minha jornada acadêmica</h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tabs.map(([id, label, desc, Icon]) => (
          <button
            key={id}
            className={`${card} min-h-32 text-left transition hover:-translate-y-0.5 hover:border-gold ${tab === id ? "ring-1 ring-gold" : ""}`}
            onClick={() => setTab(id)}
          >
            <Icon className="mb-3 h-6 w-6 text-gold" />
            <p className="font-medium">{label}</p>
            <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
          </button>
        ))}
      </div>
      {tab === "home" && (
        <div className={card}>
          <h3>Próxima aula</h3>
          <p className="mt-3">
            {next
              ? `${next.subject} · ${next.date} · ${next.time} · ${next.professor} · ${next.room}`
              : registrations.isPending && c
                ? "Carregando suas inscrições…"
                : "Você ainda não tem aulas futuras inscritas."}
          </p>
        </div>
      )}
      {tab === "calendar" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              className={`${button} ${!onlyMine ? "bg-gold/10" : ""}`}
              onClick={() => setOnlyMine(false)}
            >
              Todas as aulas
            </button>
            {c && (
              <button
                className={`${button} ${onlyMine ? "bg-gold/10" : ""}`}
                onClick={() => setOnlyMine(true)}
              >
                Minhas aulas
              </button>
            )}
          </div>
          {registrations.error && (
            <p role="alert">
              Não foi possível carregar suas inscrições: {registrations.error.message}
            </p>
          )}
          <SchoolCalendar
            classes={onlyMine && c ? myClasses : d.classes}
            registeredIds={registeredIds}
            registrationBusy={busy || registrations.isPending || !!registrations.error}
            onRegistration={
              c
                ? (lessonId, join) => {
                    if (!join && !window.confirm("Cancelar sua inscrição nesta aula?")) return;
                    void act(() => schoolRepository.setRegistration(lessonId, c.id, join));
                  }
                : undefined
            }
          />
        </div>
      )}
      {tab === "subjects" && (
        <div className="space-y-4">
          {c && (
            <StudentCurriculum
              key={c.id}
              character={c}
              records={r?.records ?? []}
              classes={d.classes}
            />
          )}
          <h3 className="text-xl">Disciplinas cadastradas</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {d.subjects
              .filter((s) => s.is_active)
              .map((s) => (
                <article key={s.id} className={card}>
                  <h3>{s.name}</h3>
                  <p className="text-gold">{s.professor}</p>
                  <p>{s.description}</p>
                </article>
              ))}
          </div>
        </div>
      )}
      {tab === "teachers" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {d.teachers
            .filter((t) => t.active)
            .map((t) => (
              <article className={card} key={t.id}>
                {t.name}
                <p className="text-gold">
                  {d.subjects
                    .filter((s) => s.teacherCharacterIds.includes(t.id))
                    .map((s) => s.name)
                    .join(" · ")}
                </p>
              </article>
            ))}
        </div>
      )}
      {tab === "wall" && (
        <div className="space-y-3">
          {d.notices.map((n) => (
            <article key={n.id} className={card}>
              <h3>{n.title}</h3>
              <p className="text-sm text-gold">{n.author}</p>
              <p className="whitespace-pre-wrap">{n.body}</p>
            </article>
          ))}
        </div>
      )}
      {tab === "ranking" && (
        <div className={card}>
          <h3 className="mb-4 text-xl">Taça das Casas</h3>
          {q.data?.ranking.map((h, i) => (
            <div key={h.slug} className="flex items-center gap-3 border-b border-border py-3">
              <span>{i + 1}.</span>
              <HouseCrest className="h-9 w-9 object-contain" slug={h.slug} alt="" />
              <span className="flex-1">{h.name}</span>
              <b>{h.total} pontos</b>
            </div>
          ))}
          <p className="mt-3 text-xs text-gold">Pontos registrados pelo site.</p>
        </div>
      )}
      {tab === "recovery" && c && <StudentRecovery key={c.id} characterId={c.id} />}
      {tab === "grades" && (
        <div className={card}>
          <h3 className="mb-3">Boletim acadêmico</h3>
          {records.isPending && c && <p>Carregando boletim…</p>}
          {r && !r.records.length && <p>Nenhum resultado registrado.</p>}
          <h4 className="mt-4 text-gold">Notas de provas</h4>
          {!r?.records.some((x) => x.grade) && <p>Nenhuma nota registrada.</p>}
          {r?.records
            .filter((x) => x.grade)
            .map((x) => (
              <div className="border-b border-border py-3" key={x.id}>
                {d.classes.find((l) => l.id === x.lesson_id)?.title ||
                  d.classes.find((l) => l.id === x.lesson_id)?.subject ||
                  "Prova"}{" "}
                ·{" "}
                {x.score !== null && x.score !== undefined
                  ? `${x.score}/10 · `
                  : "Conceito anterior · "}
                {gradeNames[x.grade!]}{" "}
                {d.classes.find((l) => l.id === x.lesson_id)?.examKind === "nom"
                  ? " · N.O.M.s"
                  : d.classes.find((l) => l.id === x.lesson_id)?.examKind === "niem"
                    ? " · N.I.E.M.s"
                    : ""}
              </div>
            ))}
          <h4 className="mt-6 text-gold">Frequência por aula</h4>
          {!r?.records.some((x) => x.attendance) && <p>Nenhuma presença validada.</p>}
          {r?.records
            .filter((x) => x.attendance)
            .map((x) => (
              <div className="border-b border-border py-3" key={x.id}>
                {d.classes.find((l) => l.id === x.lesson_id)?.subject ?? "Aula"} ·{" "}
                {d.classes.find((l) => l.id === x.lesson_id)?.date ?? ""} ·{" "}
                {
                  (
                    {
                      presente: "Presente",
                      ausente: "Ausente",
                      justificada: "Falta justificada",
                    } as Record<string, string>
                  )[x.attendance!]
                }
              </div>
            ))}
          <h3 className="mt-6">Histórico de pontos</h3>
          {r?.points.map((x) => (
            <p className="border-b border-border py-2" key={x.id}>
              {x.points > 0 ? "+" : ""}
              {x.points} · {x.reason}{" "}
              <span className="text-xs text-muted-foreground">
                · {new Date(x.created_at).toLocaleDateString("pt-BR")}
              </span>
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
