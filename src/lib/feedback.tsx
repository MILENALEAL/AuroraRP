import type { ReactNode } from "react";
import { toast } from "sonner";
export function message(e: unknown) {
  const detail = e instanceof Error ? e.message : String(e);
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
