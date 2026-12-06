import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Shield, Search, History, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { moderation } from "@/repositories/moderation";
import { db, result } from "@/repositories/api";
import { report, QueryState } from "@/lib/feedback";
import { toast } from "sonner";
import { btnPrimary, btnOutline } from "@/lib/ui";
const panel = "aurora-surface rounded-2xl border border-border bg-card/70 p-5 md:p-7 space-y-4";
const field =
  "aurora-field w-full rounded-xl border border-border bg-background/50 px-4 py-3 text-sm";
export function ModerationPanel() {
  const a = useAuth(),
    qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [discord, setDiscord] = useState("");
  const [reason, setReason] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(false);
  const q = useQuery({ queryKey: ["site-bans"], queryFn: moderation.bans });
  const players = useQuery({
    queryKey: ["moderation-players"],
    queryFn: () =>
      result(
        db()
          .from("profiles")
          .select("id,discord_id,discord_username,display_name")
          .order("display_name"),
      ),
  });
  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries();
      toast.success("Registro de moderação atualizado.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const bans = q.data ?? [];
  const active = bans.filter((b) => !b.revoked_at);
  const names = (players.data ?? []).filter((p) =>
    `${p.display_name} ${p.discord_username} ${p.discord_id}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-5">
      <header className={panel}>
        <p className="text-xs uppercase tracking-widest text-gold">Staff · Moderação</p>
        <h2 className="text-3xl flex items-center gap-3">
          <Shield className="h-6 w-6 text-gold" /> Banimentos
        </h2>
        <p className="text-sm text-muted-foreground">
          Banimento permanente do portal por conta Discord. Suspende a whitelist e bloqueia novas
          cartas e a vida acadêmica. Não aplica punição no jogo ou no Discord.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border p-4">
            <p className="text-sm text-muted-foreground">Ativos</p>
            <p className="text-2xl text-gold">{active.length}</p>
          </div>
          <div className="rounded-xl border border-border p-4">
            <p className="text-sm text-muted-foreground">Revogados</p>
            <p className="text-2xl text-gold">{bans.length - active.length}</p>
          </div>
        </div>
      </header>
      <form
        className={panel}
        onSubmit={(e) => {
          e.preventDefault();
          if (
            !window.confirm(
              "Banir esta conta? Todos os personagens e a whitelist ficarão suspensos.",
            )
          )
            return;
          void run(async () => {
            await moderation.ban(discord.trim(), reason.trim(), evidence.trim());
            setReason("");
            setEvidence("");
            setDiscord("");
          });
        }}
      >
        <h3 className="text-xl text-gold flex items-center gap-2">
          <Ban className="h-5 w-5" /> Aplicar banimento
        </h3>
        <label className="block text-sm">
          Pesquisar jogador
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gold" />
            <input
              className={`${field} aurora-search-input`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nome, Discord ou ID"
            />
          </div>
        </label>
        {search.trim() && (
          <div className="max-h-48 overflow-y-auto space-y-2">
            {names.slice(0, 30).map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => {
                  setDiscord(p.discord_id);
                  setSearch("");
                }}
                className="w-full flex items-center gap-3 rounded-xl border border-border p-3 text-left hover:bg-gold/5"
              >
                <UserRound className="h-4 w-4 text-gold" />
                <span>
                  {p.display_name}
                  <span className="block text-xs text-muted-foreground">
                    @{p.discord_username} · {p.discord_id}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
        <label className="block space-y-1 text-sm">
          ID Discord
          <input
            className={field}
            value={discord}
            onChange={(e) => setDiscord(e.target.value)}
            pattern="[0-9]{17,20}"
            required
          />
        </label>
        <label className="block space-y-1 text-sm">
          Motivo (visível ao jogador)
          <textarea
            className={field}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            minLength={3}
            maxLength={4000}
            required
            rows={3}
          />
        </label>
        <label className="block space-y-1 text-sm">
          Provas / observações internas (opcional)
          <textarea
            className={field}
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            maxLength={4000}
            rows={3}
          />
        </label>
        <button
          disabled={busy || discord === a.profile?.discordId}
          className="rounded-xl border border-red-400/40 bg-red-950/30 px-5 py-3 text-red-200 hover:bg-red-950/50 disabled:opacity-50"
        >
          Banir conta
        </button>
      </form>
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl text-gold flex items-center gap-2">
            <History className="h-5 w-5" /> {history ? "Histórico" : "Banimentos ativos"}
          </h3>
          <button className={btnOutline} onClick={() => setHistory((x) => !x)}>
            {history ? "Somente ativos" : "Ver histórico"}
          </button>
        </div>
        <QueryState loading={q.isPending || players.isPending} error={q.error ?? players.error}>
          {(history ? bans : active).map((b) => (
            <article
              key={b.id}
              className="rounded-xl border border-border bg-background/30 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <strong>
                  {players.data?.find((p) => p.discord_id === b.discord_id)?.display_name ??
                    b.discord_id}
                </strong>
                <span className={b.revoked_at ? "text-gold text-xs" : "text-red-300 text-xs"}>
                  {b.revoked_at ? "Revogado" : "Banido"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {b.discord_id} · {new Date(b.created_at).toLocaleString("pt-BR")} ·{" "}
                {players.data?.find((p) => p.id === b.created_by)?.display_name ?? "Equipe"}
              </p>
              <p className="whitespace-pre-wrap">{b.reason}</p>
              {b.evidence && (
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  Provas: {b.evidence}
                </p>
              )}
              {b.revoked_at && (
                <p className="text-sm text-muted-foreground">Revogação: {b.revocation_reason}</p>
              )}
              {a.isFounder && !b.revoked_at && (
                <button
                  disabled={busy}
                  className={btnPrimary}
                  onClick={() => {
                    const r = window.prompt(
                      "Motivo da revogação (a whitelist anterior será restabelecida):",
                    );
                    if (r && r.trim().length >= 3 && confirm("Revogar este banimento?"))
                      void run(() => moderation.unban(b.id, r.trim()));
                  }}
                >
                  Desbanir
                </button>
              )}
            </article>
          ))}
          {!(history ? bans : active).length && (
            <p className="text-muted-foreground">Nenhum banimento registrado.</p>
          )}
        </QueryState>
      </div>
    </div>
  );
}
