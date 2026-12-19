import { Portal } from "@/components/Portal";
import { downloadLessonPlan } from "@/services/plan-pdf";
import { schoolDateTime } from "@/services/schedule";
import { batchTimes } from "@/services/lesson-schedule";
import { EnrollmentManagement } from "./EnrollmentManagement";
import { GradebookManagement } from "./GradebookManagement";
import { ScheduleManagement } from "./ScheduleManagement";
import { Years } from "./Years";
import { readYears } from "@/services/years";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { schoolRepository as repo } from "@/repositories";
import { QueryState, report } from "@/lib/feedback";
import { SchoolCalendar } from "./SchoolCalendar";
import { AcademicManagement } from "./AcademicManagement";
import { RecoveryManagement } from "./WeeklyRecovery";
import { btnPrimary, btnOutline } from "@/lib/ui";
import type { LessonPlan, SchoolClass, SchoolNotice } from "@/lib/models";
import {
  CalendarDays,
  CalendarPlus,
  ScrollText,
  NotebookPen,
  ClipboardCheck,
  FileText,
  Users,
  GraduationCap,
} from "lucide-react";
import { toast } from "sonner";
const field =
  "aurora-field w-full rounded-xl border border-border bg-background/50 px-4 py-3 text-sm outline-none focus:border-gold";
