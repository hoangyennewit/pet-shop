export interface CartLine {
  variantId: string;
  quantity: number;
  price: string;
  sku: string;
  variantName: string;
  variantActive: boolean;
  productName: string;
  productStatus: string;
  thumbnailUrl: string | null;
}