"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Filter, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getMarketplaceProducts, getPublicCategories, type MarketplaceProductOptions } from "@/lib/api";
import type { PublicCategoriesResponse, PublicProductsResponse } from "@/types/api";
import { getCategoryLabel } from "@/i18n/translations";
import { useI18n } from "@/i18n/LanguageProvider";

type SortChoice = "newest" | "oldest" | "price-asc" | "price-desc";

function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

function sortOptions(value: string | null): Pick<MarketplaceProductOptions, "sortBy" | "order"> & { choice: SortChoice } {
  switch (value) {
    case "oldest":
      return { choice: "oldest", sortBy: "createdAt", order: "asc" };
    case "price-asc":
      return { choice: "price-asc", sortBy: "price", order: "asc" };
    case "price-desc":
      return { choice: "price-desc", sortBy: "price", order: "desc" };
    default:
      return { choice: "newest", sortBy: "createdAt", order: "desc" };
  }
}

function ProductGridSkeleton() {
  const { t } = useI18n();
  return (
    <div aria-label={t("productsPage.loadingAria")} className="product-grid marketplace-product-grid" role="status">
      {Array.from({ length: 8 }, (_, index) => (
        <div aria-hidden="true" className="product-card-skeleton" key={index}>
          <Skeleton className="product-card-skeleton-media" height="100%" />
          <Skeleton height="0.95rem" width="76%" />
          <Skeleton height="0.8rem" width="45%" />
        </div>
      ))}
    </div>
  );
}

