export interface SearchQuery {
  query: string;
  page: number;
  limit: number;

  categoryId?: string;
  categorySlug?: string;

  brandId?: string;
  brandSlug?: string;

  petTypeId?: string;
  petTypeSlug?: string;

  minPrice?: number;
  maxPrice?: number;

  inStock?: boolean;

  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'popular' | 'newest';
}