"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/LanguageProvider";

type Review = {
  id: string;
  rating: number;
  text: string;
  createdAt: string;
  verifiedPurchase?: boolean;
};
type ReviewPayload = {
  data?: Review[];
  rating?: { count?: number; average?: number; distribution?: { rating: number; count: number }[] };
  message?: string;
};

function stars(value: number, label: string) {
  return <span aria-label={label} className="public-review-stars">{Array.from({ length: 5 }, (_, index) => <Star aria-hidden="true" fill={index < value ? "currentColor" : "none"} key={index} size={15} />)}</span>;
}

export function ProductReviews({ productId }: { productId: string }) {
  const { t, language } = useI18n();
  const locale = language === "bn" ? "bn-BD" : language === "de" ? "de-DE" : "en";
  const [payload, setPayload] = useState<ReviewPayload>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE_URL}/reviews/product/${encodeURIComponent(productId)}?page=1&limit=20`, {
      headers: { Accept: "application/json" }, signal: controller.signal, cache: "no-store",
    }).then(async (response) => {
      const body = await response.json().catch(() => undefined) as ReviewPayload | undefined;
      if (!response.ok || !body) throw new Error(body?.message || t("reviews.loadError"));
      if (!controller.signal.aborted) setPayload(body);
    }).catch((caught: unknown) => {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : t("reviews.loadError"));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [productId, t]);

  const rating = payload?.rating;
  const count = rating?.count ?? 0;
  const average = rating?.average ?? 0;
  return <section aria-labelledby="product-reviews-title" className="product-reviews">
    <header className="product-reviews-header"><div><p className="eyebrow">{t("reviews.eyebrow")}</p><h2 id="product-reviews-title">{t("reviews.title")}</h2></div>{count > 0 ? <div className="product-rating-summary">{stars(Math.round(average), t("reviews.starsAria", { value: Math.round(average) }))}<strong>{average.toFixed(1)}</strong><span>{t(count === 1 ? "reviews.reviewOne" : "reviews.reviewMany", { count })}</span></div> : null}</header>
    {rating?.distribution?.length ? <div aria-label={t("reviews.distributionAria")} className="product-rating-distribution">{[5, 4, 3, 2, 1].map((value) => { const amount = rating.distribution?.find((item) => item.rating === value)?.count ?? 0; return <div key={value}><span>{t("reviews.starsLabel", { value })}</span><span className="product-rating-track"><span style={{ width: `${count ? Math.min(100, amount / count * 100) : 0}%` }} /></span><small>{amount}</small></div>; })}</div> : null}
    {loading ? <div className="product-reviews-loading"><Skeleton height="5rem" /><Skeleton height="5rem" /></div> : error ? <ErrorState message={error} title={t("reviews.unavailableTitle")} /> : count === 0 ? <p className="product-reviews-empty">{t("reviews.empty")}</p> : <div className="product-review-list">{(payload?.data ?? []).map((review) => <article className="product-review-card" key={review.id}><div>{stars(review.rating, t("reviews.starsAria", { value: review.rating }))}<time dateTime={review.createdAt}>{new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(review.createdAt))}</time></div><p>{review.text}</p>{review.verifiedPurchase ? <span className="verified-purchase-badge">{t("reviews.verifiedPurchase")}</span> : null}</article>)}</div>}
  </section>;
}
