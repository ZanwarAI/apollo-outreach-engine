import type { ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import appCss from "@/styles/globals.css?url";
import { kpisQueryOptions } from "@/lib/query-options";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { useRealtimeData } from "@/lib/hooks/use-realtime-data";

const RootDocument = ({ children }: Readonly<{ children: ReactNode }>) => (
  <html lang="en">
    <head>
      <HeadContent />
    </head>
    <body style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}>
      {children}
      <Scripts />
    </body>
  </html>
);

const AppShell = () => {
  const { queryClient } = Route.useRouteContext();
  const { data: kpis } = useQuery(kpisQueryOptions);
  useRealtimeData(queryClient);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col" style={{ minWidth: 0 }}>
        <TopBar creditsRemaining={kpis?.credits_remaining ?? 0} />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const RootLayout = () => {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <RootDocument>
        <AppShell />
      </RootDocument>
    </QueryClientProvider>
  );
};

const NotFound = () => (
  <div className="flex min-h-[60vh] items-center justify-center p-8">
    <div
      className="max-w-md rounded-lg p-6 text-center"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--text-muted)" }}>
        404 — Page not found
      </h2>
      <p className="text-sm mb-4" style={{ color: "var(--text-muted)" }}>
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        to="/"
        className="inline-block rounded px-4 py-2 text-sm font-medium"
        style={{
          background: "var(--accent)",
          color: "var(--bg-primary)",
        }}
      >
        Go home
      </Link>
    </div>
  </div>
);

const GlobalError = ({ error }: { error: Error }) => (
  <div className="flex min-h-[60vh] items-center justify-center p-8">
    <div
      className="max-w-md rounded-lg p-6 text-center"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--danger)" }}>
        Something went wrong
      </h2>
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        {error.message}
      </p>
    </div>
  </div>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  errorComponent: GlobalError,
  head: () => ({
    links: [
      { href: "https://fonts.googleapis.com", rel: "preconnect" },
      { crossOrigin: "anonymous", href: "https://fonts.gstatic.com", rel: "preconnect" },
      {
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap",
        rel: "stylesheet",
      },
      { href: appCss, rel: "stylesheet" },
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: "Apollo Outreach" },
      { content: "Healthcare outreach pipeline dashboard", name: "description" },
    ],
  }),
  loader: async ({ context: { queryClient } }) => {
    await queryClient.prefetchQuery(kpisQueryOptions);
  },
  notFoundComponent: NotFound,
});
