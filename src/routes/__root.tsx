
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
import { Toaster } from "@/components/ui/sonner";
import { syncPending } from "@/lib/sync";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">
          404
        </h1>

        <h2 className="mt-4 text-xl font-semibold text-foreground">
          Página no encontrada
        </h2>

        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({
  error,
  reset,
}: ErrorComponentProps) {
  console.error(error);

  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-foreground">
          No se pudo cargar la página
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Intenta refrescar o vuelve al inicio.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Reintentar
          </button>

          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            Inicio
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route =
  createRootRouteWithContext<{ queryClient: QueryClient }>()({
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content:
            "width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no",
        },
        { title: "Reloj Checador lula shop" },
        {
          name: "description",
          content: "Reloj checador para empleadas, funciona sin internet.",
        },
        { name: "theme-color", content: "#db2777" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        {
          name: "apple-mobile-web-app-status-bar-style",
          content: "black-translucent",
        },
        {
          name: "apple-mobile-web-app-title",
          content: "Checador",
        },
        {
          property: "og:title",
          content: "Reloj Checador lula shop",
        },
        {
          name: "twitter:title",
          content: "Reloj Checador lula shop",
        },
        {
          property: "og:description",
          content: "Reloj checador para empleadas, funciona sin internet.",
        },
        {
          name: "twitter:description",
          content: "Reloj checador para empleadas, funciona sin internet.",
        },
        {
          property: "og:image",
          content:
            "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bd27d965-033b-4f83-90a0-95a5b33afb66/id-preview-56894deb--4fda4c0f-399b-4b38-90b7-9fc88e0d79e2.lovable.app-1779781812507.png",
        },
        {
          name: "twitter:image",
          content:
            "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bd27d965-033b-4f83-90a0-95a5b33afb66/id-preview-56894deb--4fda4c0f-399b-4b38-90b7-9fc88e0d79e2.lovable.app-1779781812507.png",
        },
        {
          name: "twitter:card",
          content: "summary_large_image",
        },
        { property: "og:type", content: "website" },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: "/manifest.json" },
        { rel: "apple-touch-icon", href: "/icon-512.png" },
        { rel: "icon", href: "/icon-512.png" },
      ],
    }),

    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  });

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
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

  useEffect(() => {
    let active = true;

    // Solicitar almacenamiento persistente cuando el navegador lo permita.
    try {
      if (
        navigator.storage &&
        typeof navigator.storage.persist === "function"
      ) {
        void navigator.storage.persist().then((granted) => {
          console.info(
            "[checador] Almacenamiento persistente:",
            granted,
          );
        }).catch(() => {});
      }
    } catch {}

    // Registrar la aplicación instalable.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((error) => {
          console.warn(
            "[checador] No se pudo registrar el modo offline:",
            error,
          );
        });
    }

    // Sincronización independiente de la interfaz.
    const trySync = () => {
      if (
        !active ||
        !navigator.onLine ||
        document.visibilityState === "hidden"
      ) {
        return;
      }

      void syncPending()
        .then((result) => {
          if (!active || result.synced <= 0) return;

          import("sonner").then(({ toast }) => {
            toast.success(
              result.synced === 1
                ? "1 registro sincronizado"
                : `${result.synced} registros sincronizados`,
            );
          });
        })
        .catch((error) => {
          console.warn(
            "[checador] Sincronización en segundo plano:",
            error,
          );
        });
    };

    trySync();

    const onOnline = () => trySync();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        trySync();
      }
    };

    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);

    // Cada 10 segundos revisa si hay pendientes.
    // syncPending decide cuántos puede enviar según la conexión.
    const interval = window.setInterval(trySync, 10000);

    return () => {
      active = false;

      window.removeEventListener("online", onOnline);

      document.removeEventListener(
        "visibilitychange",
        onVisible,
      );

      window.clearInterval(interval);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
