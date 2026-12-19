import { useCastleAccess } from "@/hooks/use-castle-access";
import { OriginRitual, OriginTags } from "./OriginRitual";
import { useState, type ReactNode } from "react";
import { Check, Clock3, Copy, Feather, LogIn, ScrollText, XCircle } from "lucide-react";
import { LORE_MAX, whitelistSchema, type WhitelistInput } from "@/lib/whitelist";
import type { Application } from "@/lib/models";
import { useAuth } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { QueryState, report } from "@/lib/feedback";
import { links } from "@/lib/links";
import { admissionsRepository } from "@/repositories";
import { btnPrimary, discordAvatar, protocolCode } from "@/lib/ui";
import { discordAdmissions } from "@/repositories/discord-admissions";
import { toast } from "sonner";

type Values = {
  real_name: string;
  real_age: string;
  adult_confirmed: boolean;
  character_name: string;
  character_age: string;
  character_lore: string;
};
const EMPTY: Values = {
  real_name: "",
  real_age: "",
  adult_confirmed: false,
  character_name: "",
  character_age: "",
  character_lore: "",
};
function Ink({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | undefined;
  hint?: ReactNode | undefined;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-end justify-between gap-2">
        <span className="ink-label">{label}</span>
        {hint}
      </span>
      {children}
      {error && (
        <span className="ink-error" data-invalid>
          {error}
        </span>
      )}
    </label>
  );
}

export function LoginGate() {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-gold/30 bg-card/60 p-10 text-center shadow-[0_0_80px_-20px_var(--plum)] backdrop-blur-xl">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-gold/50 text-gold">
        <LogIn className="h-7 w-7" strokeWidth={1.3} />
      </div>
      <h3 className="mt-6 text-2xl text-gold">A coruja precisa saber quem você é</h3>
      <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
        Entre com o Discord para escrever sua carta.
      </p>
    </div>
  );
}

