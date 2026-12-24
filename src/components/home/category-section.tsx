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
import { getPublicCategories, getRecordId, safeImageUrl } from "@/lib/api";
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
  const loadCategories = useCallback(
    (signal: AbortSignal) => getPublicCategories(signal),
    [],
  );
  const resource = usePublicResource<PublicCategoriesResponse>(loadCategories);

  return (
    <section
      aria-labelledby="categories-title"
      className="market-section category-section"
      id="categories"
    >
      <Container>
        <div className="market-section-heading">
          <SectionHeading
            description="Explore what your community is passing along."
            eyebrow="Find your kind of good"
            id="categories-title"
            title="Browse by category"
          />
          <Link className="section-link" href="/products">
            Browse all <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>

        {resource.status === "loading" ? (
          <div
            aria-label="Loading categories"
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
            message={`${resource.error.message} Categories will appear when the marketplace API is available.`}
            title="Categories are unavailable right now"
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length === 0 ? (
          <EmptyState
            description="There are no active categories to show yet. Check back when sellers begin listing."
            icon={<Grid2X2 aria-hidden="true" size={22} />}
            title="No active categories yet"
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length > 0 ? (
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {resource.data.data.map((category, index) => {
              const id = getRecordId(category);
              const image = safeImageUrl(category.image);
              return (
                <Link
                  aria-label={`Browse ${category.name}`}
                  className="category-card flex h-full flex-col"
                  href={`/products?category=${encodeURIComponent(category.slug || id || category.name)}`}
                  key={id ?? category.slug ?? category.name}
                >
                  <div className="category-card-media">
                    <MarketplaceImage
                      alt={image ? `${category.name} category` : ""}
                      className="category-card-image"
                      sizes="(max-width: 620px) 45vw, (max-width: 900px) 28vw, 180px"
                      src={image}
                    />
                    <span className="category-card-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <span className="category-card-name">{category.name}</span>
                  {category.description ? (
                    <span className="category-card-description min-h-[2.9rem]">
                      {category.description}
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
