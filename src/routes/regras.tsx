import { createFileRoute } from "@tanstack/react-router";
import { RulesPage } from "@/components/RulesPage";
export const Route = createFileRoute("/regras")({ component: RulesPage });
