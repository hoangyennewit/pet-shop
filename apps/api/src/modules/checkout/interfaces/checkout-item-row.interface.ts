export interface CheckoutItemRow {
  /** id của dòng trong cart_items. */
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  thumbnailUrl: string | null;
  unitPrice: number;
  quantity: number;
  /** Số lượng còn có thể bán (tồn thực trừ phần đang giữ). */
  available: number | null;
  /** false nếu sản phẩm hoặc biến thể đã ngừng bán. */
  purchasable: boolean;
}