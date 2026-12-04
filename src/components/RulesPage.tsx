import { useState } from "react";
import {
  BookOpen,
  Users,
  ScrollText,
  GraduationCap,
  WandSparkles,
  Shield,
  Scale,
  Search,
  ChevronDown,
  Download,
} from "lucide-react";
import { ruleSections } from "@/content/rules";
import { curriculum, gradeScale } from "@/content/curriculum";
const icons = [Users, ScrollText, GraduationCap, WandSparkles, Shield, Scale];
const normal = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export function CurriculumOverview() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {curriculum.map((c) => (
        <article key={c.year} className="rounded-2xl border border-border bg-background/40 p-5">
          <p className="text-xs uppercase tracking-widest text-gold">{c.year}º ano</p>
          <h3 className="mt-2 text-xl">{c.title}</h3>
          <p className="mt-3 text-sm text-muted-foreground">{c.subjects}</p>
          <p className="mt-3 border-t border-border pt-3 text-sm text-gold">{c.criteria}</p>
        </article>
      ))}
    </div>
  );
}
export function RulesPage() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number[]>([]);
  const term = normal(search.trim());
  const sections = ruleSections
    .map((s, i) => ({ ...s, i }))
    .filter(
      (s) =>
        !term ||
        normal(JSON.stringify(s) + (s.i === 2 ? JSON.stringify(curriculum) : "")).includes(term),
    );
  return (
    <section className="mx-auto max-w-5xl px-4 py-12 md:px-8 md:py-20 space-y-6">
      <header className="rounded-3xl border border-gold/25 bg-card/70 p-8 md:p-12 text-center aurora-surface">
        <BookOpen className="mx-auto h-8 w-8 text-gold" />
        <p className="mt-4 text-xs uppercase tracking-[.25em] text-gold">
          Aurora RP · Código de conduta
        </p>
        <h1 className="mt-4 text-4xl md:text-5xl">Diretrizes do mundo bruxo</h1>
        <p className="mt-4 text-muted-foreground">
          Toda magia carrega responsabilidades. Conheça os princípios que regem nossa comunidade.
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex flex-1 min-w-48 items-center gap-3 rounded-xl border border-border bg-card/70 px-4 py-3">
          <Search className="h-4 w-4 text-gold" />
          <input
            aria-label="Pesquisar regras"
            placeholder="Pesquisar uma regra…"
            className="min-w-0 w-full bg-transparent outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <a
          href="/diretrizes.pdf"
          download
          className="inline-flex items-center gap-2 rounded-xl border border-gold/30 px-4 py-3 text-sm text-gold"
        >
          <Download className="h-4 w-4" /> PDF completo
        </a>
      </div>
      {sections.map((s) => {
        const Icon = icons[s.i] ?? BookOpen;
        const open = !!term || expanded.includes(s.i);
        return (
          <article
            key={s.title}
            className="aurora-surface rounded-2xl border border-border bg-card/70 overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={open}
              onClick={() =>
                setExpanded((old) =>
                  old.includes(s.i) ? old.filter((x) => x !== s.i) : [...old, s.i],
                )
              }
              className="flex w-full items-center gap-4 p-5 text-left hover:bg-gold/5"
            >
              <span className="rounded-xl bg-gold/10 p-3 text-gold">
                <Icon className="h-5 w-5" />
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg">{s.title}</span>
                <span className="text-xs text-muted-foreground">{s.subsections.length} seções</span>
              </span>
              <ChevronDown
                className={`h-5 w-5 text-gold transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>
            {open && (
              <div className="space-y-6 border-t border-border px-5 py-6 md:px-8">
                {s.subsections.map((sub) => (
                  <section key={sub.title} className="space-y-3">
                    <h3 className="text-lg text-gold">{sub.title}</h3>
                    {sub.paragraphs.map((p, i) => {
                      const pos = p.indexOf(":");
                      return (
                        <p key={i} className="text-sm leading-relaxed text-muted-foreground">
                          {pos > 0 && pos < 75 ? (
                            <>
                              <strong className="text-foreground">{p.slice(0, pos + 1)}</strong>
                              {p.slice(pos + 1)}
                            </>
                          ) : (
                            p
                          )}
                        </p>
                      );
                    })}
                    {sub.title.startsWith("3.2") && (
                      <>
                        <CurriculumOverview />
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {gradeScale.map(([letter, name, score]) => (
                            <div key={letter} className="rounded-xl border border-border p-3">
                              <strong className="text-gold">
                                {letter} · {score}
                              </strong>
                              <p className="text-sm">{name}</p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </section>
                ))}
              </div>
            )}
          </article>
        );
      })}
      {!sections.length && (
        <p className="rounded-xl border border-border p-6 text-center text-muted-foreground">
          Nenhuma regra encontrada.
        </p>
      )}
    </section>
  );
}
