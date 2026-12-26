"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { useCallback } from "react";
import { ProductCard } from "@/components/products/product-card";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { Skeleton } from "@/components/ui/skeleton";
import { usePublicResource } from "@/hooks/use-public-resource";
import { useI18n } from "@/i18n/LanguageProvider";
import { getPublicProducts } from "@/lib/api";
import type { PublicProductsResponse } from "@/types/api";

function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="aspect-square w-full rounded-2xl" />
      <Skeleton height="0.95rem" width="76%" />
      <Skeleton height="0.8rem" width="45%" />
    </div>
  );
}

interface ProductSectionProps {
  featured?: boolean;
}

export function ProductSection({ featured = false }: ProductSectionProps) {
  const { t } = useI18n();
  const loadProducts = useCallback(
    (signal: AbortSignal) =>
      getPublicProducts({ featured, limit: 8, signal }),
    [featured],
  );

  const resource = usePublicResource<PublicProductsResponse>(loadProducts);
  const sectionId = featured ? "featured-products" : "recent-products";
  const title = featured ? t("products.featuredTitle") : t("products.recentTitle");
  const eyebrow = featured ? t("products.featuredEyebrow") : t("products.recentEyebrow");

  const description = featured
    ? t("products.featuredDescription")
    : t("products.recentDescription");

  return (
    <section
      aria-labelledby={`${sectionId}-title`}
      className={`market-section product-section${featured ? " featured-section" : " recent-section"}`}
      id={sectionId}
    >
      <Container>
        <div className="market-section-heading">
          <div className="product-heading-lockup">
            {featured ? (
              <span aria-hidden="true" className="product-heading-sparkle">
                <Sparkles size={20} />
              </span>
            ) : null}

            <SectionHeading
              description={description}
              eyebrow={eyebrow}
              id={`${sectionId}-title`}
              title={title}
            />
          </div>

          <Link className="section-link" href="/products">
            {t("products.viewAll")} <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>

        {resource.status === "loading" ? (
          <div
            aria-label={`${t("common.loading")} ${title}`}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
            role="status"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        ) : null}

        {resource.status === "error" ? (
          <ErrorState
            message={t("products.errorMessage", { message: resource.error.message, title })}
            title={t("products.errorTitle", { title })}
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length === 0 ? (
          <EmptyState
            description={
              featured
                ? t("products.emptyFeaturedDescription")
                : t("products.emptyRecentDescription")
            }
            icon={<Sparkles aria-hidden="true" size={22} />}
            title={featured ? t("products.emptyFeaturedTitle") : t("products.emptyRecentTitle")}
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {resource.data.data.slice(0, 4).map((product, index) => (
              <ProductCard
                key={product.id ?? product._id ?? `${product.title}-${index}`}
                label={featured ? t("products.featuredLabel") : undefined}
                product={product}
              />
            ))}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
