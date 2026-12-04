import { useEffect, useState, type ReactNode } from "react";
import { Check, Clock3, Copy, Feather, LogIn, ScrollText, XCircle } from "lucide-react";
import { HOUSES, LORE_MAX, whitelistSchema, type WhitelistInput } from "@/lib/whitelist";
import { MOCK_USER, type MockApplication } from "@/lib/mock-data";
import { admissionsRepository } from "@/repositories";
import { btnPrimary, discordAvatar, protocolCode } from "@/lib/ui";

const HOUSE_STYLE: Record<(typeof HOUSES)[number], { color: string; trait: string }> = {
  "Grifinória": { color: "#9b1c1c", trait: "Coragem" },
  "Sonserina": { color: "#1f6b43", trait: "Ambição" },
  "Corvinal": { color: "#254a8f", trait: "Sabedoria" },
  "Lufa-Lufa": { color: "#b8860b", trait: "Lealdade" },
};

type Values = { real_name: string; real_age: string; adult_confirmed: boolean; character_name: string; character_age: string; character_lore: string; house_preference_1: string; house_preference_2: string; discord_username: string };
const EMPTY: Values = { real_name: "", real_age: "", adult_confirmed: false, character_name: "", character_age: "", character_lore: "", house_preference_1: "", house_preference_2: "", discord_username: MOCK_USER.handle };

function Shield({ color, filled }: { color: string; filled: boolean }) {
  return <svg viewBox="0 0 24 28" className="h-7 w-6 shrink-0" aria-hidden><path d="M12 1.5 22 5v9c0 6-4.2 10.2-10 12.5C6.2 24.2 2 20 2 14V5Z" fill={filled ? color : "none"} stroke={color} strokeWidth="1.6"/><path d="m7.5 13.5 3 3 6-6.5" fill="none" stroke="#f6e8c3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity={filled ? 1 : 0}/></svg>;
}
function HousePicker({ value, onChange, disabled }: { value: string; onChange: (h: string) => void; disabled?: string }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{HOUSES.map((h) => { const st = HOUSE_STYLE[h]; return <button type="button" key={h} disabled={disabled === h} aria-pressed={value === h} onClick={() => onChange(h)} style={{ ["--house" as string]: st.color }} className="house-pick flex items-center gap-2.5"><Shield color={st.color} filled={value === h}/><span><span className="block font-display text-[0.78rem] leading-tight tracking-wide">{h}</span><span className="ink-hint">{st.trait}</span></span></button>; })}</div>;
}
function Ink({ label, error, hint, children }: { label: string; error?: string | undefined; hint?: ReactNode | undefined; children: ReactNode }) {
  return <label className="block"><span className="mb-1 flex items-end justify-between gap-2"><span className="ink-label">{label}</span>{hint}</span>{children}{error && <span className="ink-error" data-invalid>{error}</span>}</label>;
}

export function LoginGate() {
  return <div className="mx-auto max-w-xl rounded-sm border border-gold/30 bg-card/60 p-10 text-center shadow-[0_0_80px_-20px_var(--plum)] backdrop-blur-xl"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-gold/50 text-gold"><LogIn className="h-7 w-7" strokeWidth={1.3}/></div><h3 className="mt-6 text-2xl text-gold">A coruja precisa saber quem você é</h3><p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">Entre com o Discord para escrever sua carta. Nesta fase do projeto, o login é um mock de desenvolvimento.</p></div>;
}

