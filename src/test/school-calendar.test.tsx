import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SchoolCalendar } from "@/components/SchoolCalendar";
import type { SchoolClass } from "@/lib/models";
import { schoolDate } from "@/services/schedule";
function lesson(overrides: Partial<SchoolClass> = {}): SchoolClass {
  const startsAt = new Date(Date.now() + 3600000).toISOString();
  const dt = schoolDate(startsAt);
  return {
    id: "a",
    subjectId: "s",
    subject: "Poções de cura",
    discipline: "Poções",
    title: "Poções de cura",
    teacherCharacterId: "p",
    teacherId: "u",
    professor: "Selene Caligari",
    date: dt.date,
    time: dt.time,
    room: "Masmorras",
    type: "Aula",
    description: "Ingredientes e preparo",
    duration: 60,
    maxStudents: 15,
    registeredCount: 12,
    startsAt,
    ...overrides,
  };
}
afterEach(() => vi.useRealTimers());
describe("Calendário de inscrições", () => {
  // O calendário usa a data de Brasília; fixa o relógio para evitar testes na virada do dia.
  const setup = (
    overrides: Partial<SchoolClass> = {},
    props: Partial<React.ComponentProps<typeof SchoolCalendar>> = {},
  ) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-04T16:00:00Z"));
    const onRegistration = vi.fn();
    render(
      <SchoolCalendar classes={[lesson(overrides)]} onRegistration={onRegistration} {...props} />,
    );
    return onRegistration;
  };
  it("exibe professor, sala, descrição, vagas e inscreve", () => {
    const action = setup();
    expect(screen.getByText("Masmorras")).toBeInTheDocument();
    expect(screen.getByText("Ingredientes e preparo")).toBeInTheDocument();
    expect(screen.getByText("3 vagas disponíveis")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "12");
    fireEvent.click(screen.getByRole("button", { name: "Inscrever-se na aula" }));
    expect(action).toHaveBeenCalledWith("a", true);
  });
  it("impede inscrição em turma lotada", () => {
    setup({ registeredCount: 15 });
    expect(screen.getByRole("button", { name: "Turma lotada" })).toBeDisabled();
  });
  it("permite cancelar a inscrição de um aluno já inscrito, mesmo com turma lotada", () => {
    const action = setup({ registeredCount: 15 }, { registeredIds: ["a"] });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar inscrição" }));
    expect(action).toHaveBeenCalledWith("a", false);
  });
  it("mostra o motivo quando a aula já começou", () => {
    setup({ startsAt: "2026-12-04T15:00:00Z" });
    expect(screen.getByText("Inscrições encerradas — aula já iniciada.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Inscrever-se na aula" })).toBeNull();
  });
  it("não exibe ação de inscrição no modo de gestão", () => {
    setup({}, { management: true });
    expect(screen.queryByRole("button", { name: "Inscrever-se na aula" })).toBeNull();
  });
});
