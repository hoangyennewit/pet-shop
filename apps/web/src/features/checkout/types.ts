export type PaymentMethod = 'COD' | 'QR' | 'MOMO' | 'ZALOPAY';
export type VoucherScope = 'SHOP' | 'SYSTEM' | 'SHIPPING';

export interface CartItem {
  productId: string;
  name: string;
  unitPrice: number; // giá của 1 sản phẩm
  quantity: number;
}

export interface AddressForm {
  fullName: string;
  address: string;
  phone: string;
  email: string;
}

export interface Voucher {
  id: string;
  code: string;
  title: string;
  scope: VoucherScope;
  discountType: 'PERCENT' | 'FIXED' | 'FREE_SHIP';
  value: number;
  maxDiscount?: number;
  minOrder?: number;
}

export type SelectedVouchers = Record<'shop' | 'system' | 'shipping', Voucher | null>;

export interface CheckoutData {
  items: CartItem[];
  address: AddressForm | null; // null = chưa có địa chỉ mặc định
  vouchers: Voucher[];
  shippingFee: number;
}

export interface CreateOrderInput {
  shippingAddress: {
    recipientName: string;
    phone: string;
    address: string;
  };
  paymentMethod: PaymentMethod;
  promotionCode?: string;
}

export interface QrInfo {
  imageUrl: string;
  amount: number;
  transferNote: string;
}

export interface CreateOrderResult {
  orderId: string;
  paymentUrl?: string; // MoMo / ZaloPay
  qr?: QrInfo;         // thanh toán QR
}