export type VoucherType = 'PERCENT' | 'FIXED' | 'FREE_SHIP';
export type ShippingCarrierId = 'standard' | 'express';

export interface ServerProduct {
  id: string;
  name: string;
  category: string;
  basePrice: number; // Giá gốc trước giảm giá trực tiếp
  salePrice: number; // Giá sau giảm giá trực tiếp sản phẩm
  weightKg: number;
}

export interface ServerVoucher {
  code: string;
  title: string;
  type: VoucherType;
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  applicableCategories: string[] | 'ALL';
  combinable: boolean;
  priority: number; // Số lớn hơn được ưu tiên hơn
  expiresAt: string; // ISO date string
  active: boolean;
}

export interface ShippingZone {
  id: string;
  label: string;
  standardFee: number;
  expressFee: number;
  freeShipThreshold: number;
}

export interface PriceBreakdown {
  baseTotal: number;
  productDiscountTotal: number;
  discountedSubtotal: number;
  voucherCode: string | null;
  voucherDiscount: number;
  voucherReason: string;
  shippingFee: number;
  rawShippingFee: number;
  shippingIsEstimated: boolean;
  freeShippingApplied: boolean;
  shippingNote: string;
  finalTotal: number;
}

export interface QuoteItemInput {
  productId: string;
  quantity: number;
}

export interface QuoteRequestDto {
  items: QuoteItemInput[];
  voucherCode?: string | null;
  autoBestVoucher?: boolean;
  shippingZoneId?: string | null;
  carrier?: ShippingCarrierId;
}

export interface ProductQuoteResult {
  productId: string;
  breakdown: PriceBreakdown;
}

export interface VerifiedOrderRecord {
  orderId: string;
  createdAt: string;
  shippingZoneId: string | null;
  carrier: ShippingCarrierId;
  items: {
    productId: string;
    name: string;
    quantity: number;
    unitBasePrice: number;
    unitSalePrice: number;
    lineTotal: number;
  }[];
  pricingSnapshot: PriceBreakdown;
}

export const SERVER_PRODUCTS: ServerProduct[] = [
  {
    id: 'prod-1',
    name: 'Thức ăn hạt Royal Canin Puppy Medium (4kg)',
    category: 'Thức ăn chó',
    basePrice: 750000,
    salePrice: 689000,
    weightKg: 4,
  },
  {
    id: 'prod-2',
    name: 'Thức ăn ướt Whiskas Cho mèo (85g)',
    category: 'Thức ăn mèo',
    basePrice: 15000,
    salePrice: 15000,
    weightKg: 0.1,
  },
  {
    id: 'prod-3',
    name: 'Cây mèo 2 tầng (55cm)',
    category: 'Đồ chơi',
    basePrice: 349000,
    salePrice: 299000,
    weightKg: 3.5,
  },
  {
    id: 'prod-4',
    name: 'Cát vệ sinh cho mèo (10L)',
    category: 'Vệ sinh',
    basePrice: 189000,
    salePrice: 189000,
    weightKg: 5,
  },
  {
    id: 'prod-5',
    name: 'Bát ăn inox chống trượt (350ml)',
    category: 'Phụ kiện',
    basePrice: 79000,
    salePrice: 79000,
    weightKg: 0.4,
  },
  {
    id: 'prod-6',
    name: 'Khay vệ sinh cho chó MAKAR Dog Toilet Trays Medium',
    category: 'Vệ sinh',
    basePrice: 295000,
    salePrice: 249000,
    weightKg: 1.5,
  },
  {
    id: 'prod-7',
    name: 'Bánh thưởng vị gà nướng tự nhiên (100g)',
    category: 'Thức ăn chó',
    basePrice: 65000,
    salePrice: 65000,
    weightKg: 0.15,
  },
  {
    id: 'prod-8',
    name: 'Bóng cao su gặm sạch răng cho chó Size M',
    category: 'Đồ chơi',
    basePrice: 59000,
    salePrice: 59000,
    weightKg: 0.25,
  },
];

export const SERVER_VOUCHERS: ServerVoucher[] = [
  {
    code: 'PAWJOY50K',
    title: 'Giảm 50.000đ cho đơn từ 300.000đ',
    type: 'FIXED',
    value: 50000,
    minOrderValue: 300000,
    applicableCategories: 'ALL',
    combinable: false,
    priority: 20,
    expiresAt: '2026-12-31T23:59:59Z',
    active: true,
  },
  {
    code: 'BOSSYEU15',
    title: 'Giảm 15% tối đa 120.000đ cho đơn từ 500.000đ',
    type: 'PERCENT',
    value: 15,
    maxDiscount: 120000,
    minOrderValue: 500000,
    applicableCategories: 'ALL',
    combinable: false,
    priority: 30,
    expiresAt: '2026-12-31T23:59:59Z',
    active: true,
  },
  {
    code: 'FREESHIP30K',
    title: 'Miễn phí vận chuyển tối đa 30.000đ cho đơn từ 150.000đ',
    type: 'FREE_SHIP',
    value: 30000,
    minOrderValue: 150000,
    applicableCategories: 'ALL',
    combinable: false,
    priority: 15,
    expiresAt: '2026-12-31T23:59:59Z',
    active: true,
  },
  {
    code: 'CHAOBAO10',
    title: 'Giảm 10% tối đa 80.000đ cho thành viên mới',
    type: 'PERCENT',
    value: 10,
    maxDiscount: 80000,
    minOrderValue: 0,
    applicableCategories: 'ALL',
    combinable: false,
    priority: 10,
    expiresAt: '2026-12-31T23:59:59Z',
    active: true,
  },
];

export const SHIPPING_ZONES: ShippingZone[] = [
  {
    id: 'hcm-inner',
    label: 'TP. Hồ Chí Minh (Nội thành)',
    standardFee: 20000,
    expressFee: 35000,
    freeShipThreshold: 500000,
  },
  {
    id: 'hn-inner',
    label: 'Hà Nội (Nội thành)',
    standardFee: 25000,
    expressFee: 40000,
    freeShipThreshold: 500000,
  },
  {
    id: 'other-province',
    label: 'Tỉnh / Thành phố khác',
    standardFee: 35000,
    expressFee: 55000,
    freeShipThreshold: 700000,
  },
];

export const DEFAULT_ESTIMATED_SHIPPING_FEE = 30000;
