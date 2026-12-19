import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AcademicManagement } from "@/components/AcademicManagement";

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ profile: { id: "teacher" }, isStaff: false }),
}));
vi.mock("@/components/AcademicDashboard", () => ({ gradeNames: {} }));
vi.mock("@/components/AcademicCurriculum", () => ({
  ProgressionEvidence: () => null,
  InternshipManagement: () => null,
}));
vi.mock("@/components/LateAttendee", () => ({
  LateAttendee: () => <button>Incluir aluno não inscrito</button>,
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: ({ queryKey }: { queryKey: unknown[] }) => ({
    isPending: false,
    error: null,
    data: queryKey[0] === "school"
      ? { classes: [{
          id: "lesson",
          teacherId: "teacher",
          startsAt: "2026-12-20T17:00:00Z",
          duration: 60,
          type: "Prova",
          subject: "Poções",
          date: "2026-12-20",
          time: "14:00",
          professor: "Professor",
          registeredCount: 1,
          years: [1],
        }] }
      : queryKey[0] === "lesson-academic-roster"
        ? [{ character_id: "student", name: "Aluno", attendance: null, score: null, grade: null }]
        : [],
  }),
}));

afterEach(() => vi.useRealTimers());

function openAt(time: string) {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date(time));
  render(<AcademicManagement mode="attendance" />);
  fireEvent.change(screen.getByLabelText("Aula ou prova"), {
    target: { value: "lesson" },
  });
}

describe("chamada a partir do início", () => {
  it("bloqueia presença e inclusão antes do início", () => {
    openAt("2026-12-20T16:59:59Z");
    expect(screen.getByRole("button", { name: "Presente" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Incluir aluno não inscrito" })).toBeNull();
    expect(screen.getByRole("spinbutton", { name: /Nota da prova/ })).toBeDisabled();
  });

  it("libera automaticamente no início e mantém a nota bloqueada", () => {
    openAt("2026-12-20T16:59:59Z");
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("button", { name: "Presente" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Incluir aluno não inscrito" })).toBeEnabled();
    expect(screen.getByRole("spinbutton", { name: /Nota da prova/ })).toBeDisabled();
  });

  it("permite chamada durante a aula e notas somente ao terminar", () => {
    openAt("2026-12-20T17:30:00Z");
    expect(screen.getByRole("button", { name: "Ausente" })).toBeEnabled();
    expect(screen.getByRole("spinbutton", { name: /Nota da prova/ })).toBeDisabled();
    act(() => vi.advanceTimersByTime(30 * 60 * 1000));
    expect(screen.getByRole("spinbutton", { name: /Nota da prova/ })).toBeEnabled();
  });
});
