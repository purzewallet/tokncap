"use client";

import { config as fontAwesome } from "@fortawesome/fontawesome-svg-core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ThemeProvider } from "../context/ThemeContext";
import { parseConfig, type AppConfig } from "../lib/config";
import { TableSkeleton } from "./LoadingStates";

fontAwesome.autoAddCss = false;

const ConfigContext = createContext<{ config: AppConfig; problems: string[] } | null>(null);

export function useConfig() {
  const value = useContext(ConfigContext);
  if (!value) throw new Error("useConfig needs Providers");
  return value;
}

/** Loads /config.json once, then provides config, theme and the query cache. */
export default function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } } }));
  const [loaded, setLoaded] = useState<{ config: AppConfig; problems: string[] } | null>(null);

  useEffect(() => {
    fetch("/config.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((raw) => setLoaded(parseConfig(raw)))
      .catch((err: Error) =>
        setLoaded({ config: parseConfig({}).config, problems: [`config.json could not be loaded (${err.message})`] }),
      );
  }, []);

  useEffect(() => loaded?.problems.forEach((p) => console.warn(`[ToknCap] config: ${p}`)), [loaded]);

  if (!loaded) return <TableSkeleton />;
  return (
    <ConfigContext.Provider value={loaded}>
      <ThemeProvider config={loaded.config}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </ThemeProvider>
    </ConfigContext.Provider>
  );
}
