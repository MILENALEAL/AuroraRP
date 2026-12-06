import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { links } from "@/lib/links";
import { discordAdmissions } from "@/repositories/discord-admissions";

export function useCastleAccess() {
  const a = useAuth();
  const enabled = Boolean(links.game && a.profile && !a.loading && !a.error && !a.isBanned);
  const q = useQuery({
    queryKey: ["discord-student", a.profile?.id],
    queryFn: discordAdmissions.student,
    enabled,
    refetchInterval: 30000,
    staleTime: 15000,
    refetchOnWindowFocus: "always",
    retry: false,
  });
  return {
    allowed: enabled && !q.isError && q.data === true,
    checking: enabled && q.isPending,
    failed: enabled && q.isError,
  };
}
