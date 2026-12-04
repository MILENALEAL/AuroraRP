import { createFileRoute } from "@tanstack/react-router";
import { AccessGate } from "@/components/AccessGate";
import { SchoolManagement } from "@/components/SchoolManagement";
export const Route = createFileRoute("/gestao-escolar")({
  component: () => (
    <AccessGate kind="school">
      <SchoolManagement />
    </AccessGate>
  ),
});
