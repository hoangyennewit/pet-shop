export const SEARCH_CONSTANTS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 50,
  SUGGEST_LIMIT: 8,
  MIN_QUERY_LENGTH: 1,
  MAX_QUERY_LENGTH: 200,

  SIMILARITY_THRESHOLD: 0.25,
  TYPO_SIMILARITY_THRESHOLD: 0.35,

  SEARCH_MATCH_TYPES: {
    EXACT: 'EXACT',
    PARTIAL: 'PARTIAL',
    SIMILAR: 'SIMILAR',
    CATEGORY: 'CATEGORY',
    NONE: 'NONE',
  },

  MATERIALIZED_VIEWS: {
    PRODUCT_DOCS: 'product_search_docs',
    VOCABULARY: 'search_vocabulary',
  },
} as const;

export const SEARCH_EVENTS = {
  PRODUCT_CREATED: 'product.created',
  PRODUCT_UPDATED: 'product.updated',
  PRODUCT_DELETED: 'product.deleted',
  PRODUCT_VARIANT_CHANGED: 'product.variant.changed',
  PRODUCT_INVENTORY_CHANGED: 'product.inventory.changed',
  PRODUCT_CATEGORY_CHANGED: 'product.category.changed',
} as const;