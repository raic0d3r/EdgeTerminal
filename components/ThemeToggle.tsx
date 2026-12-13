"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "dark" | "light";

/**
 * The sun / moon switch. It sets `data-theme` on <html>, saves the choice and tells
 * the chart to change its own colours through a window event.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    setTheme(current);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("et-theme", next);
    } catch {
      /* private mode can refuse storage */
    }
    window.dispatchEvent(new CustomEvent<Theme>("et:theme", { detail: next }));
    setTheme(next);
  }

  const label = theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme";

  return (
    <button type="button" className="theme-toggle" onClick={toggle} title={label} aria-label={label}>
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
