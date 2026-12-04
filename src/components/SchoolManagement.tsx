import { downloadLessonPlan } from "@/services/plan-pdf";
import { schoolDateTime } from "@/services/schedule";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { schoolRepository as repo } from "@/repositories";
import { QueryState, report } from "@/lib/feedback";
import { SchoolCalendar } from "./SchoolCalendar";
import { btnPrimary, btnOutline } from "@/lib/ui";
import type { LessonPlan, SchoolClass, SchoolSubject, SchoolNotice } from "@/lib/models";
import { toast } from "sonner";
const field =
  "w-full rounded-sm border border-border bg-background/50 p-3 text-sm outline-none focus:border-gold";
const panel = "rounded-sm border border-border bg-card/70 p-4 md:p-6";
function Label({ name, children }: { name: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs uppercase tracking-wider text-gold">{name}</span>
      {children}
    </label>
  );
}
export function SchoolManagement() {
  const a = useAuth();
  const uid = a.profile!.id;
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["school", uid], queryFn: repo.load });
  const plans = useQuery({ queryKey: ["plans", uid], queryFn: repo.plans });
  const [tab, setTab] = useState("calendar");
  const [busy, setBusy] = useState(false);
  const [lesson, setLesson] = useState<SchoolClass | null>(null);
  const [subject, setSubject] = useState<SchoolSubject | null>(null);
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
      ]);
      toast.success("Alteração salva.");
      if (reset) {
        setLesson(null);
        setSubject(null);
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
    ["calendar", "Cronograma"],
    ["lesson", "Marcar aula"],
    ["subjects", "Disciplinas"],
    ["wall", "Mural"],
    ["plans", "Planejamento de aulas"],
  ];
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
  const own = (id: string | null) => a.isStaff || id === uid;
  const exportPlan = (p: LessonPlan, student: boolean) =>
    downloadLessonPlan(p, {
      discipline: d.subjects.find((s) => s.id === p.subject_id)?.name ?? "Sem disciplina",
      teacher: d.teachers.find((t) => t.id === p.teacher_character_id)?.name ?? "Equipe escolar",
      student,
    });
  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-8">
      <header className={panel}>
        <p className="text-xs uppercase tracking-widest text-gold">Escola</p>
        <h1 className="mt-2 text-3xl md:text-4xl">Gestão Escolar</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Organize aulas, disciplinas, comunicados e seus planejamentos.
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id!)}
            className={`border border-border px-4 py-3 text-sm ${tab === id ? "bg-gold/10 text-gold" : "text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "calendar" && (
        <div className={panel}>
          <SchoolCalendar classes={d.classes} management />
          <div className="mt-6 space-y-3">
            {d.classes
              .filter((l) => own(l.teacherId))
              .map((l) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-border p-3"
                >
                  <span>
                    {l.date} · {l.time} · {l.subject} · {l.professor}
                  </span>
                  <div>
                    <button
                      className="px-3 text-gold"
                      onClick={() => {
                        setLesson(l);
                        setTab("lesson");
                      }}
                    >
                      Editar
                    </button>
                    <button
                      disabled={busy}
                      className="text-red-300"
                      onClick={() => del(() => repo.deleteClass(l.id))}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
      {tab === "lesson" && (
        <form
          key={`lesson-${lesson?.id}-${formKey}`}
          className={`${panel} space-y-4`}
          onSubmit={(e) =>
            submit(e, (f) =>
              repo.saveLesson(
                {
                  type: str(f, "type"),
                  subject_id: str(f, "subject") || null,
                  teacher_id: professors.find((p) => p.id === str(f, "teacher"))?.user_id ?? null,
                  teacher_character_id: str(f, "teacher") || null,
                  title: str(f, "title") || null,
                  starts_at: schoolDateTime(str(f, "date"), str(f, "time")),
                  duration_minutes: Number(f.get("duration")),
                  room: str(f, "room"),
                  description: str(f, "description"),
                },
                lesson?.id,
              ),
            )
          }
        >
          <h2 className="text-2xl text-gold">
            {lesson ? "Editar aula" : "Marcar aula, prova ou evento"}
          </h2>
          {!a.isStaff && !eligibleSubjects.length && (
            <p className="text-sm text-muted-foreground">
              Solicite à Staff um vínculo com uma disciplina para marcar aulas e provas. Eventos sem
              disciplina continuam disponíveis.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Label name="Tipo">
              <select
                className={field}
                name="type"
                defaultValue={lesson?.type.toLowerCase() ?? "aula"}
              >
                <option value="aula">Aula</option>
                <option value="prova">Prova</option>
                <option value="evento">Evento</option>
              </select>
            </Label>
            <Label name="Disciplina">
              <select className={field} name="subject" defaultValue={lesson?.subjectId ?? ""}>
                <option value="">Sem disciplina (evento)</option>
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
                defaultValue={lesson?.teacherCharacterId ?? ""}
              >
                <option value="">{a.isStaff ? "Não definido" : "Selecione seu personagem"}</option>
                {professors
                  .filter((p) => a.isStaff || p.user_id === uid)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </Label>
            <p className="text-xs text-muted-foreground">
              O personagem precisa estar vinculado à disciplina escolhida.
            </p>
            <Label name="Data (horário de Brasília)">
              <input
                type="date"
                name="date"
                required
                className={field}
                defaultValue={lesson?.date}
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
            <Label name="Sala">
              <input name="room" className={field} maxLength={80} defaultValue={lesson?.room} />
            </Label>
          </div>
          <Label name="Descrição pública">
            <textarea
              name="description"
              className={field}
              maxLength={4000}
              rows={4}
              defaultValue={lesson?.description}
            />
          </Label>
          <button disabled={busy} className={btnPrimary}>
            Salvar no calendário
          </button>
          {lesson && (
            <button type="button" className={btnOutline} onClick={() => setLesson(null)}>
              Cancelar edição
            </button>
          )}
        </form>
      )}
      {tab === "subjects" && (
        <div className="space-y-4">
          <form
            key={`subject-${subject?.id}-${formKey}`}
            className={`${panel} space-y-4`}
            onSubmit={(e) =>
              submit(e, (f) =>
                subject
                  ? repo.updateSubject(subject.id, str(f, "name"), str(f, "description"))
                  : repo.createSubject(str(f, "name"), str(f, "description")),
              )
            }
          >
            <h2 className="text-2xl text-gold">
              {subject ? "Editar disciplina" : "Nova disciplina"}
            </h2>
            <Label name="Nome">
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                className={field}
                defaultValue={subject?.name}
              />
            </Label>
            <Label name="Descrição">
              <textarea
                name="description"
                maxLength={2000}
                className={field}
                defaultValue={subject?.description}
              />
            </Label>
            <button disabled={busy} className={btnPrimary}>
              Salvar disciplina
            </button>
            {subject && (
              <button type="button" onClick={() => setSubject(null)} className={btnOutline}>
                Cancelar
              </button>
            )}
          </form>
          {d.subjects.map((s) => (
            <article key={s.id} className={panel}>
              <h3 className="text-xl text-gold">{s.name}</h3>
              <p className="text-sm text-muted-foreground">{s.description}</p>
              <p className="my-3 text-sm">{s.professor}</p>
              {(a.isStaff || s.created_by === uid || s.teacherIds.includes(uid)) && (
                <button className="mr-3 text-gold" onClick={() => setSubject(s)}>
                  Editar
                </button>
              )}
              {a.isStaff && (
                <>
                  <button
                    disabled={busy}
                    className="text-red-300"
                    onClick={() => del(() => repo.deleteSubject(s.id))}
                  >
                    Excluir
                  </button>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {s.teacherCharacterIds.map((id) => (
                      <button
                        key={id}
                        disabled={busy}
                        onClick={() => del(() => repo.unlinkTeacher(s.id, id))}
                        className="border border-border p-2 text-xs"
                      >
                        {d.teachers.find((p) => p.id === id)?.name ?? "Personagem anterior"} ×
                      </button>
                    ))}
                  </div>
                  <form
                    className="mt-3 flex flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const id = String(new FormData(e.currentTarget).get("teacher"));
                      const teacher = professors.find((p) => p.id === id);
                      if (teacher)
                        void act(() => repo.linkTeacher(s.id, teacher.user_id, teacher.id));
                    }}
                  >
                    <select required name="teacher" className={`${field} max-w-xs`}>
                      <option value="">Vincular professor</option>
                      {professors
                        .filter((p) => !s.teacherCharacterIds.includes(p.id))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <button disabled={busy} className={btnOutline}>
                      Vincular
                    </button>
                  </form>
                </>
              )}
            </article>
          ))}
          {!d.subjects.length && (
            <p className="text-muted-foreground">Nenhuma disciplina cadastrada.</p>
          )}
        </div>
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
                    className="text-red-300"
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
                  className="text-red-300"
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
  );
}
