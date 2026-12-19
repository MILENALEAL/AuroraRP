import {
  BookOpen,
  Feather,
  ScrollText,
  MessageCircle,
  Sparkles,
  ArrowUpRight,
  PenLine,
  ChevronDown,
  UserCheck,
} from "lucide-react";
import { loreChapters } from "@/content/lore";
import { LetterDesk } from "@/components/WhitelistForm";
import { btnPrimary, btnOutline } from "@/lib/ui";
import { links } from "@/lib/links";
export type Tab =
  "inicio" | "regras" | "escola" | "inscricao" | "painel-aluno" | "trabalhe-conosco";
function Eyebrow({ children }: { children: string }) {
  return (
    <div className="flex items-center justify-center gap-4 text-xs uppercase tracking-[0.25em] text-gold">
      <span className="h-px w-14 bg-gold/40" />
      {children}
      <span className="h-px w-14 bg-gold/40" />
    </div>
  );
}

export function Inicio({ go, isLogged }: { go: (t: Tab) => void; isLogged: boolean }) {
  return (
    <>
      <section className="landing">
        <div className="mx-auto w-full max-w-7xl px-6">
          <h1 className="text-foreground">
            O próximo capítulo
            <br />
            <span className="text-foreground">precisa de você.</span>
          </h1>
          <p className="mt-5 max-w-lg text-foreground/85">
            Uma comunidade de roleplay imersiva em Hogwarts. Entre na sua casa, faça amigos, crie
            sua história.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            {/* O botão da Home também muda dinamicamente dependendo se está logado */}
            <button
              onClick={() => go(isLogged ? "painel-aluno" : "inscricao")}
              className={btnPrimary}
            >
              <PenLine className="h-4 w-4" />
              {isLogged ? "Acessar Painel do Aluno" : "Escreva sua Inscrição"}
              <ArrowUpRight className="h-4 w-4" />
            </button>
            {links.discord && (
              <a href={links.discord} className={btnOutline}>
                <MessageCircle className="h-4 w-4" /> Entrar no Discord
              </a>
            )}
          </div>
          <button className="mt-8 flex items-center gap-2 text-sm" onClick={() => go("escola")}>
            Conheça a história <ChevronDown size={15} />
          </button>
        </div>
      </section>
      <div className="mx-auto grid max-w-7xl gap-7 px-6 py-10 md:grid-cols-3">
        {CARDS.map(({ title, text, icon: Icon }) => (
          <article key={title}>
            <h2 className="flex items-center gap-3 font-semibold">
              <Icon className="text-gold" size={21} />
              {title}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </article>
        ))}
      </div>
    </>
  );
}

const CARDS = [
  {
    icon: ScrollText,
    title: "Ambientação Única",
    text: "Ano letivo de 2001. Três anos após a guerra, uma geração apagada dos registros finalmente cruza os portões de Hogwarts.",
  },
  {
    icon: Feather,
    title: "Roleplay Levado a Sério",
    text: "Regras claras, interpretação coerente e respeito à lore. Aqui cada escolha do seu personagem tem peso na história.",
  },
  {
    icon: BookOpen,
    title: "Sistema de Whitelist",
    text: "Cada jogador passa por uma inscrição escrita. Assim garantimos uma comunidade comprometida e histórias de qualidade.",
  },
];

