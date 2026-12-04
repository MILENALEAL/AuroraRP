import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AppHotbar } from "../components/AppHotbar";
import { Toaster } from "sonner";
import { links } from "../lib/links";
import { MagicBackground } from "../components/MagicBackground";
import { CursorSparkles } from "../components/CursorSparkles";
import { MagicMusic } from "../components/MagicMusic";
import { AuthProvider } from "../lib/auth";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">A página não existe ou foi movida.</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Não foi possível carregar a página
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Se algo deu errado você pode dar refresh na página ou voltar para a página inicial. Se o
          problema persistir, entre em contato com o suporte.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Aurora RP — Roleplay em Hogwarts" },
      {
        name: "description",
        content: "Comunidade de roleplay imersiva com whitelist no universo de Hogwarts.",
      },
      { name: "author", content: "Aurora RP" },
      { property: "og:title", content: "Aurora RP — Roleplay em Hogwarts" },
      {
        property: "og:description",
        content: "Comunidade de roleplay imersiva com whitelist no universo de Hogwarts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Inter:wght@400;500;600&family=Marcellus+SC&family=Pinyon+Script&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* Required: nested routes render here. Removing <div className="flex min-h-screen flex-col"><AppHotbar/><main className="flex-1"><Outlet/></main><footer className="border-t border-border bg-plum-deep/40 p-8 text-center text-sm text-muted-foreground"><div className="mb-3 flex justify-center gap-4">{links.discord&&<a href={links.discord}>Discord</a>}{links.instagram&&<a href={links.instagram}>Instagram</a>}{links.youtube&&<a href={links.youtube}>YouTube</a>}</div>© 2026 Aurora RP — Comunidade de Roleplay.</footer></div><Toaster theme="dark" position="bottom-right"/> breaks all child routes. */}
        <MagicBackground />
        <CursorSparkles />
        <MagicMusic />
        <div className="flex min-h-screen flex-col">
          <AppHotbar />
          <main className="flex-1">
            <Outlet />
          </main>
          <footer className="border-t border-border bg-plum-deep/40 p-8 text-center text-sm text-muted-foreground">
            <div className="mb-3 flex justify-center gap-4">
              {links.discord && <a href={links.discord}>Discord</a>}
              {links.instagram && <a href={links.instagram}>Instagram</a>}
              {links.youtube && <a href={links.youtube}>YouTube</a>}
            </div>
            © 2026 Aurora RP — Comunidade de Roleplay.
          </footer>
        </div>
        <Toaster theme="dark" position="bottom-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
