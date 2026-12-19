import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, GraduationCap } from "lucide-react";
import { coreSubjects, electiveSubjects, careers, curriculum } from "@/content/curriculum";
import { db, result } from "@/repositories/api";
import type { Character, AcademicRecord } from "@/repositories/academic";
import type { SchoolClass } from "@/lib/models";
import { QueryState, report } from "@/lib/feedback";
import { toast } from "sonner";
import { attendancePercentage } from "@/services/academic-rules";

const card = "aurora-surface rounded-2xl border border-border bg-card p-5 space-y-4";
const field = "aurora-field w-full rounded-xl border border-border bg-background/50 p-3 text-sm";
type Internship = {
  character_id: string;
  career: string;
  supervisor: string;
  status: string;
  notes: string;
  graduated_at: string | null;
};
const internships = () =>
  result(db().from("school_internships").select("*")).then((x) => x as Internship[]);
const statusNames: Record<string, string> = {
  pending: "Em acompanhamento",
  approved: "Aprovado",
  rejected: "Reprovado",
};
export function StudentCurriculum({
  character,
  records,
  classes,
}: {
  character: Character;
  records: AcademicRecord[];
  classes: Pick<SchoolClass, "id" | "discipline" | "examKind">[];
}) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const electives = useQuery({
    queryKey: ["electives", character.id],
    queryFn: () =>
      result(
        db().from("student_electives").select("subject_name").eq("character_id", character.id),
      ),
  });
  const internship = useQuery({
    queryKey: ["internship", character.id],
    queryFn: () =>
      result(
        db().from("school_internships").select("*").eq("character_id", character.id).maybeSingle(),
      ).then((x) => x as Internship | null),
    enabled: character.school_year === 4,
  });
  const [choices, setChoices] = useState<string[] | null>(null);
  const selected = choices ?? (electives.data ?? []).map((x) => String(x.subject_name));
  const info = curriculum.find((x) => x.year === character.school_year);
  const passed = (kind: "nom" | "niem") => [
    ...new Set(
      records
        .filter((r) => r.score !== null && r.score >= 8)
        .flatMap((r) => {
          const l = classes.find((c) => c.id === r.lesson_id);
          return l?.examKind === kind ? [l.discipline] : [];
        }),
    ),
  ];
  const save = async () => {
    setBusy(true);
    try {
      await result(
        db().rpc("set_student_electives", { p_character: character.id, p_subjects: selected }),
      );
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["electives", character.id] }),
        qc.invalidateQueries({ queryKey: ["school"] }),
        qc.invalidateQueries({ queryKey: ["subject-enrollment"] }),
      ]);
      setChoices(null);
      toast.success("Optativas salvas.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={card}>
      <div className="flex items-center gap-3">
        <GraduationCap className="h-6 w-6 text-gold" />
        <div>
          <p className="text-xs uppercase tracking-widest text-gold">Sua formação</p>
          <h3 className="text-xl">
            {info
              ? `${info.year}º ano · ${info.title}`
              : "Ano anterior à nova grade — consulte a Staff"}
          </h3>
        </div>
      </div>
      {info && <p className="text-sm text-muted-foreground">{info.criteria}</p>}
      {character.school_year === 1 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {[...coreSubjects, "Voo"].map((s) => (
            <div key={s} className="rounded-xl border border-border p-3 text-sm">
              {s} <span className="text-xs text-gold">· Obrigatória</span>
            </div>
          ))}
        </div>
      )}
      {character.school_year === 2 && (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            {coreSubjects.map((s) => (
              <div key={s} className="rounded-xl border border-border p-3 text-sm">
                {s} <span className="text-xs text-gold">· Obrigatória</span>
              </div>
            ))}
          </div>
          <h4 className="text-gold">Escolha duas optativas</h4>
          <p className="text-sm text-muted-foreground">
            Acesse as disciplinas habilitadas abaixo. Uma matrícula ou desmatrícula registrada pela
            equipe tem prioridade sobre estas escolhas.
          </p>
          <QueryState loading={electives.isPending} error={electives.error}>
            <div className="grid gap-2 sm:grid-cols-2">
              {electiveSubjects.map((s) => (
                <label
                  key={s}
                  className="flex gap-2 items-center rounded-xl border border-border p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(s)}
                    disabled={(!selected.includes(s) && selected.length >= 2) || busy}
                    onChange={(e) =>
                      setChoices(
                        e.target.checked ? [...selected, s] : selected.filter((x) => x !== s),
                      )
                    }
                  />
                  {s}
                </label>
              ))}
            </div>
            <button
              type="button"
              className="aurora-action mt-3"
              disabled={busy || selected.length !== 2}
              onClick={() => void save()}
            >
              Salvar optativas ({selected.length}/2)
            </button>
          </QueryState>
        </>
      )}
      {character.school_year === 3 && (
        <div className="space-y-3">
          <h4 className="text-gold">Disciplinas qualificadas pelos N.O.M.s</h4>
          {passed("nom").length ? (
            passed("nom").map((s) => (
              <p key={s} className="rounded-xl border border-border p-3">
                {s}
              </p>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma nota numérica ≥ 8 em N.O.M.s registrada.
            </p>
          )}
          <h4 className="text-gold">
            N.I.E.M.s · {passed("niem").length}/5 disciplinas com nota ≥ 8
          </h4>
          <p className="text-sm text-muted-foreground">
            A Staff confirma as matérias obrigatórias da carreira e os demais requisitos.
          </p>
        </div>
      )}
      {character.school_year === 4 && (
        <QueryState loading={internship.isPending} error={internship.error}>
          {internship.data ? (
            <div className="rounded-xl border border-border p-4 space-y-2">
              <p className="text-gold">
                {internship.data.career} · {statusNames[internship.data.status]}
              </p>
              <p>Supervisor: {internship.data.supervisor}</p>
              <p className="text-sm whitespace-pre-wrap">{internship.data.notes}</p>
              {internship.data.graduated_at && (
                <p className="flex gap-2 items-center text-gold">
                  <Award className="h-5 w-5" /> Graduação concluída ·{" "}
                  {new Date(internship.data.graduated_at).toLocaleDateString("pt-BR")}
                </p>
              )}
            </div>
          ) : (
            <p>Seu estágio ainda não foi cadastrado pela Staff.</p>
          )}
        </QueryState>
      )}
    </div>
  );
}
export function InternshipManagement({
  students,
}: {
  students: Pick<Character, "id" | "name" | "school_year">[];
}) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["internships-staff"], queryFn: internships });
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const existing = q.data?.find((x) => x.character_id === id);
  return (
    <section className={card}>
      <h2 className="text-xl">Estágio e graduação</h2>
      <p className="text-sm text-muted-foreground">
        Somente personagens do quarto ano. Aprovar a avaliação prática registra a conclusão da
        graduação.
      </p>
      <select className={field} value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">Selecione o aluno</option>
        {students
          .filter((x) => x.school_year === 4)
          .map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
      </select>
      <QueryState loading={q.isPending} error={q.error}>
        {id && (
          <form
            key={`${id}-${existing?.status ?? "new"}`}
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              const f = new FormData(e.currentTarget);
              if (
                f.get("status") === "approved" &&
                !confirm("Confirmar aprovação no estágio e conclusão da graduação?")
              )
                return;
              setBusy(true);
              void result(
                db().rpc("save_school_internship", {
                  p_character: id,
                  p_career: String(f.get("career")),
                  p_supervisor: String(f.get("supervisor")),
                  p_status: String(f.get("status")),
                  p_notes: String(f.get("notes")),
                }),
              )
                .then(async () => {
                  await qc.invalidateQueries({ queryKey: ["internships-staff"] });
                  toast.success("Estágio atualizado.");
                })
                .catch(report)
                .finally(() => setBusy(false));
            }}
          >
            <label className="block text-sm space-y-1">
              Carreira
              <select
                className={field}
                name="career"
                defaultValue={existing?.career ?? ""}
                required
              >
                <option value="">Selecionar carreira</option>
                {careers.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm space-y-1">
              Supervisor
              <input
                className={field}
                name="supervisor"
                defaultValue={existing?.supervisor ?? ""}
                required
                minLength={2}
                maxLength={100}
              />
            </label>
            <label className="block text-sm space-y-1">
              Resultado
              <select className={field} name="status" defaultValue={existing?.status ?? "pending"}>
                <option value="pending">Em acompanhamento</option>
                <option value="approved">Aprovado</option>
                <option value="rejected">Reprovado</option>
              </select>
            </label>
            <label className="block text-sm space-y-1">
              Avaliação prática / observações
              <textarea
                className={field}
                name="notes"
                defaultValue={existing?.notes ?? ""}
                maxLength={4000}
              />
            </label>
            <button disabled={busy} className="aurora-action">
              Salvar estágio
            </button>
          </form>
        )}
      </QueryState>
    </section>
  );
}

