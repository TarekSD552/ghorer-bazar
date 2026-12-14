"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { API_BASE_URL } from "@/lib/api";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  useEffect(() => {
    const applyFavicon = () => {
      fetch(`${API_BASE_URL}/settings`)
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => {
          const fav = res?.data?.favicon_url;
          if (!fav) return;
          let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
          if (!link) {
            link = document.createElement("link");
            link.rel = "icon";
            document.head.appendChild(link);
          }
          link.href = fav;
        })
        .catch(() => {});
    };
    applyFavicon();
    window.addEventListener("gb:settings-updated", applyFavicon);
    return () => window.removeEventListener("gb:settings-updated", applyFavicon);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
