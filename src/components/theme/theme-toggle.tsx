"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { useI18n } from "@/i18n/LanguageProvider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const label = theme === "light" ? t("theme.dark") : t("theme.light");

  return (
    <button
      aria-label={label}
      className={`theme-toggle${compact ? " theme-toggle-compact" : ""}`}
      onClick={toggleTheme}
      title={label}
      type="button"
    >
      {theme === "light" ? (
        <Moon aria-hidden="true" size={compact ? 17 : 16} />
      ) : (
        <Sun aria-hidden="true" size={compact ? 17 : 16} />
      )}
      {!compact ? <span>{label}</span> : null}
    </button>
  );
}
