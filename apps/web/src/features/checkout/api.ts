import type {
  AddressForm,
  CheckoutData,
  CreateOrderInput,
  CreateOrderResult,
  QrInfo,
} from './types';
import { apiRequest } from '@/lib/api-request';

interface CheckoutApiItem {
  variantId: string;
  productName: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  available: number | null;
  purchasable: boolean;
}

interface CheckoutApiResponse {
  items: CheckoutApiItem[];
  address: {
    recipientName: string;
    phone: string;
    address: string;
  } | null;
  profile: {
    fullName: string;
    phone: string | null;
    email: string;
  };
  vouchers: {
    code: string;
    name: string;
    type: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
    value: number;
    maxDiscountAmount: number | null;
    minOrderValue: number;
    expiresAt: string;
  }[];
  summary: { shippingFee: number };
}

export async function getCheckoutData(): Promise<CheckoutData> {
  const data = await apiRequest<CheckoutApiResponse>('/checkout');
  return {
    items: data.items.map((item) => ({
      productId: item.variantId,
      name:
        item.variantName && item.variantName !== 'Mặc định'
          ? `${item.productName} - ${item.variantName}`
          : item.productName,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      available: item.available,
      purchasable: item.purchasable,
    })),
    address: data.address
      ? {
          fullName: data.address.recipientName,
          address: data.address.address,
          phone: data.address.phone,
        }
      : null,
    vouchers: data.vouchers.map((voucher) => ({
      id: voucher.code,
      code: voucher.code,
      title: voucher.name,
      scope: voucher.type === 'FREE_SHIP' ? 'SHIPPING' : 'SYSTEM',
      discountType: voucher.type,
      value: voucher.value,
      ...(voucher.maxDiscountAmount !== null
        ? { maxDiscount: voucher.maxDiscountAmount }
        : {}),
      minOrder: voucher.minOrderValue,
    })),
    shippingFee: data.summary.shippingFee,
  };
}

export const saveDefaultAddress = (a: AddressForm) =>
  apiRequest<void>('/users/me/addresses/default', {
    method: 'PUT',
    body: JSON.stringify({
      recipientName: a.fullName,
      phone: a.phone,
      address: a.address,
    }),
  });

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const order = await apiRequest<{ id: string }>('/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return { orderId: order.id };
}

export function createZaloPayPayment(orderId: string): Promise<{ orderUrl: string }> {
  return apiRequest<{ orderUrl: string }>(
    `/payments/zalopay/orders/${encodeURIComponent(orderId)}`,
    { method: 'POST' },
  );
}

export async function getBankTransferQr(orderId: string): Promise<QrInfo> {
  const payment = await apiRequest<{
    method: string;
    amount: number;
    instruction: {
      qrUrl?: string;
      transferContent?: string;
    } | null;
  }>(`/payments/orders/${encodeURIComponent(orderId)}`);
  const { qrUrl, transferContent } = payment.instruction ?? {};
  if (payment.method !== 'BANK_TRANSFER' || !qrUrl || !transferContent) {
    throw new Error('Chưa lấy được thông tin QR chuyển khoản cho đơn hàng.');
  }
  return {
    imageUrl: qrUrl,
    amount: payment.amount,
    transferNote: transferContent,
  };
}