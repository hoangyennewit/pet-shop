import type {
  CategoryInput,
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
  ChatInput,
  PaymentInfoDto,
  ProductSuggestionDto,
  SupportConversationDto,
  SupportMessageDto,
  SupportMessageInput,
  SupportThreadDto,
  VoucherDto,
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
  register: (body: RegisterInput) => api.request<RegisterResponse>("/auth/register", { method: "POST", body, auth: false }),
  verifyOtp: (body: VerifyOtpInput) => api.request<AuthResponse>("/auth/verify-otp", { method: "POST", body, auth: false }),
  resendOtp: (body: ResendOtpInput) =>
    api.request<Omit<RegisterResponse, "email"> & { email?: string }>("/auth/resend-otp", { method: "POST", body, auth: false }),
  forgotPassword: (body: ForgotPasswordInput) =>
    api.request<RegisterResponse>("/auth/forgot-password", { method: "POST", body, auth: false }),
  resetPassword: (body: ResetPasswordInput) => api.request<void>("/auth/reset-password", { method: "POST", body, auth: false }),
  login: (body: LoginInput) => api.request<AuthResponse>("/auth/login", { method: "POST", body, auth: false }),
  google: (idToken: string) => api.request<AuthResponse>("/auth/google", { method: "POST", body: { idToken }, auth: false }),
  logout: () => api.request<void>("/auth/logout", { method: "POST", auth: false }),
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

export const categoryAdminApi = {
  create: (body: CategoryInput) => api.request<CategoryDto>("/admin/categories", { method: "POST", body }),
  update: (id: string, body: CategoryInput) => api.request<CategoryDto>(`/admin/categories/${id}`, { method: "PATCH", body }),
  remove: (id: string) => api.request<void>(`/admin/categories/${id}`, { method: "DELETE" }),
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

export const promotionApi = {
  active: (o?: Opt) => api.request<VoucherDto[]>("/promotions/active", { auth: false, ...o }),
};

export const suggestApi = {
  products: (q: string, o?: Opt) => api.request<ProductSuggestionDto[]>("/search/suggest", { auth: false, query: { q }, ...o }),
};

export const paymentApi = {
  info: (orderId: string, o?: Opt) => api.request<PaymentInfoDto>(`/orders/${orderId}/payment`, o),
  zalopay: (orderId: string) => api.request<{ payUrl: string }>(`/orders/${orderId}/payment/zalopay`, { method: "POST" }),
  zalopaySync: (orderId: string) => api.request<PaymentInfoDto>(`/orders/${orderId}/payment/zalopay/sync`, { method: "POST" }),
};

export const chatApi = {
  send: (body: ChatInput) => api.request<{ reply: string }>("/chatbot/message", { method: "POST", body }),
};

const STAFF = "/support/staff/conversations";

export const supportApi = {
  thread: (after: number) => api.request<SupportThreadDto>("/support/messages", { query: { after } }),
  send: (body: SupportMessageInput) => api.request<SupportMessageDto>("/support/messages", { method: "POST", body }),
  markRead: (messageId: number) => api.request<void>("/support/read", { method: "POST", body: { messageId } }),
};

export const staffSupportApi = {
  conversations: () => api.request<SupportConversationDto[]>(STAFF),
  thread: (id: string, after: number) => api.request<SupportThreadDto>(`${STAFF}/${id}/messages`, { query: { after } }),
  send: (id: string, body: SupportMessageInput) => api.request<SupportMessageDto>(`${STAFF}/${id}/messages`, { method: "POST", body }),
  markRead: (id: string, messageId: number) => api.request<void>(`${STAFF}/${id}/read`, { method: "POST", body: { messageId } }),
};
