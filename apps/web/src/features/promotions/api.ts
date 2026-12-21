import type { Coupon } from "@/features/promotions/types";
import { API_URL } from "@/lib/config";

export async function getActivePromotions(
  signal?: AbortSignal,
): Promise<Coupon[]> {
  if (!API_URL) {
    throw new Error("Chưa cấu hình địa chỉ API.");
  }

  const response = await fetch(
    `${API_URL.replace(/\/$/, "")}/promotions/active`,
    { signal, cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error("Không thể tải voucher.");
  }
  return (await response.json()) as Coupon[];
}
