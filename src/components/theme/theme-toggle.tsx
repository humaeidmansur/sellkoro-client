"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      aria-label={`Switch to ${nextTheme} mode`}
      className={`theme-toggle${compact ? " theme-toggle-compact" : ""}`}
      onClick={toggleTheme}
      title={`Switch to ${nextTheme} mode`}
      type="button"
    >
      {theme === "light" ? (
        <Moon aria-hidden="true" size={compact ? 17 : 16} />
      ) : (
        <Sun aria-hidden="true" size={compact ? 17 : 16} />
      )}
      {!compact ? <span>{theme === "light" ? "Dark" : "Light"}</span> : null}
    </button>
  );
}
