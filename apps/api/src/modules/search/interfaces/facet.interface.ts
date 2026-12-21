export interface SearchFacetItem {
  id: string;
  name: string;
  slug: string;
  count: number;
}

export interface SearchFacets {
  categories: SearchFacetItem[];
  brands: SearchFacetItem[];
  petTypes: SearchFacetItem[];
}