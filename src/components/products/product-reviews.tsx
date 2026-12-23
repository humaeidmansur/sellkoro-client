"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";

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

function stars(value: number) {
  return <span aria-label={`${value} out of 5 stars`} className="public-review-stars">{Array.from({ length: 5 }, (_, index) => <Star aria-hidden="true" fill={index < value ? "currentColor" : "none"} key={index} size={15} />)}</span>;
}

export function ProductReviews({ productId }: { productId: string }) {
  const [payload, setPayload] = useState<ReviewPayload>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    void fetch(`${API_BASE_URL}/reviews/product/${encodeURIComponent(productId)}?page=1&limit=20`, {
      headers: { Accept: "application/json" }, signal: controller.signal, cache: "no-store",
    }).then(async (response) => {
      const body = await response.json().catch(() => undefined) as ReviewPayload | undefined;
      if (!response.ok || !body) throw new Error(body?.message || "Could not load product reviews.");
      if (!controller.signal.aborted) setPayload(body);
    }).catch((caught: unknown) => {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "Could not load product reviews.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [productId]);

  const rating = payload?.rating;
  const count = rating?.count ?? 0;
  const average = rating?.average ?? 0;
  return <section aria-labelledby="product-reviews-title" className="product-reviews">
    <header className="product-reviews-header"><div><p className="eyebrow">Customer feedback</p><h2 id="product-reviews-title">Reviews and ratings</h2></div>{count > 0 ? <div className="product-rating-summary">{stars(Math.round(average))}<strong>{average.toFixed(1)}</strong><span>{count} {count === 1 ? "review" : "reviews"}</span></div> : null}</header>
    {rating?.distribution?.length ? <div aria-label="Rating distribution" className="product-rating-distribution">{[5, 4, 3, 2, 1].map((value) => { const amount = rating.distribution?.find((item) => item.rating === value)?.count ?? 0; return <div key={value}><span>{value} stars</span><span className="product-rating-track"><span style={{ width: `${count ? Math.min(100, amount / count * 100) : 0}%` }} /></span><small>{amount}</small></div>; })}</div> : null}
    {loading ? <div className="product-reviews-loading"><Skeleton height="5rem" /><Skeleton height="5rem" /></div> : error ? <ErrorState message={error} title="Reviews are unavailable" /> : count === 0 ? <p className="product-reviews-empty">No reviews yet. Be the first to share your experience.</p> : <div className="product-review-list">{(payload?.data ?? []).map((review) => <article className="product-review-card" key={review.id}><div>{stars(review.rating)}<time dateTime={review.createdAt}>{new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(review.createdAt))}</time></div><p>{review.text}</p>{review.verifiedPurchase ? <span className="verified-purchase-badge">Verified purchase</span> : null}</article>)}</div>}
  </section>;
}
