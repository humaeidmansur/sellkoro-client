"use client";

import Link from "next/link";
import { ArrowRight, Grid2X2 } from "lucide-react";
import { useCallback } from "react";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicResource } from "@/hooks/use-public-resource";
import { useI18n } from "@/i18n/LanguageProvider";
import { getCategoryLabel } from "@/i18n/translations";
import { getPublicCategories, getRecordId, safeImageUrl } from "@/lib/api";
import { useTranslatedContent } from "@/hooks/use-translated-content";
import type { PublicCategoriesResponse } from "@/types/api";
import { MarketplaceImage } from "@/components/shared/marketplace-image";

function CategorySkeleton() {
  return (
    <div aria-hidden="true" className="category-skeleton flex h-full flex-col gap-2.5">
      <Skeleton className="category-skeleton-image" height="100%" />
      <Skeleton height="0.85rem" width="64%" />
      <Skeleton height="0.65rem" width="42%" />
    </div>
  );
}

export function CategorySection() {
  const { t, language } = useI18n();
  const loadCategories = useCallback(
    (signal: AbortSignal) => getPublicCategories(signal),
    [],
  );
  const resource = usePublicResource<PublicCategoriesResponse>(loadCategories);
  const categoryTexts = resource.status === "success"
    ? resource.data.data.flatMap((c) => [c.name ?? "", c.description ?? ""])
    : [];
  const translatedCategoryTexts = useTranslatedContent(categoryTexts);

  return (
    <section
      aria-labelledby="categories-title"
      className="market-section category-section"
      id="categories"
    >
      <Container>
        <div className="market-section-heading">
          <SectionHeading
            description={t("category.description")}
            eyebrow={t("category.eyebrow")}
            id="categories-title"
            title={t("category.heading")}
          />
          <Link className="section-link" href="/products">
            {t("category.browseAll")} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>

        {resource.status === "loading" ? (
          <div
            aria-label={t("category.loading")}
            className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4"
            role="status"
          >
            {Array.from({ length: 8 }, (_, index) => (
              <CategorySkeleton key={index} />
            ))}
          </div>
        ) : null}

        {resource.status === "error" ? (
          <ErrorState
            message={t("category.errorMessage", { message: resource.error.message })}
            title={t("category.errorTitle")}
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length === 0 ? (
          <EmptyState
            description={t("category.emptyDescription")}
            icon={<Grid2X2 aria-hidden="true" size={22} />}
            title={t("category.emptyTitle")}
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length > 0 ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {resource.data.data.map((category, index) => {
              const id = getRecordId(category);
              const image = safeImageUrl(category.image);
              const slugOrName = category.slug || category.name;
              const name = getCategoryLabel(language, slugOrName, category.name);
              const description = language === "en" ? (category.description ?? "") : (translatedCategoryTexts[index * 2 + 1] || category.description || "");
              return (
                <Link
                  aria-label={`Browse ${name}`}
                  className="category-card flex h-full flex-col"
                  href={`/products?category=${encodeURIComponent(category.slug || id || category.name)}`}
                  key={id ?? category.slug ?? category.name}
                >
                  <div className="category-card-media">
                    <MarketplaceImage
                      alt={image ? t("categories.imageAlt", { name }) : ""}
                      className="category-card-image"
                      sizes="(max-width: 620px) 45vw, (max-width: 900px) 28vw, 180px"
                      src={image}
                    />
                    <span className="category-card-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <span className="category-card-name">{name}</span>
                  {description ? (
                    <span className="category-card-description min-h-[2.9rem]">
                      {description}
                    </span>
                  ) : (
                    <span className="min-h-[2.9rem]" aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
