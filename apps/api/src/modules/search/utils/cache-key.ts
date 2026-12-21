import { SearchQuery } from '../interfaces/search-query.interface.js';
import { QueryNormalizer } from './query-normalizer.js';

export class SearchCacheKey {
  static create(query: SearchQuery): string {
    return [
      'search',
      QueryNormalizer.normalize(query.query),
      query.page,
      query.limit,
      query.categoryId ?? query.categorySlug ?? '',
      query.brandId ?? query.brandSlug ?? '',
      query.petTypeId ?? query.petTypeSlug ?? '',
      query.minPrice ?? '',
      query.maxPrice ?? '',
      query.inStock ?? '',
      query.sortBy ?? 'relevance',
    ].join(':');
  }
}