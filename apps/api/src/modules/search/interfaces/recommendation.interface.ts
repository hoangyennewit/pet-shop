import type { SearchProductItem } from './search-result.interface.js';

export interface RecommendedItem extends SearchProductItem {
  reasons: string[];
}

export interface RecommendationResponse {
  personalized: boolean;
  items: RecommendedItem[];
}