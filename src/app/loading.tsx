"use client";

import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useI18n } from "@/i18n/LanguageProvider";

export default function Loading() {
  const { t } = useI18n();
  return (
    <main className="loading-screen" aria-label={t("loading.sellkoro")}>
      <LoadingSpinner label={t("loading.sellkoro")} />
    </main>
  );
}
