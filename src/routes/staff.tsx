import { Portal } from "@/components/Portal";
import { discordAdmissions, type AdmissionDecision } from "@/repositories/discord-admissions";
import { OriginTags } from "@/components/OriginRitual";
import { effectiveAdmissionStatus, matchesStatus } from "@/lib/admission-filters";
import { createFileRoute } from "@tanstack/react-router";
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
import { appLabel } from "@/lib/models";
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
  const [view, setView] = useState("letters");
  const q = useQuery({
    queryKey: ["staff", a.profile?.id],
    refetchInterval: view === "letters" || view === "work" ? 90000 : false,
    staleTime: 30000,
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
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [selectedWork, setSelectedWork] = useState<string | null>(null);
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState(false);
  const summary = q.data?.apps.find((x) => x.id === selected);
  const detail = useQuery({
    queryKey: [
      "staff-letter",
      selected,
      summary?.status,
      summary?.revision_no,
      !!summary?.adjustment_note,
    ],
    queryFn: () => repo.getApplication(selected!),
    enabled: !!summary,
  });
  const reviews = useQuery({
    queryKey: [
      "application-reviews",
      selected,
      summary?.status,
      summary?.revision_no,
      !!summary?.adjustment_note,
    ],
    queryFn: () => repo.reviews(selected!),
    enabled: !!selected,
  });
  const log = useQuery({
    queryKey: ["staff-log", a.profile?.id],
    queryFn: repo.audit,
    enabled: view === "audit",
  });
  const d = q.data;
  const act = async (fn: () => Promise<unknown>, confirm?: string) => {
    if (busy || (confirm && !window.confirm(confirm))) return;
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries();
      toast.success("Alteração salva.");
      setResponse("");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const decide = async (
    applicationId: string,
    decision: AdmissionDecision,
    confirmation?: string,
  ) => {
    if (busy || (confirmation && !window.confirm(confirmation))) return;
    setBusy(true);
    try {
      const result = await discordAdmissions.decide(
        applicationId,
        decision,
        response,
        detail.data?.revision_no,
      );
      setResponse("");
      if (result.discordWarnings?.length) {
        toast.warning(`Decisão salva. Discord: ${result.discordWarnings.join(" ")}`);
      } else {
        toast.success(
          decision === "letter-changes"
            ? "Ajustes solicitados e aviso enviado ao Discord."
            : "Decisão salva, cargos sincronizados e resultado anunciado no Discord.",
        );
      }
    } catch (e) {
      report(e);
    } finally {
      try {
        await qc.invalidateQueries();
      } finally {
        setBusy(false);
      }
    }
  };
  if (!d || q.error)
    return (
      <QueryState loading={q.isPending} error={q.error}>
        {null}
      </QueryState>
    );
  const profiles = new Map(d.profiles.map((p) => [p.id, p]));
  const activeBans = new Set(d.bans.filter((b) => !b.revoked_at).map((b) => b.discord_id));
  const banned = (id: string) => activeBans.has(profiles.get(id)?.discord_id);
  const app = summary ? detail.data : undefined;
  const job = d.work.find((x) => x.id === selectedWork);
  const person = (id: string) => profiles.get(id);
  const matches = (text: string) => text.toLowerCase().includes(search.toLowerCase().trim());
  const filtered = d.apps.filter(
    (x) =>
      matchesStatus(
        filter,
        effectiveAdmissionStatus(x.adjustment_note ? "changes" : x.status, banned(x.applicant_id)),
      ) &&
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
    <Portal
      area="Staff"
      menu={
        <>
          {(
            [
              ["letters", "Cartas", ScrollText],
              ["work", "Trabalhe Conosco", ClipboardList],
              ["roles", "Cargos", Shield],
              ["characters", "Personagens", Users],
              ["teachers", "Professores", BookOpen],
              ["subjects", "Disciplinas", GraduationCap],
              ["moderation", "Moderação", Ban],
              ["audit", "Registro de ações", ClipboardList],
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
        </>
      }
    >
      <section className="aurora-management space-y-6">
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
              d.apps.filter(
                (x) => !banned(x.applicant_id) && !x.adjustment_note && x.status === "pending",
              ).length,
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
                      ["changes", "Ajustes solicitados"],
                      ["awaiting", "Aguardando entrevista"],
                      ["banned", "Banidas"],
                    ]
                  : []),
              ].map(([k, v]) => {
                const count =
                  view === "letters"
                    ? d.apps.filter((x) =>
                        matchesStatus(
                          k!,
                          effectiveAdmissionStatus(
                            x.adjustment_note ? "changes" : x.status,
                            banned(x.applicant_id),
                          ),
                        ),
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
        {view === "audit" && (
          <article className={panel}>
            <h2>Últimas 100 ações da Staff</h2>
            <QueryState loading={log.isPending} error={log.error}>
              {log.data?.map((x) => (
                <div key={x.id} className="dash-row">
                  <div>
                    <b>{person(x.actor)?.display_name ?? x.actor}</b> ·{" "}
                    {sources[x.source] ?? x.source} · {actions[x.operation] ?? x.operation}
                    <small>
                      {new Date(x.created_at).toLocaleString("pt-BR")} · {x.target}
                    </small>
                  </div>
                </div>
              ))}
              {!log.data?.length && "Nenhuma ação registrada."}
            </QueryState>
          </article>
        )}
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
                  {banned(x.applicant_id)
                    ? "WL revogada · Banido"
                    : x.adjustment_note
                      ? "Ajustes solicitados"
                      : appLabel[x.status]}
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
                <option value="staff">Staff</option>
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
                  {(g.role !== "staff" || g.discord_id !== a.profile?.discordId) && (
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
        {selected && !app && view === "letters" && (
          <Modal title="Carta" close={() => setSelected(null)}>
            <QueryState loading={!!summary && detail.isPending} error={detail.error}>
              {!summary && "Carta indisponível."}
            </QueryState>
          </Modal>
        )}
        {app && view === "letters" && (
          <Modal title={app.character_name} close={() => setSelected(null)}>
            <p className="text-gold">
              {banned(app.applicant_id)
                ? "WL revogada · Banido"
                : app.adjustment_note
                  ? "Aguardando reenvio"
                  : appLabel[app.status]}
            </p>
            <OriginTags blood={app.magic_bloodline ?? null} trait={app.magic_trait ?? null} />
            <p>
              Nome real: {app.real_name} · {app.real_age} anos
            </p>
            <p>
              Personagem: {app.character_name} · {app.character_age} anos
            </p>
            <p>Discord: @{app.discord_username}</p>
            <p className="whitespace-pre-wrap border border-border p-4">{app.character_lore}</p>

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
            <section className="rounded-xl bg-background/60 p-4">
              <h3>Histórico de avaliações</h3>
              <QueryState loading={reviews.isPending} error={reviews.error}>
                {reviews.data?.map((x) => (
                  <div key={x.id} className="dash-row">
                    <div>
                      <b>{actions[x.revision_action ?? x.new_status] ?? x.new_status}</b> ·{" "}
                      {x.revision_action === "resubmitted"
                        ? "Candidato"
                        : (person(x.reviewer_id)?.display_name ??
                          x.reviewer_id ??
                          "Avaliador indisponível")}
                      <small>{new Date(x.created_at).toLocaleString("pt-BR")}</small>
                      <p className="whitespace-pre-wrap">{x.response}</p>
                    </div>
                  </div>
                ))}
                {!reviews.data?.length &&
                  (app.reviewed_by
                    ? (person(app.reviewed_by)?.display_name ?? app.reviewed_by)
                    : "Sem avaliações registradas.")}
              </QueryState>
            </section>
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
              !app.adjustment_note &&
              !["admitted", "rejected"].includes(app.status) && (
                <>
                  <textarea
                    className={field}
                    rows={4}
                    placeholder="Resposta ao candidato (obrigatória para ajustes ou reprovação)"
                    value={response}
                    maxLength={4000}
                    onChange={(e) => setResponse(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || app.status !== "pending"}
                      className={
                        app.status === "pending"
                          ? "rounded-xl border border-emerald-500/40 bg-emerald-800 px-6 py-3 font-display text-sm text-emerald-50 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          : "rounded-xl border border-emerald-700/50 bg-emerald-950/30 px-6 py-3 font-display text-sm text-emerald-300"
                      }
                      onClick={() =>
                        void decide(
                          app.id,
                          "letter-approved",
                          "Aprovar a carta e encaminhar à entrevista?",
                        )
                      }
                    >
                      {app.status === "pending" ? "Aprovar carta" : "✓ Carta aprovada"}
                    </button>
                    <button
                      type="button"
                      disabled={busy || !(app.status === "approved" || app.status === "interview")}
                      className={`${btnPrimary} disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-50`}
                      onClick={() =>
                        void decide(
                          app.id,
                          "interview-approved",
                          "Aprovar definitivamente esta admissão?",
                        )
                      }
                    >
                      Aprovar entrevista
                    </button>
                    {app.status === "pending" && (
                      <button
                        type="button"
                        className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-amber-200 disabled:opacity-50"
                        disabled={busy || !response.trim() || app.applicant_id === a.profile?.id}
                        onClick={() =>
                          void decide(
                            app.id,
                            "letter-changes",
                            "Enviar orientações ao candidato e aguardar a correção?",
                          )
                        }
                      >
                        Solicitar ajustes
                      </button>
                    )}
                    <button
                      disabled={busy || !response.trim()}
                      className="border border-red-400/50 px-4 py-3 text-red-200"
                      onClick={() =>
                        void decide(
                          app.id,
                          app.status === "pending" ? "letter-rejected" : "interview-rejected",
                          "Reprovar esta inscrição?",
                        )
                      }
                    >
                      Reprovar
                    </button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {app.status === "pending"
                      ? "A entrevista será liberada após a aprovação da carta."
                      : "A entrevista acontece pelo Discord. Registre o resultado após sua realização."}
                  </p>
                </>
              )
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
    </Portal>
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
const sources: Record<string, string> = {
  application_reviews: "Carta",
  job_applications: "Candidatura",
  role_grants: "Cargos",
  site_bans: "Banimento",
  student_characters: "Personagem",
  subjects: "Disciplina",
  lessons: "Aula",
  announcements: "Aviso",
  teacher_characters: "Professor",
  house_point_entries: "Pontos",
};
const actions: Record<string, string> = {
  ...appLabel,
  requested: "Ajustes solicitados",
  resubmitted: "Carta reenviada",
  INSERT: "Criação",
  UPDATE: "Alteração",
  DELETE: "Exclusão",
};
