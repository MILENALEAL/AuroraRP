import { Years } from "./Years";
import { readYears } from "@/services/years";
import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { schoolRepository as repo } from "@/repositories";
import { QueryState, report } from "@/lib/feedback";
import { btnPrimary, btnOutline } from "@/lib/ui";
import type { SchoolSubject } from "@/lib/models";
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
export function SubjectManagement() {
  const a = useAuth();
  const qc = useQueryClient();
  const allowed = !!a.profile && a.isStaff && !a.isBanned;
  const q = useQuery({ queryKey: ["school", a.profile?.id], queryFn: () => repo.load(), enabled: allowed });
  const [subject, setSubject] = useState<SchoolSubject | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const d = q.data;
  const act = async (fn: () => Promise<unknown>, reset = false) => {
    if (!allowed || busy) return;
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: ["school"] });
      await qc.invalidateQueries({ queryKey: ["subject-enrollment"] });
      await qc.invalidateQueries({ queryKey: ["subject-roster"] });
      toast.success("Alteração salva.");
      if (reset) {
        setSubject(null);
        setFormKey((k) => k + 1);
      }
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const del = (fn: () => Promise<unknown>) => {
    if (allowed && window.confirm("Excluir este registro? Esta ação não pode ser desfeita."))
      void act(fn);
  };
  const submit = (e: FormEvent<HTMLFormElement>, fn: (f: FormData) => Promise<unknown>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void act(() => fn(f), true);
  };
  const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
  if (!allowed) return <p role="alert">Área exclusiva da Staff.</p>;
  if (!d || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  const professors = d.teachers.filter((p) => p.active);
  return (
    <div className="space-y-4">
      <form
        key={`subject-${subject?.id}-${formKey}`}
        className={`${panel} space-y-4`}
        onSubmit={(e) =>
          submit(e, (f) =>
            subject
              ? repo.updateSubject(
                  subject.id,
                  str(f, "name"),
                  str(f, "description"),
                  readYears(f),
                  f.get("requires_enrollment") === "on",
                )
              : repo.createSubject(
                  str(f, "name"),
                  str(f, "description"),
                  readYears(f),
                  f.get("requires_enrollment") === "on",
                ),
          )
        }
      >
        <h2 className="text-2xl text-gold">{subject ? "Editar disciplina" : "Nova disciplina"}</h2>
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
        <Years value={subject?.school_years} />
        <label className="flex gap-3 items-start text-sm rounded-xl border border-border p-3">
          <input
            type="checkbox"
            name="requires_enrollment"
            defaultChecked={subject?.requires_enrollment}
            className="mt-1 accent-gold"
          />
          <span>
            Optativa / matrícula individual
            <small className="block text-muted-foreground">
              Somente alunos matriculados no ano compatível verão esta disciplina e suas aulas.
              Desmarcada: todos os alunos dos anos escolhidos.
            </small>
          </span>
        </label>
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
          <p className="text-sm text-muted-foreground">
            {s.school_years?.map((y) => y + "º ano").join(" · ")} ·{" "}
            {s.requires_enrollment ? "Matrícula individual" : "Obrigatória"}
          </p>
          <p className="text-sm text-muted-foreground">{s.description}</p>
          <p className="my-3 text-sm">{s.professor}</p>
          <button className="mr-3 text-gold" onClick={() => setSubject(s)}>
            Editar
          </button>
          <button
            disabled={busy}
            className="rounded-lg px-3 py-2 text-sm text-red-300 hover:bg-red-500/10"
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
                className="rounded-xl border border-border p-2 text-xs"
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
              if (teacher) void act(() => repo.linkTeacher(s.id, teacher.user_id, teacher.id));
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
        </article>
      ))}
      {!d.subjects.length && (
        <p className="text-muted-foreground">Nenhuma disciplina cadastrada.</p>
      )}
    </div>
  );
}
