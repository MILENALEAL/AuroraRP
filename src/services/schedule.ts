/** O calendário do RP usa o horário de Brasília, independente do fuso do navegador. */
export function schoolDateTime(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time))
    throw new Error("Informe data e horário válidos.");
  const iso = new Date(`${date}T${time}:00-03:00`).toISOString();
  if (schoolDate(iso).date !== date || schoolDate(iso).time !== time)
    throw new Error("Data ou horário inválido.");
  return iso;
}
export function schoolDate(iso: string) {
  const dt = new Date(iso);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(dt);
  const p = (name: string) => parts.find((x) => x.type === name)?.value;
  return { date: `${p("year")}-${p("month")}-${p("day")}`, time: `${p("hour")}:${p("minute")}` };
}
