import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Providers from "../components/Providers";
import config from "../public/config.json";
import { parseConfig } from "../lib/config";
import { THEME_KEY, themeCss } from "../lib/theme";
import "./globals.css";

export const metadata: Metadata = { title: config.appName, description: "BCH CashTokens market data" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  const { config: cfg } = parseConfig(config);
  const boot = `try{document.documentElement.dataset.theme=localStorage.getItem("${THEME_KEY}")||"${cfg.defaultTheme}"}catch(e){document.documentElement.dataset.theme="${cfg.defaultTheme}"}`;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss(cfg.colors) }} />
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
