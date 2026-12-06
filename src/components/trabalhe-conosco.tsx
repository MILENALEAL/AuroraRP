import { useState } from "react";
import { BookOpen, CheckCircle2, ChevronRight, Shield, Sparkles, Video, X } from "lucide-react";
import type { WorkArea } from "@/lib/models";
import { useAuth } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { report, QueryState } from "@/lib/feedback";
import { admissionsRepository } from "@/repositories";

const areas: { id: WorkArea; title: string; text: string; icon: typeof BookOpen }[] = [
  {
    id: "professor",
    title: "Professor",
    text: "Ministre aulas e guie os alunos de Hogwarts.",
    icon: BookOpen,
  },
  {
    id: "moderacao",
    title: "Moderação",
    text: "Ajude na organização, suporte e convivência da comunidade.",
    icon: Shield,
  },
  {
    id: "lore-maker",
    title: "Lore Maker",
    text: "Expanda o universo e crie histórias para o servidor.",
    icon: Sparkles,
  },
  {
    id: "streamer",
    title: "Streamer",
    text: "Compartilhe o universo do Aurora RP em transmissões e conteúdos.",
    icon: Video,
  },
];

export function TrabalheConosco() {
  const a = useAuth();
  const isLogged = !!a.profile;
  const qc = useQueryClient();
  const catalog = useQuery({
    queryKey: ["job-areas"],
    queryFn: () => admissionsRepository.areas(),
    enabled: !a.loading && !a.error,
  });
  const mine = useQuery({
    queryKey: ["my-work", a.profile?.id],
    queryFn: () => admissionsRepository.myWork(a.profile!.id),
    enabled: isLogged,
  });
  const [active, setActive] = useState<WorkArea | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const areaId = catalog.data?.find((x) => x.slug === active)?.id;
  const exists = mine.data?.some((x) => x.area_id === areaId && x.status !== "rejected");
  const open = (area: WorkArea) => {
    setSubmitted(false);
    setActive(area);
  };
  const close = () => {
    if (!sending) {
      setActive(null);
      setSubmitted(false);
    }
  };
  if (
    a.loading ||
    catalog.isPending ||
    (isLogged && mine.isPending) ||
    catalog.error ||
    mine.error ||
    a.error
  )
    return (
      <QueryState
        loading={a.loading || (!a.error && catalog.isPending) || (isLogged && mine.isPending)}
        error={a.error || catalog.error || mine.error}
      >
        {null}
      </QueryState>
    );
  return (
    <section className="mx-auto max-w-5xl px-6 py-20">
      <div className="text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-gold">Equipe</p>
        <h1 className="mt-5 text-5xl text-gold">Trabalhe Conosco</h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">
          Ajude a construir e expandir o universo do Aurora RP. Cada área tem uma função diferente
          dentro da comunidade.
        </p>
      </div>
      {!isLogged && (
        <div className="mx-auto mt-12 max-w-xl rounded-xl border border-gold/20 bg-card/60 p-8 text-center">
          <p className="text-lg text-gold">Entre com o Discord para se candidatar.</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Use o botão Entrar no topo da página.
          </p>
        </div>
      )}
      <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {areas
          .filter((x) => catalog.data?.some((y) => y.slug === x.id))
          .map(({ id, title, text, icon: Icon }) => (
            <button
              key={id}
              disabled={!isLogged}
              onClick={() => open(id)}
              className="group rounded-xl border border-border bg-card/60 p-8 text-left transition hover:-translate-y-1 hover:border-gold/60 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon className="h-10 w-10 text-gold" strokeWidth={1.3} />
              <h2 className="mt-6 text-2xl text-foreground">{title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
              <span className="mt-6 inline-flex items-center text-xs uppercase tracking-widest text-gold">
                Candidatar-se <ChevronRight className="ml-1 h-4 w-4" />
              </span>
            </button>
          ))}
      </div>
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="max-h-[90vh] overflow-y-auto w-full max-w-2xl rounded-xl border border-gold/30 bg-[#0B0A0E]/95 p-6 shadow-[0_0_60px_rgba(43,15,42,.8)]">
            <div className="flex items-center justify-between border-b border-border pb-5">
              <div>
                <p className="text-xs uppercase tracking-widest text-gold">Trabalhe Conosco</p>
                <h2 className="mt-2 text-2xl text-foreground">
                  {areas.find((a) => a.id === active)?.title}
                </h2>
              </div>
              <button onClick={close} className="text-muted-foreground hover:text-gold">
                <X />
              </button>
            </div>
            {exists && !submitted ? (
              <div className="py-14 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-gold" />
                <h3 className="mt-5 text-2xl text-gold">Você já possui uma candidatura</h3>
                <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
                  Uma candidatura por área fica registrada no sistema. Se ela for reprovada, você
                  poderá se candidatar novamente.
                </p>
                <button
                  onClick={close}
                  className="mt-7 rounded-xl border border-gold/40 px-6 py-3 text-xs uppercase tracking-widest text-gold"
                >
                  Voltar
                </button>
              </div>
            ) : submitted ? (
              <div className="py-14 text-center">
                <CheckCircle2 className="mx-auto h-14 w-14 text-green-400" />
                <h3 className="mt-5 text-2xl text-gold">Candidatura recebida</h3>
                <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">
                  Sua inscrição foi enviada para análise da equipe. O histórico ficará no sistema
                  interno.
                </p>
                <button
                  onClick={close}
                  className="mt-7 rounded-xl border border-gold/40 px-6 py-3 text-xs uppercase tracking-widest text-gold"
                >
                  Fechar
                </button>
              </div>
            ) : (
              <WorkForm
                area={active}
                discordId={a.profile?.discordId ?? ""}
                sending={sending}
                onSubmit={async (answers) => {
                  if (!a.profile || !areaId || sending) return;
                  setSending(true);
                  try {
                    await admissionsRepository.createWorkApplication(a.profile.id, areaId, answers);
                    setSubmitted(true);
                    void qc.invalidateQueries({ queryKey: ["my-work"] });
                  } catch (e) {
                    report(e);
                  } finally {
                    setSending(false);
                  }
                }}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function WorkForm({
  area,
  onSubmit,
  sending,
  discordId,
}: {
  area: WorkArea;
  sending: boolean;
  discordId: string;
  onSubmit: (answers: Record<string, string>) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const fields: [string, string][] =
    area === "professor"
      ? [
          ["Matéria de interesse", "Qual disciplina gostaria de ministrar?"],
          ["Experiência", "Conte sobre sua experiência com RP, aulas ou escrita."],
          ["Disponibilidade", "Quais dias e horários você teria disponíveis?"],
        ]
      : area === "moderacao"
        ? [
            ["Experiência", "Conte sua experiência com moderação e comunidades."],
            ["Conflitos", "Como resolveria um conflito entre jogadores mantendo postura ética?"],
            ["Disponibilidade", "Quais dias e horários você teria disponíveis?"],
          ]
        : area === "streamer"
          ? [
              ["Canal", "Informe a plataforma e o link do seu canal/perfil."],
              ["Experiência", "Conte sobre sua experiência com streams e criação de conteúdo."],
              ["Proposta", "Que tipo de conteúdo do Aurora RP pretende produzir?"],
              ["Disponibilidade", "Qual sua frequência ou horário de transmissões?"],
            ]
          : [
              [
                "Experiência",
                "Conte sobre sua experiência com escrita, lore ou criação de mundos.",
              ],
              ["Proposta", "Que tipo de conteúdo gostaria de criar para o Aurora RP?"],
              ["Disponibilidade", "Quais dias e horários você teria disponíveis?"],
            ];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (
          answers["ID do Discord"]?.trim() === discordId &&
          fields.every(([k]) => answers[k]?.trim())
        )
          onSubmit({ ...answers, "ID do Discord": discordId });
      }}
      className="space-y-5 pt-6"
    >
      <label className="block">
        <span className="text-sm font-display text-gold">ID do Discord</span>
        <input
          required
          inputMode="numeric"
          pattern="[0-9]{17,20}"
          maxLength={20}
          value={answers["ID do Discord"] ?? ""}
          onChange={(e) => setAnswers({ ...answers, "ID do Discord": e.target.value.trim() })}
          placeholder="Cole o ID da conta conectada"
          className="mt-2 w-full rounded-xl border border-border bg-background/50 p-3 text-sm outline-hidden focus:border-gold"
        />
        <span className="mt-1 block text-xs text-muted-foreground">
          Use o ID da sua própria conta Discord.{" "}
          {answers["ID do Discord"] && answers["ID do Discord"] !== discordId && (
            <span className="text-red-300">O ID não corresponde à conta conectada.</span>
          )}
        </span>
      </label>
      {fields.map(([label, placeholder]) => (
        <label key={label} className="block">
          <span className="text-sm font-display text-gold">{label}</span>
          <textarea
            required
            maxLength={4000}
            rows={label === "Disponibilidade" ? 3 : 5}
            value={answers[label] ?? ""}
            onChange={(e) => setAnswers({ ...answers, [label]: e.target.value })}
            placeholder={placeholder}
            className="mt-2 w-full rounded-xl border border-border bg-background/50 p-3 text-sm text-foreground outline-hidden focus:border-gold"
          />
        </label>
      ))}
      <button
        disabled={sending || answers["ID do Discord"] !== discordId || !discordId}
        type="submit"
        className="w-full rounded-xl border border-gold/50 bg-gold/5 px-5 py-3 text-sm uppercase tracking-widest text-gold hover:bg-gold hover:text-black"
      >
        Enviar candidatura
      </button>
    </form>
  );
}
