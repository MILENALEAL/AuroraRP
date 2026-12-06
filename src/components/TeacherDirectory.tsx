import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, GraduationCap, Pencil, Search } from "lucide-react";
import { moderation, type StaffTeacher } from "@/repositories/moderation";
import { admissionsRepository } from "@/repositories";
import { QueryState, report } from "@/lib/feedback";
import { toast } from "sonner";
import { btnPrimary, btnOutline } from "@/lib/ui";
const panel = "aurora-surface rounded-2xl border border-border bg-card/70 p-5 md:p-7 space-y-4";
const field =
  "aurora-field w-full rounded-xl border border-border bg-background/50 px-4 py-3 text-sm";
export function TeacherDirectory() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["staff-teachers"], queryFn: moderation.teachers });
  const subjects = useQuery({ queryKey: ["staff-teacher-subjects"], queryFn: moderation.subjects });
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<StaffTeacher | null>(null);
  const [busy, setBusy] = useState(false);
  const [create, setCreate] = useState(false);
  const act = async (fn: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      await qc.invalidateQueries();
      setEditing(null);
      setCreate(false);
      toast.success("Professor atualizado.");
    } catch (e) {
      report(e);
    } finally {
      setBusy(false);
    }
  };
  const data = (q.data ?? []).filter(
    (p) =>
      p.is_active &&
      p.account_has_role &&
      `${p.name} ${p.discord_id}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-5">
      <header className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-gold">Staff · Gestão docente</p>
            <h2 className="mt-2 text-3xl flex gap-2 items-center">
              <GraduationCap className="h-7 w-7 text-gold" /> Corpo docente
            </h2>
          </div>
          <button
            className={btnPrimary}
            onClick={() => {
              setCreate(!create);
              setEditing(null);
            }}
          >
            {create ? "Cancelar" : "+ Professor"}
          </button>
        </div>
        <p className="text-sm text-muted-foreground">
          Gerencie personagens professores e suas disciplinas, preservando aulas e notas antigas. O
          Discord identifica a conta, não o personagem.
        </p>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 left-3 h-4 w-4 text-gold" />
          <input
            className={`${field} aurora-search-input`}
            placeholder="Pesquisar professor ou ID Discord"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>
      {create && (
        <form
          className={panel}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void act(() =>
              admissionsRepository.grant(
                String(f.get("discord")).trim(),
                "professor",
                String(f.get("name")).trim(),
              ),
            );
          }}
        >
          <h3 className="text-xl text-gold">Cadastrar professor</h3>
          <label className="block text-sm space-y-1">
            ID Discord
            <input name="discord" pattern="[0-9]{17,20}" required className={field} />
          </label>
          <label className="block text-sm space-y-1">
            Nome do personagem
            <input name="name" required minLength={2} maxLength={80} className={field} />
          </label>
          <button className={btnPrimary} disabled={busy}>
            Cadastrar
          </button>
        </form>
      )}
      <QueryState loading={q.isPending || subjects.isPending} error={q.error ?? subjects.error}>
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((p) => (
            <article className={panel} key={p.id}>
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <h3 className="text-xl">{p.name}</h3>
                  <p className="text-xs text-muted-foreground">Discord {p.discord_id}</p>
                </div>
                <span className="text-xs text-gold">
                  {p.is_active && p.account_has_role ? "Ativo" : "Inativo"}
                </span>
              </div>
              <p className="text-sm">
                {(subjects.data ?? [])
                  .filter((s) => p.subject_ids.includes(s.id))
                  .map((s) => s.name)
                  .join(" · ") || "Sem disciplinas vinculadas"}
              </p>
              <p className="text-xs text-muted-foreground">
                {p.lesson_count} aulas, provas ou eventos no histórico
              </p>
              <div className="flex gap-2">
                <button
                  className={btnOutline}
                  onClick={() => {
                    setEditing(p);
                    setCreate(false);
                  }}
                >
                  <Pencil className="h-4 w-4" /> Editar
                </button>
                {p.is_active && (
                  <button
                    disabled={busy}
                    className="rounded-xl border border-red-400/30 px-4 py-2 text-sm text-red-200"
                    onClick={() => {
                      if (confirm("Desativar este personagem professor? O histórico será mantido."))
                        void act(() =>
                          moderation.updateTeacher(p.id, p.name, false, p.subject_ids),
                        );
                    }}
                  >
                    Desativar
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
        {!data.length && (
          <p className="text-muted-foreground">Nenhum professor ativo encontrado.</p>
        )}
      </QueryState>
      {editing && (
        <form
          className={panel}
          key={editing.id}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void act(() =>
              moderation.updateTeacher(
                editing.id,
                String(f.get("name")).trim(),
                f.get("active") === "on",
                f.getAll("subjects").map(String),
              ),
            );
          }}
        >
          <h3 className="text-xl text-gold">Editar {editing.name}</h3>
          <p className="text-sm text-muted-foreground">
            Para trocar de conta Discord, cadastre um novo personagem e desative o anterior para
            preservar a autoria das aulas e notas.
          </p>
          <label className="block space-y-1 text-sm">
            Nome
            <input
              name="name"
              className={field}
              defaultValue={editing.name}
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label className="flex gap-2 items-center text-sm">
            <input type="checkbox" name="active" defaultChecked={editing.is_active} /> Personagem
            ativo
          </label>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="text-sm text-gold mb-2">Disciplinas vinculadas</legend>
            {(subjects.data ?? []).map((s) => (
              <label
                key={s.id}
                className="rounded-lg border border-border p-3 flex items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  name="subjects"
                  value={s.id}
                  defaultChecked={editing.subject_ids.includes(s.id)}
                />
                {s.name}
                {!s.is_active && " (inativa)"}
              </label>
            ))}
          </fieldset>
          <div className="flex gap-2">
            <button className={btnPrimary} disabled={busy}>
              Salvar
            </button>
            <button type="button" className={btnOutline} onClick={() => setEditing(null)}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
