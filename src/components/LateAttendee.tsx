import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { academic } from "@/repositories/academic";
import { QueryState, report } from "@/lib/feedback";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { btnOutline } from "@/lib/ui";

export function LateAttendee({
  lesson,
  busy,
  onBusy,
}: {
  lesson: string;
  busy: boolean;
  onBusy: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [character, setCharacter] = useState("");
  const [search, setSearch] = useState("");
  const { profile } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["late-candidates", profile?.id, lesson],
    queryFn: () => academic.lateCandidates(lesson),
    enabled: open,
  });
  const add = async () => {
    if (busy || !character) return;
    onBusy(true);
    try {
      await academic.addAttendee(lesson, character);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["lesson-academic-roster"] }),
        qc.invalidateQueries({ queryKey: ["lesson-roster"] }),
        qc.invalidateQueries({ queryKey: ["school"] }),
        qc.invalidateQueries({ queryKey: ["late-candidates"] }),
        qc.invalidateQueries({ queryKey: ["lesson-registrations"] }),
      ]);
      setCharacter("");
      toast.success("Aluno incluído. Valide a presença manualmente.");
    } catch (e) {
      report(e);
    } finally {
      onBusy(false);
    }
  };
  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <button type="button" className={btnOutline} disabled={busy} onClick={() => setOpen(!open)}>
        {open ? "Fechar inclusão" : "Incluir aluno não inscrito (opcional)"}
      </button>
      {open && (
        <QueryState loading={q.isPending} error={q.error}>
          <p className="text-sm text-muted-foreground">
            Inclua quem está participando ou participou da aula e está habilitado no ano e disciplina. A inclusão
            não valida presença nem falta. O limite de vagas é da inscrição prévia.
          </p>
          <input
            className="aurora-field w-full border border-border rounded-xl p-3 text-sm"
            aria-label="Buscar participante"
            placeholder="Buscar pelo nome…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCharacter("");
            }}
          />
          <select
            className="aurora-field w-full border border-border rounded-xl p-3 text-sm"
            aria-label="Aluno participante"
            value={character}
            onChange={(e) => setCharacter(e.target.value)}
          >
            <option value="">Selecione o aluno</option>
            {q.data
              ?.filter((r) =>
                r.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
              )
              .map((r) => (
                <option key={r.character_id} value={r.character_id}>
                  {r.name} · {r.school_year}º ano
                </option>
              ))}
          </select>
          <button className={btnOutline} disabled={!character || busy} onClick={() => void add()}>
            Adicionar à chamada
          </button>
          {!q.data?.length && <p className="text-sm">Não há outros alunos elegíveis.</p>}
        </QueryState>
      )}
    </div>
  );
}
