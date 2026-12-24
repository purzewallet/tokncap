import type { Config } from "tailwindcss";

// Every colour is a CSS variable filled from config.json.
const names = ["background", "surface", "card", "primary", "secondary", "accent", "text", "textMuted", "up", "down", "border"];

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { colors: { transparent: "transparent", current: "currentColor", ...Object.fromEntries(names.map((n) => [n, `var(--${n})`])) } },
  plugins: [],
} satisfies Config;
