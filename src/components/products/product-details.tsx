"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, LockKeyhole, MapPin, PackageOpen, ShieldCheck, ShoppingBag, Tag, X } from "lucide-react";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { useAuth } from "@/hooks/use-auth";
import { getCategoryLabel } from "@/i18n/translations";
import { useI18n } from "@/i18n/LanguageProvider";
import { useTranslatedContent } from "@/hooks/use-translated-content";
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

function priceLabel(product: PublicProduct, locale = "en", unavailable = "Price unavailable"): string {
  if (typeof product.price !== "number" || !Number.isFinite(product.price)) {
    return unavailable;
  }
  if (typeof product.currency === "string" && /^[A-Za-z]{3}$/.test(product.currency)) {
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: product.currency.toUpperCase(),
        maximumFractionDigits: 2,
      }).format(product.price);
    } catch {
      // Fall back to the API's numeric price without assuming a currency.
    }
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(product.price);
}

function listingImages(product: PublicProduct): string[] {
  const sources = [product.image, ...(Array.isArray(product.images) ? product.images : [])];
  return [...new Set(sources.map(safeImageUrl).filter((value): value is string => Boolean(value)))];
}

function listingDate(value: string | undefined, locale = "en"): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(date);
}

function ProductDetailsSkeleton() {
  const { t } = useI18n();
  return (
    <div aria-label={t("products.detail.loadingAria")} className="product-detail-skeleton" role="status">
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
  const { t, language } = useI18n();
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
          message: error instanceof Error ? error.message : t("products.detail.loadError"),
        });
      });
    return () => controller.abort();
  }, [productId, requestKey, t]);

  const loading = resource.key !== requestKey || resource.status === "loading";
  const product = resource.key === requestKey && resource.status === "success" ? resource.product : undefined;
  const notFound = resource.key === requestKey && resource.status === "not-found";
  const error = resource.key === requestKey && resource.status === "error" ? resource.message : undefined;
  const images = useMemo(() => product ? listingImages(product) : [], [product]);
  const locale = language === "bn" ? "bn-BD" : language === "de" ? "de-DE" : "en";
  const listedAt = listingDate(product?.createdAt, locale);
  const mainImage = images[Math.min(activeImage, Math.max(images.length - 1, 0))];
  const available = Boolean(product) && (typeof product?.quantity !== "number" || product.quantity > 0);
  const [tTitle, tDesc, tCategory, tCondition, tLocation] = useTranslatedContent([
    product?.title ?? "",
    product?.description ?? "",
    product?.category || product?.categorySlug || "",
    product?.condition ?? "",
    product?.location ?? "",
  ]);
  const displayTitle = language === "en" ? (product?.title ?? "") : (tTitle || product?.title || "");
  const displayDescription = language === "en" ? (product?.description ?? "") : (tDesc || product?.description || "");
  const categorySource = product?.categorySlug || product?.category || "";
  const mappedCategory = getCategoryLabel(language, categorySource, product?.category || product?.categorySlug || "");
  const displayCategory = mappedCategory || (language === "en" ? categorySource : (tCategory || categorySource));
  const displayCondition = language === "en" ? (product?.condition ?? "") : (tCondition || product?.condition || "");
  const displayLocation = language === "en" ? (product?.location ?? "") : (tLocation || product?.location || "");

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
      setPurchaseError(t("products.detail.invalidQuantity"));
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
        throw new Error(orderPayload?.message || t("products.detail.orderCreateError"));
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
            ? t("products.detail.checkoutStartErrorWithMessage", { message: paymentPayload.message })
            : t("products.detail.checkoutStartError"),
        );
      }
      const checkoutUrl = new URL(paymentPayload.data.checkoutUrl);
      if (checkoutUrl.protocol !== "https:") {
        throw new Error(t("products.detail.unsafePaymentLink"));
      }
      window.location.assign(checkoutUrl.href);
    } catch (caught) {
      setPurchaseError(caught instanceof Error ? caught.message : t("products.detail.checkoutContinueError"));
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
            <ArrowLeft aria-hidden="true" size={16} /> {t("products.detail.backToProducts")}
          </Link>

          {loading ? <ProductDetailsSkeleton /> : null}
          {!loading && notFound ? (
            <div className="product-detail-state">
              <span aria-hidden="true" className="product-detail-state-icon"><PackageOpen size={23} /></span>
              <h1>{t("products.detail.notFoundTitle")}</h1>
              <p>{t("products.detail.notFoundDescription")}</p>
              <Link className="product-detail-primary" href="/products">{t("products.detail.exploreProducts")}</Link>
            </div>
          ) : null}
          {!loading && error ? (
            <ErrorState
              action={<button className="product-detail-primary" onClick={() => setAttempt((value) => value + 1)} type="button">{t("products.detail.retry")}</button>}
              message={error}
              title={t("products.detail.unavailableTitle")}
            />
          ) : null}

          {!loading && product ? (
            <>
            <article className="product-detail">
              <section aria-label={t("products.detail.imagesAria")} className="product-detail-gallery">
                <div className="product-detail-main-image">
                  <MarketplaceImage
                    alt={mainImage ? t("products.detail.imageAltWithIndex", { title: displayTitle, index: activeImage + 1, total: images.length }) : t("products.detail.imageAltNoImage", { title: displayTitle })}
                    className="product-detail-image"
                    sizes="(max-width: 760px) 100vw, 55vw"
                    src={mainImage}
                  />
                  {images.length > 1 ? (
                    <>
                      <button
                        aria-label={t("products.detail.previousImage")}
                        className="product-gallery-arrow product-gallery-previous"
                        onClick={() => setActiveImage((index) => (index - 1 + images.length) % images.length)}
                        type="button"
                      >
                        <ChevronLeft aria-hidden="true" size={20} />
                      </button>
                      <button
                        aria-label={t("products.detail.nextImage")}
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
                  <div aria-label={t("products.detail.chooseImageAria")} className="product-detail-thumbnails">
                    {images.map((image, index) => (
                      <button
                        aria-current={activeImage === index ? "true" : undefined}
                        aria-label={t("products.detail.showImageAria", { index: index + 1 })}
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
                  <span><span className="product-availability-dot" />{available ? t("products.detail.available") : t("products.detail.unavailable")}</span>
                  {listedAt ? (
                    <span><CalendarDays aria-hidden="true" size={14} /> {t("products.detail.listed", { date: listedAt })}</span>
                  ) : null}
                </div>
                <h1 id="product-detail-title">{displayTitle}</h1>
                <p className="product-detail-price">{priceLabel(product, locale, t("products.detail.priceUnavailable"))}</p>
                <div className="product-detail-meta">
                  {displayCategory ? (
                    <span><Tag aria-hidden="true" size={15} />{displayCategory}</span>
                  ) : null}
                  {displayCondition ? <span><BadgeCheck aria-hidden="true" size={15} />{displayCondition}</span> : null}
                  {displayLocation ? <span><MapPin aria-hidden="true" size={15} />{displayLocation}</span> : null}
                </div>
                <div className="product-detail-description">
                  <h2>{t("products.detail.aboutTitle")}</h2>
                  <p>{displayDescription.trim() || t("products.detail.noDescription")}</p>
                </div>
                <div className="product-detail-seller-note">
                  <ShieldCheck aria-hidden="true" size={18} />
                  <p>{t("products.detail.sellerNote")}</p>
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
                    {available ? (isAuthenticated ? t("products.detail.continueToCheckout") : t("products.detail.loginToPurchase")) : t("products.detail.unavailable")}
                  </button>
                  <p><LockKeyhole aria-hidden="true" size={14} /> {t("products.detail.orderNote")}</p>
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
                <p className="eyebrow">{t("products.detail.securePurchase")}</p>
                <h2 id="purchase-modal-title">{t("products.detail.deliveryDetails")}</h2>
              </div>
              <button aria-label={t("products.detail.closeDelivery")} className="purchase-modal-close" disabled={purchaseBusy} onClick={() => setPurchaseOpen(false)} type="button">
                <X aria-hidden="true" size={19} />
              </button>
            </div>
            <div className="purchase-modal-product-summary">
              <div className="relative h-[58px] w-[58px] shrink-0 overflow-hidden rounded-lg bg-[var(--sk-ivory)]">
                <MarketplaceImage alt={displayTitle} sizes="58px" src={mainImage} />
              </div>
              <div><strong>{displayTitle}</strong><span>{t("products.detail.unitPrice", { price: priceLabel(product, locale, t("products.detail.priceUnavailable")) })}</span></div>
            </div>
            <form className="purchase-form" onSubmit={(event) => void purchase(event)}>
              {purchaseError ? (
                <p className="product-purchase-error" role="alert"><CircleAlert aria-hidden="true" size={16} />{purchaseError}</p>
              ) : null}
              <label>
                <span>{t("products.detail.fullName")}</span>
                <input autoComplete="name" maxLength={160} name="fullName" required />
              </label>
              <label>
                <span>{t("products.detail.phone")}</span>
                <input autoComplete="tel" maxLength={160} name="phone" required type="tel" />
              </label>
              <label>
                <span>{t("products.detail.address")}</span>
                <input autoComplete="address-line1" maxLength={160} name="line1" required />
              </label>
              <label>
                <span>{t("products.detail.addressLine2")} <small>{t("products.detail.addressLine2Optional")}</small></span>
                <input autoComplete="address-line2" maxLength={160} name="line2" />
              </label>
              <div className="purchase-form-row">
                <label>
                  <span>{t("products.detail.city")}</span>
                  <input autoComplete="address-level2" maxLength={160} name="city" required />
                </label>
                <label>
                  <span>{t("products.detail.postalCode")}</span>
                  <input autoComplete="postal-code" maxLength={160} name="postalCode" required />
                </label>
              </div>
              <label>
                <span>{t("products.detail.country")}</span>
                <input autoComplete="country-name" maxLength={160} name="country" required />
              </label>
              <label>
                <span>{t("products.detail.quantity")}</span>
                <input defaultValue={1} max={typeof product.quantity === "number" ? product.quantity : 1} min={1} name="quantity" required type="number" />
              </label>
              <p className="purchase-modal-note">{t("products.detail.purchaseNote")}</p>
              <button className="product-detail-primary purchase-submit" disabled={purchaseBusy} type="submit">
                {purchaseBusy ? <LoaderCircle aria-hidden="true" className="auth-spinner" size={17} /> : <Check aria-hidden="true" size={17} />}
                {purchaseBusy ? t("products.detail.preparingCheckout") : t("products.detail.createOrder")}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
