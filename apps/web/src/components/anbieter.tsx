"use client";

import { useState, type ReactNode } from "react";
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiFehler, apiErstellen } from "@oldtimer/shared";
import { ApiProvider } from "@oldtimer/shared/hooks";
import { Hinweise } from "@/components/ui/hinweis";

const api = apiErstellen();

function beiFehler(e: unknown) {
  if (!(e instanceof ApiFehler) || e.status !== 401 || location.pathname === "/anmelden") return;
  location.assign(`/anmelden?weiter=${encodeURIComponent(location.pathname + location.search)}`);
}

export function Anbieter({ children }: { children: ReactNode }) {
  const [abfragen] = useState(() => new QueryClient({
    queryCache: new QueryCache({ onError: beiFehler }),
    mutationCache: new MutationCache({ onError: beiFehler }),
    defaultOptions: {
      // Ohne Netz sofort melden, statt zu warten und später heimlich zu speichern.
      mutations: { networkMode: "always" },
      queries: {
        networkMode: "always",
        staleTime: 30_000,
        // Abgelehnte Anfragen werden beim zweiten Mal nicht richtiger.
        retry: (n, e) => n < 2 && !(e instanceof ApiFehler && e.status >= 400 && e.status < 500),
      },
    },
  }));
  return (
    <QueryClientProvider client={abfragen}>
      <ApiProvider api={api}>
        {children}
        <Hinweise />
      </ApiProvider>
    </QueryClientProvider>
  );
}
