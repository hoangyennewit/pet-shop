export interface ProductRow {
  id: string;
  variantId: string;
  sku: string;
  name: string;
  category: string;
  categorySlug: string;
  brand: string | null;
  petTypeSlugs: string[] | null;
  ageStageSlugs: string[] | null;
  usageNeedGroups: string[] | null;
  price: number;
  originalPrice: number | null;
  stock: number | null;
  status: 'ACTIVE' | 'HIDDEN' | 'DRAFT';
  image: string | null;
  variantLabel: string;
}