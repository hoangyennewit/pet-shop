import { apiRequest } from '@/lib/api-request';

export interface SearchProduct {
  productId: string;
  slug: string;
  name: string;
  categoryName: string;
  brandName: string | null;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  thumbnailUrl: string | null;
}

export interface SearchProductsResponse {
  query: string;
  correctedQuery?: string;
  items: SearchProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SearchProductsOptions {
  page?: number;
  limit?: number;
  categorySlug?: string;
  petTypeSlug?: string;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'popular' | 'newest';
}

export function searchProducts(
  query: string,
  options: SearchProductsOptions = {},
  signal?: AbortSignal,
): Promise<SearchProductsResponse> {
  const params = new URLSearchParams({
    query,
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 20),
  });
  if (options.categorySlug) params.set('categorySlug', options.categorySlug);
  if (options.petTypeSlug) params.set('petTypeSlug', options.petTypeSlug);
  if (options.sortBy) params.set('sortBy', options.sortBy);
  return apiRequest<SearchProductsResponse>(`/search/products?${params}`, { signal });
}