function MarketplaceContent() {
  const { t, language } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const [products, setProducts] = useState<PublicProductsResponse | null>(null);
  const [productError, setProductError] = useState<{ key: string; message: string } | null>(null);
  const [productsKey, setProductsKey] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [categories, setCategories] = useState<PublicCategoriesResponse["data"]>([]);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priceError, setPriceError] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);

  const params = useMemo(() => new URLSearchParams(queryString), [queryString]);
  const search = params.get("search")?.trim() ?? "";
  const category = params.get("category") ?? "";
  const minPrice = params.get("minPrice") ?? "";
  const maxPrice = params.get("maxPrice") ?? "";
  const page = parsePage(params.get("page"));
  const sorting = sortOptions(params.get("sort"));

  const updateUrl = useCallback((updates: Record<string, string | null>, replace = false) => {
    const next = new URLSearchParams(queryString);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    const target = next.size ? `/products?${next.toString()}` : "/products";
    if (replace) router.replace(target, { scroll: false });
    else router.push(target, { scroll: false });
  }, [queryString, router]);

  useEffect(() => {
    const controller = new AbortController();
    void getPublicCategories(controller.signal)
      .then((response) => {
        setCategories(response.data);
        setCategoriesError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoriesError(error instanceof Error ? error.message : t("productsPage.categoriesError"));
        }
      });
    return () => controller.abort();
  }, [t]);

  useEffect(() => {
    const controller = new AbortController();
    const requestKey = `${search}|${category}|${minPrice}|${maxPrice}|${sorting.choice}|${page}|${retryCount}`;
    const query: MarketplaceProductOptions = {
      search,
      category,
      minPrice,
      maxPrice,
      sortBy: sorting.sortBy,
      order: sorting.order,
      page,
      limit: 12,
      signal: controller.signal,
    };
    void getMarketplaceProducts(query)
      .then((response) => {
        if (!controller.signal.aborted) {
          setProducts(response);
          setProductsKey(requestKey);
          setProductError(null);
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setProductError({
            key: requestKey,
            message: error instanceof Error ? error.message : t("productsPage.productsError"),
          });
        }
      })
      ;
    return () => controller.abort();
  }, [search, category, minPrice, maxPrice, sorting.sortBy, sorting.order, sorting.choice, page, retryCount, t]);

  const currentProductsKey = `${search}|${category}|${minPrice}|${maxPrice}|${sorting.choice}|${page}|${retryCount}`;
  const productsLoading = productsKey !== currentProductsKey && productError?.key !== currentProductsKey;
  const activeProductError = productError?.key === currentProductsKey ? productError.message : null;
  const selectedCategory = categories.find((item) => item.slug === category || item.id === category || item._id === category);
  const categoryLabel = selectedCategory
    ? getCategoryLabel(language, selectedCategory.slug || selectedCategory.name, selectedCategory.name)
    : category
      ? getCategoryLabel(language, category, category)
      : undefined;
  const activeCount = [search, category, minPrice, maxPrice].filter(Boolean).length;

  function applySearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateUrl({ search: searchInput.current?.value.trim() || null, page: null });
  }

  function applyPriceFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const min = String(formData.get("minPrice") ?? "").trim();
    const max = String(formData.get("maxPrice") ?? "").trim();
    const validPrice = (value: string) => value === "" || (/^(?:\d+)(?:\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) && Number(value) <= 1_000_000_000_000);
    if (!validPrice(min) || !validPrice(max)) {
      setPriceError(t("productsPage.invalidPrice"));
      return;
    }
    if (min && max && Number(min) > Number(max)) {
      setPriceError(t("productsPage.maxPriceError"));
      return;
    }
    setPriceError("");
    updateUrl({ minPrice: min || null, maxPrice: max || null, page: null });
    setFiltersOpen(false);
  }

  function clearFilters() {
    if (searchInput.current) searchInput.current.value = "";
    updateUrl({ search: null, category: null, minPrice: null, maxPrice: null, page: null });
  }

  const selectedSort = sorting.choice;

  return (
    <>
      <Header />
      <main className="marketplace-page">
        <section className="marketplace-intro">
          <Container>
            <p className="eyebrow">{t("productsPage.eyebrow")}</p>
            <h1>{t("productsPage.title")}</h1>
            <p>{t("productsPage.description")}</p>
            <form className="marketplace-search" onSubmit={applySearch} role="search">
              <Search aria-hidden="true" size={19} />
              <label className="sr-only" htmlFor="marketplace-search">{t("productsPage.searchLabel")}</label>
              <input
                autoComplete="off"
                id="marketplace-search"
                maxLength={120}
                placeholder={t("productsPage.searchPlaceholder")}
                type="search"
                defaultValue={search}
                key={search}
                ref={searchInput}
              />
              {search ? (
                <button aria-label={t("productsPage.clearSearch")} className="marketplace-clear-search" onClick={() => {
                  if (searchInput.current) searchInput.current.value = "";
                  updateUrl({ search: null, page: null });
                }} type="button">
                  <X aria-hidden="true" size={16} />
                </button>
              ) : null}
              <button className="marketplace-search-submit" type="submit">{t("productsPage.searchButton")}</button>
            </form>
          </Container>
        </section>

        <Container className="marketplace-layout">
          <aside aria-label={t("productsPage.filtersAria")} className={`marketplace-sidebar${filtersOpen ? " is-open" : ""}`}>
            <div className="marketplace-filter-heading">
              <h2><SlidersHorizontal aria-hidden="true" size={17} /> {t("productsPage.filtersTitle")}</h2>
              <button aria-label={t("productsPage.closeFilters")} className="marketplace-close-filters" onClick={() => setFiltersOpen(false)} type="button">
                <X aria-hidden="true" size={19} />
              </button>
            </div>

            <section aria-labelledby="marketplace-categories-heading" className="marketplace-filter-group">
              <h3 id="marketplace-categories-heading">{t("productsPage.categoriesTitle")}</h3>
              {categoriesError ? (
                <p className="marketplace-filter-error" role="status">{categoriesError}</p>
              ) : (
                <div className="marketplace-category-options">
                  <button
                    aria-pressed={!category}
                    className={!category ? "is-selected" : ""}
                    onClick={() => updateUrl({ category: null, page: null })}
                    type="button"
                  >
                    {t("productsPage.allCategories")}
                  </button>
                  {categories.map((item) => {
                    const label = getCategoryLabel(language, item.slug || item.name, item.name);
                    return (
                    <button
                      aria-pressed={category === item.slug}
                      className={category === item.slug ? "is-selected" : ""}
                      key={item.id ?? item._id ?? item.slug}
                      onClick={() => updateUrl({ category: item.slug, page: null })}
                      type="button"
                    >
                      {label}
                    </button>
                    );
                  })}
                </div>
              )}
            </section>

              <form className="marketplace-filter-group marketplace-price-form" key={`${minPrice}|${maxPrice}`} onSubmit={applyPriceFilters}>
              <h3>{t("productsPage.priceRange")}</h3>
              <div className="marketplace-price-fields">
                <label>
                  <span>{t("productsPage.minimum")}</span>
                  <input
                    defaultValue={minPrice}
                    inputMode="decimal"
                    max="1000000000000"
                    min="0"
                    name="minPrice"
                    onChange={() => setPriceError("")}
                    pattern="\\d+(\\.\\d{1,2})?"
                    placeholder="0"
                    step="0.01"
                    type="number"
                  />
                </label>
                <label>
                  <span>{t("productsPage.maximum")}</span>
                  <input
                    defaultValue={maxPrice}
                    inputMode="decimal"
                    max="1000000000000"
                    min="0"
                    name="maxPrice"
                    onChange={() => setPriceError("")}
                    pattern="\\d+(\\.\\d{1,2})?"
                    placeholder={t("productsPage.any")}
                    step="0.01"
                    type="number"
                  />
                </label>
              </div>
              {priceError ? <p className="marketplace-filter-error" role="alert">{priceError}</p> : null}
              <button className="marketplace-apply-price" type="submit">{t("productsPage.applyPrice")}</button>
            </form>

            {activeCount ? (
              <button className="marketplace-clear-filters" onClick={clearFilters} type="button">
                <RotateCcw aria-hidden="true" size={14} /> {t("productsPage.clearAllFilters")}
              </button>
            ) : null}
          </aside>

          {filtersOpen ? (
            <button aria-label={t("productsPage.closeFilters")} className="marketplace-backdrop" onClick={() => setFiltersOpen(false)} type="button" />
          ) : null}

          <section aria-label={t("productsPage.resultsAria")} className="marketplace-results">
            <div className="marketplace-results-toolbar">
              <div>
                <p className="marketplace-results-count" aria-live="polite">
                  {productsLoading ? t("productsPage.finding") : t(products?.pagination.totalItems === 1 ? "productsPage.productOne" : "productsPage.productMany", { count: products?.pagination.totalItems ?? 0 })}
                </p>
                {categoryLabel || search ? (
                  <div className="marketplace-active-filters">
                    {search ? <span>{t("productsPage.searchActive", { search })}</span> : null}
                    {categoryLabel ? <span>{categoryLabel}</span> : null}
                    {minPrice || maxPrice ? <span>{t("productsPage.priceActive", { min: minPrice || "0", max: maxPrice || t("productsPage.any") })}</span> : null}
                  </div>
                ) : null}
              </div>
              <div className="marketplace-toolbar-actions">
                <button className="marketplace-mobile-filter-toggle" onClick={() => setFiltersOpen(true)} type="button">
                  <Filter aria-hidden="true" size={16} /> {t("productsPage.filtersTitle")}{activeCount ? ` (${activeCount})` : ""}
                </button>
                <label className="marketplace-sort">
                  <span>{t("productsPage.sortBy")}</span>
                  <select
                    aria-label={t("productsPage.sortAria")}
                    onChange={(event) => updateUrl({ sort: event.target.value === "newest" ? null : event.target.value, page: null })}
                    value={selectedSort}
                  >
                    <option value="newest">{t("productsPage.sortNewest")}</option>
                    <option value="oldest">{t("productsPage.sortOldest")}</option>
                    <option value="price-asc">{t("productsPage.sortPriceAsc")}</option>
                    <option value="price-desc">{t("productsPage.sortPriceDesc")}</option>
                  </select>
                </label>
              </div>
            </div>

            {productsLoading ? <ProductGridSkeleton /> : null}
            {!productsLoading && activeProductError ? (
              <ErrorState
                action={<button className="marketplace-retry" onClick={() => setRetryCount((count) => count + 1)} type="button">{t("productsPage.retry")}</button>}
                message={activeProductError}
                title={t("productsPage.unavailableTitle")}
              />
            ) : null}
            {!productsLoading && !productError && products?.data.length === 0 ? (
              <EmptyState
                action={activeCount ? <button className="marketplace-retry" onClick={clearFilters} type="button">{t("productsPage.clearFilters")}</button> : undefined}
                description={activeCount ? t("productsPage.emptyFilteredDescription") : t("productsPage.emptyDescription")}
                icon={<Search aria-hidden="true" size={22} />}
                title={activeCount ? t("productsPage.emptyFilteredTitle") : t("productsPage.emptyTitle")}
              />
            ) : null}
            {!productsLoading && !productError && products && products.data.length > 0 ? (
              <>
                <div className="product-grid marketplace-product-grid">
                  {products.data.map((product, index) => (
                    <ProductCard key={product.id ?? product._id ?? `${product.title}-${index}`} product={product} />
                  ))}
                </div>
                {products.pagination.totalPages > 1 ? (
                  <nav aria-label={t("productsPage.paginationAria")} className="marketplace-pagination">
                    <button
                      disabled={page <= 1}
                      onClick={() => updateUrl({ page: String(page - 1) })}
                      type="button"
                    >
                      <ChevronLeft aria-hidden="true" size={17} /> {t("productsPage.previous")}
                    </button>
                    <span aria-live="polite">
                      {t("productsPage.pageOf", { page: products.pagination.page, total: products.pagination.totalPages })}
                    </span>
                    <button
                      disabled={page >= products.pagination.totalPages}
                      onClick={() => updateUrl({ page: String(page + 1) })}
                      type="button"
                    >
                      {t("productsPage.next")} <ChevronRight aria-hidden="true" size={17} />
                    </button>
                  </nav>
                ) : null}
              </>
            ) : null}
          </section>
        </Container>
      </main>
      <Footer />
    </>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <>
        <Header />
        <main className="marketplace-page"><Container><ProductGridSkeleton /></Container></main>
        <Footer />
      </>
    }>
      <MarketplaceContent />
    </Suspense>
  );
}
