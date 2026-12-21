export interface SearchDocument {
  productId: string;
  slug: string;
  name: string;

  categoryId: string;
  categoryName: string;
  categorySlug: string;

  categoryPathIds: string[];
  categoryPathSlugs: string[];
  categoryNorm: string;

  brandId: string | null;
  brandName: string | null;
  brandSlug: string | null;

  minPrice: number;
  maxPrice: number;
  inStock: boolean;

  thumbnailUrl: string | null;

  avgRating: number;
  reviewCount: number;
  soldCount: number;

  petTypeIds: string[];
  petTypeSlugs: string[];
  petTypeNames: string[];

  nameNorm: string;
  searchText: string;
}