export function Regras() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <Eyebrow>Regras</Eyebrow>
      <h2 className="mt-6 text-center text-4xl text-gold md:text-5xl">
        Sua história. Nosso mundo.
      </h2>
      <div className="mt-16 grid gap-6 md:grid-cols-3">
        {CARDS.map((c) => (
          <article
            key={c.title}
            className="sparkle rounded-xl border border-border bg-card/70 p-8 hover:border-gold/60"
          >
            <c.icon className="h-7 w-7 text-gold" strokeWidth={1.3} />
            <h3 className="mt-6 text-xl text-foreground">{c.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Escola() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-16 md:px-8 md:py-24">
      <header className="mx-auto max-w-3xl text-center">
        <Eyebrow>Lore · 2001</Eyebrow>
        <h1 className="mt-6 text-4xl text-gold md:text-5xl">A Geração Esquecida de Hogwarts</h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
          O Livro de Admissão, o legado da guerra e o retorno de uma geração esquecida.
        </p>
      </header>
      <nav aria-label="Capítulos da lore" className="mt-10 grid gap-3 sm:grid-cols-3">
        {loreChapters.map((chapter, i) => (
          <a
            key={chapter.title}
            href={`#capitulo-${i + 1}`}
            className="aurora-surface group flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-5 transition hover:border-gold/50"
          >
            <span className="font-display text-sm text-gold">{["I", "II", "III"][i]}</span>
            <span className="font-display text-lg text-foreground">{chapter.title}</span>
            <span className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-gold">
              Ler capítulo <ArrowUpRight className="h-3 w-3" />
            </span>
          </a>
        ))}
      </nav>
      <div className="mt-8 space-y-6">
        {loreChapters.map((chapter, i) => (
          <article
            key={chapter.title}
            id={`capitulo-${i + 1}`}
            className="aurora-surface scroll-mt-32 rounded-2xl border border-border bg-card/70 px-6 py-9 md:px-14 md:py-12"
          >
            <header className="mb-8 border-b border-border pb-6 text-center">
              <p className="text-xs uppercase tracking-[0.22em] text-gold">
                Capítulo {["I", "II", "III"][i]}
              </p>
              <h2 className="mt-3 text-3xl leading-tight text-gold md:text-4xl">{chapter.title}</h2>
            </header>
            <div className="mx-auto max-w-[66ch] space-y-5 font-ink text-lg leading-[1.8] text-foreground/90 md:text-xl">
              {chapter.paragraphs.map((paragraph, j) => (
                <p
                  key={j}
                  className={
                    j === 0
                      ? "first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-6xl first-letter:leading-none first-letter:text-gold"
                      : ""
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>
            <div
              className="mt-9 flex items-center justify-center gap-3 text-gold/60"
              aria-hidden="true"
            >
              <span className="h-px w-16 bg-gold/30" />
              <Sparkles className="h-4 w-4" />
              <span className="h-px w-16 bg-gold/30" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const STEPS = [
  {
    n: "I",
    t: "Entre com o Discord",
    d: "Entre no servidor, leia as regras e a lore, e faça login aqui com a mesma conta do Discord.",
  },
  {
    n: "II",
    t: "Desperte sua origem",
    d: "Revele sua linhagem e característica, sincronize os cargos do Discord e escreva a carta com base no seu resultado.",
  },
  {
    n: "III",
    t: "Aguarde a coruja",
    d: "A equipe lê e responde aqui no site. É só voltar a esta página para ver o resultado.",
  },
];

export function Inscricao({ isLogged, onLogin }: { isLogged: boolean; onLogin: () => void }) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-24 text-center">
      <Eyebrow>Inscrição</Eyebrow>
      <h2 className="mt-6 text-4xl text-gold md:text-5xl">Seu nome ainda pode ser escrito.</h2>
      <div className="mt-16 grid gap-6 text-left md:grid-cols-3">
        {STEPS.map((s) => (
          <article
            key={s.n}
            className="sparkle rounded-xl border border-border bg-card/70 p-8 hover:border-gold/60"
          >
            <span className="font-display text-3xl text-gold">{s.n}</span>
            <h3 className="mt-4 text-xl">{s.t}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
          </article>
        ))}
      </div>
      <h3 id="whitelist" className="mt-24 text-3xl text-gold">
        Whitelist
      </h3>
      <p className="mx-auto mt-3 mb-10 max-w-xl text-muted-foreground">
        Escreva com calma. Toda carta é lida pela equipe.
      </p>
      {isLogged ? (
        <LetterDesk />
      ) : (
        <div className="mx-auto max-w-xl rounded-xl border border-gold/30 bg-card/60 p-10 text-center">
          <p className="text-2xl text-gold">A coruja precisa saber quem você é.</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Entre com o Discord para abrir sua carta e acompanhar toda a admissão pelo painel.
          </p>
          <button onClick={onLogin} className={`${btnPrimary} mt-7`}>
            <UserCheck className="h-4 w-4" /> Entrar com Discord
          </button>
        </div>
      )}
    </section>
  );
}
