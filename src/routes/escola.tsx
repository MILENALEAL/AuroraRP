import { createFileRoute } from "@tanstack/react-router";
import { Escola } from "@/components/PublicPages";
export const Route = createFileRoute("/escola")({
  head: () => ({ meta: [{ title: "Lore — Aurora RP" }] }),
  component: Escola,
});
