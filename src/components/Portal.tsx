import { useState, type ReactNode, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { PanelLeft, ArrowLeft, Shield, GraduationCap, Castle, UserRound } from "lucide-react";
import { MagicMusic } from "./MagicMusic";
import { AuthMenu } from "./AuthMenu";
import { useAuth } from "@/lib/auth";
import { links } from "@/lib/links";
import { useCastleAccess } from "@/hooks/use-castle-access";

export function Portal({
  area,
  menu,
  children,
  style,
}: {
  area: "Aluno" | "Staff" | "Gestão Escolar";
  menu: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const auth = useAuth();
  const { allowed } = useCastleAccess();
  const [toggle, setToggle] = useState(false);
  return (
    <div
      className={"portal" + (toggle ? " switched" : "")}
      data-area={area}
      style={style}
      onKeyDown={(e) => {
        if (e.key === "Escape") setToggle(false);
      }}
    >
      <aside id="portal-nav">
        <Link to="/">
          <img alt="Aurora RP" width="132" src="/logo-aurora.webp" />
        </Link>
        <nav
          aria-label={area}
          onClick={(e) => {
            if (
              (e.target as Element).closest("a,button") &&
              window.matchMedia("(max-width: 900px)").matches
            )
              setToggle(false);
          }}
        >
          {menu}
          <hr />
          {area !== "Aluno" && (
            <Link to="/painel-aluno">
              <UserRound />
              Painel do Aluno
            </Link>
          )}
          {auth.isStaff && area !== "Staff" && (
            <Link to="/staff">
              <Shield />
              Staff
            </Link>
          )}
          {(auth.isStaff || auth.isProfessor) && area !== "Gestão Escolar" && (
            <Link to="/gestao-escolar">
              <GraduationCap />
              Gestão Escolar
            </Link>
          )}
          <Link to="/">
            <ArrowLeft />
            Voltar ao site
          </Link>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="portal-bar">
          <button
            aria-label="Alternar menu"
            aria-controls="portal-nav"
            onClick={() => setToggle(!toggle)}
          >
            <PanelLeft size={19} />
          </button>
          <span className="hidden sm:inline">{area}</span>
          <div className="flex-1" />
          {allowed && links.game && (
            <a href={links.game} className="flex items-center gap-2 text-sm text-gold">
              <Castle size={16} />
              Entre no Castelo
            </a>
          )}
          <MagicMusic compact />
          <AuthMenu />
        </div>
        {toggle && (
          <button aria-label="Fechar menu" className="veil" onClick={() => setToggle(false)} />
        )}
        <div className="portal-content">{children}</div>
      </div>
    </div>
  );
}
