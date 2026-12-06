import { discordAdmissions } from "@/repositories/discord-admissions";
import { OriginTags } from "@/components/OriginRitual";
import { effectiveAdmissionStatus, matchesStatus } from "@/lib/admission-filters";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AccessGate } from "@/components/AccessGate";
import { ModerationPanel } from "@/components/ModerationPanel";
import { TeacherDirectory } from "@/components/TeacherDirectory";
import { SubjectManagement } from "@/components/SubjectManagement";
import { moderation } from "@/repositories/moderation";
import { AcademicManagement } from "@/components/AcademicManagement";
import { admissionsRepository as repo } from "@/repositories";
import { QueryState, report } from "@/lib/feedback";
import { appLabel, type Application, type WorkApplication } from "@/lib/models";
import { btnPrimary, btnOutline } from "@/lib/ui";
import {
  ScrollText,
  ClipboardList,
  Shield,
  Users,
  GraduationCap,
  Ban,
  BookOpen,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
export const Route = createFileRoute("/staff")({
  head: () => ({ meta: [{ title: "Staff — Aurora RP" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <AccessGate kind="staff">
      <Staff />
    </AccessGate>
  ),
});
const panel = "aurora-surface rounded-2xl border border-border bg-card/70 p-5 md:p-7";
const field =
  "aurora-field w-full rounded-xl border border-border bg-background/50 px-4 py-3 text-sm";
function Staff() {
  const a = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["staff", a.profile?.id],
    refetchInterval: 15000,
    queryFn: async () => {
      const [apps, work, grants, profiles, areas, registrations, bans] = await Promise.all([
        repo.listApplications(),
        repo.listWorkApplications(),
        repo.grants(),
        repo.profiles(),
        repo.areas(true),
        repo.teacherRegistrations(),
        moderation.bans(),
      ]);
      return { apps, work, grants, profiles, areas, registrations, bans };
    },
  });
  const [view, setView] = useState("letters");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedWork, setSelectedWork] = useState<string | null>(null);
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState(false);
  const d = q.data;
  const act = async (fn: () => Promise<unknown>, confirm?: string, syncId?: string) => {
    if (busy || (confirm && !window.confirm(confirm))) return;
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries();
      if (syncId) {
        try {
          await discordAdmissions.sync(syncId);
          toast.success("Alteração salva e cargos sincronizados no Discord.");
        } catch (e) {
          toast.warning(
            `Decisão salva no banco. Discord: ${e instanceof Error ? e.message : String(e)} Use Sincronizar cargos do Discord para tentar novamente.`,
          );
        }
      } else {
        toast.success("Alteração salva.");
      }
      setResponse("");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  if (!d || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  const banned = (user: string) =>
    d.bans.some(
      (b) =>
        !b.revoked_at && d.profiles.some((p) => p.id === user && p.discord_id === b.discord_id),
    );
  const app = d.apps.find((x) => x.id === selected);
  const job = d.work.find((x) => x.id === selectedWork);
  const person = (id: string) => d.profiles.find((x) => x.id === id);
  const matches = (text: string) => text.toLowerCase().includes(search.toLowerCase().trim());
  const filtered = d.apps.filter(
    (x) =>
      matchesStatus(filter, effectiveAdmissionStatus(x.status, banned(x.applicant_id))) &&
      matches(
        `${x.character_name} ${x.real_name} ${x.discord_username} ${person(x.applicant_id)?.discord_id ?? ""}`,
      ),
  );
  const jobFiltered = d.work.filter(
    (x) =>
      matchesStatus(filter, x.status) &&
      matches(
        `${person(x.applicant_id)?.display_name ?? ""} ${person(x.applicant_id)?.discord_username ?? ""} ${d.areas.find((y) => y.id === x.area_id)?.title ?? ""} ${person(x.applicant_id)?.discord_id ?? ""} ${x.answers["ID do Discord"] ?? ""}`,
      ),
  );
  const self = (id: string) => id === a.profile?.id && !a.isFounder;
  return (
    <section className="aurora-management mx-auto max-w-7xl space-y-6 px-4 py-8 md:px-8">
      <header className={panel}>
        <p className="text-xs uppercase tracking-widest text-gold">Sala da equipe</p>
        <h1 className="mt-2 text-4xl">Painel de Admissões</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cartas, entrevistas e gestão da equipe.{" "}
          {a.isFounder && <span className="text-gold"> · Fundadora</span>}
        </p>
      </header>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Cartas", d.apps.length, "all"],
          [
            "Pendentes",
            d.apps.filter((x) => !banned(x.applicant_id) && x.status === "pending").length,
            "pending",
          ],
          [
            "Aguardando entrevista",
            d.apps.filter(
              (x) =>
                !banned(x.applicant_id) && (x.status === "approved" || x.status === "interview"),
            ).length,
            "awaiting",
          ],
          [
            "Admissões",
            d.apps.filter((x) => x.status === "admitted" && !banned(x.applicant_id)).length,
            "admitted",
          ],
        ].map(([label, count, status]) => (
          <button
            type="button"
            key={label}
            onClick={() => {
              setView("letters");
              setFilter(String(status));
              setSearch("");
              setSelected(null);
              setSelectedWork(null);
            }}
            className={`${panel} text-left transition hover:border-gold/50 ${view === "letters" && filter === status ? "ring-1 ring-gold/30" : ""}`}
          >
            <p className="text-xs uppercase text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl text-gold">{count}</p>
          </button>
        ))}
      </div>
      <div className="aurora-tabs flex flex-wrap gap-2 rounded-2xl border border-border bg-card/50 p-2">
        {(
          [
            ["letters", "Cartas", ScrollText],
            ["work", "Trabalhe Conosco", ClipboardList],
            ["roles", "Cargos", Shield],
            ["characters", "Personagens", Users],
            ["teachers", "Professores", BookOpen],
            ["subjects", "Disciplinas", GraduationCap],
            ["moderation", "Moderação", Ban],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => {
              setView(id!);
              setFilter("all");
              setSearch("");
              setSelected(null);
              setSelectedWork(null);
              setResponse("");
            }}
            aria-pressed={view === id}
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${view === id ? "text-gold bg-gold/10 ring-1 ring-gold/30" : "text-muted-foreground hover:bg-gold/5"}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
        <Link
          to="/gestao-escolar"
          className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-gold hover:bg-gold/5"
        >
          <GraduationCap className="h-4 w-4" /> Gestão Escolar
        </Link>
      </div>
      {(view === "letters" || view === "work") && (
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            className={field}
            placeholder="Pesquisar candidato…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2" aria-label="Filtrar status">
            {[
              ["all", "Todos os status"],
              ...Object.entries(appLabel).filter(
                ([k]) => view === "letters" || ["pending", "approved", "rejected"].includes(k),
              ),
              ...(view === "letters"
                ? [
                    ["awaiting", "Aguardando entrevista"],
                    ["banned", "Banidas"],
                  ]
                : []),
            ].map(([k, v]) => {
              const count =
                view === "letters"
                  ? d.apps.filter((x) =>
                      matchesStatus(k!, effectiveAdmissionStatus(x.status, banned(x.applicant_id))),
                    ).length
                  : d.work.filter((x) => matchesStatus(k!, x.status)).length;
              return (
                <button
                  type="button"
                  key={k}
                  aria-pressed={filter === k}
                  onClick={() => {
                    setFilter(k!);
                    setSelected(null);
                    setSelectedWork(null);
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs ${filter === k ? "border-gold/60 bg-gold/15 text-gold" : "border-border text-muted-foreground hover:text-gold"}`}
                >
                  {view === "work" && k === "approved" ? "Aprovada" : v}{" "}
                  <span className="opacity-65">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {view === "moderation" && <ModerationPanel />}
      {view === "teachers" && <TeacherDirectory />}
      {view === "subjects" && <SubjectManagement />}
      {view === "characters" && <AcademicManagement mode="staff" />}
      {view === "letters" && (
        <div className={panel}>
          <h2 className="mb-4 text-2xl text-gold">Cartas</h2>
          {filtered.map((x) => (
            <button
              key={x.id}
              onClick={() => {
                setSelected(x.id);
                setResponse("");
              }}
              className="flex w-full flex-wrap items-center justify-between gap-2 mb-2 rounded-xl border border-border bg-background/20 p-4 text-left hover:bg-gold/5"
            >
              <div>
                <p className="font-display text-lg">{x.character_name}</p>
                <div className="my-1 text-gold">
                  <OriginTags blood={x.magic_bloodline ?? null} trait={x.magic_trait ?? null} />
                </div>
                <p className="text-xs text-muted-foreground">
                  @{x.discord_username} · {new Date(x.created_at).toLocaleString("pt-BR")}
                </p>
              </div>
              <span className="rounded-full border border-gold/20 bg-gold/5 px-3 py-1 text-xs text-gold">
                {banned(x.applicant_id) ? "WL revogada · Banido" : appLabel[x.status]}
              </span>
            </button>
          ))}
          {!filtered.length && (
            <p className="p-5 text-muted-foreground">Nenhuma carta encontrada.</p>
          )}
        </div>
      )}
      {view === "work" && (
        <div className={panel}>
          <h2 className="mb-4 text-2xl text-gold">Trabalhe Conosco</h2>
          {jobFiltered.map((x) => (
            <button
              key={x.id}
              onClick={() => {
                setSelectedWork(x.id);
                setResponse("");
              }}
              className="flex w-full justify-between gap-3 mb-2 rounded-xl border border-border bg-background/20 p-4 text-left"
            >
              <span>
                {person(x.applicant_id)?.display_name ?? "Candidato"} ·{" "}
                {d.areas.find((y) => y.id === x.area_id)?.title ?? "Área"}
              </span>
              <span className="text-gold">
                {x.status === "approved" ? "Aprovada" : appLabel[x.status]}
              </span>
            </button>
          ))}
          {!jobFiltered.length && (
            <p className="text-muted-foreground">Nenhuma candidatura encontrada.</p>
          )}
        </div>
      )}
      {view === "roles" && (
        <div className="space-y-4">
          <form
            className={`${panel} space-y-4`}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const id = String(f.get("discord")).trim();
              if (!/^\d{17,20}$/.test(id)) {
                toast.error("ID Discord inválido");
                return;
              }
              void act(
                () =>
                  repo.grant(
                    id,
                    f.get("role") === "professor" ? "professor" : "staff",
                    String(f.get("name")).trim(),
                  ),
                "Conceder este cargo ao ID informado?",
              );
            }}
          >
            <h2 className="text-2xl text-gold">Conceder cargo</h2>
            <p className="text-sm text-muted-foreground">
              A concessão é feita pelo ID do usuário Discord, inclusive antes do primeiro login.
              Aprovar uma candidatura não concede cargo. Para outro personagem docente, registre o
              mesmo Discord com um novo nome.
            </p>
            <input
              required
              className={field}
              name="discord"
              placeholder="ID do usuário Discord"
              inputMode="numeric"
              pattern="[0-9]{17,20}"
            />
            <input
              required
              className={field}
              name="name"
              placeholder="Nome do personagem (professor) ou identificação da Staff"
              minLength={2}
              maxLength={80}
            />
            <select className={field} name="role">
              <option value="professor">Professor</option>
              {a.isFounder && <option value="staff">Staff</option>}
            </select>
            <button disabled={busy} className={btnPrimary}>
              Conceder cargo
            </button>
          </form>
          <div className={panel}>
            {d.grants.map((g) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-4"
              >
                <span>
                  {g.role === "professor"
                    ? d.registrations
                        .filter((r) => r.discord_id === g.discord_id)
                        .map((r) => r.name)
                        .join(" · ") || "Sem professor ativo"
                    : g.name}{" "}
                  · {g.discord_id} · {g.role}
                </span>
                {(g.role !== "staff" || (a.isFounder && g.discord_id !== a.profile?.discordId)) && (
                  <button
                    disabled={busy}
                    className="text-red-300"
                    onClick={() =>
                      void act(async () => {
                        await repo.revoke(g.id);
                        if (g.discord_id === a.profile?.discordId) a.refresh();
                      }, "Revogar este cargo?")
                    }
                  >
                    Revogar
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {app && view === "letters" && (
        <Modal title={app.character_name} close={() => setSelected(null)}>
          <p className="text-gold">
            {banned(app.applicant_id) ? "WL revogada · Banido" : appLabel[app.status]}
          </p>
          <OriginTags blood={app.magic_bloodline ?? null} trait={app.magic_trait ?? null} />
          <p>
            Nome real: {app.real_name} · {app.real_age} anos
          </p>
          <p>
            Personagem: {app.character_name} · {app.character_age} anos
          </p>
          <p>Discord: @{app.discord_username}</p>
          <p className="whitespace-pre-wrap border border-border p-4">
  {app.character_lore}
</p>

<button
  type="button"
  className={btnOutline}
  onClick={async () => {
    try {
      await navigator.clipboard.writeText(app.character_lore);
      toast.success("História copiada com sucesso!");
    } catch {
      toast.error("Não foi possível copiar a história.");
    }
  }}
>
  Copiar história
</button>
          {app.staff_response && (
            <p className="text-muted-foreground">Resposta anterior: {app.staff_response}</p>
          )}
          {banned(app.applicant_id) ? (
            <p className="text-red-300">
              Conta banida. Whitelist revogada enquanto a punição estiver ativa.
            </p>
          ) : self(app.applicant_id) ? (
            <p className="text-muted-foreground">
              Outro membro da Staff deve avaliar sua inscrição.
            </p>
          ) : (
            !["admitted", "rejected"].includes(app.status) && (
              <>
                <textarea
                  className={field}
                  rows={4}
                  placeholder="Resposta ao candidato (obrigatória na reprovação)"
                  value={response}
                  maxLength={4000}
                  onChange={(e) => setResponse(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  {app.status === "pending" && (
                    <button
                      disabled={busy}
                      className={btnPrimary}
                      onClick={() =>
                        void act(() => repo.review(app.id, "approved", response), undefined, app.id)
                      }
                    >
                      Aprovar carta
                    </button>
                  )}
                  {(app.status === "approved" || app.status === "interview") && (
                    <p className="w-full text-sm text-muted-foreground">
                      A entrevista acontece pelo Discord. Registre o resultado após sua realização.
                    </p>
                  )}
                  {(app.status === "approved" || app.status === "interview") && (
                    <button
                      disabled={busy}
                      className={btnPrimary}
                      onClick={() =>
                        void act(
                          () => repo.finish(app.id, true, response),
                          "Aprovar definitivamente esta admissão?",
                          app.id,
                        )
                      }
                    >
                      Aprovar entrevista
                    </button>
                  )}
                  <button
                    disabled={busy || !response.trim()}
                    className="border border-red-400/50 px-4 py-3 text-red-200"
                    onClick={() =>
                      void act(
                        () =>
                          app.status === "approved" || app.status === "interview"
                            ? repo.finish(app.id, false, response)
                            : repo.review(app.id, "rejected", response),
                        "Reprovar esta inscrição?",
                        app.id,
                      )
                    }
                  >
                    Reprovar
                  </button>
                </div>
              </>
            )
          )}
          {!banned(app.applicant_id) && app.status !== "pending" && (
            <div className="mt-4 border-t border-border pt-4">
              <button
                disabled={busy}
                className={btnOutline}
                onClick={() => void act(() => discordAdmissions.sync(app.id))}
              >
                Sincronizar cargos do Discord
              </button>
              <p className="mt-2 text-xs text-muted-foreground">
                Use também para cartas já avaliadas antes desta atualização. Não altera a decisão da
                WL.
              </p>
            </div>
          )}
        </Modal>
      )}
      {job && view === "work" && (
        <Modal title="Candidatura" close={() => setSelectedWork(null)}>
          <p>
            {person(job.applicant_id)?.display_name} ·{" "}
            {d.areas.find((y) => y.id === job.area_id)?.title}
          </p>
          {Object.entries(job.answers).map(([k, v]) => (
            <div key={k}>
              <p className="text-gold">{k}</p>
              <p className="whitespace-pre-wrap">{String(v)}</p>
            </div>
          ))}
          {job.staff_response && <p>{job.staff_response}</p>}
          {job.status === "pending" && !self(job.applicant_id) && (
            <>
              <textarea
                className={field}
                placeholder="Resposta"
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                maxLength={4000}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  disabled={busy}
                  className={btnPrimary}
                  onClick={() => void act(() => repo.reviewWork(job.id, true, response))}
                >
                  Aprovar
                </button>
                <button
                  disabled={busy || !response.trim()}
                  className={btnOutline}
                  onClick={() =>
                    void act(
                      () => repo.reviewWork(job.id, false, response),
                      "Reprovar esta candidatura?",
                    )
                  }
                >
                  Reprovar
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [close]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`${panel} max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto`}>
        <div className="flex justify-between">
          <h2 className="text-2xl text-gold">{title}</h2>
          <button onClick={close} aria-label="Fechar">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}