const panel = "aurora-surface rounded-2xl border border-border bg-card/70 p-5 md:p-7";
function Label({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-foreground/90">{name}</span>
      {children}
    </label>
  );
}
export function SchoolManagement() {
  const a = useAuth();
  const uid = a.profile!.id;
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["school", uid], queryFn: () => repo.load(), staleTime: 30000 });
  const [tab, setTab] = useState("calendar");
  const plans = useQuery({
    queryKey: ["plans", uid],
    queryFn: repo.plans,
    enabled: tab === "plans",
  });
  const [rosterLesson, setRosterLesson] = useState<string | null>(null);
  const roster = useQuery({
    queryKey: ["lesson-roster", uid, rosterLesson],
    queryFn: () => repo.roster(rosterLesson!),
    enabled: !!rosterLesson,
    staleTime: 30000,
    refetchInterval: 60000,
  });
  const [busy, setBusy] = useState(false);
  const [lesson, setLesson] = useState<SchoolClass | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [extraDates, setExtraDates] = useState<string[]>([]);
  const [calendarYear, setCalendarYear] = useState(0);
  const [mineOnly, setMineOnly] = useState(false);
  const [lessonSubject, setLessonSubject] = useState("");
  const [lessonTeacher, setLessonTeacher] = useState("");
  const [lessonType, setLessonType] = useState("aula");
  const [notice, setNotice] = useState<SchoolNotice | null>(null);
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const [formKey, setFormKey] = useState(0);
  const d = q.data;
  const act = async (fn: () => Promise<unknown>, reset = false) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["school"] }),
        qc.invalidateQueries({ queryKey: ["plans"] }),
        qc.invalidateQueries({ queryKey: ["lesson-roster"] }),
      ]);
      toast.success("Alteração salva.");
      if (reset) {
        setLesson(null);
        setDuplicate(false);
        setExtraDates([]);
        setLessonSubject("");
        setLessonTeacher("");
        setLessonType("aula");
        setNotice(null);
        setPlan(null);
        setFormKey((k) => k + 1);
      }
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const del = (fn: () => Promise<unknown>) => {
    if (window.confirm("Excluir este registro? Esta ação não pode ser desfeita.")) void act(fn);
  };
  const submit = (e: FormEvent<HTMLFormElement>, fn: (f: FormData) => Promise<unknown>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void act(() => fn(f), true);
  };
  const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
  const tabs = [
    ["calendar", "Cronograma", CalendarDays],
    ["lesson", "Marcar aula", CalendarPlus],
    ["wall", "Mural", ScrollText],
    ["plans", "Planejamento de aulas", NotebookPen],
    ["enrollments", "Matrículas", Users],
    ["attendance", "Chamada e provas", ClipboardCheck],
    ["gradebook", "Lançamento de notas", GraduationCap],
    ["recovery", "Recuperação", FileText],
  ] as const;
  if (!d || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  const professors = d.teachers.filter((p) => p.active);
  const eligibleSubjects = d.subjects.filter(
    (s) => s.is_active && (a.isStaff || s.teacherIds.includes(uid)),
  );
  const eligibleTeachers = professors.filter(
    (p) =>
      (a.isStaff || p.user_id === uid) &&
      (!lessonSubject ||
        eligibleSubjects.find((s) => s.id === lessonSubject)?.teacherCharacterIds.includes(p.id)),
  );
  const own = (id: string | null) => a.isStaff || id === uid;
  const schedule = d.classes.filter((l) => !l.gradeOnly);
  const openLesson = (l: SchoolClass, copy: boolean) => {
    setLesson(l);
    setDuplicate(copy);
    setExtraDates([]);
    setLessonSubject(l.subjectId ?? "");
    setLessonTeacher(l.teacherCharacterId ?? "");
    setLessonType(l.type.toLowerCase());
    setTab("lesson");
    setFormKey((k) => k + 1);
  };
  const saveSchedule = (f: FormData) => {
    const fields = {
      type: str(f, "type"),
      school_years: readYears(f),
      exam_kind: str(f, "type") === "prova" ? str(f, "exam_kind") || "regular" : null,
      subject_id: str(f, "subject") || null,
      teacher_id: professors.find((p) => p.id === str(f, "teacher"))?.user_id ?? null,
      teacher_character_id: str(f, "teacher") || null,
      title: str(f, "title") || null,
      duration_minutes: Number(f.get("duration")),
      max_students: str(f, "max_students") ? Number(f.get("max_students")) : null,
      room: str(f, "room"),
      description: str(f, "description"),
    };
    if (lesson && !duplicate)
      return repo.saveLesson(
        { ...fields, starts_at: schoolDateTime(str(f, "date"), str(f, "time")) },
        lesson.id,
      );
    const dates = batchTimes(str(f, "date"), extraDates, str(f, "time"));
    if (dates.some((date) => Date.parse(date) <= Date.now()))
      throw new Error("Selecione datas e horários futuros.");
    return repo.saveLessons(dates.map((starts_at) => ({ ...fields, starts_at })));
  };
  const exportPlan = (p: LessonPlan, student: boolean) =>
    downloadLessonPlan(p, {
      discipline: d.subjects.find((s) => s.id === p.subject_id)?.name ?? "Sem disciplina",
      teacher: d.teachers.find((t) => t.id === p.teacher_character_id)?.name ?? "Equipe escolar",
      student,
    });
  return (
    <Portal
      area="Gestão Escolar"
      menu={
        <>
          {tabs.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${tab === id ? "bg-gold/10 text-gold ring-1 ring-gold/30" : "text-muted-foreground hover:bg-gold/5 hover:text-foreground"}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </>
      }
    >
      <section className="aurora-management space-y-6">
        <header className={panel}>
          <p className="text-xs uppercase tracking-widest text-gold">Escola</p>
          <h1 className="mt-2 text-3xl md:text-4xl">Gestão Escolar</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Organize aulas, comunicados e seus planejamentos.
          </p>
        </header>

        {tab === "enrollments" && <EnrollmentManagement subjects={eligibleSubjects} />}
        {tab === "gradebook" && (
          <GradebookManagement
            subjects={eligibleSubjects}
            teachers={professors}
            classes={d.classes}
          />
        )}
        {tab === "attendance" && <AcademicManagement mode="attendance" />}
        {tab === "recovery" && <RecoveryManagement />}
        {tab === "calendar" && (
          <div className={panel}>
            <div className="mb-5 flex flex-wrap items-end gap-3">
              <label className="grid w-full gap-2 text-sm sm:w-56">
                <span>Ano do calendário</span>
                <select
                  className={field}
                  style={{ height: "3.25rem", marginTop: 0 }}
                  value={calendarYear}
                  onChange={(e) => setCalendarYear(Number(e.target.value))}
                >
                  <option value={0}>Todos os anos</option>
                  {[1, 2, 3, 4].map((y) => (
                    <option key={y} value={y}>
                      {y}º ano
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex h-13 w-full cursor-pointer items-center gap-3 rounded-xl border border-border bg-background/50 px-4 text-sm transition-colors has-checked:border-gold/60 has-checked:bg-gold/10 sm:w-auto">
                <input
                  className="m-0 h-4 w-4 shrink-0 accent-gold"
                  type="checkbox"
                  checked={mineOnly}
                  onChange={(e) => setMineOnly(e.target.checked)}
                />
                <span className="whitespace-nowrap">Só meus horários</span>
              </label>
            </div>
            <SchoolCalendar
              classes={schedule.filter(
                (l) =>
                  !l.cancelledAt &&
                  (!calendarYear || l.years?.includes(calendarYear)) &&
                  (!mineOnly || l.teacherId === uid),
              )}
              management
            />
            {rosterLesson && (
              <div id="schedule-roster" className="mt-4 rounded-lg border border-border p-4">
                <div className="flex justify-between gap-2">
                  <h3>Inscritos · {d.classes.find((l) => l.id === rosterLesson)?.subject}</h3>
                  <button onClick={() => setRosterLesson(null)}>Fechar</button>
                </div>
                <QueryState loading={roster.isPending} error={roster.error}>
                  {roster.data?.length ? (
                    <ul className="mt-2 space-y-1">
                      {roster.data.map((p) => (
                        <li key={p.character_id}>{p.name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">Nenhum inscrito.</p>
                  )}
                </QueryState>
              </div>
            )}
            <ScheduleManagement
              classes={schedule.filter((l) => own(l.teacherId))}
              subjects={d.subjects}
              busy={busy}
              onEdit={(l) => openLesson(l, false)}
              onDuplicate={(l) => openLesson(l, true)}
              onRoster={(l) => {
                setRosterLesson(l.id);
                window.setTimeout(
                  () =>
                    document
                      .getElementById("schedule-roster")
                      ?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
                  50,
                );
              }}
              onCancel={(l) => {
                if (
                  confirm(
                    "Cancelar a aula? A programação e os inscritos ficarão registrados no histórico da equipe.",
                  )
                )
                  void act(() => repo.cancelClass(l.id));
              }}
            />
          </div>
        )}
        {tab === "lesson" && (
          <form
            key={`lesson-${lesson?.id}-${formKey}`}
            className={`${panel} space-y-4`}
            onSubmit={(e) => submit(e, saveSchedule)}
          >
            <div className="aurora-form-heading flex items-start gap-4 border-b border-border pb-5">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold/10 text-gold">
                <CalendarPlus className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-2xl text-gold">
                  {duplicate
                    ? "Replicar programação"
                    : lesson
                      ? "Editar aula"
                      : "Marcar aula, prova ou evento"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Defina os detalhes, o horário e as vagas. A programação será publicada no
                  calendário escolar.
                </p>
              </div>
            </div>
            <Years
              key={lessonSubject}
              value={lesson?.years}
              allowed={d.subjects.find((s) => s.id === lessonSubject)?.school_years}
            />
            {!a.isStaff && !eligibleSubjects.length && (
              <p className="text-sm text-muted-foreground">
                Solicite à Staff um vínculo com uma disciplina para marcar aulas e provas. Eventos
                sem disciplina continuam disponíveis.
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <Label name="Tipo">
                <select
                  className={field}
                  name="type"
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value)}
                >
                  <option value="aula">Aula</option>
                  <option value="prova">Prova</option>
                  <option value="evento">Evento</option>
                </select>
              </Label>
              {lessonType === "prova" && (
                <Label name="Categoria da prova">
                  <select
                    name="exam_kind"
                    className={field}
                    defaultValue={lesson?.examKind ?? "regular"}
                  >
                    <option value="regular">Prova regular</option>
                    <option value="nom">N.O.M.s</option>
                    <option value="niem">N.I.E.M.s</option>
                  </select>
                </Label>
              )}
              <Label name="Disciplina">
                <select
                  className={field}
                  name="subject"
                  required={lessonType !== "evento"}
                  value={lessonSubject}
                  onChange={(e) => {
                    setLessonSubject(e.target.value);
                    setLessonTeacher("");
                  }}
                >
                  <option value="">
                    {lessonType === "evento" ? "Sem disciplina (evento)" : "Selecione a disciplina"}
                  </option>
                  {eligibleSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Label>
              <Label name="Título (obrigatório em evento sem disciplina)">
                <input
                  name="title"
                  className={field}
                  maxLength={160}
                  defaultValue={lesson?.title ?? ""}
                />
              </Label>
              <Label name="Professor (personagem)">
                <select
                  name="teacher"
                  required={!a.isStaff}
                  className={field}
                  value={lessonTeacher}
                  onChange={(e) => setLessonTeacher(e.target.value)}
                >
                  <option value="">
                    {a.isStaff ? "Não definido" : "Selecione seu personagem"}
                  </option>
                  {eligibleTeachers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {lessonSubject && !eligibleTeachers.length && (
                  <p className="text-xs text-muted-foreground">
                    Nenhum professor vinculado a esta disciplina. Solicite o vínculo à Staff.
                  </p>
                )}
              </Label>
              <Label name="Data (horário de Brasília)">
                <input
                  type="date"
                  name="date"
                  required
                  className={field}
                  defaultValue={duplicate ? "" : lesson?.date}
                />
              </Label>
              <Label name="Horário">
                <input
                  type="time"
                  name="time"
                  required
                  className={field}
                  defaultValue={lesson?.time}
                />
              </Label>
              <Label name="Duração em minutos">
                <input
                  type="number"
                  name="duration"
                  min={5}
                  max={600}
                  required
                  defaultValue={lesson?.duration ?? 60}
                  className={field}
                />
              </Label>
              <Label name="Máximo de alunos">
                <input
                  type="number"
                  name="max_students"
                  min={1}
                  max={500}
                  step={1}
                  className={field}
                  placeholder="Ex.: 15"
                  defaultValue={lesson?.maxStudents ?? ""}
                />
                <span className="block text-xs text-muted-foreground">
                  Deixe em branco para não limitar as vagas.
                </span>
              </Label>
              <Label name="Sala">
                <input name="room" className={field} maxLength={80} defaultValue={lesson?.room} />
              </Label>
            </div>
            {(!lesson || duplicate) && (
              <div className="space-y-2 rounded-xl border border-border p-4">
                <h3 className="font-medium">Repetir em outras datas (opcional)</h3>
                <p className="text-xs text-muted-foreground">
                  Mesmo horário, anos, vagas e conteúdo. Cada data cria uma aula independente com
                  sua própria chamada.
                </p>
                {extraDates.map((date, i) => (
                  <div className="flex gap-2" key={i}>
                    <input
                      aria-label={`Data adicional ${i + 1}`}
                      type="date"
                      required
                      className={field}
                      value={date}
                      onChange={(e) =>
                        setExtraDates((old) => old.map((d, j) => (j === i ? e.target.value : d)))
                      }
                    />
                    <button
                      type="button"
                      className={btnOutline}
                      onClick={() => setExtraDates((old) => old.filter((_, j) => i !== j))}
                    >
                      Remover
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className={btnOutline}
                  disabled={extraDates.length >= 11}
                  onClick={() => setExtraDates((old) => [...old, ""])}
                >
                  + Adicionar data
                </button>
              </div>
            )}
            <Label name="Descrição pública">
              <textarea
                name="description"
                className={field}
                maxLength={4000}
                rows={4}
                defaultValue={lesson?.description}
              />
            </Label>
            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <button disabled={busy} className={btnPrimary}>
                <CalendarPlus className="h-4 w-4" /> Salvar no calendário
              </button>
              <span className="text-xs text-muted-foreground">Visível aos alunos após salvar.</span>
            </div>
            {lesson && (
              <button
                type="button"
                className={btnOutline}
                onClick={() => {
                  setLesson(null);
                  setDuplicate(false);
                  setExtraDates([]);
                  setLessonSubject("");
                  setLessonTeacher("");
                  setLessonType("aula");
                }}
              >
                Cancelar
              </button>
            )}
          </form>
        )}
        {tab === "wall" && (
          <div className="space-y-4">
            <form
              key={`notice-${notice?.id}-${formKey}`}
              className={`${panel} space-y-4`}
              onSubmit={(e) =>
                submit(e, (f) => repo.saveNotice(str(f, "title"), str(f, "body"), notice?.id))
              }
            >
              <h2 className="text-2xl text-gold">
                {notice ? "Editar comunicado" : "Publicar comunicado"}
              </h2>
              <Label name="Título">
                <input
                  required
                  minLength={2}
                  maxLength={160}
                  name="title"
                  className={field}
                  defaultValue={notice?.title}
                />
              </Label>
              <Label name="Mensagem">
                <textarea
                  required
                  name="body"
                  maxLength={10000}
                  className={field}
                  rows={5}
                  defaultValue={notice?.body}
                />
              </Label>
              <button disabled={busy} className={btnPrimary}>
                Publicar no mural
              </button>
              {notice && (
                <button type="button" className={btnOutline} onClick={() => setNotice(null)}>
                  Cancelar
                </button>
              )}
            </form>
            {d.notices.map((n) => (
              <article key={n.id} className={panel}>
                <h3 className="text-xl text-gold">{n.title}</h3>
                <p className="text-xs text-muted-foreground">{n.author}</p>
                <p className="my-3 whitespace-pre-wrap">{n.body}</p>
                {own(n.authorId) && (
                  <>
                    <button className="mr-3 text-gold" onClick={() => setNotice(n)}>
                      Editar
                    </button>
                    <button
                      disabled={busy}
                      className="rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-red-500/10"
                      onClick={() => del(() => repo.deleteNotice(n.id))}
                    >
                      Excluir
                    </button>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
        {tab === "plans" && (
          <QueryState loading={plans.isPending} error={plans.error}>
            <div className="space-y-4">
              <form
                key={`plan-${plan?.id}-${formKey}`}
                className={`${panel} space-y-4`}
                onSubmit={(e) =>
                  submit(e, async (f) => {
                    const characterId = str(f, "teacher_character") || null;
                    const saved = await repo.savePlan(
                      {
                        ...(plan ? {} : { teacher_id: uid }),
                        teacher_character_id: characterId,
                        subject_id: str(f, "subject") || null,
                        title: str(f, "title"),
                        objectives: str(f, "objectives"),
                        content: str(f, "content"),
                        materials: str(f, "materials"),
                        notes: str(f, "notes"),
                      },
                      plan?.id,
                    );
                    try {
                      exportPlan(saved, false);
                    } catch {
                      toast.error("Planejamento salvo. Use Baixar PDF para tentar novamente.");
                    }
                  })
                }
              >
                <h2 className="text-2xl text-gold">
                  {plan ? "Editar planejamento" : "Novo planejamento"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  Rascunhos privados do professor, acessíveis também à Staff. Não aparecem no
                  calendário dos alunos.
                </p>
                <Label name="Professor (personagem)">
                  <select
                    name="teacher_character"
                    className={field}
                    required={!a.isStaff}
                    defaultValue={plan?.teacher_character_id ?? ""}
                  >
                    <option value="">
                      {a.isStaff ? "Equipe escolar" : "Selecione seu personagem"}
                    </option>
                    {professors
                      .filter((p) => p.user_id === (plan?.teacher_id ?? uid))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </Label>
                <Label name="Disciplina">
                  <select name="subject" className={field} defaultValue={plan?.subject_id ?? ""}>
                    <option value="">Sem disciplina</option>
                    {eligibleSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Label>
                <Label name="Título">
                  <input
                    name="title"
                    required
                    minLength={2}
                    maxLength={160}
                    className={field}
                    defaultValue={plan?.title}
                  />
                </Label>
                {(
                  [
                    ["objectives", "Objetivos"],
                    ["content", "Conteúdo e roteiro"],
                    ["materials", "Materiais"],
                    ["notes", "Anotações privadas"],
                  ] as const
                ).map(([k, label]) => (
                  <Label key={k} name={label}>
                    <textarea
                      name={k}
                      maxLength={10000}
                      rows={4}
                      className={field}
                      defaultValue={plan?.[k]}
                    />
                  </Label>
                ))}
                <button disabled={busy} className={btnPrimary}>
                  Salvar e baixar PDF
                </button>
                {plan && (
                  <button type="button" onClick={() => setPlan(null)} className={btnOutline}>
                    Cancelar
                  </button>
                )}
              </form>
              {plans.data?.map((p) => (
                <article key={p.id} className={panel}>
                  <h3 className="text-xl text-gold">{p.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {d.subjects.find((s) => s.id === p.subject_id)?.name ?? "Sem disciplina"} ·{" "}
                    {d.teachers.find((x) => x.id === p.teacher_character_id)?.name ??
                      "Equipe escolar"}
                  </p>
                  <p className="my-3 whitespace-pre-wrap">{p.objectives}</p>
                  <button className="mr-3 text-gold" onClick={() => setPlan(p)}>
                    Abrir / editar
                  </button>
                  <button className="mr-3 text-gold" onClick={() => exportPlan(p, false)}>
                    Baixar PDF privado
                  </button>
                  <button
                    className="mr-3 text-gold"
                    onClick={() => {
                      if (
                        window.confirm(
                          "O material inclui objetivos, conteúdo e materiais, mas não as anotações privadas. Confira se o conteúdo pode ser compartilhado com alunos.",
                        )
                      )
                        exportPlan(p, true);
                    }}
                  >
                    PDF para alunos
                  </button>
                  <button
                    disabled={busy}
                    className="rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-red-500/10"
                    onClick={() => del(() => repo.deletePlan(p.id))}
                  >
                    Excluir
                  </button>
                </article>
              ))}
              {!plans.data?.length && (
                <p className="text-muted-foreground">Nenhum planejamento salvo.</p>
              )}
            </div>
          </QueryState>
        )}
      </section>
    </Portal>
  );
}
