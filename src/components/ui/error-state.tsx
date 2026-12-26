"use client";

import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { useI18n } from "@/i18n/LanguageProvider";

interface ErrorStateProps {
  title?: string;
  message: string;
  action?: ReactNode;
}

export function ErrorState({
  title,
  message,
  action,
}: ErrorStateProps) {
  const { t } = useI18n();
  const heading = title ?? t("ui.somethingWrong");
  return (
    <section className="ui-error-state" aria-label={heading} role="alert">
      <span className="ui-error-icon">
        <CircleAlert aria-hidden="true" size={22} />
      </span>
      <h2>{heading}</h2>
      <p>{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </section>
  );
}