export function LetterForm({
  original,
  onFinished,
  blood,
  trait,
}: {
  original?: Application;
  onFinished: () => void;
  blood: string;
  trait: string;
}) {
  const { profile } = useAuth();
  const [v, setV] = useState<Values>(() =>
    original
      ? {
          real_name: original.real_name,
          real_age: String(original.real_age),
          character_name: original.character_name,
          character_age: String(original.character_age),
          character_lore: original.character_lore,
          adult_confirmed: false,
        }
      : EMPTY,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [doneId, setDoneId] = useState("");
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));
  function validate() {
    const parsed = whitelistSchema.safeParse({
      ...v,
      real_age: Number(v.real_age),
      character_age: Number(v.character_age),
    });
    const next: Record<string, string> = {};
    if (!parsed.success)
      parsed.error.issues.forEach((i) => {
        next[String(i.path[0])] ??= i.message;
      });
    setErrors(next);
    return parsed.success ? parsed.data : null;
  }
  async function submit() {
    const data = validate();
    if (!data) {
      requestAnimationFrame(() =>
        document
          .querySelector("[data-invalid]")
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return;
    }
    if (!profile || sending) return;
    setSending(true);
    try {
      const app = original
        ? await admissionsRepository.resubmit(original, data)
        : await admissionsRepository.createApplication(profile.id, data);
      setDoneId(app.id);
      if (original) {
        onFinished();
        toast.success("Carta reenviada para análise.");
      }

      try {
        await discordAdmissions.syncNickname(app.id);
      } catch {
        toast.warning("Carta enviada, mas não foi possível atualizar seu apelido no Discord.");
      }
    } catch (e) {
      report(e);
    } finally {
      setSending(false);
    }
  }
  if (doneId)
    return (
      <div className="parchment letter-appear mx-auto max-w-xl px-8 py-12 text-center">
        <p className="font-script text-5xl">A coruja partiu!</p>
        <p className="mx-auto mt-4 max-w-sm italic leading-relaxed text-[color:var(--ink-soft)]">
          Sua carta chegou ao castelo.
        </p>
        <button
          onClick={() => void navigator.clipboard?.writeText(protocolCode(doneId))}
          className="mx-auto mt-6 inline-flex items-center gap-2 border-b border-dashed border-[color:var(--ink-soft)] pb-0.5 text-sm tracking-[0.25em]"
        >
          Protocolo {protocolCode(doneId)} <Copy className="h-3.5 w-3.5" />
        </button>
        <div className="mt-8">
          <button onClick={onFinished} className="wax-btn">
            <span>
              Ver minha
              <br />
              carta
            </span>
          </button>
        </div>
      </div>
    );
  return (
    <article className="parchment letter-appear mx-auto max-w-3xl px-6 py-10 text-left md:px-16 md:py-14">
      <div className="absolute right-5 top-5 hidden sm:block md:right-9 md:top-8">
        <div className="stamp-18">+18</div>
      </div>
      <p className="font-script text-4xl leading-tight md:text-5xl">
        Prezados professores e equipe de Hogwarts,
      </p>
      <p className="mt-4 max-w-xl italic leading-relaxed text-[color:var(--ink-soft)]">
        Escrevo por ter sido esquecido pelo Livro de Admissão. Peço, com a devida humildade, um
        lugar entre os alunos de Hogwarts.
      </p>
      <div className="ink-notice mt-7 rounded-xl px-4 py-3 text-[0.95rem] leading-relaxed">
        <strong className="font-display tracking-wide">Servidor +18.</strong> Este é um servidor
        exclusivo para maiores de 18 anos. Ao enviar, você confirma que tem mais de 18 anos.
      </div>
      <hr className="ink-rule my-8" />
      <p className="ink-label mb-4">Quem escreve</p>
      <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <Ink label="Nome real" error={errors["real_name"]}>
          <input
            className="ink-input"
            value={v.real_name}
            maxLength={100}
            onChange={(e) => set("real_name", e.target.value)}
          />
        </Ink>
        <Ink label="Idade real" error={errors["real_age"]}>
          <input
            className="ink-input"
            type="number"
            min={18}
            value={v.real_age}
            onChange={(e) => set("real_age", e.target.value)}
          />
        </Ink>
      </div>
      <div className="mt-6">
        <span className="ink-label mb-1 block">Usuário do Discord</span>
        <div className="flex items-center gap-3 border-b-[1.5px] border-[rgba(70,45,20,0.45)] pb-1.5">
          <img
            src={discordAvatar(profile?.avatar) ?? "/logo.png"}
            alt=""
            className="h-7 w-7 rounded-full border border-[rgba(70,45,20,0.5)]"
          />
          <span className="text-lg">@{profile?.handle}</span>
          <span className="ink-hint ml-auto">conta vinculada</span>
        </div>
      </div>
      <hr className="ink-rule my-8" />
      <p className="ink-label mb-4">O personagem</p>
      <div className="mb-6 rounded-xl border border-[rgba(70,45,20,0.35)] p-4">
        <p className="ink-label mb-2">Origem revelada · resultado fixo</p>
        <OriginTags blood={blood} trait={trait} />
        <p className="mt-2 text-sm italic">
          Escreva a história respeitando sua linhagem e característica. A casa será definida no
          jogo.
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <Ink label="Nome do personagem" error={errors["character_name"]}>
          <input
            className="ink-input"
            value={v.character_name}
            maxLength={100}
            onChange={(e) => set("character_name", e.target.value)}
          />
        </Ink>
        <Ink label="Idade do personagem" error={errors["character_age"]}>
          <input
            className="ink-input"
            type="number"
            min={1}
            value={v.character_age}
            onChange={(e) => set("character_age", e.target.value)}
          />
        </Ink>
      </div>
      <div className="mt-7">
        <Ink
          label="Lore do personagem"
          error={errors["character_lore"]}
          hint={
            <span className="ink-hint">
              {v.character_lore.length.toLocaleString("pt-BR")} / {LORE_MAX.toLocaleString("pt-BR")}
            </span>
          }
        >
          <textarea
            className="ink-area"
            value={v.character_lore}
            maxLength={LORE_MAX}
            onChange={(e) => set("character_lore", e.target.value)}
            placeholder="Conte a história do seu personagem com base na linhagem e característica reveladas: de onde veio, como o Livro de Admissão o esqueceu e o que sentiu ao receber a carta…"
          />
        </Ink>
      </div>
      <label className="mt-9 flex cursor-pointer items-start gap-3 leading-relaxed">
        <input
          type="checkbox"
          className="mt-1.5 h-4 w-4 accent-[#8b1a1a]"
          checked={v["adult_confirmed"]}
          onChange={(e) => set("adult_confirmed", e.target.checked)}
        />
        <span>
          Juro solenemente que tenho mais de 18 anos e estou ciente das regras do servidor.
        </span>
      </label>
      {errors["adult_confirmed"] && (
        <span className="ink-error" data-invalid>
          {errors["adult_confirmed"]}
        </span>
      )}
      <div className="mt-10 grid items-end gap-6 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="italic text-[color:var(--ink-soft)]">Respeitosamente,</p>
          <p className="mt-1 min-h-[3.2rem] border-b border-dashed border-[rgba(70,45,20,0.4)] font-script text-4xl leading-tight">
            {v.character_name.trim() || "\u00a0"}
          </p>
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={sending}
          className="wax-btn disabled:opacity-60"
        >
          <span>{sending ? "Selando…" : <>{original ? "Reenviar" : "Selar e enviar"}</>}</span>
        </button>
      </div>
    </article>
  );
}

