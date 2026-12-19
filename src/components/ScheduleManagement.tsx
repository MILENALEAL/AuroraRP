import { useState } from "react";
import type { SchoolClass, SchoolSubject } from "@/lib/models";
import { scheduleStatus, type ScheduleStatus } from "@/services/lesson-schedule";
import { btnOutline } from "@/lib/ui";

const field = "aurora-field rounded-xl border border-border bg-background/50 p-3 text-sm";
const pageSize = 10;
export function ScheduleManagement({
  classes,
  subjects,
  busy,
  onEdit,
  onDuplicate,
  onCancel,
  onRoster,
}: {
  classes: SchoolClass[];
  subjects: SchoolSubject[];
  busy: boolean;
  onEdit: (l: SchoolClass) => void;
  onDuplicate: (l: SchoolClass) => void;
  onCancel: (l: SchoolClass) => void;
  onRoster: (l: SchoolClass) => void;
}) {
  const [status, setStatus] = useState<ScheduleStatus>("upcoming");
  const [year, setYear] = useState(0);
  const [month, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const now = Date.now();
  const filtered = classes
    .filter(
      (l) =>
        !l.gradeOnly &&
        scheduleStatus(l, now) === status &&
        (!year || l.years?.includes(year)) &&
        (!month || l.date.startsWith(month)) &&
        `${l.subject} ${l.discipline} ${l.professor}`
          .toLocaleLowerCase("pt-BR")
          .includes(search.toLocaleLowerCase("pt-BR")),
    )
    .sort((a, b) =>
      status === "upcoming"
        ? a.startsAt.localeCompare(b.startsAt)
        : b.startsAt.localeCompare(a.startsAt),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visiblePage = Math.min(page, pages - 1);
  return (
    <div className="mt-6 space-y-3">
      <h2 className="text-xl text-gold">Gerenciar programação</h2>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["upcoming", "Próximas / em andamento"],
            ["past", "Histórico de aulas"],
            ["cancelled", "Canceladas"],
          ] as const
        ).map(([s, label]) => (
          <button
            key={s}
            type="button"
            className={`${btnOutline} ${status === s ? "bg-gold/10 ring-1 ring-gold/30" : ""}`}
            aria-pressed={status === s}
            onClick={() => {
              setStatus(s);
              setPage(0);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <input
          aria-label="Pesquisar programação"
          placeholder="Disciplina, professor ou título…"
          className={field}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <select
          aria-label="Filtrar ano"
          className={field}
          value={year}
          onChange={(e) => {
            setYear(Number(e.target.value));
            setPage(0);
          }}
        >
          <option value={0}>Todos os anos</option>
          {[1, 2, 3, 4].map((y) => (
            <option key={y} value={y}>
              {y}º ano
            </option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input
            aria-label="Filtrar mês"
            className={`${field} min-w-0 flex-1`}
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(0);
            }}
          />
          {month && (
            <button
              className="text-gold"
              onClick={() => {
                setMonth("");
                setPage(0);
              }}
            >
              Limpar
            </button>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        {filtered.length} registro(s).{" "}
        {status === "past"
          ? "As aulas concluídas, chamadas e notas ficam preservadas."
          : status === "cancelled"
            ? "Cancelamentos não aparecem na agenda do aluno."
            : "Consulte inscritos, edite ou replique aulas futuras."}
      </p>
      {filtered.slice(visiblePage * pageSize, (visiblePage + 1) * pageSize).map((l) => (
        <article
          key={l.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/30 p-4"
        >
          <div className="min-w-0 flex-1">
            <h3 className="text-lg">{l.subject}</h3>
            <small>{l.years?.map((y) => y + "º ano").join(", ") || "Ano não definido"}</small>
            {l.subjectId &&
              l.years?.some(
                (y) => !subjects.find((s) => s.id === l.subjectId)?.school_years?.includes(y),
              ) && (
                <small className="block text-muted-foreground">
                  Confira os anos atuais da disciplina.
                </small>
              )}
            <p className="text-sm text-muted-foreground">
              {l.date.split("-").reverse().join("/")} · {l.time} · {l.professor}
            </p>
            {l.type !== "Evento" && (
              <p className="text-xs text-gold">
                {l.registeredCount}/{l.maxStudents ?? "∞"} inscritos
              </p>
            )}
            {l.cancelledAt && <small className="text-red-300">Cancelada</small>}
          </div>
          <div className="flex flex-wrap gap-2 items-center text-sm">
            {l.type !== "Evento" && (
              <button className={btnOutline} onClick={() => onRoster(l)}>
                Ver inscritos
              </button>
            )}
            {status === "upcoming" && Date.parse(l.startsAt) > now && (
              <button className={btnOutline} onClick={() => onEdit(l)}>
                Editar
              </button>
            )}
            <button className={btnOutline} onClick={() => onDuplicate(l)}>
              Replicar
            </button>
            {status === "upcoming" && Date.parse(l.startsAt) > now && (
              <button
                disabled={busy}
                className="rounded-lg px-3 py-2 text-red-300 hover:bg-red-500/10"
                onClick={() => onCancel(l)}
              >
                Cancelar aula
              </button>
            )}
          </div>
        </article>
      ))}
      {!filtered.length && (
        <p className="text-sm text-muted-foreground">Nenhum registro para esses filtros.</p>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          <button
            className={btnOutline}
            disabled={visiblePage === 0}
            onClick={() => setPage(visiblePage - 1)}
          >
            Anterior
          </button>
          <span>
            {visiblePage + 1} / {pages}
          </span>
          <button
            className={btnOutline}
            disabled={visiblePage >= pages - 1}
            onClick={() => setPage(visiblePage + 1)}
          >
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
