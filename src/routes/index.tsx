import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { z } from "zod";
import { useEffect, useState } from "react";
import {
  BookOpen, Feather, ScrollText, Instagram, Youtube, MessageCircle, Sparkles, ArrowUpRight, PenLine, ChevronDown, UserCheck, UserX
} from "lucide-react";
import { loreParagraphs } from "@/content/lore";
import { LetterDesk } from "@/components/WhitelistForm";
import { AuthMenu } from "@/components/AuthMenu";
import { btnPrimary, btnOutline } from "@/lib/ui";
import { CursorSparkles } from "@/components/CursorSparkles";
import { TrabalheConosco } from "@/components/trabalhe-conosco";
import { PainelDoAluno } from "@/components/painel-do-aluno";
import { AppHotbar } from "@/components/AppHotbar";
import { getMockRole, setMockRole } from "@/lib/mock-role";

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    tab: z.enum(["inicio", "regras", "escola", "inscricao", "painel-aluno", "trabalhe-conosco"]).optional(),
  }),
  head: () => ({
    meta: [
      { title: "Aurora — Roleplay em Hogwarts" },
      { name: "description", content: "Comunidade de roleplay imersiva com whitelist no universo de Hogwarts. Encontre sua comunidade, crie sua história." },
    ],
  }),
  component: Index,
});

type Tab = "inicio" | "regras" | "escola" | "inscricao" | "painel-aluno" | "trabalhe-conosco";

const DISCORD = "#";

function Eyebrow({ children }: { children: string }) {
  return (
    <div className="flex items-center justify-center gap-4 text-xs uppercase tracking-[0.25em] text-gold">
      <span className="h-px w-14 bg-gold/40" />{children}<span className="h-px w-14 bg-gold/40" />
    </div>
  );
}

// Passamos o isLogged e as abas ativas como propriedades (props) para a Navbar saber o que desenhar
function Navbar({ tab, isLogged, setIsLogged }: { tab: Tab; isLogged: boolean; setIsLogged: (val: boolean) => void }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/60 backdrop-blur-md">
      <nav className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-6 py-4 md:grid-cols-[1fr_auto_1fr]">
        <Link to="/" search={{ tab: "inicio" }} className="sparkle-text flex items-center gap-3 text-left font-display leading-tight text-gold">
          <img src="/logo.png" alt="Aurora RP" className="h-10 w-10 shrink-0 rounded-full object-cover" />
          <span>Aurora RP</span>
        </Link>
        <AppHotbar currentTab={tab} isLogged={isLogged} />
        <div className="flex items-center gap-3 justify-self-end">
          <button
            onClick={() => {
              const next = !isLogged;
              setIsLogged(next);
              localStorage.setItem("armada:mock:logged", next ? "1" : "0");
              if (!next) setMockRole("none");
              window.location.href = next ? "/?tab=painel-aluno" : "/?tab=inicio";
            }}
            className="flex items-center gap-2 rounded-sm border border-purple-500/50 bg-purple-900/30 px-3 py-2 text-xs tracking-wider text-purple-300 transition-colors hover:bg-purple-800/50"
            title="Botão de teste para o desenvolvedor"
          >
            {isLogged ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
            {isLogged ? "Sair (Mock)" : "Logar (Mock)"}
          </button>
          <a href={DISCORD} className="sparkle hidden items-center gap-2 rounded-sm border border-gold/40 px-3 py-2 font-display text-xs tracking-wider text-gold/90 hover:bg-gold/10 lg:inline-flex">
            <MessageCircle className="h-4 w-4" strokeWidth={1.4} /> Servidor <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <AuthMenu returnTab={tab} onMyLetter={() => window.location.href = "/?tab=inscricao"} />
        </div>
      </nav>
    </header>
  );
}

