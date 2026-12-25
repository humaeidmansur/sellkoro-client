import type {
  PublicCategoriesResponse,
  PublicProduct,
  PublicProductsResponse,
} from "@/types/api";

// An explicitly empty NEXT_PUBLIC_API_URL means same-origin (Vercel rewrite
// proxy); omitting it keeps the local development API origin.
const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL;
export const API_BASE_URL =
  configuredApiUrl === undefined
    ? "http://localhost:8000"
    : configuredApiUrl.trim().replace(/\/+$/, "");

export class ApiRequestError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

async function requestJson<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiRequestError("Could not reach the SellKoro API.");
  }

  const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
  const isJson = contentType.includes("json") || contentType.includes("+json");
  let payload: unknown;

  if (isJson) {
    try {
      payload = await response.json();
    } catch {
      if (!response.ok) {
        throw new ApiRequestError(
          `SellKoro API request failed with status ${response.status}.`,
          response.status,
        );
      }
      throw new ApiRequestError("SellKoro API returned an unreadable response.");
    }
  } else {
    const body = await response.text().catch(() => "");
    const looksLikeHtml =
      /<\s*!doctype\s+html/i.test(body) || /<\s*html[\s>]/i.test(body);
    if (!response.ok) {
      throw new ApiRequestError(
        `SellKoro API request failed with status ${response.status}.`,
        response.status,
      );
    }
    if (looksLikeHtml) {
      throw new ApiRequestError(
        "SellKoro API returned a web page instead of product data. Please try again.",
      );
    }
    throw new ApiRequestError("SellKoro API returned an unreadable response.");
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : `SellKoro API request failed with status ${response.status}.`;
    throw new ApiRequestError(message, response.status);
  }

  return payload as T;
}

export async function getPublicCategories(
  signal?: AbortSignal,
): Promise<PublicCategoriesResponse> {
  const response = await requestJson<PublicCategoriesResponse>(
    "/categories",
    signal,
  );
  if (!response || !Array.isArray(response.data)) {
    throw new ApiRequestError("SellKoro returned an invalid category response.");
  }
  return {
    ...response,
    data: response.data.filter((category) => category.isActive === true),
  };
}

export async function getPublicProducts(
  options: { featured?: boolean; limit?: number; signal?: AbortSignal } = {},
): Promise<PublicProductsResponse> {
  const endpoint = options.featured ? "/products/featured" : "/products";
  const query = new URLSearchParams({
    sortBy: "createdAt",
    order: "desc",
    page: "1",
    limit: String(options.limit ?? 8),
  });
  const response = await requestJson<PublicProductsResponse>(
    `${endpoint}?${query.toString()}`,
    options.signal,
  );
  if (!response || !Array.isArray(response.data)) {
    throw new ApiRequestError("SellKoro returned an invalid product response.");
  }
  return response;
}

export interface MarketplaceProductOptions {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy: "createdAt" | "price";
  order: "asc" | "desc";
  page: number;
  limit?: number;
  signal?: AbortSignal;
}

export async function getMarketplaceProducts(
  options: MarketplaceProductOptions,
): Promise<PublicProductsResponse> {
  const query = new URLSearchParams({
    sortBy: options.sortBy,
    order: options.order,
    page: String(options.page),
    limit: String(options.limit ?? 12),
  });
  if (options.search) query.set("search", options.search);
  if (options.category) query.set("category", options.category);
  if (options.minPrice) query.set("minPrice", options.minPrice);
  if (options.maxPrice) query.set("maxPrice", options.maxPrice);

  const endpoint = options.search ? "/products/search" : "/products";
  const response = await requestJson<PublicProductsResponse>(
    `${endpoint}?${query.toString()}`,
    options.signal,
  );
  if (
    !response ||
    !Array.isArray(response.data) ||
    !response.pagination ||
    !Number.isFinite(response.pagination.totalItems) ||
    !Number.isFinite(response.pagination.totalPages)
  ) {
    throw new ApiRequestError("SellKoro returned an invalid product response.");
  }
  return response;
}

export async function getPublicProductById(
  id: string,
  signal?: AbortSignal,
): Promise<PublicProduct> {
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    throw new ApiRequestError("This product link is not valid.", 400);
  }
  const response = await requestJson<unknown>(
    `/products/${encodeURIComponent(id)}`,
    signal,
  );
  if (
    typeof response !== "object" ||
    response === null ||
    !("title" in response) ||
    typeof response.title !== "string"
  ) {
    throw new ApiRequestError("SellKoro returned an invalid product response.");
  }
  return response as PublicProduct;
}

export function getRecordId(record: { _id?: string; id?: string }): string | undefined {
  const value = record.id ?? record._id;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function safeImageUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0) return undefined;
  const candidate = value.trim();
  if (candidate.startsWith("/") && !candidate.startsWith("//")) return candidate;
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" || url.protocol === "http:"
      ? candidate
      : undefined;
  } catch {
    return undefined;
  }
}
