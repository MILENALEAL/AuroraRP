import { createFileRoute } from "@tanstack/react-router";
import { AccessGate } from "@/components/AccessGate";
import { PainelDoAluno } from "@/components/painel-do-aluno";
export const Route = createFileRoute("/painel-aluno")({
  component: () => (
    <AccessGate>
      <PainelDoAluno />
    </AccessGate>
  ),
});
