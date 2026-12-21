import { SearchDocument } from './search-document.interface.js';
import { SearchFacets } from './facet.interface.js';

export interface SearchProductItem extends SearchDocument {
  score: number;
  matchType: string;
}

export interface SearchResult {
  query: string;
  normalizedQuery: string;
  correctedQuery?: string;

  items: SearchProductItem[];

  total: number;
  page: number;
  limit: number;
  totalPages: number;

  matchType: string;
  fallbackUsed: boolean;

  facets: SearchFacets;
}

export interface SearchSuggestion {
  text: string;
  normalized: string;
  type: 'PRODUCT' | 'CATEGORY' | 'BRAND' | 'PET_TYPE' | 'CORRECTION';
  score: number;
}