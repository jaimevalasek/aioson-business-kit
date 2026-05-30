"use client";

import { useEffect, useState } from "react";
import { IconMoon, IconSun } from "./icons";

const STORAGE_KEY = "aioson-theme";
type Theme = "dark" | "light";

// Toggle de tema com persistência (mesmo contrato do theme-toggle.js do skill).
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const stored = (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? "dark";
    setTheme(stored);
    document.documentElement.setAttribute("data-theme", stored);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEY, next);
  }

  return (
    <button
      type="button"
      className="app-iconbtn"
      onClick={toggle}
      aria-label={theme === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
      title="Alternar tema"
    >
      {theme === "dark" ? <IconSun /> : <IconMoon />}
    </button>
  );
}
