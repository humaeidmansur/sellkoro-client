"use client";

import Link from "next/link";
import { MapPin, Tag } from "lucide-react";
import { MarketplaceImage } from "@/components/shared/marketplace-image";
import { getRecordId, safeImageUrl } from "@/lib/api";
import { useI18n } from "@/i18n/LanguageProvider";
import { useTranslatedContent } from "@/hooks/use-translated-content";
import type { PublicProduct } from "@/types/api";

interface ProductCardProps {
  product: PublicProduct;
  label?: string;
}

function productPrice(product: PublicProduct): string | undefined {
  if (typeof product.price !== "number" || !Number.isFinite(product.price)) {
    return undefined;
  }

  const amount = new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(product.price);

  if (typeof product.currency === "string" && /^[A-Za-z]{3}$/.test(product.currency)) {
    try {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency: product.currency.toUpperCase(),
        maximumFractionDigits: 2,
      }).format(product.price);
    } catch {
      return amount;
    }
  }

  return amount;
}

export function ProductCard({ product, label }: ProductCardProps) {
  const { t, language } = useI18n();
  const id = getRecordId(product);
  const image = safeImageUrl(product.image ?? product.images?.[0]);
  const price = productPrice(product);
  const [translatedTitle, translatedCondition, translatedLocation] = useTranslatedContent([
    product.title ?? "",
    product.condition ?? "",
    product.location ?? "",
  ]);
  const title = language === "en" ? product.title : (translatedTitle || product.title);
  const condition = language === "en" ? product.condition : (translatedCondition || product.condition);
  const location = language === "en" ? product.location : (translatedLocation || product.location);
  const content = (
    <>
      <div className="product-card-media">
        {label ? <span className="product-card-label">{label}</span> : null}
        <MarketplaceImage
          alt={image ? t("products.listingPhotoAlt", { title }) : ""}
          className="product-card-image"
          sizes="(max-width: 620px) 92vw, (max-width: 900px) 45vw, 285px"
          src={image}
        />
      </div>
      <div className="product-card-copy">
        <div className="product-card-title-row">
          <h3>{title}</h3>
          {price ? <span className="product-card-price">{price}</span> : null}
        </div>
        <div className="product-card-meta">
          {condition ? (
            <span>
              <Tag aria-hidden="true" size={13} />
              {condition}
            </span>
          ) : null}
          {location ? (
            <span>
              <MapPin aria-hidden="true" size={13} />
              {location}
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  return id ? (
    <article className="product-card">
      <Link aria-label={`View ${title}`} href={`/products/${encodeURIComponent(id)}`}>
        {content}
      </Link>
    </article>
  ) : (
    <article className="product-card product-card-unavailable">{content}</article>
  );
}
