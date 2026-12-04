import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { academic } from "@/repositories/academic";
import { useAuth } from "@/lib/auth";
import { QueryState, report } from "@/lib/feedback";
import { toast } from "sonner";
import { Download, Paperclip } from "lucide-react";
const card = "aurora-surface rounded-2xl border border-border bg-card/80 p-5 space-y-4";
const field =
  "aurora-field w-full rounded-xl border border-border bg-background/60 px-4 py-3 text-sm";
const statusLabel: Record<string, string> = {
  pending: "Em avaliação",
  approved: "Aprovado — faltas justificadas",
  rejected: "Reprovado",
};
function Attachment({ path, name }: { path: string | null; name: string | null }) {
  if (!path || !name) return null;
  return (
    <button
      type="button"
      className="aurora-action flex items-center gap-2"
      onClick={() => void academic.downloadRecovery(path, name).catch(report)}
    >
      <Download className="h-4 w-4" /> {name}
    </button>
  );
}
function weekLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");
}
function useRecoveryAction() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries({ queryKey: ["weekly-recovery"] });
      await qc.invalidateQueries({ queryKey: ["recovery-students"] });
      await qc.invalidateQueries({ queryKey: ["academic-records"] });
      toast.success("Registro salvo.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  }
  return { busy, run };
}
export function StudentRecovery({ characterId }: { characterId: string }) {
  const { profile } = useAuth();
  const q = useQuery({
    queryKey: ["weekly-recovery", profile?.id, characterId],
    queryFn: () => academic.myRecovery(characterId),
    refetchInterval: 30000,
    retry: false,
  });
  const { busy, run } = useRecoveryAction();
  return (
    <div className="space-y-4">
      <section className={card}>
        <h3 className="text-xl">Recuperação semanal</h3>
        <p>
          Um trabalho por semana pode justificar as faltas validadas da semana anterior, após
          aprovação da equipe escolar. Não substitui notas de provas.
        </p>
      </section>
      <QueryState loading={q.isPending} error={q.error}>
        {!q.data?.length && <p>Nenhum trabalho atribuído a este personagem.</p>}
        {q.data?.map((t) => (
          <article className={card} key={t.id}>
            <p className="text-xs text-gold">Semana de {weekLabel(t.week_start)}</p>
            <h3 className="text-xl">{t.title}</h3>
            <p className="whitespace-pre-wrap">{t.instructions}</p>
            <Attachment path={t.attachment_path} name={t.attachment_name} />
            {t.submission_id ? (
              <>
                <p className="text-gold">{statusLabel[t.status ?? ""]}</p>
                <p className="whitespace-pre-wrap break-words">{t.answer}</p>
                {t.feedback && <p>Resposta da equipe: {t.feedback}</p>}
              </>
            ) : t.is_open && t.eligible ? (
              <form
                className="space-y-3"
                onSubmit={(e: FormEvent<HTMLFormElement>) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (confirm("Enviar o trabalho? Você terá um envio nesta semana."))
                    void run(() =>
                      academic.submitRecovery(t.id, characterId, String(f.get("answer") ?? "")),
                    );
                }}
              >
                <label className="block text-sm">
                  Sua resposta (texto ou link para o trabalho)
                  <textarea
                    className={field}
                    name="answer"
                    minLength={2}
                    maxLength={20000}
                    required
                    rows={5}
                  />
                </label>
                <button disabled={busy} className="aurora-action">
                  Enviar trabalho
                </button>
              </form>
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.is_open
                  ? "Você não tem faltas validadas na semana anterior."
                  : "Prazo encerrado."}
              </p>
            )}
          </article>
        ))}
      </QueryState>
    </div>
  );
}
export function RecoveryManagement() {
  const { isStaff, isProfessor, profile } = useAuth();
  const allowed = isStaff || isProfessor;
  const q = useQuery({
    queryKey: ["weekly-recovery", "management", profile?.id],
    queryFn: academic.staffRecovery,
    enabled: allowed && !!profile,
    retry: false,
  });
  const students = useQuery({
    queryKey: ["recovery-students", profile?.id],
    queryFn: academic.recoveryStudents,
    enabled: allowed && !!profile,
    retry: false,
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const { busy, run } = useRecoveryAction();
  if (!allowed) return null;
  const available = students.data ?? [];
  const recipients = selected.filter((id) => available.some((c) => c.id === id));
  return (
    <section className={`${card} lg:col-span-2`}>
      <h2 className="text-2xl text-gold">Recuperação semanal</h2>
      <p className="text-sm text-muted-foreground">
        Escolha os personagens com faltas validadas na semana anterior. Cada um recebe um trabalho
        por semana; o material é privado.
      </p>
      <form
        className="space-y-4"
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const attachment = f.get("attachment");
          if (
            !recipients.length ||
            !confirm(`Enviar atividade para ${recipients.length} personagem(ns)?`)
          )
            return;
          void run(async () => {
            await academic.publishRecovery(
              String(f.get("title") ?? ""),
              String(f.get("instructions") ?? ""),
              recipients,
              attachment instanceof File && attachment.size > 0 ? attachment : undefined,
            );
            form.reset();
            setSelected([]);
          });
        }}
      >
        <div className="space-y-2 rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium">Destinatários</h3>
            <span className="text-sm text-gold">{recipients.length} selecionado(s)</span>
          </div>
          <input
            className={field}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar personagem"
            aria-label="Pesquisar personagem"
          />
          <QueryState loading={students.isPending} error={students.error}>
            {!available.length && (
              <p className="text-sm text-muted-foreground">
                Nenhum aluno elegível nas suas aulas. Valide as faltas da semana anterior primeiro;
                quem já recebeu atividade não aparece aqui.
              </p>
            )}
            <div className="max-h-64 overflow-y-auto space-y-2">
              {available
                .filter((c) =>
                  c.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
                )
                .map((c) => (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-background/40 p-3"
                  >
                    <input
                      type="checkbox"
                      checked={recipients.includes(c.id)}
                      onChange={(e) =>
                        setSelected((old) =>
                          e.target.checked ? [...old, c.id] : old.filter((id) => id !== c.id),
                        )
                      }
                    />
                    <span>
                      {c.name}{" "}
                      <span className="text-xs text-muted-foreground">· {c.school_year}º ano</span>
                    </span>
                  </label>
                ))}
            </div>
          </QueryState>
        </div>
        <label className="block space-y-2 text-sm">
          Título
          <input className={field} name="title" required minLength={2} maxLength={160} />
        </label>
        <label className="block space-y-2 text-sm">
          Instruções
          <textarea
            className={field}
            name="instructions"
            required
            minLength={2}
            maxLength={10000}
            rows={4}
          />
        </label>
        <label className="block space-y-2 text-sm">
          <span className="flex items-center gap-2">
            <Paperclip className="h-4 w-4" /> Material complementar (opcional)
          </span>
          <input
            className={field}
            name="attachment"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.docx"
          />
          <span className="text-xs text-muted-foreground">PDF, PNG, JPG ou DOCX · até 10 MB</span>
        </label>
        <button disabled={busy || !recipients.length} className="aurora-action">
          Enviar trabalho aos selecionados
        </button>
      </form>
      <h3 className="text-xl text-gold">Trabalhos enviados</h3>
      <QueryState loading={q.isPending} error={q.error}>
        {!q.data?.length && (
          <p className="text-sm text-muted-foreground">Nenhuma atividade atribuída.</p>
        )}
        {q.data?.map((t) => (
          <article
            key={`${t.id}-${t.character_id}`}
            className="rounded-xl border border-border p-4 space-y-2"
          >
            <p className="text-xs text-gold">Semana de {weekLabel(t.week_start)}</p>
            <h3>{t.title}</h3>
            <p className="text-sm text-gold">{t.character_name}</p>
            <Attachment path={t.attachment_path} name={t.attachment_name} />
            {!t.submission_id ? (
              <p>Aguardando entrega.</p>
            ) : (
              <>
                <p>
                  {t.character_name} · {statusLabel[t.status ?? ""]}
                </p>
                <p className="whitespace-pre-wrap break-words">{t.answer}</p>
                {t.feedback && <p>{t.feedback}</p>}
                {t.status === "pending" && (
                  <form
                    className="space-y-2"
                    onSubmit={(e: FormEvent<HTMLFormElement>) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const approve = f.get("decision") === "approved";
                      if (
                        confirm(
                          approve
                            ? "Aprovar e justificar as faltas da semana anterior?"
                            : "Reprovar este trabalho?",
                        )
                      )
                        void run(() =>
                          academic.reviewRecovery(
                            t.submission_id!,
                            approve,
                            String(f.get("feedback") ?? ""),
                          ),
                        );
                    }}
                  >
                    <label className="block text-sm">
                      Decisão
                      <select className={field} name="decision" required defaultValue="">
                        <option value="">Selecionar</option>
                        <option value="approved">Aprovar</option>
                        <option value="rejected">Reprovar</option>
                      </select>
                    </label>
                    <label className="block text-sm">
                      Comentário
                      <textarea className={field} name="feedback" maxLength={4000} />
                    </label>
                    <button disabled={busy} className="aurora-action">
                      Salvar avaliação
                    </button>
                  </form>
                )}
              </>
            )}
          </article>
        ))}
      </QueryState>
    </section>
  );
}
