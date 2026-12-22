import type { CategoryDto, Paginated, ProductDto } from "@pet-shop/shared";
import { cacheLife, cacheTag } from "next/cache";
import type { ProductQuery } from "@/lib/api/endpoints";

// Dữ liệu catalog là công khai và dùng chung: lấy phía server, cache theo đối số (xem Cache Components).
const BASE = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

async function get<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T | null> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== "") qs.set(k, String(v));
  const res = await fetch(`${BASE}${path}${qs.size ? `?${qs}` : ""}`, { headers: { Accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Catalog API ${path} trả về ${res.status}`);
  return (await res.json()) as T;
}

export async function getCategories(): Promise<CategoryDto[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return (await get<CategoryDto[]>("/categories")) ?? [];
}

export async function getFacets(): Promise<{ brands: string[]; ageStages: string[]; usageNeeds: string[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return (await get<{ brands: string[]; ageStages: string[]; usageNeeds: string[] }>("/catalog/facets")) ?? { brands: [], ageStages: [], usageNeeds: [] };
}

/** Bỏ tham số rỗng để cùng một bộ lọc luôn dùng chung một mục cache (trang chủ và cửa hàng không lệch nhau). */
export function getProducts(query: ProductQuery): Promise<Paginated<ProductDto>> {
  return cachedProducts(Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== "")));
}

async function cachedProducts(query: ProductQuery): Promise<Paginated<ProductDto>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const res = await get<Paginated<ProductDto>>("/products", { ...query });
  return res ?? { items: [], page: 1, pageSize: query.pageSize ?? 12, total: 0, totalPages: 0 };
}

export async function getProduct(slug: string): Promise<ProductDto | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return get<ProductDto>(`/products/${encodeURIComponent(slug)}`);
}

export async function getRelated(slug: string): Promise<ProductDto[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  return (await get<ProductDto[]>(`/products/${encodeURIComponent(slug)}/related`)) ?? [];
}