export function LetterForm({ onFinished }: { onFinished: () => void }) {
  const [v, setV] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [doneId, setDoneId] = useState("");
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));
  function validate() {
    const parsed = whitelistSchema.safeParse({ ...v, real_age: Number(v.real_age), character_age: Number(v.character_age) }); const next: Record<string,string> = {};
    if (!parsed.success) parsed.error.issues.forEach((i) => { next[String(i.path[0])] ??= i.message; });
    setErrors(next); return parsed.success ? parsed.data : null;
  }
  async function submit() {
    const data = validate(); if (!data) { requestAnimationFrame(() => document.querySelector("[data-invalid]")?.scrollIntoView({behavior:"smooth", block:"center"})); return; }
    setSending(true); await new Promise((r) => setTimeout(r, 1100)); const app = admissionsRepository.createApplication(data); setDoneId(app.id); setSending(false);
  }
  if (doneId) return <div className="parchment letter-appear mx-auto max-w-xl px-8 py-12 text-center"><p className="font-script text-5xl">A coruja partiu!</p><p className="mx-auto mt-4 max-w-sm italic leading-relaxed text-[color:var(--ink-soft)]">Sua carta chegou ao castelo. O protocolo foi registrado no seu histórico.</p><button onClick={() => void navigator.clipboard?.writeText(protocolCode(doneId))} className="mx-auto mt-6 inline-flex items-center gap-2 border-b border-dashed border-[color:var(--ink-soft)] pb-0.5 text-sm tracking-[0.25em]">Protocolo {protocolCode(doneId)} <Copy className="h-3.5 w-3.5"/></button><div className="mt-8"><button onClick={onFinished} className="wax-btn"><span>Ver minha<br/>carta</span></button></div></div>;
  return <article className="parchment letter-appear mx-auto max-w-3xl px-6 py-10 text-left md:px-16 md:py-14">
    <div className="absolute right-5 top-5 hidden sm:block md:right-9 md:top-8"><div className="stamp-18">+18</div></div>
    <p className="font-script text-4xl leading-tight md:text-5xl">Prezado Professor Dumbledore,</p>
    <p className="mt-4 max-w-xl italic leading-relaxed text-[color:var(--ink-soft)]">Escrevo por ter sido esquecido pelo Livro de Admissão. Peço, com a devida humildade, um lugar entre os alunos de Hogwarts.</p>
    <div className="ink-notice mt-7 rounded-sm px-4 py-3 text-[0.95rem] leading-relaxed"><strong className="font-display tracking-wide">Servidor +18.</strong> Este é um servidor exclusivo para maiores de 18 anos. Ao enviar, você confirma que tem mais de 18 anos.</div>
    <hr className="ink-rule my-8"/><p className="ink-label mb-4">Quem escreve</p>
    <div className="grid gap-6 md:grid-cols-[2fr_1fr]"><Ink label="Nome real" error={errors["real_name"]}><input className="ink-input" value={v.real_name} maxLength={100} onChange={(e)=>set("real_name",e.target.value)}/></Ink><Ink label="Idade real" error={errors["real_age"]}><input className="ink-input" type="number" min={18} value={v.real_age} onChange={(e)=>set("real_age",e.target.value)}/></Ink></div>
    <div className="mt-6"><span className="ink-label mb-1 block">Usuário do Discord</span><div className="flex items-center gap-3 border-b-[1.5px] border-[rgba(70,45,20,0.45)] pb-1.5"><img src={discordAvatar(MOCK_USER.avatar)!} alt="" className="h-7 w-7 rounded-full border border-[rgba(70,45,20,0.5)]"/><span className="text-lg">@{MOCK_USER.handle}</span><span className="ink-hint ml-auto">vinculado ao mock</span></div></div>
    <hr className="ink-rule my-8"/><p className="ink-label mb-4">O personagem</p>
    <div className="grid gap-6 md:grid-cols-[2fr_1fr]"><Ink label="Nome do personagem" error={errors["character_name"]}><input className="ink-input" value={v.character_name} maxLength={100} onChange={(e)=>set("character_name",e.target.value)}/></Ink><Ink label="Idade do personagem" error={errors["character_age"]}><input className="ink-input" type="number" min={1} value={v.character_age} onChange={(e)=>set("character_age",e.target.value)}/></Ink></div>
    <div className="mt-7"><Ink label="Lore do personagem" error={errors["character_lore"]} hint={<span className="ink-hint">{v.character_lore.length.toLocaleString("pt-BR")} / {LORE_MAX.toLocaleString("pt-BR")}</span>}><textarea className="ink-area" value={v.character_lore} maxLength={LORE_MAX} onChange={(e)=>set("character_lore",e.target.value)} placeholder="Conte a história do seu personagem: de onde veio, como o Livro de Admissão o esqueceu, o que sentiu ao receber a carta…"/></Ink></div>
    <hr className="ink-rule my-8"/><p className="ink-label mb-4">Casas de preferência</p>
    <div className="space-y-5"><div><span className="ink-hint mb-2 block">1ª preferência</span><HousePicker value={v["house_preference_1"]} onChange={(h)=>set("house_preference_1",h)}/>{errors["house_preference_1"] && <span className="ink-error" data-invalid>{errors["house_preference_1"]}</span>}</div><div><span className="ink-hint mb-2 block">2ª preferência</span><HousePicker value={v["house_preference_2"]} onChange={(h)=>set("house_preference_2",h)} disabled={v["house_preference_1"]}/>{errors["house_preference_2"] && <span className="ink-error" data-invalid>{errors["house_preference_2"]}</span>}</div></div>
    <label className="mt-9 flex cursor-pointer items-start gap-3 leading-relaxed"><input type="checkbox" className="mt-1.5 h-4 w-4 accent-[#8b1a1a]" checked={v["adult_confirmed"]} onChange={(e)=>set("adult_confirmed",e.target.checked)}/><span>Juro solenemente que tenho mais de 18 anos e estou ciente das regras do servidor.</span></label>{errors["adult_confirmed"] && <span className="ink-error" data-invalid>{errors["adult_confirmed"]}</span>}
    <div className="mt-10 grid items-end gap-6 sm:grid-cols-[1fr_auto]"><div><p className="italic text-[color:var(--ink-soft)]">Respeitosamente,</p><p className="mt-1 min-h-[3.2rem] border-b border-dashed border-[rgba(70,45,20,0.4)] font-script text-4xl leading-tight">{v.character_name.trim() || "\u00a0"}</p></div><button type="button" onClick={submit} disabled={sending} className="wax-btn disabled:opacity-60"><span>{sending ? "Selando…" : <>Selar e<br/>enviar</>}</span></button></div>
  </article>;
}

