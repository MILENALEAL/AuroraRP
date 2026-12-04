import { createFileRoute } from "@tanstack/react-router";
import { TrabalheConosco } from "@/components/trabalhe-conosco";
import { useAuth } from "@/lib/auth";
import { BannedNotice } from "@/components/AccessGate";
function Page() {
  const a = useAuth();
  return a.isBanned ? <BannedNotice /> : <TrabalheConosco />;
}
export const Route = createFileRoute("/trabalhe-conosco")({ component: Page });
