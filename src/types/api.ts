export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiError {
  success?: false;
  message?: string;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedApiSuccess<T> extends ApiSuccess<T[]> {
  pagination: Pagination;
}

export interface PublicCategory {
  _id?: string;
  id?: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive: boolean;
}

export interface PublicProduct {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  price?: number;
  currency?: string;
  condition?: string;
  location?: string;
  image?: string;
  images?: string[];
  category?: string;
  categorySlug?: string;
  quantity?: number;
  createdAt?: string;
  isActive?: boolean;
}

export type PublicCategoriesResponse = ApiSuccess<PublicCategory[]>;
export type PublicProductsResponse = PaginatedApiSuccess<PublicProduct>;
