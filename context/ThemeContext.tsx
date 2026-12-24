"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AppConfig } from "../lib/config";
import { THEME_KEY, themeCss } from "../lib/theme";

type Theme = "dark" | "light";
const ThemeContext = createContext<{ theme: Theme; toggle: () => void } | null>(null);

export function ThemeProvider({ config, children }: { config: AppConfig; children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(config.defaultTheme as Theme);

  useEffect(() => {
    try {
      // ?theme= (used by embeds) wins over the saved choice and is not saved.
      const saved = new URLSearchParams(window.location.search).get("theme") ?? localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch {
      // Storage can be blocked; the default theme still works.
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {/* Colours from the runtime config.json override the build-time ones. */}
      <style dangerouslySetInnerHTML={{ __html: themeCss(config.colors) }} />
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme needs ThemeProvider");
  return value;
}
