import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
}: {
  classes: SchoolClass[];
  management?: boolean;
}) {
  const initial = new Date();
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
      <div className="rounded-sm border border-border/70 bg-background/20 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-4 md:px-6">
          <button
            onClick={() => {
              const next = new Date(month.getFullYear(), month.getMonth() - 1, 1);
              setMonth(next);
              setSelectedDate(dateKey(next));
            }}
            className="rounded-sm p-2 text-muted-foreground hover:bg-gold/10 hover:text-gold"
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
            className="rounded-sm p-2 text-muted-foreground hover:bg-gold/10 hover:text-gold"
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
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = dateKey(day);
            const events = eventsByDate.get(key) ?? [];
            const inMonth = day.getMonth() === month.getMonth();
            const selected = selectedDate === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedDate(key)}
                className={`min-h-20 min-w-0 border-b border-r border-border/60 p-1 text-left transition md:p-2 md:min-h-28 ${inMonth ? "bg-background/10" : "bg-background/5 opacity-40"} ${selected ? "bg-gold/10 ring-1 ring-inset ring-gold/50" : "hover:bg-gold/5"}`}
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
                      className={`truncate rounded-sm border px-1.5 py-1 text-[9px] leading-tight ${event.type === "Prova" ? "border-red-500/30 bg-red-950/20 text-red-200" : event.type === "Evento" ? "border-purple-500/30 bg-purple-950/20 text-purple-200" : "border-gold/20 bg-gold/5 text-gold"}`}
                      title={`${event.time} · ${event.subject} · ${event.professor} · ${event.room || "Sala não definida"} · ${event.duration} min`}
                    >
                      <span className="block truncate">
                        {event.time} · {event.subject}
                      </span>
                      <span className="block truncate opacity-80">{event.professor}</span>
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
        Selecione um dia para visualizar todos os detalhes. Horários de Brasília.
      </p>
      {selectedDate && (
        <div className="rounded-sm border border-border/70 bg-background/20 p-5">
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
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-gold"
            >
              Fechar
            </button>
          </div>
          {selected.length ? (
            <div className="space-y-3">
              {selected
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-col gap-2 rounded-sm border border-border/70 p-4 md:flex-row md:items-center md:justify-between"
                  >
                    <div>
                      <p className="font-display text-lg">{event.subject}</p>
                      <p className="text-xs text-gold">
                        {event.time} · {event.type} · {event.duration} min
                      </p>
                      <p className="mt-2 text-sm">Disciplina: {event.discipline}</p>
                      <p className="text-sm">Professor: {event.professor}</p>
                      <p className="text-sm">Sala: {event.room || "Não definida"}</p>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                        {event.description || "Sem descrição."}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma aula, prova ou evento nesta data.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
