import type { Carrier, ShippingZoneId } from "./pricing.js";
import type { OrderStatus, PaymentMethod, PaymentStatus, ProductType, Role, Species } from "./enums.js";

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  statusCode: number;
  /** Mã lỗi máy đọc được, vd: EMAIL_NOT_VERIFIED, OTP_INVALID, VALIDATION_FAILED. */
  code: string;
  message: string;
  details?: unknown;
}

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  emailVerified: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  /** Giây còn hiệu lực của access token. */
  expiresIn: number;
  user: UserDto;
}

export interface RegisterResponse {
  email: string;
  otpExpiresAt: string;
  /** Giây phải chờ trước khi được gửi lại OTP. */
  resendAfter: number;
}

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  emoji: string;
  description: string;
  parentId: string | null;
  active: boolean;
}

export interface ProductVariantDto {
  id: string;
  label: string;
  price: number;
  oldPrice: number | null;
  /** Số lượng còn; dịch vụ có thể là null (không giới hạn). */
  stock: number | null;
}

export interface ProductSectionDto {
  title: string;
  body: string;
}

export interface ProductDto {
  id: string;
  slug: string;
  name: string;
  brand: string;
  type: ProductType;
  species: Species;
  category: CategoryDto;
  ageStage: string | null;
  usageNeed: string | null;
  emoji: string;
  /** Danh sách URL ảnh; rỗng thì giao diện dùng emoji. */
  images: string[];
  sections: ProductSectionDto[];
  variants: ProductVariantDto[];
  minPrice: number;
}

export interface OrderItemDto {
  id: string;
  productSlug: string;
  productName: string;
  emoji: string;
  image: string | null;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
}

export interface GeoPointDto {
  lat: number;
  lng: number;
  label: string;
}

export interface TrackingEventDto {
  id: string;
  status: OrderStatus;
  title: string;
  note: string | null;
  location: GeoPointDto | null;
  createdAt: string;
}

export interface OrderDto {
  id: string;
  /** Mã đơn hiển thị, vd: DH20261218-0001. */
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  discount: number;
  voucherCode: string | null;
  shippingZone: ShippingZoneId | null;
  carrier: Carrier;
  note: string | null;
  items: OrderItemDto[];
  subtotal: number;
  shippingFee: number;
  total: number;
  recipient: { name: string; phone: string; address: string };
  /** Điểm giao (nếu có toạ độ). */
  destination: GeoPointDto | null;
  /** Vị trí hiện tại khi đang giao. */
  courier: GeoPointDto | null;
  /** Sắp xếp cũ → mới. */
  events: TrackingEventDto[];
  createdAt: string;
  updatedAt: string;
  /** Chỉ có trong API admin. */
  customer?: { id: string; fullName: string; email: string; phone: string | null };
}

export interface OrderSummaryDto {
  id: string;
  code: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  firstItem: { productName: string; emoji: string; image: string | null; productSlug: string; quantity: number; unitPrice: number };
  createdAt: string;
  customer?: { id: string; fullName: string };
}

export interface NotificationDto {
  id: string;
  title: string;
  body: string;
  orderId: string | null;
  read: boolean;
  createdAt: string;
}

export interface CustomerDto extends UserDto {
  active: boolean;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
}

export interface AddressDto {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  lat: number | null;
  lng: number | null;
  isDefault: boolean;
}

export interface AdminProductDto extends ProductDto {
  active: boolean;
  createdAt: string;
  /** Tổng tồn kho các phân loại có theo dõi tồn; null nếu tất cả không giới hạn. */
  totalStock: number | null;
}