const STATUS = {
  pending: { label: "Em análise", color: "#8a5a12", icon: Clock3 },
  approved: { label: "Carta aprovada", color: "#1f5a3a", icon: Check },
  interview: { label: "Entrevista", color: "#7653a7", icon: Feather },
  admitted: { label: "Aprovada definitivamente", color: "#1f5a3a", icon: Check },
  rejected: { label: "Reprovada", color: "#8b1a1a", icon: XCircle },
} as const;

function Timeline({ app }: { app: MockApplication }) {
  const items = [
    ["Inscrição enviada", app.created_at],
    ...(app.status !== "pending" ? [[app.status === "rejected" ? "Correção solicitada" : "Carta analisada", app.reviewed_at ?? app.created_at]] : []),
    ...(app.status === "interview" || app.status === "admitted" ? [["Entrevista", app.reviewed_at ?? app.created_at]] : []),
    ...(app.status === "admitted" ? [["Admissão definitiva", app.reviewed_at ?? app.created_at]] : []),
  ];
  return <div className="mt-8 space-y-0">{items.map(([label, date], i) => <div key={`${label}-${i}`} className="relative flex gap-4 pb-7 last:pb-0"><div className="mt-1 flex flex-col items-center"><span className="h-2.5 w-2.5 rounded-full border border-gold bg-gold/20"/>{i < items.length-1 && <span className="mt-1 h-full w-px bg-gold/20"/>}</div><div><p className="text-sm font-display text-gold">{label}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(date ?? new Date().toISOString()).toLocaleString("pt-BR")}</p>{label === "Correção solicitada" && app.staff_response && <p className="mt-3 whitespace-pre-wrap border-l border-gold/30 pl-4 text-sm italic text-foreground/80">{app.staff_response}</p>}</div></div>)}</div>;
}

export function LetterStatus({ app, onWriteNew }: { app: MockApplication; onWriteNew?: (() => void) | undefined }) {
  const st = STATUS[app.status]; const Icon = st.icon;
  return <article className="parchment letter-appear mx-auto max-w-3xl px-7 py-10 text-left md:px-14"><header className="flex items-start justify-between gap-4"><div><span className="ink-label">Protocolo</span><div className="text-xl tracking-[0.3em]">{protocolCode(app.id)}</div></div><span className="-rotate-2 rounded-sm border-2 px-3 py-1 font-display text-xs uppercase tracking-[0.18em]" style={{color:st.color,borderColor:st.color}}>{st.label}</span></header><hr className="ink-rule my-6"/><div className="flex items-start gap-4"><Icon className="mt-1 h-6 w-6" style={{color:st.color}}/><div><p className="font-script text-4xl md:text-5xl">Para {app.character_name},</p><p className="mt-4 leading-relaxed">{app.status === "pending" && "Sua carta chegou ao castelo e aguarda a leitura da equipe."}{app.status === "approved" && "Sua carta foi aprovada pela equipe. A próxima etapa é a entrevista."}{app.status === "interview" && "Sua carta foi aprovada e você está na etapa de entrevista. A equipe disponibilizará os horários no Discord."}{app.status === "admitted" && "Sua admissão foi aprovada definitivamente. A sincronização com o Discord será processada pelo bot."}{app.status === "rejected" && "A equipe leu sua carta e pediu ajustes. Você pode escrever uma nova carta quando quiser."}</p></div></div>{app.status === "admitted" && <div className="mt-8 rounded-sm border border-green-800/30 bg-green-950/10 p-5"><p className="text-xs uppercase tracking-[0.2em] text-green-700">Casa definida pela equipe</p><p className="mt-2 text-2xl font-display text-green-800">{app.assigned_house ?? "A definir"}</p><button className="mt-5 w-full rounded-sm border border-green-800/40 px-5 py-3 text-sm font-display uppercase tracking-wider text-green-800 hover:bg-green-900/10">Conectar ao servidor</button></div>}{app.staff_response && app.status !== "pending" && <blockquote className="mt-7 whitespace-pre-wrap border-l-2 border-[rgba(70,45,20,0.4)] pl-5 text-base italic leading-relaxed">{app.staff_response}</blockquote>}<Timeline app={app}/>{onWriteNew && <div className="mt-8 flex justify-end"><button onClick={onWriteNew} className="wax-btn"><span>Nova<br/>carta</span></button></div>}</article>;
}

export function LetterDesk() {
  const [mine, setMine] = useState<MockApplication[]>(admissionsRepository.listMyApplications());
  const [writeNew, setWriteNew] = useState(false);
  useEffect(() => { const fn = () => setMine(admissionsRepository.listMyApplications()); window.addEventListener("armada:mock:update", fn); return () => window.removeEventListener("armada:mock:update", fn); }, []);
  const latest = mine[0];
  if (latest && !(latest.status === "rejected" && writeNew)) return <LetterStatus app={latest} onWriteNew={latest.status === "rejected" ? () => setWriteNew(true) : undefined}/>;
  return <LetterForm onFinished={() => { setWriteNew(false); setMine(admissionsRepository.listMyApplications()); }}/>
}
