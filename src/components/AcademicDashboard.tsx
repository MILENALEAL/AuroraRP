import { OriginTags } from "./OriginRitual";
import { useEffect, useState, type CSSProperties } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  GraduationCap,
  Trophy,
  ClipboardList,
  RefreshCw,
  Megaphone,
  ArrowUpRight,
} from "lucide-react";
import { schoolDate } from "@/services/schedule";
import { forYear } from "@/services/years";
import { useAuth } from "@/lib/auth";
import { academic } from "@/repositories/academic";
import { schoolRepository } from "@/repositories/school";
import { QueryState, report } from "@/lib/feedback";
import { HouseCrest } from "./HouseCrest";
import { SchoolCalendar } from "./SchoolCalendar";
import { StudentCurriculum } from "./AcademicCurriculum";
import { StudentRecovery } from "./WeeklyRecovery";
import { toast } from "sonner";

import { attendancePercentage } from "@/services/academic-rules";
export const houseThemes: Record<string, [string, string, string, string]> = {
  sonserina: ["#151D1A", "#212C27", "#80d8af", "#E3EBE5"],
  grifinoria: ["#231A1B", "#332527", "#f18d92", "#F3E6DD"],
  corvinal: ["#19202B", "#263141", "#91bbff", "#E6EDF6"],
  "lufa-lufa": ["#23211A", "#322E23", "#ebc15d", "#F3ECDA"],
  default: ["#1F1C22", "#2E2638", "#D2B165", "#F6EDD5"],
};
export function houseStyle(slug: string): CSSProperties {
  const [bg, surface, accent, fg] = Object.hasOwn(houseThemes, slug)
    ? houseThemes[slug]!
    : houseThemes["default"]!;
  return {
    "--background": bg,
    "--card": surface,
    "--gold": accent,
    "--foreground": fg,
    "--muted-foreground": `color-mix(in srgb, ${fg} 72%, ${accent})`,
    "--border": `${accent}26`,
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
  tab,
  setTab,
  selected,
  setSelected,
}: {
  selected: string;
  setSelected: (id: string) => void;
  tab: string;
  setTab: (tab: string) => void;
  onIdentityChange?: (identity: { slug: string; name: string; photo: string | null }) => void;
}) {
  const a = useAuth(),
    qc = useQueryClient(),
    uid = a.profile!.id;
  const q = useQuery({
    queryKey: ["academic", uid],
    queryFn: () => academic.load(uid),
    staleTime: 30000,
    refetchInterval: 180000,
  });
  const [busy, setBusy] = useState(false),
    [syncError, setSyncError] = useState("");
  const c = q.data?.characters.find((x) => x.id === selected) ?? q.data?.characters[0];
  const school = useQuery({
    queryKey: ["school", uid, "student-year", c?.school_year ?? 0],
    queryFn: () => schoolRepository.load(c?.school_year ?? 0),
    enabled: !q.isPending && !q.error,
    staleTime: 30000,
    refetchInterval: 90000,
  });
  const house = q.data?.houses.find((h) => h.id === c?.house_id);
  const slug = house?.slug ?? "default";
  useEffect(() => {
    onIdentityChange?.({ slug, name: c?.name ?? "", photo: c?.photo_url ?? null });
  }, [slug, c?.name, c?.photo_url, onIdentityChange]);
  useEffect(() => {
    let active = true;
    const refresh = () =>
      !document.hidden &&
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
    staleTime: 30000,
    refetchInterval: 90000,
  });
  const enrolled = useQuery({
    queryKey: ["subject-enrollment", uid, c?.id],
    queryFn: () => schoolRepository.mySubjects(c!.id),
    enabled: !!c,
    staleTime: 30000,
  });
  const records = useQuery({
    queryKey: ["academic-records", uid, c?.id],
    queryFn: () => academic.records(c!.id),
    enabled: !!c,
    staleTime: 30000,
    refetchInterval: 90000,
  });
  const tasks = useQuery({
    queryKey: ["weekly-recovery", uid, c?.id],
    queryFn: () => academic.myRecovery(c!.id),
    enabled: !!c && tab === "home",
    staleTime: 30000,
    refetchInterval: 90000,
  });
  const history = useQuery({
    queryKey: ["academic-history", uid, c?.id],
    queryFn: () => academic.history(c!.id),
    enabled:
      !!c &&
      !!records.data?.records.some((x) => !school.data?.classes.some((l) => l.id === x.lesson_id)),
    staleTime: 120000,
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
  const all = school.data!,
    d = {
      ...all,
      ...forYear(all.subjects, all.classes, c?.school_year ?? 0, new Set(enrolled.data ?? [])),
    },
    r = records.data;
  const archived = (history.data ?? []).map((x) => ({
    id: x.lesson_id,
    subject: x.subject,
    title: x.subject,
    date: schoolDate(x.starts_at).date,
    discipline: x.discipline ?? x.subject,
    examKind: x.exam_kind,
  }));
  const lessons = [...all.classes, ...archived];
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const attendance = attendancePercentage(r?.records ?? []);
  const registeredIds = registrations.data ?? [];
  const myClasses = d.classes.filter((x) => registeredIds.includes(x.id));
  const upcoming = d.classes.filter((l) => Date.parse(l.startsAt) >= Date.now()).slice(0, 4);
  const pending = tasks.data?.filter((t) => t.eligible && t.is_open && !t.submission_id);
  const scores = r?.records.flatMap((x) => (x.score == null ? [] : [Number(x.score)])) ?? [];
  const average = scores.length
    ? (scores.reduce((n, v) => n + v, 0) / scores.length).toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
    : "—";
  const ranking = [...(q.data?.ranking ?? [])].sort((a, b) => b.total - a.total);
  const title = (id: string, label: string, Icon: typeof Trophy) => (
    <button className="dash-title" onClick={() => setTab(id)}>
      <Icon />
      {label}
      <ArrowUpRight className="ml-auto" />
    </button>
  );
  return (
    <section style={style} className="space-y-5 text-foreground">
      {tab === "profile" && (
        <div className="flex justify-end">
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
      )}
      {enrolled.error && (
        <p role="alert">
          Não foi possível consultar suas disciplinas. Confira a atualização do banco e tente
          novamente.
        </p>
      )}
      {history.error && (
        <p role="alert">Não foi possível recuperar detalhes de aulas anteriores.</p>
      )}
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
          <div className="student-banner">
            {house && (
              <HouseCrest
                className="h-20 w-20 object-contain"
                slug={slug}
                alt={`Símbolo ${house.name}`}
              />
            )}
            <div className="min-w-0 flex-auto">
              <h2 className="text-3xl">{c.name}</h2>
              <p className="text-gold">
                {house?.name ?? "Aguardando seleção"} · {c.school_year}º ano
              </p>
              <OriginTags blood={c.magic_bloodline ?? null} trait={c.magic_trait ?? null} />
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
          {tab === "profile" && (
            <article className={card}>
              <h3>História de {c.name}</h3>
              <p className="mt-3 whitespace-pre-wrap">
                {c.story || "História ainda não cadastrada."}
              </p>
              <p className="mt-4 text-gold">
                Meus pontos · {r?.points.reduce((n, x) => n + x.points, 0) ?? "—"}
              </p>
            </article>
          )}
          {tab === "home" && (
            <div className="metrics">
              {(
                [
                  [GraduationCap, "Média", average, "grades"],
                  [
                    CalendarDays,
                    "Frequência",
                    attendance === null ? "—" : attendance + "%",
                    "grades",
                  ],
                  [ClipboardList, "Pendências", pending?.length ?? "—", "recovery"],
                ] as const
              ).map(([Icon, label, value, id]) => (
                <button key={label} onClick={() => setTab(id)}>
                  <Icon />
                  <span>
                    {label}
                    <strong>{value}</strong>
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {tab === "home" && c && (
        <div className="overview">
          <article>
            {title("calendar", "Próximas aulas", CalendarDays)}
            {!upcoming.length && <p>Sem aulas agendadas para a sua grade.</p>}
            {upcoming.map((l) => (
              <div key={l.id} className="dash-row">
                <time>{l.time}</time>
                <div>
                  <b>{l.subject}</b>
                  <small>
                    {l.date.split("-").reverse().join("/")} · {l.room || l.professor}
                    {registeredIds.includes(l.id) ? " · Inscrito" : ""}
                  </small>
                </div>
              </div>
            ))}
          </article>
          <article>
            {title("wall", "Avisos", Megaphone)}
            {!d.notices.length && <p>Nenhum aviso publicado.</p>}
            {d.notices.slice(0, 2).map((n) => (
              <div key={n.id} className="dash-row">
                <div>
                  <b>{n.title}</b>
                  <small className="line-clamp-2">{n.body}</small>
                </div>
              </div>
            ))}
          </article>
          <article>
            {title("recovery", "Atividades", ClipboardList)}
            {tasks.error ? (
              <p>Falha ao consultar atividades.</p>
            ) : tasks.isPending ? (
              <p>Carregando…</p>
            ) : !pending?.length ? (
              <p>Nenhuma recuperação pendente.</p>
            ) : (
              pending.slice(0, 3).map((t) => (
                <button key={t.id} className="dash-row" onClick={() => setTab("recovery")}>
                  {t.title}
                </button>
              ))
            )}
          </article>
          <article>
            {title("ranking", "Copa das Casas", Trophy)}
            {ranking.map((h) => (
              <div key={h.slug} className="rank" style={houseStyle(h.slug)}>
                <HouseCrest slug={h.slug} alt="" className="size-7 object-contain" />
                {h.name}
                <span className="ml-auto">{h.total} pts</span>
              </div>
            ))}
          </article>
          <article>
            {title("grades", "Últimas notas", GraduationCap)}
            {!r?.records.some((x) => x.grade) && <p>Sem notas lançadas.</p>}
            {r?.records
              .filter((x) => x.grade)
              .slice(0, 3)
              .map((x) => (
                <div key={x.id} className="dash-row">
                  {byId.get(x.lesson_id)?.subject || "Prova"}
                  <b className="ml-auto">{x.score ?? x.grade}</b>
                </div>
              ))}
          </article>
        </div>
      )}
      {tab === "history" && c && (
        <article className={card}>
          <h3>Histórico de aulas e avaliações</h3>
          {r?.records.map((x) => {
            const l = byId.get(x.lesson_id);
            return (
              <div className="dash-row" key={x.id}>
                {l?.date.split("-").reverse().join("/")} · {l?.subject ?? "Registro anterior"} ·{" "}
                {x.attendance} {x.grade && " · " + (x.score ?? x.grade)}
              </div>
            );
          })}
          {!r?.records.length && <p>Nenhum registro disponível.</p>}
          <button className={button} onClick={() => setTab("grades")}>
            Ver boletim e pontos
          </button>
        </article>
      )}
      {tab === "calendar" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              className={`${button} ${!onlyMine ? "bg-gold/10" : ""}`}
              onClick={() => setOnlyMine(false)}
            >
              Aulas da minha grade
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
              classes={lessons}
            />
          )}
          <h3 className="text-xl">Disciplinas cadastradas</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {enrolled.isPending && c && <p>Carregando matrículas…</p>}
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
          <h3 className="pt-4 text-xl">Professores</h3>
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
          {!d.teachers.some((t) => t.active) && (
            <p className="text-sm text-muted-foreground">
              Nenhum professor cadastrado no momento.
            </p>
          )}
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
          {ranking.map((h, i) => (
            <div key={h.slug} className="flex items-center gap-3 border-b border-border py-3">
              <span>{i + 1}.</span>
              <HouseCrest className="h-9 w-9 object-contain" slug={h.slug} alt="" />
              <span className="min-w-0 flex-auto">{h.name}</span>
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
                {byId.get(x.lesson_id)?.title || byId.get(x.lesson_id)?.subject || "Prova"} ·{" "}
                {x.score !== null && x.score !== undefined
                  ? `${x.score}/10 · `
                  : "Conceito anterior · "}
                {gradeNames[x.grade!]}{" "}
                {byId.get(x.lesson_id)?.examKind === "nom"
                  ? " · N.O.M.s"
                  : byId.get(x.lesson_id)?.examKind === "niem"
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
                {byId.get(x.lesson_id)?.subject ?? "Aula"} · {byId.get(x.lesson_id)?.date ?? ""} ·{" "}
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
