import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { academic } from "@/repositories/academic";
import { schoolRepository } from "@/repositories/school";
import { QueryState, report } from "@/lib/feedback";
import { gradeNames } from "./AcademicDashboard";
import { toast } from "sonner";
const field =
  "aurora-field w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-sm";
const card = "aurora-surface space-y-4 rounded-2xl border border-border bg-card/80 p-6";
export function AcademicManagement({
  mode = "teaching",
}: { mode?: "teaching" | "attendance" | "staff" } = {}) {
  const a = useAuth(),
    uid = a.profile!.id,
    qc = useQueryClient();
  const q = useQuery({
    queryKey: ["academic-directory", uid],
    queryFn: academic.directory,
    enabled: mode !== "attendance",
  });
  const school = useQuery({ queryKey: ["school", uid], queryFn: schoolRepository.load });
  const [lessonId, setLessonId] = useState("");
  const roster = useQuery({
    queryKey: ["lesson-academic-roster", uid, lessonId],
    queryFn: () => academic.lessonRoster(lessonId),
    enabled: mode === "attendance" && !!lessonId,
    retry: false,
  });
  const [busy, setBusy] = useState(false);
  const submit =
    (fn: (f: FormData) => Promise<unknown>) => async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (busy) return;
      const f = new FormData(e.currentTarget);
      setBusy(true);
      try {
        await fn(f);
        await qc.invalidateQueries({ queryKey: ["academic-directory"] });
        await qc.invalidateQueries({ queryKey: ["academic"] });
        await qc.invalidateQueries({ queryKey: ["academic-records"] });
        await qc.invalidateQueries({ queryKey: ["lesson-academic-roster"] });
        await qc.invalidateQueries({ queryKey: ["weekly-recovery"] });
        toast.success("Registro salvo.");
      } catch (e) {
        report(e);
      } finally {
        setBusy(false);
      }
    };
  if (mode === "staff" && !a.isStaff) return <p>Área exclusiva da Staff.</p>;
  if ((mode !== "attendance" && (q.isPending || q.error)) || school.isPending || school.error)
    return (
      <QueryState
        loading={(mode !== "attendance" && q.isPending) || school.isPending}
        error={(mode !== "attendance" ? q.error : null) ?? school.error}
      >
        {null}
      </QueryState>
    );
  const students = q.data ?? [];
  const lessons = school.data!.classes.filter(
    (l) => l.type !== "Evento" && (a.isStaff || l.teacherId === uid),
  );
  const chosen = lessons.find((l) => l.id === lessonId);
  const finished = !!chosen && Date.parse(chosen.startsAt) + chosen.duration * 60000 <= Date.now();
  const str = (f: FormData, k: string) => String(f.get(k) ?? "");
  const student = (hasHouse = false) => (
    <label className="block space-y-2 text-sm">
      Personagem
      <select className={field} name="character" required>
        <option value="">Selecionar</option>
        {students
          .filter((c) => !hasHouse || c.house_id)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.school_year}º ano
            </option>
          ))}
      </select>
    </label>
  );
  return (
    <div className="aurora-management grid items-start gap-5 lg:grid-cols-2">
      {mode === "attendance" && (
        <>
          <section className={`${card} lg:col-span-2`}>
            <h2 className="text-xl">Chamada e notas de prova</h2>
            <p className="text-sm text-muted-foreground">
              Selecione uma aula para validar a presença dos inscritos. Notas somente em provas,
              após o término.
            </p>
            <label className="block space-y-2 text-sm">
              Aula ou prova
              <select
                className={field}
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
              >
                <option value="">Selecionar</option>
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.type} · {l.subject} · {l.date} {l.time} · {l.professor} · {l.registeredCount}{" "}
                    inscrito(s)
                  </option>
                ))}
              </select>
            </label>
            {!lessons.length && (
              <p className="text-sm text-muted-foreground">
                Nenhuma aula ou prova disponível para sua conta. Cadastre uma aula com seu
                personagem professor primeiro.
              </p>
            )}
            {!chosen && lessons.length > 0 && (
              <p className="text-sm text-muted-foreground">
                Escolha uma aula acima para abrir a lista de inscritos.
              </p>
            )}
            {chosen && (
              <div className="rounded-xl bg-background/40 p-4 space-y-2">
                <h3 className="text-lg">{chosen.subject}</h3>
                <p className="text-sm text-muted-foreground">
                  {chosen.date} · {chosen.time} · {chosen.professor} · {chosen.duration} min
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["Presentes", "presente"],
                    ["Ausentes", "ausente"],
                    ["Pendentes", null],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-border p-3 text-center">
                      <p className="text-xl text-gold">
                        {roster.data?.filter((r) => r.attendance === value).length ?? "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {chosen && !finished && (
              <p className="text-sm text-gold">
                A chamada e as notas ficam disponíveis após o término.
              </p>
            )}
            {chosen && (
              <QueryState loading={roster.isPending} error={roster.error}>
                {!roster.data?.length && <p>Nenhum personagem inscrito.</p>}
                {roster.data?.map((row) => (
                  <div
                    key={row.character_id}
                    className="rounded-xl border border-border bg-background/40 p-4 space-y-3"
                  >
                    <p className="font-medium">{row.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.attendance
                        ? `Presença: ${row.attendance}`
                        : "Presença ainda não validada"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(["presente", "ausente"] as const).map((value) => (
                        <button
                          key={value}
                          type="button"
                          disabled={busy || !finished}
                          className={`aurora-action ${row.attendance === value ? "ring-1 ring-gold" : ""}`}
                          onClick={() => {
                            if (busy) return;
                            setBusy(true);
                            void academic
                              .attendance(lessonId, row.character_id, value)
                              .then(async () => {
                                await qc.invalidateQueries({
                                  queryKey: ["lesson-academic-roster"],
                                });
                                await qc.invalidateQueries({ queryKey: ["academic-records"] });
                                toast.success("Presença validada.");
                              })
                              .catch(report)
                              .finally(() => setBusy(false));
                          }}
                        >
                          {value === "presente" ? "Presente" : "Ausente"}
                        </button>
                      ))}
                    </div>
                    {chosen.type === "Prova" && (
                      <form
                        key={`${row.character_id}-${row.grade}`}
                        className="space-y-2"
                        onSubmit={submit((f) =>
                          academic.examGrade(lessonId, row.character_id, str(f, "grade")),
                        )}
                      >
                        <label className="block text-sm">
                          Nota da prova
                          <select
                            name="grade"
                            className={field}
                            defaultValue={row.grade ?? ""}
                            required
                            disabled={!finished || busy}
                          >
                            <option value="">Selecionar nota</option>
                            {Object.entries(gradeNames).map(([k, v]) => (
                              <option key={k} value={k}>
                                {k} — {v}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button className="aurora-action" disabled={!finished || busy}>
                          Salvar nota
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </QueryState>
            )}
          </section>
        </>
      )}
      {mode === "teaching" && (
        <>
          <form
            className={card}
            onSubmit={submit((f) => {
              if (!confirm("Registrar esta alteração de pontos?"))
                return Promise.reject(new Error("Operação cancelada"));
              return academic.award(str(f, "character"), Number(f.get("points")), str(f, "reason"));
            })}
          >
            <h2 className="text-xl">Pontos das casas</h2>
            {student(true)}
            <label className="block space-y-2 text-sm">
              Pontos (negativo para retirar)
              <input className={field} name="points" type="number" min={-100} max={100} required />
            </label>
            <label className="block space-y-2 text-sm">
              Motivo
              <textarea className={field} name="reason" required minLength={2} maxLength={500} />
            </label>
            <button disabled={busy} className="aurora-action">
              Registrar pontos
            </button>
          </form>
        </>
      )}
      {mode === "staff" && a.isStaff && (
        <>
          <form
            className={card}
            onSubmit={submit((f) =>
              academic.register(
                str(f, "discord"),
                str(f, "name"),
                Number(f.get("age")),
                Number(f.get("year")),
              ),
            )}
          >
            <h2 className="text-xl">Cadastrar personagem adicional</h2>
            <p>Conta já admitida; máximo de três personagens.</p>
            <label className="block space-y-2 text-sm">
              ID Discord
              <input className={field} name="discord" pattern="[0-9]{17,20}" required />
            </label>
            <label className="block space-y-2 text-sm">
              Nome do personagem
              <input name="name" className={field} required minLength={2} maxLength={100} />
            </label>
            <label className="block space-y-2 text-sm">
              Idade
              <input name="age" className={field} type="number" min={1} max={200} required />
            </label>
            <label className="block space-y-2 text-sm">
              Ano escolar
              <input
                name="year"
                className={field}
                type="number"
                min={1}
                max={7}
                defaultValue={1}
                required
              />
            </label>
            <button className="aurora-action" disabled={busy}>
              Cadastrar
            </button>
          </form>
          <form
            className={card}
            onSubmit={submit((f) => academic.year(str(f, "character"), Number(f.get("year"))))}
          >
            <h2 className="text-xl">Progressão acadêmica</h2>
            {student()}
            <label className="block space-y-2 text-sm">
              Novo ano
              <input className={field} name="year" type="number" min={1} max={7} required />
            </label>
            <button className="aurora-action" disabled={busy}>
              Atualizar ano
            </button>
          </form>
          <form
            className={card}
            onSubmit={submit((f) => {
              if (!confirm("Liberar vínculo da casa para nova confirmação?"))
                return Promise.resolve();
              return academic.resetHouse(str(f, "character"));
            })}
          >
            <h2 className="text-xl">Corrigir vínculo de casa</h2>
            <p>
              Libera o vínculo para que o aluno confirme a casa correta entre os cargos verificados.
              Não altera pontos anteriores nem cargos do Discord.
            </p>
            {student(true)}
            <button className="aurora-action" disabled={busy}>
              Liberar vínculo
            </button>
          </form>
        </>
      )}
    </div>
  );
}
