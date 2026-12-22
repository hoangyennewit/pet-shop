import type {
  AddressDto,
  AddressInput,
  AdminProductDto,
  AuthResponse,
  CategoryDto,
  ChangePasswordInput,
  CreateOrderInput,
  CreateProductInput,
  CustomerDto,
  ForgotPasswordInput,
  LoginInput,
  NotificationDto,
  OrderDto,
  OrderStatus,
  OrderSummaryDto,
  Paginated,
  ProductDto,
  RegisterInput,
  RegisterResponse,
  ResendOtpInput,
  ResetPasswordInput,
  UpdateAddressInput,
  UpdateOrderLocationInput,
  UpdateOrderStatusInput,
  UpdateProductInput,
  UpdateProfileInput,
  UserDto,
  VerifyOtpInput,
} from "@pet-shop/shared";
import { api } from "./index";

export type ProductQuery = {
  species?: string;
  category?: string;
  type?: string;
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
};

type Opt = { signal?: AbortSignal };

export const authApi = {
  register: (body: RegisterInput) =>
    api.request<RegisterResponse>("/auth/register", {
      method: "POST",
      body,
      auth: false,
    }),

  verifyOtp: (body: VerifyOtpInput) =>
    api.request<AuthResponse>("/auth/verify-otp", {
      method: "POST",
      body,
      auth: false,
    }),

  resendOtp: (body: ResendOtpInput) =>
    api.request<Omit<RegisterResponse, "email"> & { email?: string }>(
      "/auth/resend-otp",
      {
        method: "POST",
        body,
        auth: false,
      },
    ),

  forgotPassword: (body: ForgotPasswordInput) =>
    api.request<RegisterResponse>("/auth/forgot-password", {
      method: "POST",
      body,
      auth: false,
    }),

  resetPassword: (body: ResetPasswordInput) =>
    api.request<void>("/auth/reset-password", {
      method: "POST",
      body,
      auth: false,
    }),

  login: (body: LoginInput) =>
    api.request<AuthResponse>("/auth/login", {
      method: "POST",
      body,
      auth: false,
    }),

  // Bổ sung nghiệp vụ đăng nhập Google từ HEAD
  google: (idToken: string) =>
    api.request<AuthResponse>("/auth/google", {
      method: "POST",
      body: { idToken },
      auth: false,
    }),

  logout: () =>
    api.request<void>("/auth/logout", {
      method: "POST",
      auth: false,
    }),
};

export const userApi = {
  me: () => api.request<UserDto>("/users/me"),
  update: (body: UpdateProfileInput) => api.request<UserDto>("/users/me", { method: "PATCH", body }),
  changePassword: (body: ChangePasswordInput) => api.request<void>("/users/me/change-password", { method: "POST", body }),
};

export const addressApi = {
  list: (o?: Opt) => api.request<AddressDto[]>("/users/me/addresses", o),
  create: (body: AddressInput) => api.request<AddressDto>("/users/me/addresses", { method: "POST", body }),
  update: (id: string, body: UpdateAddressInput) => api.request<AddressDto>(`/users/me/addresses/${id}`, { method: "PATCH", body }),
  setDefault: (id: string) => api.request<AddressDto>(`/users/me/addresses/${id}/default`, { method: "POST" }),
  remove: (id: string) => api.request<void>(`/users/me/addresses/${id}`, { method: "DELETE" }),
};

export const catalogApi = {
  categories: (o?: Opt) => api.request<CategoryDto[]>("/categories", { auth: false, ...o }),
  products: (query: ProductQuery, o?: Opt) =>
    api.request<Paginated<ProductDto>>("/products", { auth: false, query, ...o }),
  product: (slug: string, o?: Opt) => api.request<ProductDto>(`/products/${encodeURIComponent(slug)}`, { auth: false, ...o }),
};

export const orderApi = {
  create: (body: CreateOrderInput) => api.request<OrderDto>("/orders", { method: "POST", body }),
  list: (query: { status?: OrderStatus; page?: number; pageSize?: number }, o?: Opt) =>
    api.request<Paginated<OrderSummaryDto>>("/orders", { query, ...o }),
  get: (id: string, o?: Opt) => api.request<OrderDto>(`/orders/${id}`, o),
  cancel: (id: string) => api.request<OrderDto>(`/orders/${id}/cancel`, { method: "POST" }),
};

