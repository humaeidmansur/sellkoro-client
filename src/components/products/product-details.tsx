"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, LockKeyhole, MapPin, PackageOpen, ShieldCheck, ShoppingBag, Tag, X } from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { useAuth } from "@/hooks/use-auth";
import { authenticatedFetch } from "@/lib/auth-token";
import { getPublicProductById, safeImageUrl } from "@/lib/api";
import type { PublicProduct } from "@/types/api";
import { Container } from "@/components/ui/container";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { MarketplaceImage } from "@/components/shared/marketplace-image";
import { ProductReviews } from "@/components/products/product-reviews";

type ProductState =
  | { key: string; status: "loading" }
  | { key: string; status: "success"; product: PublicProduct }
  | { key: string; status: "not-found" }
  | { key: string; status: "error"; message: string };

function priceLabel(product: PublicProduct): string {
  if (typeof product.price !== "number" || !Number.isFinite(product.price)) {
    return "Price unavailable";
  }
  if (typeof product.currency === "string" && /^[A-Za-z]{3}$/.test(product.currency)) {
    try {
      return new Intl.NumberFormat("en", {
        style: "currency",
        currency: product.currency.toUpperCase(),
        maximumFractionDigits: 2,
      }).format(product.price);
    } catch {
      // Fall back to the API's numeric price without assuming a currency.
    }
  }
  return new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(product.price);
}

function listingImages(product: PublicProduct): string[] {
  const sources = [product.image, ...(Array.isArray(product.images) ? product.images : [])];
  return [...new Set(sources.map(safeImageUrl).filter((value): value is string => Boolean(value)))];
}

