import { Link } from "@tanstack/react-router";
import { LogIn, LogOut, ScrollText, Shield } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { discordAvatar } from "@/lib/ui";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Botão "Entrar com Discord". Depois de logado vira o perfil; se o Discord ID estiver na lista da equipe,
// o menu ganha o "Painel da Equipe" e o selo EQUIPE.
export function AuthMenu({ returnTab, onMyLetter }: { returnTab?: string; onMyLetter?: () => void }) {
  const { loading, profile, isStaff, signIn, signOut } = useAuth();

  if (loading) return <span aria-hidden className="h-9 w-36 animate-pulse rounded-sm border border-gold/20" />;

  if (!profile)
    return (
      <button
        onClick={() => void signIn(returnTab).catch(() => undefined)}
        className="sparkle inline-flex items-center gap-2 rounded-sm border border-gold/70 bg-gold/10 px-4 py-2 font-display text-xs tracking-wider text-gold hover:bg-gold/20"
      >
        <LogIn className="h-4 w-4" strokeWidth={1.4} /> Entrar<span className="hidden sm:inline"></span>
      </button>
    );

  const avatar = discordAvatar(profile.avatar);
  const roleLabel = isStaff ? "Equipe" : "Aluno(a)";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="sparkle inline-flex items-center gap-2 rounded-sm border border-gold/70 py-1.5 pl-1.5 pr-3 text-sm text-foreground hover:bg-gold/10" aria-label="Menu da conta">
          {avatar ? (
            <img src={avatar} alt="" className="h-7 w-7 rounded-full border border-gold/50" />
          ) : (
            <span className="grid h-7 w-7 place-items-center rounded-full border border-gold/50 font-display text-xs text-gold">{profile.displayName.slice(0, 1).toUpperCase()}</span>
          )}
          <span className="hidden max-w-[8rem] truncate sm:block">{profile.displayName}</span>
          {isStaff && <span className="hidden rounded-sm bg-gold/15 px-1.5 py-0.5 font-display text-[0.6rem] tracking-widest text-gold md:inline">EQUIPE</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 border-gold/30 bg-popover/95 backdrop-blur-xl">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate font-display text-gold">{profile.displayName}</span>
          <span className="block truncate text-xs text-muted-foreground">@{profile.handle} · {roleLabel}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isStaff && (
          <DropdownMenuItem asChild>
            <Link to="/staff" className="flex cursor-pointer items-center gap-2"><Shield className="h-4 w-4 text-gold" /> Painel da Equipe</Link>
          </DropdownMenuItem>
        )}
        {onMyLetter && (
          <DropdownMenuItem onSelect={onMyLetter} className="flex cursor-pointer items-center gap-2"><ScrollText className="h-4 w-4 text-gold" /> Minha carta</DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => void signOut()} className="flex cursor-pointer items-center gap-2"><LogOut className="h-4 w-4 text-gold" /> Sair</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