const STATUS = {
  pending: { label: "Em análise", color: "#8a5a12", icon: Clock3 },
  approved: { label: "Carta aprovada", color: "#1f5a3a", icon: Check },
  interview: { label: "Entrevista", color: "#7653a7", icon: Feather },
  admitted: { label: "Admissão Concluída", color: "#1f5a3a", icon: Check },
  rejected: { label: "Reprovada", color: "#8b1a1a", icon: XCircle },
} as const;

function Timeline({ app }: { app: Application }) {
  const q = useQuery({
    queryKey: ["application-reviews", app.id],
    queryFn: () => admissionsRepository.reviews(app.id),
  });
  const items = [
    { label: "Inscrição enviada", date: app.created_at, response: null },
    ...(q.data ?? []).map((x) => ({
      label:
        x.revision_action === "requested"
          ? "Ajustes solicitados"
          : x.revision_action === "resubmitted"
            ? "Carta reenviada"
            : STATUS[x.new_status as keyof typeof STATUS].label,
      date: x.created_at,
      response: x.response,
    })),
  ];
  return (
    <div className="mt-8 space-y-4">
      <QueryState loading={q.isPending} error={q.error}>
        {items.map((item, i) => (
          <div key={i} className="border-l border-gold/30 pl-4">
            <p className="font-display">{item.label}</p>
            <p className="text-xs text-[color:var(--ink-soft)]">
              {new Date(item.date).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}
            </p>
            {item.response && <p className="mt-2 whitespace-pre-wrap text-sm">{item.response}</p>}
          </div>
        ))}
      </QueryState>
    </div>
  );
}

