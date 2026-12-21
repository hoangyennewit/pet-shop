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

export function searchProducts(
  query: string,
  signal?: AbortSignal,
): Promise<SearchProductsResponse> {
  const params = new URLSearchParams({ query, page: '1', limit: '20' });
  return apiRequest<SearchProductsResponse>(`/search/products?${params}`, { signal });
}
