import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { academic } from "@/repositories/academic";
import { useAuth } from "@/lib/auth";
import type { SchoolSubject, SchoolClass, TeacherCharacter } from "@/lib/models";
import { QueryState, report } from "@/lib/feedback";
import { schoolDate } from "@/services/schedule";
import { gradeForScore } from "@/content/curriculum";
import { toast } from "sonner";
import { btnPrimary, btnOutline } from "@/lib/ui";

const field = "aurora-field w-full rounded-xl border border-border bg-background/50 p-3 text-sm";
const card = "aurora-surface rounded-2xl border border-border bg-card/70 p-5 space-y-4";
export function GradebookManagement({
  subjects,
  teachers,
  classes,
}: {
  subjects: SchoolSubject[];
  teachers: TeacherCharacter[];
  classes: SchoolClass[];
}) {
  const a = useAuth();
  const qc = useQueryClient();
  const [subject, setSubject] = useState("");
  const [sheet, setSheet] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [create, setCreate] = useState(false);
  const [scores, setScores] = useState<Record<string, string>>({});
  const chosen = subjects.find((s) => s.id === subject);
  const sheets = classes
    .filter((l) => l.gradeOnly && (a.isStaff || l.teacherId === a.profile?.id))
    .slice()
    .reverse();
  const selected = sheets.find((l) => l.id === sheet);
  const q = useQuery({
    queryKey: ["grade-roster", a.profile?.id, sheet],
    queryFn: () => academic.gradeRoster(sheet),
    enabled: !!selected,
  });
  const invalidate = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["grade-roster"] }),
      qc.invalidateQueries({ queryKey: ["academic-records"] }),
      qc.invalidateQueries({ queryKey: ["academic-history"] }),
      qc.invalidateQueries({ queryKey: ["progression-evidence"] }),
    ]);
  };
  const newSheet = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const id = await academic.createGradeSheet({
        p_subject: subject,
        p_teacher: String(f.get("teacher") || "") || null,
        p_title: String(f.get("title") || "").trim(),
        p_date: String(f.get("date")),
        p_year: Number(f.get("year")),
        p_kind: String(f.get("kind")),
      });
      await qc.invalidateQueries({ queryKey: ["school"] });
      setSheet(id);
      setScores({});
      setSearch("");
      setCreate(false);
      toast.success("Avaliação criada. Lance as notas individualmente.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const save = async (id: string, raw: string) => {
    if (busy || !raw.trim()) return;
    setBusy(true);
    try {
      const value = Number(raw);
      gradeForScore(value);
      await academic.looseGrade(sheet, id, value);
      await invalidate();
      setScores((old) => {
        const next = { ...old };
        delete next[id];
        return next;
      });
      toast.success("Nota salva no boletim.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-4">
      <section className={card}>
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <h2 className="text-2xl text-gold">Lançamento de notas</h2>
          <button className={btnPrimary} disabled={busy} onClick={() => setCreate(!create)}>
            {create ? "Fechar formulário" : "Nova avaliação avulsa"}
          </button>
        </div>
        <p className="text-sm text-muted-foreground">
          Registre uma avaliação realizada fora do calendário. Não cria aula, inscrição ou chamada.
          As notas entram no boletim e não alteram a frequência.
        </p>
        {create && (
          <form
            className="grid gap-3 rounded-xl border border-border p-4 md:grid-cols-2"
            onSubmit={(e) => void newSheet(e)}
          >
            <label className="text-sm space-y-1">
              Disciplina
              <select
                required
                className={field}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="">Selecione</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm space-y-1">
              Ano
              <select required name="year" key={subject} className={field}>
                <option value="">Selecione</option>
                {chosen?.school_years?.map((y) => (
                  <option key={y} value={y}>
                    {y}º ano
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm space-y-1">
              Título da avaliação
              <input
                required
                name="title"
                minLength={2}
                maxLength={160}
                className={field}
                placeholder="Ex.: Avaliação prática de dezembro"
              />
            </label>
            <label className="text-sm space-y-1">
              Data da avaliação
              <input
                required
                name="date"
                type="date"
                className={field}
                max={schoolDate(new Date().toISOString()).date}
                defaultValue={schoolDate(new Date().toISOString()).date}
              />
            </label>
            <label className="text-sm space-y-1">
              Categoria
              <select name="kind" className={field}>
                <option value="regular">Prova regular</option>
                <option value="nom">N.O.M.s</option>
                <option value="niem">N.I.E.M.s</option>
              </select>
            </label>
            <label className="text-sm space-y-1">
              Professor
              <select
                key={subject + "teacher"}
                required={!a.isStaff}
                name="teacher"
                className={field}
              >
                <option value="">
                  {a.isStaff ? "Equipe escolar" : "Selecione seu personagem"}
                </option>
                {teachers
                  .filter(
                    (t) =>
                      chosen?.teacherCharacterIds.includes(t.id) &&
                      (a.isStaff || t.user_id === a.profile?.id),
                  )
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </label>
            <button disabled={busy} className={btnPrimary}>
              Criar avaliação
            </button>
          </form>
        )}
        <label className="block text-sm space-y-1">
          Avaliação salva
          <select
            className={field}
            value={sheet}
            disabled={busy}
            onChange={(e) => {
              setSheet(e.target.value);
              setScores({});
              setSearch("");
            }}
          >
            <option value="">Selecione para continuar lançando</option>
            {sheets.map((l) => (
              <option key={l.id} value={l.id}>
                {l.date.split("-").reverse().join("/")} · {l.discipline} · {l.subject} ·{" "}
                {l.years?.join(", ")}º ano
              </option>
            ))}
          </select>
        </label>
        {!sheets.length && !create && (
          <p className="text-sm text-muted-foreground">Nenhuma avaliação avulsa criada.</p>
        )}
      </section>
      {selected && (
        <section className={card}>
          <h3 className="text-xl">{selected.subject}</h3>
          <p className="text-sm text-muted-foreground">
            {selected.discipline} · {selected.date.split("-").reverse().join("/")} ·{" "}
            {q.data?.filter((x) => x.score !== null).length ?? 0}/{q.data?.length ?? 0} notas
            lançadas
          </p>
          <input
            className={field}
            aria-label="Pesquisar aluno"
            placeholder="Pesquisar aluno pelo nome…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <QueryState loading={q.isPending} error={q.error}>
            <div className="max-h-[38rem] overflow-y-auto space-y-2">
              {(q.data ?? [])
                .filter((x) =>
                  x.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
                )
                .map((row) => {
                  const value =
                    scores[row.character_id] ?? (row.score === null ? "" : String(row.score));
                  return (
                    <form
                      key={row.character_id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void save(row.character_id, value);
                      }}
                    >
                      <div className="flex-1 min-w-36">
                        <p>{row.name}</p>
                        <small className="text-muted-foreground">
                          {row.score === null
                            ? "Pendente"
                            : `Salva: ${row.score}/10 · ${row.grade}`}
                        </small>
                      </div>
                      <input
                        aria-label={`Nota de ${row.name}`}
                        className={`${field} max-w-24`}
                        type="number"
                        min={0}
                        max={10}
                        step={1}
                        required
                        disabled={busy}
                        value={value}
                        onChange={(e) =>
                          setScores((old) => ({ ...old, [row.character_id]: e.target.value }))
                        }
                      />
                      <button
                        className={btnOutline}
                        disabled={busy || !value || String(row.score) === value}
                      >
                        Salvar
                      </button>
                    </form>
                  );
                })}
              {!q.data?.length && (
                <p>Nenhum aluno elegível para esta avaliação. Confira o ano e as matrículas.</p>
              )}
            </div>
            <small className="text-muted-foreground">
              Notas inteiras de 0 a 10. O resultado é salvo por aluno; você pode continuar
              posteriormente.
            </small>
          </QueryState>
        </section>
      )}
    </div>
  );
}
