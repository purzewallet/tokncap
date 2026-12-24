import type { AppConfig } from "./config";

export const THEME_KEY = "tokncap-theme";

const vars = (colors: Record<string, string>) =>
  Object.entries(colors).map(([k, v]) => `--${k}:${v}`).join(";");

/** CSS for both themes. Colour values are validated as hex by parseConfig. */
export const themeCss = (c: AppConfig["colors"]) =>
  `:root{${vars(c.dark)};color-scheme:dark}:root[data-theme="light"]{${vars(c.light)};color-scheme:light}`;