export type PaymentInfoDto = {
  paymentId: string;
  orderId: string;
  orderCode: string;
  method: "COD" | "BANK_TRANSFER" | "ZALOPAY" | "VNPAY" | "MOMO";
  amount: number;
  status: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  paidAt: string | null;
  instruction: {
    method: string;
    amount: number;
    qrUrl?: string;
    bankId?: string;
    accountNo?: string;
    accountName?: string;
    transferContent?: string;
  } | null;
};

export const paymentApi = {
  getByOrder: (orderId: string, o?: Opt) =>
    api.request<PaymentInfoDto>(`/payments/orders/${encodeURIComponent(orderId)}`, o),
  createZaloPayPayment: (orderId: string) =>
    api.request<{ orderUrl: string }>(
      `/payments/zalopay/orders/${encodeURIComponent(orderId)}`,
      { method: "POST" },
    ),
  syncZaloPayPayment: (orderId: string) =>
    api.request<{ orderId: string; status: "PAID" | "PENDING" | "FAILED" }>(
      `/payments/zalopay/orders/${encodeURIComponent(orderId)}/sync`,
      { method: "POST" },
    ),
};

export const notificationApi = {
  list: (query: { page?: number; pageSize?: number }, o?: Opt) =>
    api.request<Paginated<NotificationDto>>("/notifications", { query, ...o }),
  unreadCount: (o?: Opt) => api.request<{ count: number }>("/notifications/unread-count", o),
  read: (id: string) => api.request<void>(`/notifications/${id}/read`, { method: "POST" }),
  readAll: () => api.request<void>("/notifications/read-all", { method: "POST" }),
};

export type AdminStats = {
  customers: number;
  orders: number;
  revenue: number;
  byStatus: Record<OrderStatus, number>;
};

export const adminApi = {
  stats: (o?: Opt) => api.request<AdminStats>("/admin/stats", o),
  customers: (query: { q?: string; page?: number; pageSize?: number }, o?: Opt) =>
    api.request<Paginated<CustomerDto>>("/admin/customers", { query, ...o }),
  customer: (id: string, o?: Opt) => api.request<CustomerDto>(`/admin/customers/${id}`, o),
  setCustomerActive: (id: string, active: boolean) =>
    api.request<CustomerDto>(`/admin/customers/${id}/status`, { method: "PATCH", body: { active } }),
  customerOrders: (id: string, query: { page?: number; pageSize?: number }, o?: Opt) =>
    api.request<Paginated<OrderSummaryDto>>(`/admin/customers/${id}/orders`, { query, ...o }),
  orders: (query: { status?: OrderStatus; q?: string; page?: number; pageSize?: number }, o?: Opt) =>
    api.request<Paginated<OrderSummaryDto>>("/admin/orders", { query, ...o }),
  order: (id: string, o?: Opt) => api.request<OrderDto>(`/admin/orders/${id}`, o),
  updateStatus: (id: string, body: UpdateOrderStatusInput) =>
    api.request<OrderDto>(`/admin/orders/${id}/status`, { method: "PATCH", body }),
  products: (
    query: { q?: string; species?: string; type?: string; category?: string; status?: string; page?: number; pageSize?: number },
    o?: Opt,
  ) => api.request<Paginated<AdminProductDto>>("/admin/products", { query, ...o }),
  product: (id: string, o?: Opt) => api.request<AdminProductDto>(`/admin/products/${id}`, o),
  createProduct: (body: CreateProductInput) => api.request<AdminProductDto>("/admin/products", { method: "POST", body }),
  updateProduct: (id: string, body: UpdateProductInput) =>
    api.request<AdminProductDto>(`/admin/products/${id}`, { method: "PATCH", body }),
  deleteProduct: (id: string) => api.request<void>(`/admin/products/${id}`, { method: "DELETE" }),
  updateLocation: (id: string, body: UpdateOrderLocationInput) =>
    api.request<OrderDto>(`/admin/orders/${id}/location`, { method: "POST", body }),
};
