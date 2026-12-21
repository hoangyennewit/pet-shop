export type SuggestionType = 'KEYWORD' | 'CATEGORY' | 'PRODUCT' | 'RECENT' | 'TRENDING';

export interface Suggestion {
  type: SuggestionType;
  text: string;
  slug?: string;
  productId?: string;
  thumbnailUrl?: string | null;
  price?: number;
}

export interface SuggestResponse {
  query: string;
  /** Câu đã sửa chính tả nếu gõ sai: "Có phải bạn muốn tìm ...?" */
  didYouMean: string | null;
  suggestions: Suggestion[];
}