import { apiRequest } from '@/lib/api-request';

export interface CartSyncItem {
  variantId: string;
  quantity: number;
  selected: boolean;
}

export function syncCart(items: CartSyncItem[]) {
  return apiRequest<{ itemCount: number }>('/cart', {
    method: 'PUT',
    body: JSON.stringify({ items }),
  });
}