type ProgressionRow = {
  lesson_id: string;
  subject_name: string;
  exam_kind: string | null;
  score: number | null;
  grade: string | null;
  attendance: string | null;
  starts_at: string;
};
export function ProgressionEvidence({ characterId }: { characterId: string }) {
  const q = useQuery({
    queryKey: ["progression-evidence", characterId],
    queryFn: () =>
      result(db().rpc("aurora_progression_results", { p_character: characterId })).then(
        (x) => x as ProgressionRow[],
      ),
  });
  const elect = useQuery({
    queryKey: ["progression-electives", characterId],
    queryFn: () =>
      result(db().from("student_electives").select("subject_name").eq("character_id", characterId)),
  });
  const rows = q.data ?? [];
  const attendance = attendancePercentage(rows);
  const qualified = (kind: string) => [
    ...new Set(
      rows
        .filter((x) => x.exam_kind === kind && x.score !== null && x.score >= 8)
        .map((x) => x.subject_name),
    ),
  ];
  return (
    <div className="rounded-xl border border-border bg-background/30 p-4 space-y-3">
      <QueryState loading={q.isPending || elect.isPending} error={q.error ?? elect.error}>
        <h3 className="text-gold">Evidências para revisão</h3>
        <p className="text-sm">
          Frequência registrada: {attendance === null ? "Sem chamadas validadas" : `${attendance}%`}{" "}
          · {qualified("niem").length}/5 N.I.E.M.s com nota ≥ 8
        </p>
        <p className="text-sm">
          Optativas:{" "}
          {(elect.data ?? []).map((x) => String(x.subject_name)).join(" · ") || "Não registradas"}
        </p>
        <p className="text-sm">N.O.M.s qualificados: {qualified("nom").join(" · ") || "Nenhum"}</p>
        <div className="max-h-64 overflow-y-auto space-y-1">
          {rows
            .filter((x) => x.grade !== null)
            .map((x) => (
              <p key={x.lesson_id} className="rounded-lg border border-border px-3 py-2 text-sm">
                {x.subject_name} ·{" "}
                {x.exam_kind === "nom" ? "N.O.M.s" : x.exam_kind === "niem" ? "N.I.E.M.s" : "Prova"}{" "}
                · {x.score === null ? "Conceito anterior" : `${x.score}/10`} ({x.grade})
              </p>
            ))}
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" required className="mt-1" /> Conferi as notas, a frequência, as
          atividades e as disciplinas exigidas para esta mudança de ano.
        </label>
      </QueryState>
    </div>
  );
}
