import type { CatalogMetadata } from "@/features/catalog/types";
import { API_URL } from "@/lib/config";

export async function getCatalogMetadata(
  signal?: AbortSignal,
): Promise<CatalogMetadata> {
  if (!API_URL) {
    throw new Error("Chưa cấu hình địa chỉ API.");
  }

  const response = await fetch(
    `${API_URL.replace(/\/$/, "")}/catalog/metadata`,
    { signal, cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error("Không thể tải dữ liệu danh mục.");
  }
  return (await response.json()) as CatalogMetadata;
}
