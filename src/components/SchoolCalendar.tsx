import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  BookOpen,
  UserRound,
  MapPin,
  Users,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";
import { schoolDate } from "@/services/schedule";
import type { SchoolClass } from "@/lib/models";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseLocalDate(value: string) {
  const [year = 1970, month = 1, day = 1] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function SchoolCalendar({
  classes,
  management = false,
  registeredIds = [],
  onRegistration,
  registrationBusy = false,
}: {
  classes: SchoolClass[];
  management?: boolean;
  registeredIds?: string[];
  onRegistration?: ((lessonId: string, join: boolean) => void) | undefined;
  registrationBusy?: boolean;
}) {
  const initial = parseLocalDate(schoolDate(new Date().toISOString()).date);
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string | null>(dateKey(initial));

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      return day;
    });
  }, [month]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, SchoolClass[]>();
    for (const item of classes) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
    }
    return map;
  }, [classes]);

  const selected = selectedDate ? (eventsByDate.get(selectedDate) ?? []) : [];
  const monthLabel = month.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <div className="space-y-5">
      <div className="aurora-surface rounded-2xl border border-border/70 bg-card/70 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-4 md:px-6">
          <button
            onClick={() => {
              const next = new Date(month.getFullYear(), month.getMonth() - 1, 1);
              setMonth(next);
              setSelectedDate(dateKey(next));
            }}
            className="rounded-xl p-2 text-muted-foreground hover:bg-gold/10 hover:text-gold"
            aria-label="Mês anterior"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="font-display text-xl capitalize text-gold">{monthLabel}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {management ? "Calendário da escola" : "Calendário escolar"}
            </p>
          </div>
          <button
            onClick={() => {
              const next = new Date(month.getFullYear(), month.getMonth() + 1, 1);
              setMonth(next);
              setSelectedDate(dateKey(next));
            }}
            className="rounded-xl p-2 text-muted-foreground hover:bg-gold/10 hover:text-gold"
            aria-label="Próximo mês"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-[10px] uppercase tracking-widest text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 p-1.5 sm:gap-1.5 sm:p-2">
          {days.map((day) => {
            const key = dateKey(day);
            const events = eventsByDate.get(key) ?? [];
            const inMonth = day.getMonth() === month.getMonth();
            const selected = selectedDate === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedDate(key)}
                className={`min-h-16 min-w-0 self-stretch rounded-xl border border-border/40 p-1 text-left transition sm:min-h-24 md:p-2 md:min-h-28 ${inMonth ? "bg-background/10" : "bg-background/5 opacity-40"} ${selected ? "bg-gold/10 ring-1 ring-inset ring-gold/50" : "hover:bg-gold/5"}`}
              >
                <span
                  className={`inline-grid h-7 w-7 place-items-center rounded-full text-xs ${selected ? "bg-gold text-black" : "text-foreground"}`}
                >
                  {day.getDate()}
                </span>
                <div className="mt-1 space-y-1">
                  {events.slice(0, 3).map((event) => (
                    <div
                      key={event.id}
                      className={`truncate rounded-xl border px-1.5 py-1 text-[9px] leading-tight ${event.type === "Prova" ? "border-red-500/30 bg-red-950/20 text-red-200" : event.type === "Evento" ? "border-purple-500/30 bg-purple-950/20 text-purple-200" : "border-gold/20 bg-gold/5 text-gold"}`}
                      title={`${event.time} · ${event.subject} · ${event.professor} · ${event.room || "Sala não definida"} · ${event.duration} min`}
                    >
                      <span className="block truncate">
                        {event.time} · {event.subject}
                      </span>
                      <span className="block truncate opacity-80">{event.professor}</span>
                      {registeredIds.includes(event.id) && (
                        <span className="block text-[9px] font-semibold">✓ Inscrito</span>
                      )}
                    </div>
                  ))}
                  {events.length > 3 && (
                    <div className="px-1 text-[9px] text-muted-foreground">
                      +{events.length - 3} eventos
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Selecione um dia para visualizar todos os detalhes.{" "}
        {!management && "Inscreva-se nas aulas futuras pela programação do dia. "}Horários de
        Brasília.
      </p>
      {selectedDate && (
        <div className="aurora-surface rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-gold">Programação</p>
              <h4 className="mt-1 font-display text-xl capitalize">
                {parseLocalDate(selectedDate).toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </h4>
            </div>
            <button
              onClick={() => setSelectedDate(null)}
              className="rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground hover:text-gold"
            >
              Fechar
            </button>
          </div>
          {selected.length ? (
            <div className="space-y-3">
              {[...selected]
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((event) => {
                  const joined = registeredIds.includes(event.id);
                  const ended = new Date(event.startsAt).getTime() <= Date.now();
                  const remaining =
                    event.maxStudents === null
                      ? null
                      : Math.max(0, event.maxStudents - event.registeredCount);
                  const full = remaining === 0;
                  return (
                    <article
                      key={event.id}
                      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-gold/20 bg-gold/10 px-3 py-1 text-xs font-medium text-gold">
                          {event.type}
                          {event.examKind === "nom"
                            ? " · N.O.M.s"
                            : event.examKind === "niem"
                              ? " · N.I.E.M.s"
                              : ""}
                        </span>
                        <span className="flex items-center gap-2 text-sm text-gold">
                          <Clock className="h-4 w-4" />
                          {event.time} · {event.duration} min
                        </span>
                      </div>
                      <h3 className="mt-4 text-2xl text-foreground">{event.subject}</h3>
                      <div className="mt-4 grid gap-3 text-sm text-foreground/90 sm:grid-cols-2 lg:grid-cols-3">
                        <span className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 shrink-0 text-gold" />
                          {event.discipline}
                        </span>
                        <span className="flex items-center gap-2">
                          <UserRound className="h-4 w-4 shrink-0 text-gold" />
                          {event.professor}
                        </span>
                        <span className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-gold" />
                          {event.room || "Sala não definida"}
                        </span>
                      </div>
                      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
                        {event.description || "Sem descrição."}
                      </p>
                      {event.type !== "Evento" && (
                        <div className="mt-5 space-y-3 border-t border-border pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="flex items-center gap-2 text-foreground">
                              <Users className="h-4 w-4 text-gold" />
                              {event.registeredCount}
                              {event.maxStudents !== null ? ` de ${event.maxStudents}` : ""}{" "}
                              inscritos
                            </span>
                            <span className="text-gold">
                              {remaining === null
                                ? "Sem limite de vagas"
                                : `${remaining} ${remaining === 1 ? "vaga disponível" : "vagas disponíveis"}`}
                            </span>
                          </div>
                          {event.maxStudents !== null && (
                            <div
                              role="progressbar"
                              aria-label="Ocupação da turma"
                              aria-valuemin={0}
                              aria-valuemax={event.maxStudents}
                              aria-valuenow={event.registeredCount}
                              className="h-2 overflow-hidden rounded-full bg-background/70"
                            >
                              <div
                                className="h-full rounded-full bg-gold transition-all"
                                style={{
                                  width: `${Math.min(100, (100 * event.registeredCount) / event.maxStudents)}%`,
                                }}
                              />
                            </div>
                          )}
                          {joined && (
                            <p className="flex items-center gap-2 text-sm font-medium text-gold">
                              <CheckCircle2 className="h-4 w-4" /> Inscrição confirmada
                            </p>
                          )}
                          {!management &&
                            (ended ? (
                              <p className="rounded-xl bg-background/40 px-4 py-3 text-sm text-muted-foreground">
                                Inscrições encerradas — aula já iniciada.
                              </p>
                            ) : !onRegistration ? (
                              <p className="text-sm text-muted-foreground">
                                É necessário ter um personagem admitido para se inscrever.
                              </p>
                            ) : (
                              <button
                                type="button"
                                disabled={registrationBusy || (!joined && full)}
                                onClick={() => onRegistration(event.id, !joined)}
                                className={`w-full rounded-xl px-4 py-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${joined ? "border border-gold/40 text-gold hover:bg-gold/10" : "bg-primary text-primary-foreground hover:opacity-90"}`}
                              >
                                {registrationBusy
                                  ? "Aguarde…"
                                  : joined
                                    ? "Cancelar inscrição"
                                    : full
                                      ? "Turma lotada"
                                      : "Inscrever-se na aula"}
                              </button>
                            ))}
                        </div>
                      )}
                    </article>
                  );
                })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              <CalendarDays className="h-6 w-6 text-gold" />
              Nenhuma aula, prova ou evento nesta data.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