function Inicio({ go, isLogged }: { go: (t: Tab) => void, isLogged: boolean }) {
  return (
    <section className="flex min-h-[calc(100vh-80px)] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-8 grid h-20 w-20 rotate-45 place-items-center border border-gold/30 shadow-[0_0_40px_var(--plum)]">
        <Sparkles className="h-7 w-7 -rotate-45 text-gold" strokeWidth={1.3} />
      </div>
      <Eyebrow>Aurora RP</Eyebrow>
      <h1 className="mt-8 text-5xl uppercase leading-tight text-foreground md:text-7xl">
        O próximo capítulo<br /><span className="text-gold drop-shadow-[0_0_25px_var(--plum)]">precisa de você.</span>
      </h1>
      <p className="mx-auto mt-8 max-w-xl text-muted-foreground">
        Uma comunidade de roleplay imersiva com whitelist no universo de Hogwarts. Encontre sua comunidade, crie sua história.
      </p>
      <div className="mt-10 flex flex-col gap-4 sm:flex-row">
        {/* O botão da Home também muda dinamicamente dependendo se está logado */}
        <button onClick={() => go(isLogged ? "painel-aluno" : "inscricao")} className={btnPrimary}>
          <PenLine className="h-4 w-4" /> 
          {isLogged ? "Acessar Painel do Aluno" : "Escreva sua Inscrição"} 
          <ArrowUpRight className="h-4 w-4" />
        </button>
        <a href={DISCORD} className={btnOutline}><MessageCircle className="h-4 w-4" /> Entrar no Discord</a>
      </div>
      <p className="mt-6 text-[0.65rem] uppercase tracking-[0.2em] text-gold/70">Universo Hogwarts • Roleplay imersivo • Whitelist</p>
      <button onClick={() => go("escola")} className="sparkle-text mt-16 flex flex-col items-center text-xs text-gold/70">
        Há um mundo à sua espera <ChevronDown className="mt-1 h-4 w-4" />
      </button>
    </section>
  );
}

// ... as funções Regras, Escola, Inscricao, e as variaveis CARDS e STEPS ficam iguaiszinho aqui
// (Mantive oculto só pra não poluir, pode deixar como estavam)

const CARDS = [
  { icon: ScrollText, title: "Ambientação Única", text: "Ano letivo de 2001. Três anos após a guerra, uma geração apagada dos registros finalmente cruza os portões de Hogwarts." },
  { icon: Feather, title: "Roleplay Levado a Sério", text: "Regras claras, interpretação coerente e respeito à lore. Aqui cada escolha do seu personagem tem peso na história." },
  { icon: BookOpen, title: "Sistema de Whitelist", text: "Cada jogador passa por uma inscrição escrita. Assim garantimos uma comunidade comprometida e histórias de qualidade." },
];

