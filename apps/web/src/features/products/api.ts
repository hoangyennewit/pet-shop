import type { Product } from "@/features/products/types";
import { API_URL } from "@/lib/config";

export async function getProducts(
  signal?: AbortSignal,
  includeHidden = false,
): Promise<Product[]> {
  if (!API_URL) {
    throw new Error("Chưa cấu hình địa chỉ API.");
  }

  const query = includeHidden ? "?includeHidden=true" : "";
  const response = await fetch(`${API_URL.replace(/\/$/, "")}/catalog/products${query}`, {
    signal,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Không thể tải danh sách sản phẩm.");
  }

  return (await response.json()) as Product[];
}
