import { Link } from "@tanstack/react-router";
import { GraduationCap, Home, ScrollText, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { getMockRole, isProfessorRole, isStaffRole, type MockRole } from "@/lib/mock-role";

type NavItem = { label: string; tab: string; icon?: typeof Home };

const items: NavItem[] = [
  { label: "Início", tab: "inicio", icon: Home },
  { label: "Regras", tab: "regras" },
  { label: "A Escola", tab: "escola", icon: GraduationCap },
  { label: "Painel do Aluno", tab: "painel-aluno", icon: ScrollText },
  { label: "Trabalhe Conosco", tab: "trabalhe-conosco" },
];

export function AppHotbar({ currentTab, isLogged = true }: { currentTab?: string; isLogged?: boolean }) {
  const [role, setRole] = useState<MockRole>(getMockRole);
  useEffect(() => {
    const refresh = () => setRole(getMockRole());
    window.addEventListener("armada:mock:role", refresh);
    return () => window.removeEventListener("armada:mock:role", refresh);
  }, []);

  const visibleItems = items.filter((item) => item.tab !== "painel-aluno" || isLogged);

  return (
    <div className="order-3 col-span-full flex w-full justify-center overflow-x-auto border-t border-border/30 pt-3 md:order-none md:col-span-1 md:w-auto md:border-0 md:pt-0">
      <div className="flex min-w-max items-center gap-1 rounded-sm border border-border/50 bg-background/30 p-1 backdrop-blur-sm">
        {visibleItems.map((item) => (
          <Link
            key={item.tab}
            to="/"
            search={{ tab: item.tab as "inicio" | "regras" | "escola" | "inscricao" | "painel-aluno" | "trabalhe-conosco" }}
            className={`sparkle-text rounded-sm px-3 py-2 text-xs transition-colors ${currentTab === item.tab ? "bg-gold/10 text-gold" : "text-foreground/60 hover:bg-gold/5 hover:text-foreground"}`}
          >
            {item.icon && <item.icon className="mr-1.5 inline h-3.5 w-3.5" />}
            {item.label}
          </Link>
        ))}
        {isProfessorRole(role) && (
          <Link
            to="/staff"
            className="sparkle-text inline-flex items-center rounded-sm border border-gold/50 bg-gold/5 px-3 py-2 text-xs uppercase tracking-wider text-gold hover:bg-gold/10"
          >
            <GraduationCap className="mr-1.5 h-3.5 w-3.5" /> Gestão Escolar
          </Link>
        )}
        {isStaffRole(role) && (
          <Link
            to="/staff"
            className="sparkle-text inline-flex items-center rounded-sm border border-gold/50 bg-gold/5 px-3 py-2 text-xs uppercase tracking-wider text-gold hover:bg-gold/10"
          >
            <Shield className="mr-1.5 h-3.5 w-3.5" /> STAFF
          </Link>
        )}
      </div>
    </div>
  );
}
