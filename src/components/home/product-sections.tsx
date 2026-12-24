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
  const loadProducts = useCallback(
    (signal: AbortSignal) =>
      getPublicProducts({ featured, limit: 8, signal }),
    [featured],
  );

  const resource = usePublicResource<PublicProductsResponse>(loadProducts);
  const sectionId = featured ? "featured-products" : "recent-products";
  const title = featured ? "Featured listings" : "Recently listed";
  const eyebrow = featured ? "Picked from the community" : "Just added";

  const description = featured
    ? "Standout pre-owned finds, listed by the community."
    : "Fresh listings from the SellKoro community.";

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
            View all products <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>

        {resource.status === "loading" ? (
          <div
            aria-label={`Loading ${title.toLowerCase()}`}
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
            message={`${resource.error.message} ${title} will appear when the marketplace API is available.`}
            title={`${title} are unavailable right now`}
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length === 0 ? (
          <EmptyState
            description={
              featured
                ? "There are no featured public listings yet. New listings will appear here after they are approved and featured."
                : "There are no public listings to show yet. Approved listings will appear here when the community posts them."
            }
            icon={<Sparkles aria-hidden="true" size={22} />}
            title={featured ? "No featured listings yet" : "No recent listings yet"}
          />
        ) : null}

        {resource.status === "success" && resource.data.data.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {resource.data.data.slice(0, 4).map((product, index) => (
              <ProductCard
                key={product.id ?? product._id ?? `${product.title}-${index}`}
                label={featured ? "Featured" : undefined}
                product={product}
              />
            ))}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
