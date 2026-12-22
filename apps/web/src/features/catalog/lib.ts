import type { ProductDto, ProductVariantDto, Species } from "@pet-shop/shared";

export const SPECIES_INFO: Record<Species, { name: string; emoji: string }> = {
  dog: { name: "Chó", emoji: "🐶" },
  cat: { name: "Mèo", emoji: "🐱" },
};

export const SORT_OPTIONS = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá tăng dần" },
  { value: "price_desc", label: "Giá giảm dần" },
  { value: "popular", label: "Bán chạy" },
] as const;

export const SHOP_PAGE_SIZE = 12;

export const PRICE_RANGES = [
  { value: "", label: "Mọi mức giá", minPrice: undefined, maxPrice: undefined },
  { value: "-100000", label: "Dưới 100.000đ", minPrice: undefined, maxPrice: "100000" },
  { value: "100000-300000", label: "100.000đ - 300.000đ", minPrice: "100000", maxPrice: "300000" },
  { value: "300000-", label: "Trên 300.000đ", minPrice: "300000", maxPrice: undefined },
] as const;

export const TYPE_OPTIONS = [
  { value: "", label: "Tất cả" },
  { value: "product", label: "Sản phẩm" },
  { value: "service", label: "Dịch vụ" },
] as const;

export const isSpecies = (s: string): s is Species => s === "dog" || s === "cat";

const EXTRA_KEYS = ["brand", "ageStage", "usageNeed", "minPrice", "maxPrice", "inStock"] as const;
export type ShopFilters = { species?: string; category?: string; type?: string; q?: string; sort?: string } & Partial<
  Record<(typeof EXTRA_KEYS)[number], string>
>;
export const SHOP_EXTRA_KEYS = EXTRA_KEYS;

/** URL trang cửa hàng theo bộ lọc (species/category nằm trong đường dẫn, phần còn lại là query). */
export function buildShopUrl(f: ShopFilters): string {
  let path = "/shop";
  const sp = new URLSearchParams();
  if (f.species) {
    path += `/${f.species}`;
    if (f.category) path += `/${f.category}`;
  } else if (f.category) sp.set("category", f.category);
  if (f.type) sp.set("type", f.type);
  if (f.q) sp.set("q", f.q);
  for (const key of EXTRA_KEYS) if (f[key]) sp.set(key, f[key]);
  if (f.sort && f.sort !== "newest") sp.set("sort", f.sort);
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}

export const variantAvailable = (v: ProductVariantDto) => v.stock === null || v.stock > 0;
export const productAvailable = (p: ProductDto) => p.variants.some(variantAvailable);

/** "Từ X" khi các biến thể khác giá nhau. */
export const hasPriceRange = (p: ProductDto) => new Set(p.variants.map((v) => v.price)).size > 1;
