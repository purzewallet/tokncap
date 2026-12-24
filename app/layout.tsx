import { config as fontAwesome } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Providers from "../components/Providers";
import config from "../public/config.json";
import { parseConfig } from "../lib/config";
import { THEME_KEY, themeCss } from "../lib/theme";
import "./globals.css";

fontAwesome.autoAddCss = false; // the CSS is imported above

export const metadata: Metadata = { title: config.appName, description: "BCH CashTokens market data",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: config.appName },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0A0A0F" };

export default function RootLayout({ children }: { children: ReactNode }) {
  const { config: cfg } = parseConfig(config);
  const boot = `try{var q=new URLSearchParams(location.search).get("theme");document.documentElement.dataset.theme=(q==="dark"||q==="light"?q:localStorage.getItem("${THEME_KEY}"))||"${cfg.defaultTheme}"}catch(e){document.documentElement.dataset.theme="${cfg.defaultTheme}"}`;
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
