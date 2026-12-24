"use client";

import { faMoon, faSun } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../context/ThemeContext";

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button onClick={toggle} aria-label="Toggle theme" className="h-10 w-10 shrink-0 rounded-lg border border-border">
      {theme === "dark" ? <FontAwesomeIcon icon={faSun} fixedWidth /> : <FontAwesomeIcon icon={faMoon} fixedWidth />}
    </button>
  );
}
