"use client";

import { useI18n } from "@/i18n/LanguageProvider";

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
}

export function LoadingSpinner({
  label,
  className = "",
}: LoadingSpinnerProps) {
  const { t } = useI18n();
  const text = label ?? t("ui.loading");
  return (
    <span
      className={`inline-flex items-center gap-3 text-sm font-bold text-forest ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <span className="loading-spinner" aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}