function listingDate(value?: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return undefined;
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

function ProductDetailsSkeleton() {
  return (
    <div aria-label="Loading product details" className="product-detail-skeleton" role="status">
      <div className="product-detail-skeleton-gallery">
        <Skeleton className="product-detail-skeleton-main" height="100%" />
        <div className="product-detail-skeleton-thumbs">
          <Skeleton height="4rem" />
          <Skeleton height="4rem" />
          <Skeleton height="4rem" />
        </div>
      </div>
      <div className="product-detail-skeleton-copy">
        <Skeleton height="0.85rem" width="7rem" />
        <Skeleton height="2.6rem" width="90%" />
        <Skeleton height="1.7rem" width="9rem" />
        <Skeleton height="7rem" />
        <Skeleton height="3rem" />
      </div>
    </div>
  );
}

interface ProductDetailsProps {
  productId: string;
}

export function ProductDetails({ productId }: ProductDetailsProps) {
  const router = useRouter();
  const { isAuthenticated, isPending } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [resource, setResource] = useState<ProductState>({ key: "", status: "loading" });
  const [activeImage, setActiveImage] = useState(0);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [purchaseBusy, setPurchaseBusy] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");

  const requestKey = `${productId}:${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    void getPublicProductById(productId, controller.signal)
      .then((product) => {
        if (!controller.signal.aborted) {
          setResource({ key: requestKey, status: "success", product });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (typeof error === "object" && error !== null && "status" in error && error.status === 404) {
          setResource({ key: requestKey, status: "not-found" });
          return;
        }
        setResource({
          key: requestKey,
          status: "error",
          message: error instanceof Error ? error.message : "Could not load this product.",
        });
      });
    return () => controller.abort();
  }, [productId, requestKey]);

  const loading = resource.key !== requestKey || resource.status === "loading";
  const product = resource.key === requestKey && resource.status === "success" ? resource.product : undefined;
  const notFound = resource.key === requestKey && resource.status === "not-found";
  const error = resource.key === requestKey && resource.status === "error" ? resource.message : undefined;
  const images = useMemo(() => product ? listingImages(product) : [], [product]);
  const listedAt = listingDate(product?.createdAt);
  const mainImage = images[Math.min(activeImage, Math.max(images.length - 1, 0))];
  const available = Boolean(product) && (typeof product?.quantity !== "number" || product.quantity > 0);

  async function purchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPurchaseError("");
    if (!product) return;

    if (!isAuthenticated) {
      const returnTo = `/products/${encodeURIComponent(productId)}`;
      router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const quantity = Number(formData.get("quantity"));
    if (!Number.isInteger(quantity) || quantity < 1 || (typeof product.quantity === "number" && quantity > product.quantity)) {
      setPurchaseError("Choose a quantity that is currently available.");
      return;
    }

    setPurchaseBusy(true);
    try {
      const orderResponse = await authenticatedFetch("/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          listingId: productId,
          quantity,
          shippingAddress: {
            fullName: String(formData.get("fullName") ?? "").trim(),
            phone: String(formData.get("phone") ?? "").trim(),
            line1: String(formData.get("line1") ?? "").trim(),
            ...(String(formData.get("line2") ?? "").trim()
              ? { line2: String(formData.get("line2")).trim() }
              : {}),
            city: String(formData.get("city") ?? "").trim(),
            postalCode: String(formData.get("postalCode") ?? "").trim(),
            country: String(formData.get("country") ?? "").trim(),
          },
        }),
      });
      const orderPayload = await orderResponse.json().catch(() => undefined) as
        | { message?: string; data?: { id?: string } }
        | undefined;
      if (!orderResponse.ok || !orderPayload?.data?.id) {
        throw new Error(orderPayload?.message || "The order could not be created.");
      }

      const paymentResponse = await authenticatedFetch("/payments/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ orderId: orderPayload.data.id }),
      });
      const paymentPayload = await paymentResponse.json().catch(() => undefined) as
        | { message?: string; data?: { checkoutUrl?: string } }
        | undefined;
      if (!paymentResponse.ok || typeof paymentPayload?.data?.checkoutUrl !== "string") {
        throw new Error(
          paymentPayload?.message
            ? `The order was created, but checkout could not start: ${paymentPayload.message}`
            : "The order was created, but checkout could not start.",
        );
      }
      const checkoutUrl = new URL(paymentPayload.data.checkoutUrl);
      if (checkoutUrl.protocol !== "https:") {
        throw new Error("The checkout service returned an unsafe payment link.");
      }
      window.location.assign(checkoutUrl.href);
    } catch (caught) {
      setPurchaseError(caught instanceof Error ? caught.message : "Could not continue to checkout.");
    } finally {
      setPurchaseBusy(false);
    }
  }

  return (
    <>
      <Header />
      <main className="product-detail-page">
        <Container>
          <Link className="product-detail-back" href="/products">
            <ArrowLeft aria-hidden="true" size={16} /> Back to products
          </Link>

          {loading ? <ProductDetailsSkeleton /> : null}
          {!loading && notFound ? (
            <div className="product-detail-state">
              <span aria-hidden="true" className="product-detail-state-icon"><PackageOpen size={23} /></span>
              <h1>Product not found</h1>
              <p>This listing may have been removed, sold, or is no longer available.</p>
              <Link className="product-detail-primary" href="/products">Explore products</Link>
            </div>
          ) : null}
          {!loading && error ? (
            <ErrorState
              action={<button className="product-detail-primary" onClick={() => setAttempt((value) => value + 1)} type="button">Retry</button>}
              message={error}
              title="Product details are unavailable"
            />
          ) : null}

          {!loading && product ? (
            <>
            <article className="product-detail">
              <section aria-label="Product images" className="product-detail-gallery">
                <div className="product-detail-main-image">
                  <MarketplaceImage
                    alt={mainImage ? `${product.title}, image ${activeImage + 1} of ${images.length}` : `${product.title}, no image available`}
                    className="product-detail-image"
                    sizes="(max-width: 760px) 100vw, 55vw"
                    src={mainImage}
                  />
                  {images.length > 1 ? (
                    <>
                      <button
                        aria-label="Previous product image"
                        className="product-gallery-arrow product-gallery-previous"
                        onClick={() => setActiveImage((index) => (index - 1 + images.length) % images.length)}
                        type="button"
                      >
                        <ChevronLeft aria-hidden="true" size={20} />
                      </button>
                      <button
                        aria-label="Next product image"
                        className="product-gallery-arrow product-gallery-next"
                        onClick={() => setActiveImage((index) => (index + 1) % images.length)}
                        type="button"
                      >
                        <ChevronRight aria-hidden="true" size={20} />
                      </button>
                    </>
                  ) : null}
                </div>
                {images.length > 1 ? (
                  <div aria-label="Choose product image" className="product-detail-thumbnails">
                    {images.map((image, index) => (
                      <button
                        aria-current={activeImage === index ? "true" : undefined}
                        aria-label={`Show product image ${index + 1}`}
                        className={`product-detail-thumbnail${activeImage === index ? " is-active" : ""}`}
                        key={`${image}-${index}`}
                        onClick={() => setActiveImage(index)}
                        type="button"
                      >
                        <Image alt="" fill sizes="76px" src={image} unoptimized />
                      </button>
                    ))}
                  </div>
                ) : null}
              </section>

              <section aria-labelledby="product-detail-title" className="product-detail-copy">
                <div className="product-detail-status">
                  <span><span className="product-availability-dot" />{available ? "Available" : "Unavailable"}</span>
                  {listedAt ? (
                    <span><CalendarDays aria-hidden="true" size={14} /> Listed {listedAt}</span>
                  ) : null}
                </div>
                <h1 id="product-detail-title">{product.title}</h1>
                <p className="product-detail-price">{priceLabel(product)}</p>
                <div className="product-detail-meta">
                  {product.category || product.categorySlug ? (
                    <span><Tag aria-hidden="true" size={15} />{product.category || product.categorySlug}</span>
                  ) : null}
                  {product.condition ? <span><BadgeCheck aria-hidden="true" size={15} />{product.condition}</span> : null}
                  {product.location ? <span><MapPin aria-hidden="true" size={15} />{product.location}</span> : null}
                </div>
                <div className="product-detail-description">
                  <h2>About this product</h2>
                  <p>{product.description?.trim() || "No product description is available."}</p>
                </div>
                <div className="product-detail-seller-note">
                  <ShieldCheck aria-hidden="true" size={18} />
                  <p>Seller profile details are not included in the documented public product response.</p>
                </div>
                <div className="product-detail-purchase">
                  <button
                    className="product-detail-primary product-detail-buy"
                    disabled={!available || isPending}
                    onClick={() => {
                      if (!isAuthenticated) {
                        router.push(`/login?returnTo=${encodeURIComponent(`/products/${productId}`)}`);
                        return;
                      }
                      setPurchaseError("");
                      setPurchaseOpen(true);
                    }}
                    type="button"
                  >
                    {isPending ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={17} /> : <ShoppingBag aria-hidden="true" size={17} />}
                    {available ? (isAuthenticated ? "Continue to checkout" : "Log in to purchase") : "Unavailable"}
                  </button>
                  <p><LockKeyhole aria-hidden="true" size={14} /> Order and payment totals are checked by SellKoro&apos;s backend.</p>
                </div>
                {purchaseError && !purchaseOpen ? <p className="product-purchase-error" role="alert">{purchaseError}</p> : null}
              </section>
            </article>
            <ProductReviews productId={productId} />
            </>
          ) : null}
        </Container>
      </main>
      <Footer />
      {purchaseOpen && product ? (
        <div className="purchase-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !purchaseBusy) setPurchaseOpen(false);
        }}>
          <section aria-labelledby="purchase-modal-title" aria-modal="true" className="purchase-modal" role="dialog">
            <div className="purchase-modal-heading">
              <div>
                <p className="eyebrow">Secure purchase</p>
                <h2 id="purchase-modal-title">Delivery details</h2>
              </div>
              <button aria-label="Close delivery details" className="purchase-modal-close" disabled={purchaseBusy} onClick={() => setPurchaseOpen(false)} type="button">
                <X aria-hidden="true" size={19} />
              </button>
            </div>
            <div className="purchase-modal-product-summary">
              <div className="relative h-[58px] w-[58px] shrink-0 overflow-hidden rounded-lg bg-[var(--sk-ivory)]">
                <MarketplaceImage alt={product.title} sizes="58px" src={mainImage} />
              </div>
              <div><strong>{product.title}</strong><span>Unit price · {priceLabel(product)}</span></div>
            </div>
            <form className="purchase-form" onSubmit={(event) => void purchase(event)}>
              {purchaseError ? (
                <p className="product-purchase-error" role="alert"><CircleAlert aria-hidden="true" size={16} />{purchaseError}</p>
              ) : null}
              <label>
                <span>Full name</span>
                <input autoComplete="name" maxLength={160} name="fullName" required />
              </label>
              <label>
                <span>Phone</span>
                <input autoComplete="tel" maxLength={160} name="phone" required type="tel" />
              </label>
              <label>
                <span>Address</span>
                <input autoComplete="address-line1" maxLength={160} name="line1" required />
              </label>
              <label>
                <span>Address line 2 <small>(optional)</small></span>
                <input autoComplete="address-line2" maxLength={160} name="line2" />
              </label>
              <div className="purchase-form-row">
                <label>
                  <span>City</span>
                  <input autoComplete="address-level2" maxLength={160} name="city" required />
                </label>
                <label>
                  <span>Postal code</span>
                  <input autoComplete="postal-code" maxLength={160} name="postalCode" required />
                </label>
              </div>
              <label>
                <span>Country</span>
                <input autoComplete="country-name" maxLength={160} name="country" required />
              </label>
              <label>
                <span>Quantity</span>
                <input defaultValue={1} max={typeof product.quantity === "number" ? product.quantity : 1} min={1} name="quantity" required type="number" />
              </label>
              <p className="purchase-modal-note">The server verifies availability, prevents self-purchases, and calculates the final order total. Card details are entered only on Stripe-hosted Checkout and are not stored by SellKoro.</p>
              <button className="product-detail-primary purchase-submit" disabled={purchaseBusy} type="submit">
                {purchaseBusy ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={17} /> : <Check aria-hidden="true" size={17} />}
                {purchaseBusy ? "Preparing secure checkout..." : "Create order and continue"}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
