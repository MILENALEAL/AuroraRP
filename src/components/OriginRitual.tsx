import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, MoonStar, Droplets, Check, RefreshCw, ArrowRight } from "lucide-react";
import { origins } from "@/repositories/origins";
import { originName } from "@/lib/origins";
import { useAuth } from "@/lib/auth";
import { QueryState, message } from "@/lib/feedback";
import { btnPrimary, btnOutline } from "@/lib/ui";
import { links } from "@/lib/links";

export function OriginTags({ blood, trait }: { blood?: string | null; trait?: string | null }) {
  if (!blood && !trait) return null;
  return (
    <div className="flex flex-wrap gap-2 items-center text-sm" aria-label="Origem mágica">
      {blood && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-current/30 px-3 py-1">
          <Droplets className="h-3.5 w-3.5" />
          {originName(blood)}
        </span>
      )}
      {trait && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-current/30 px-3 py-1">
          <Sparkles className="h-3.5 w-3.5" />
          {originName(trait)}
        </span>
      )}
    </div>
  );
}
function CelestialSeal({ active }: { active: boolean }) {
  const stars = [
    [40, 128],
    [80, 64],
    [130, 35],
    [208, 52],
    [270, 94],
    [287, 177],
    [253, 238],
    [173, 267],
    [101, 242],
    [51, 207],
    [159, 112],
    [190, 154],
    [125, 184],
    [212, 196],
    [91, 152],
  ];
  return (
    <svg
      className={`origin-seal mx-auto w-full max-w-[330px] ${active ? "origin-revealing" : ""}`}
      viewBox="0 0 320 320"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="origin-aura">
          <stop stopColor="#b47be5" stopOpacity=".45" />
          <stop offset="1" stopColor="#b47be5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="origin-gold">
          <stop stopColor="#9b76bb" />
          <stop offset=".5" stopColor="#f1db9f" />
          <stop offset="1" stopColor="#9b76bb" />
        </linearGradient>
      </defs>
      <circle cx="160" cy="160" r="158" fill="url(#origin-aura)" />
      <g className="origin-orbit" fill="none" stroke="url(#origin-gold)">
        <circle cx="160" cy="160" r="126" opacity=".62" strokeDasharray="2 7" />
        <circle cx="160" cy="160" r="115" opacity=".5" />
        <ellipse cx="160" cy="160" rx="135" ry="60" transform="rotate(-35 160 160)" opacity=".7" />
        <ellipse cx="160" cy="160" rx="135" ry="60" transform="rotate(35 160 160)" opacity=".4" />
        <circle cx="160" cy="45" r="4" fill="#eed6a0" />
        <circle cx="160" cy="275" r="3" fill="#eed6a0" />
        <path
          d="M40 128L80 64L130 35L208 52L270 94M287 177L253 238L173 267L101 242L51 207"
          opacity=".45"
        />
      </g>
      <g fill="#f8dfb2">
        {stars.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              className="origin-star"
              style={{ animationDelay: `${i * 0.17}s` }}
              d="M0 -5 Q1 -1 5 0 Q1 1 0 5 Q-1 1 -5 0 Q-1 -1 0 -5Z"
            />
          </g>
        ))}
      </g>
      <g className="origin-moon" fill="none" stroke="#f4dda7" strokeWidth="1.5">
        <path
          d="M177 91 A72 72 0 1 0 219 211 A60 60 0 0 1 177 91Z"
          fill="#d5b37c"
          fillOpacity=".86"
        />
        <path
          d="M202 103 L206 123 L226 127 L206 131 L202 151 L198 131 L178 127 L198 123Z"
          fill="#f8e8bd"
        />
        <path d="M230 155L236 161L230 167L224 161Z" fill="#eed6a0" />
      </g>
    </svg>
  );
}
export function OriginRitual({ onReady }: { onReady: (blood: string, trait: string) => void }) {
  const a = useAuth(),
    qc = useQueryClient();
  const q = useQuery({
    queryKey: ["my-origin", a.profile?.id],
    queryFn: origins.mine,
    enabled: !!a.profile,
  });
  const opts = useQuery({
    queryKey: ["origin-options"],
    queryFn: origins.options,
    enabled: !!a.profile,
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [reveal, setReveal] = useState(false);
  const o = q.data;
  const step = !o ? "blood" : !o.trait ? "trait" : "done";
  useEffect(() => {
    if (!reveal) return;
    const id = window.setTimeout(() => setReveal(false), 900);
    return () => window.clearTimeout(id);
  }, [reveal]);
  async function sync() {
    await origins.sync();
    await qc.invalidateQueries({ queryKey: ["my-origin"] });
  }
  async function act() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (step === "done") await sync();
      else {
        const next = await origins.roll(step);
        qc.setQueryData(["my-origin", a.profile?.id], next);
        setReveal(true);
        if (next.trait && !next.roles_applied_at) await sync();
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <QueryState loading={q.isPending || opts.isPending} error={q.error || opts.error}>
      <section className="origin-ritual mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-gold/25 px-5 py-10 text-center md:p-12">
        <p className="text-xs uppercase tracking-[.32em] text-gold">
          Descubra a origem do seu personagem
        </p>
        <div className="mt-6 flex justify-center gap-5 text-xs text-muted-foreground">
          <span className={o ? "text-gold" : ""}>{o ? "✓ " : "I · "}Linhagem</span>
          <span className={o?.trait ? "text-gold" : ""}>
            {o?.trait ? "✓ " : "II · "}Característica
          </span>
        </div>
        <CelestialSeal active={busy || reveal} />
        <h2 className="text-3xl text-gold md:text-4xl">
          {step === "blood"
            ? "O céu guarda o início da sua história."
            : step === "trait"
              ? "O sangue revelou seu primeiro segredo."
              : "Seu destino foi revelado."}
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground">
          {step === "blood"
            ? "Antes de escrever sua carta, descubra a origem do seu personagem principal. O resultado é único e fica vinculado ao Discord."
            : step === "trait"
              ? "Agora descubra a característica que acompanhará sua jornada."
              : "Use os dois resultados para construir a história do personagem. Eles serão oficiais após sua admissão."}
        </p>
        {o && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2 text-left">
            {[o.bloodline, o.trait].map((code, i) => {
              const option = opts.data?.find((x) => x.code === code);
              return (
                <div className="rounded-2xl border border-gold/20 bg-background/40 p-4" key={i}>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">
                    {i === 0 ? "Linhagem" : "Característica"}
                  </p>
                  <p className="mt-2 text-xl text-gold">{originName(code)}</p>
                  {option?.description && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                      {option.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="mt-7 flex flex-col items-center gap-3">
          {step === "done" && o?.roles_applied_at && o.trait ? (
            <>
              <p className="flex items-center gap-2 text-sm text-gold">
                <Check className="h-4 w-4" /> Cargos registrados no Discord
              </p>
              <button className={btnPrimary} onClick={() => onReady(o.bloodline, o.trait!)}>
                Escrever minha carta <ArrowRight className="h-4 w-4" />
              </button>
              <button
                className="text-xs text-muted-foreground underline hover:text-gold"
                disabled={busy}
                onClick={() => void act()}
              >
                {busy ? "Sincronizando…" : "Sincronizar cargos novamente"}
              </button>
            </>
          ) : (
            <button disabled={busy || reveal} className={btnPrimary} onClick={() => void act()}>
              {step === "blood" ? (
                <MoonStar className="h-4 w-4" />
              ) : step === "trait" ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {busy
                ? "Revelando…"
                : step === "blood"
                  ? "Revelar minha linhagem"
                  : step === "trait"
                    ? "Revelar minha característica"
                    : "Sincronizar cargos do Discord"}
            </button>
          )}
          {error && (
            <p role="alert" className="max-w-lg text-sm text-red-200">
              {error}
            </p>
          )}
          {step === "done" && !o?.roles_applied_at && links.discord && (
            <a className={btnOutline} href={links.discord} target="_blank" rel="noreferrer">
              Entrar no Discord
            </a>
          )}
          <p className="text-xs text-muted-foreground">
            Recarregar a página ou reenviar a carta não altera seu resultado. Ele é único e oficial
          </p>
        </div>
      </section>
    </QueryState>
  );
}
