import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { schoolRepository as repo } from "@/repositories/school";
import { QueryState, report } from "@/lib/feedback";
import type { SchoolSubject } from "@/lib/models";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { btnOutline, btnPrimary } from "@/lib/ui";

const field = "aurora-field w-full rounded-xl border border-border bg-background/50 p-3 text-sm";
export function EnrollmentManagement({ subjects }: { subjects: SchoolSubject[] }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const optional = subjects.filter((s) => s.is_active && s.requires_enrollment);
  const [subject, setSubject] = useState("");
  const [year, setYear] = useState(0);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState("");
  const chosen = optional.find((x) => x.id === subject);
  const q = useQuery({
    queryKey: ["subject-roster", profile?.id, subject, year],
    queryFn: () => repo.subjectRoster(subject, year),
    enabled: !!chosen?.school_years?.includes(year),
  });
  const change = async (id: string, enrolled: boolean) => {
    if (busy) return;
    if (
      !enrolled &&
      !confirm("Encerrar a matrícula? As chamadas e notas já registradas permanecem.")
    )
      return;
    setBusy(id);
    try {
      await repo.setEnrollment(subject, id, enrolled);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["subject-roster"] }),
        qc.invalidateQueries({ queryKey: ["subject-enrollment"] }),
        qc.invalidateQueries({ queryKey: ["school"] }),
        qc.invalidateQueries({ queryKey: ["grade-roster"] }),
        qc.invalidateQueries({ queryKey: ["late-candidates"] }),
      ]);
      toast.success(enrolled ? "Aluno matriculado." : "Matrícula encerrada.");
    } catch (e) {
      report(e);
    } finally {
      setBusy("");
    }
  };
  return (
    <section className="aurora-surface rounded-2xl border border-border bg-card/70 p-5 space-y-4">
      <h2 className="text-2xl text-gold">Matrículas por disciplina</h2>
      <p className="text-sm text-muted-foreground">
        As obrigatórias são liberadas pelo ano. Nas optativas, escolha os alunos da turma. A
        matrícula é válida para o ano acadêmico atual do personagem.
      </p>
      {!optional.length ? (
        <p>
          Nenhuma optativa vinculada. Em Staff → Disciplinas, configure os anos e a opção “Optativa
          / matrícula individual”.
        </p>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              Disciplina
              <select
                className={field}
                value={subject}
                disabled={!!busy}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setYear(0);
                  setSearch("");
                }}
              >
                <option value="">Selecione</option>
                {optional.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm">
              Ano
              <select
                className={field}
                value={year}
                disabled={!chosen || !!busy}
                onChange={(e) => {
                  setYear(Number(e.target.value));
                  setSearch("");
                }}
              >
                <option value={0}>Selecione</option>
                {chosen?.school_years?.map((y) => (
                  <option key={y} value={y}>
                    {y}º ano
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!!chosen?.school_years?.includes(year) && (
            <QueryState loading={q.isPending} error={q.error}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gold">
                  {q.data?.filter((r) => r.enrolled).length ?? 0} matriculado(s) de{" "}
                  {q.data?.length ?? 0}
                </p>
                <input
                  aria-label="Buscar aluno"
                  className={`${field} max-w-sm`}
                  placeholder="Buscar pelo nome…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="max-h-[32rem] overflow-y-auto space-y-2">
                {(q.data ?? [])
                  .filter((r) =>
                    r.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
                  )
                  .map((r) => (
                    <div
                      key={r.character_id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3"
                    >
                      <div>
                        <p>{r.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.enrolled ? "Matriculado" : "Não matriculado"}
                          {r.manual ? " · Equipe" : r.enrolled ? " · Escolha do aluno" : ""}
                        </p>
                      </div>
                      <button
                        disabled={!!busy}
                        className={r.enrolled ? btnOutline : btnPrimary}
                        onClick={() => void change(r.character_id, !r.enrolled)}
                      >
                        {r.enrolled ? "Encerrar matrícula" : "Matricular"}
                      </button>
                    </div>
                  ))}
                {!q.data?.length && <p>Nenhum aluno disponível neste ano.</p>}
              </div>
            </QueryState>
          )}
        </>
      )}
    </section>
  );
}
