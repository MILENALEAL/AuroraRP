import type { ReactNode } from "react";
import { toast } from "sonner";
export function message(e: unknown) {
  const detail = e instanceof Error ? e.message : String(e);
  if (
    /adjustment_note.*does not exist|revision_no.*does not exist|school_years.*does not exist|requires_enrollment.*does not exist|grade_only.*does not exist|aurora_.*schema cache|aurora_.*does not exist/i.test(
      detail,
    )
  )
    return "O banco ainda precisa da migração AuroraRP-2.1.sql. Solicite à administração a atualização antes de usar esta função.";
  if (detail.includes("CHARACTER_NOT_LINKED_TO_SUBJECT"))
    return "Este personagem professor não está vinculado à disciplina selecionada.";
  return detail;
}
export function report(e: unknown) {
  toast.error(message(e));
}
export function QueryState({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: unknown;
  children: ReactNode;
}) {
  if (loading)
    return (
      <p className="p-8 text-center text-gold" role="status">
        Carregando…
      </p>
    );
  if (error)
    return (
      <div className="m-4 border border-red-400/40 p-4 text-red-200" role="alert">
        Não foi possível carregar: {message(error)}{" "}
        <button onClick={() => window.location.reload()} className="underline">
          Tentar novamente
        </button>
      </div>
    );
  return <>{children}</>;
}