export function LetterStatus({
  app,
  onWriteNew,
}: {
  app: Application;
  onWriteNew?: (() => void) | undefined;
}) {
  const castle = useCastleAccess();
  const st = STATUS[app.status];
  const Icon = st.icon;
  return (
    <article className="parchment letter-appear mx-auto max-w-3xl px-7 py-10 text-left md:px-14">
      <header className="flex items-start justify-between gap-4">
        <div>
          <span className="ink-label">Protocolo</span>
          <div className="text-xl tracking-[0.3em]">{protocolCode(app.id)}</div>
        </div>
        <span
          className="-rotate-2 rounded-xl border-2 px-3 py-1 font-display text-xs uppercase tracking-[0.18em]"
          style={{ color: st.color, borderColor: st.color }}
        >
          {st.label}
        </span>
      </header>
      <hr className="ink-rule my-6" />
      <div className="flex items-start gap-4">
        <Icon className="mt-1 h-6 w-6" style={{ color: st.color }} />
        <div>
          <p className="font-script text-4xl md:text-5xl">Para {app.character_name},</p>
          <p className="mt-4 leading-relaxed">
            {app.status === "pending" &&
              "Sua carta chegou ao castelo e aguarda a leitura do corpo docente."}
            {(app.status === "approved" || app.status === "interview") &&
              "Sua carta foi aprovada! Você foi convocado para a próxima etapa da admissão! Confira os horários de entrevistas disponíveis da escola em nosso servidor do Discord."}
            {app.status === "admitted" &&
              "As portas do castelo estão abertas para você! Temos o prazer de anunciar que sua admissão foi oficialmente concedida. Em breve, você percorrerá corredores repletos de segredos, descobrirá os mistérios da magia e escreverá sua própria história. Sua casa ainda é um mistério que somente a cerimônia de seleção poderá revelar. Prepare suas vestes, sua varinha e sua coragem. O próximo capítulo começa agora. Seja bem-vindo ao Aurora RP!"}
            {app.status === "rejected" &&
              "A equipe leu sua carta e pediu ajustes. Você pode escrever uma nova carta quando quiser!"}
          </p>
        </div>
      </div>
      <div className="mt-5">
        <OriginTags blood={app.magic_bloodline ?? null} trait={app.magic_trait ?? null} />
      </div>
      {(app.status === "approved" || app.status === "interview") && links.discord && (
        <a
          href={links.discord}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 block rounded-xl border border-gold/50 p-3 text-center"
        >
          Conferir horários.
        </a>
      )}
      {app.status === "admitted" && (
        <div className="mt-8 rounded-xl border border-green-800/30 bg-green-950/10 p-5">
          <p className="text-sm text-green-800">Sua casa será definida dentro do jogo.</p>
          {links.game && castle.allowed ? (
            <a
              href={links.game}
              className="mt-5 block border border-green-800/40 p-3 text-center text-green-800"
            >
              Conectar ao servidor
            </a>
          ) : (
            <p className="mt-3 text-sm">
              {!links.game
                ? "O acesso ao jogo será disponibilizado em breve."
                : castle.checking
                  ? "Verificando cargo Aluno no Discord…"
                  : castle.failed
                    ? "Não foi possível verificar o cargo Aluno. Tente atualizar a página."
                    : "Aguardando o cargo Aluno no Discord. Procure a Staff se necessário."}
            </p>
          )}
        </div>
      )}
      {app.staff_response && app.status !== "pending" && (
        <blockquote className="mt-7 whitespace-pre-wrap border-l-2 border-[rgba(70,45,20,0.4)] pl-5 text-base italic leading-relaxed">
          {app.staff_response}
        </blockquote>
      )}
      <Timeline app={app} />
      {onWriteNew && (
        <div className="mt-8 flex justify-end">
          <button onClick={onWriteNew} className="wax-btn">
            <span>
              Nova
              <br />
              carta
            </span>
          </button>
        </div>
      )}
    </article>
  );
}

export function LetterDesk() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["my-apps", profile?.id],
    queryFn: () => admissionsRepository.listMyApplications(profile!.id),
    enabled: !!profile,
    staleTime: 15000,
  });
  const [writeNew, setWriteNew] = useState(false);
  const [origin, setOrigin] = useState<{ blood: string; trait: string } | null>(null);
  const latest = q.data?.[0];
  return (
    <QueryState loading={q.isPending} error={q.error}>
      {latest?.adjustment_note ? (
        <div className="space-y-5">
          <section className="rounded-xl border border-gold/30 bg-card p-5">
            <h2 className="text-xl text-gold">Ajustes solicitados</h2>
            <p className="mt-2 whitespace-pre-wrap">{latest.adjustment_note}</p>
            <p className="mt-3 text-sm text-muted-foreground">
              Edite e reenvie a mesma carta. Seu protocolo e sorteios serão mantidos.
            </p>
          </section>
          <LetterForm
            key={latest.id + ":" + latest.revision_no}
            original={latest}
            blood={latest.magic_bloodline ?? ""}
            trait={latest.magic_trait ?? ""}
            onFinished={() => {
              void qc.invalidateQueries({ queryKey: ["my-apps"] });
              void qc.invalidateQueries({ queryKey: ["application-reviews", latest.id] });
            }}
          />
        </div>
      ) : latest && !(latest.status === "rejected" && writeNew) ? (
        <LetterStatus
          app={latest}
          onWriteNew={latest.status === "rejected" ? () => setWriteNew(true) : undefined}
        />
      ) : !origin ? (
        <OriginRitual key={profile?.id} onReady={(blood, trait) => setOrigin({ blood, trait })} />
      ) : (
        <LetterForm
          blood={origin.blood}
          trait={origin.trait}
          onFinished={() => {
            setWriteNew(false);
            setOrigin(null);
            void qc.invalidateQueries({ queryKey: ["my-apps"] });
          }}
        />
      )}
    </QueryState>
  );
}