function Regras() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <Eyebrow>Regras</Eyebrow>
      <h2 className="mt-6 text-center text-4xl text-gold md:text-5xl">Sua história. Nosso mundo.</h2>
      <div className="mt-16 grid gap-6 md:grid-cols-3">
        {CARDS.map((c) => (
          <article key={c.title} className="sparkle rounded-sm border border-border bg-card/70 p-8 hover:border-gold/60">
            <c.icon className="h-7 w-7 text-gold" strokeWidth={1.3} />
            <h3 className="mt-6 text-xl text-foreground">{c.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Escola() {
  const [open, setOpen] = useState(false);
  const shown = open ? loreParagraphs : loreParagraphs.slice(0, 4);
  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <Eyebrow>A Escola</Eyebrow>
      <h2 className="mt-6 text-center text-4xl text-gold md:text-5xl">A Geração Esquecida de Hogwarts</h2>
      <p className="mx-auto mt-6 max-w-xl text-center italic text-muted-foreground">
        Nem todas as atrocidades cometidas durante a ascensão de Voldmort deixaram ruínas, corpos ou marcas visíveis.
      </p>
      <div className="mt-14 rounded-sm border border-border bg-card/60 p-8 shadow-[0_0_60px_-20px_var(--plum)] backdrop-blur-sm md:p-12">
        <div className="space-y-5 leading-relaxed text-foreground/90">
          {shown.map((p, i) => (
            <p key={i} className={i === 0 ? "first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-6xl first-letter:leading-none first-letter:text-gold" : ""}>{p}</p>
          ))}
        </div>
        {!open && <div className="pointer-events-none -mt-24 h-24 bg-linear-to-t from-card to-transparent" />}
        <div className="mt-8 text-center">
          <button onClick={() => setOpen((o) => !o)} className={btnOutline}>{open ? "Recolher história" : "Ler a história completa"}</button>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { n: "I", t: "Entre com o Discord", d: "Entre no servidor, leia as regras e a lore, e faça login aqui com a mesma conta do Discord." },
  { n: "II", t: "Escreva sua carta", d: "Conte quem é seu personagem e como ele foi esquecido pelo Livro de Admissão." },
  { n: "III", t: "Aguarde a coruja", d: "A equipe lê e responde aqui no site. É só voltar a esta página para ver o resultado." },
];

function Inscricao({ isLogged, onLogin }: { isLogged: boolean; onLogin: () => void }) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24 text-center">
      <Eyebrow>Inscrição</Eyebrow>
      <h2 className="mt-6 text-4xl text-gold md:text-5xl">Seu nome ainda pode ser escrito.</h2>
      <div className="mt-16 grid gap-6 text-left md:grid-cols-3">
        {STEPS.map((s) => (
          <article key={s.n} className="sparkle rounded-sm border border-border bg-card/70 p-8 hover:border-gold/60">
            <span className="font-display text-3xl text-gold">{s.n}</span>
            <h3 className="mt-4 text-xl">{s.t}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
          </article>
        ))}
      </div>
      <h3 id="whitelist" className="mt-24 text-3xl text-gold">Whitelist</h3>
      <p className="mx-auto mt-3 mb-10 max-w-xl text-muted-foreground">Escreva com calma. Toda carta é lida pela equipe.</p>
      {isLogged ? <LetterDesk /> : <div className="mx-auto max-w-xl rounded-sm border border-gold/30 bg-card/60 p-10 text-center"><p className="text-2xl text-gold">A coruja precisa saber quem você é.</p><p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">Entre com o Discord para abrir sua carta e acompanhar toda a admissão pelo painel.</p><button onClick={onLogin} className={`${btnPrimary} mt-7`}><UserCheck className="h-4 w-4"/> Entrar com Discord (Mock)</button></div>}
    </section>
  );
}


function Index() {
  const navigate = useNavigate({ from: "/" });
  const search = Route.useSearch();
  const [tab, setTabState] = useState<Tab>((search.tab as Tab) || "inicio");
  const [isLogged, setIsLogged] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("armada:mock:logged") === "1" || getMockRole() !== "none";
  });

  const setTab = (next: Tab) => {
    setTabState(next);
    void navigate({ search: { tab: next } });
  };

  useEffect(() => {
    if (search.tab && search.tab !== tab) setTabState(search.tab as Tab);
  }, [search.tab, tab]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);

  const activeTabs: { id: Tab; label: string }[] = [
    { id: "inicio", label: "Início" },
    { id: "regras", label: "Regras" },
    { id: "escola", label: "A Escola" },
    isLogged ? { id: "painel-aluno", label: "Painel do Aluno" } : { id: "inscricao", label: "Inscrição" },
    { id: "trabalhe-conosco", label: "Trabalhe Conosco" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <CursorSparkles />
      <Navbar tab={tab} isLogged={isLogged} setIsLogged={setIsLogged} />
      <main key={tab} className="tab-in flex-1">
        {tab === "inicio" && <Inicio go={setTab} isLogged={isLogged} />}
        {tab === "regras" && <Regras />}
        {tab === "escola" && <Escola />}
        {tab === "inscricao" && <Inscricao isLogged={isLogged} onLogin={() => { setIsLogged(true); setTab("painel-aluno"); }} />}
        {tab === "painel-aluno" && <PainelDoAluno onLogout={() => { setIsLogged(false); setTab("inicio"); }} />}
        {tab === "trabalhe-conosco" && <TrabalheConosco isLogged={isLogged} />}
      </main>
      <footer className="border-t border-border bg-plum-deep/40 px-6 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 text-center">
          <ul className="flex flex-wrap justify-center gap-6">
            {activeTabs.map((t) => (
              <li key={t.id}>
                <Link to="/" search={{ tab: t.id }} className="sparkle-text text-sm text-muted-foreground">{t.label}</Link>
              </li>
            ))}
          </ul>
          <div className="flex gap-5 text-gold/80">
            <a href={DISCORD} aria-label="Discord" className="sparkle-text"><MessageCircle className="h-5 w-5" strokeWidth={1.4} /></a>
            <a href="#" aria-label="Instagram" className="sparkle-text"><Instagram className="h-5 w-5" strokeWidth={1.4} /></a>
            <a href="#" aria-label="YouTube" className="sparkle-text"><Youtube className="h-5 w-5" strokeWidth={1.4} /></a>
          </div>
          <p className="text-xs text-muted-foreground">© 2026 Aurora RP - Comunidade de Roleplay.</p>
        </div>
      </footer>
    </div>
  );
}
