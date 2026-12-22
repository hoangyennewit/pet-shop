import { z } from "zod";
import { CARRIERS, SHIPPING_ZONE_IDS } from "./pricing.js";
import { ORDER_STATUSES, PAYMENT_METHODS, PRODUCT_TYPES, SPECIES } from "./enums.js";

/** Số điện thoại di động Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+84|0)(3|5|7|8|9)\d{8}$/, "Số điện thoại không hợp lệ");

export const emailSchema = z.string().trim().toLowerCase().email("Email không hợp lệ").max(254);

/** Tối thiểu 8 ký tự, có chữ hoa, chữ thường và chữ số. */
export const passwordSchema = z
  .string()
  .min(8, "Mật khẩu tối thiểu 8 ký tự")
  .max(72, "Mật khẩu tối đa 72 ký tự")
  .regex(/[a-z]/, "Mật khẩu cần có chữ thường")
  .regex(/[A-Z]/, "Mật khẩu cần có chữ hoa")
  .regex(/\d/, "Mật khẩu cần có chữ số");

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100),
  email: emailSchema,
  phone: phoneSchema.optional(),
  password: passwordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const otpSchema = z.string().regex(/^\d{6}$/, "Mã OTP gồm 6 chữ số");

export const verifyOtpSchema = z.object({ email: emailSchema, otp: otpSchema });
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const resendOtpSchema = z.object({ email: emailSchema });
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;

export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(72) });
export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: phoneSchema.nullable().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const recipientSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100),
  phone: phoneSchema,
  address: z.string().trim().min(8, "Địa chỉ quá ngắn").max(300),
  /** Toạ độ điểm giao (tuỳ chọn, dùng cho bản đồ theo dõi). */
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type RecipientInput = z.infer<typeof recipientSchema>;

export const createOrderSchema = z.object({
  items: z
    .array(z.object({ variantId: z.string().uuid(), quantity: z.number().int().min(1).max(99) }))
    .min(1, "Giỏ hàng trống")
    .max(50),
  recipient: recipientSchema,
  paymentMethod: z.enum(PAYMENT_METHODS),
  note: z.string().trim().max(500).optional(),
  voucherCode: z.string().trim().toUpperCase().max(50).optional(),
  shippingZone: z.enum(SHIPPING_ZONE_IDS).optional(),
  carrier: z.enum(CARRIERS).optional(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().trim().min(1).max(200),
});
export type LocationInput = z.infer<typeof locationSchema>;

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(300).optional(),
  /** Vị trí hiện tại của đơn khi đang giao. */
  location: locationSchema.optional(),
});
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

/** Cập nhật vị trí đơn đang giao mà không đổi trạng thái. */
export const updateOrderLocationSchema = z.object({ location: locationSchema, note: z.string().trim().max(300).optional() });
export type UpdateOrderLocationInput = z.infer<typeof updateOrderLocationSchema>;

export const setCustomerActiveSchema = z.object({ active: z.boolean() });

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(12),
});

// ---- Quên mật khẩu ----
export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({ email: emailSchema, otp: otpSchema, newPassword: passwordSchema });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

// ---- Sổ địa chỉ ----
export const MAX_ADDRESSES = 10;

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Vui lòng nhập nhãn").max(30).default("Nhà"),
  name: z.string().trim().min(2, "Vui lòng nhập họ tên").max(100),
  phone: phoneSchema,
  address: z.string().trim().min(8, "Địa chỉ quá ngắn").max(300),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  isDefault: z.boolean().optional(),
});
export type AddressInput = z.input<typeof addressSchema>;
export type AddressParsed = z.infer<typeof addressSchema>;

export const updateAddressSchema = addressSchema.partial();
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;

// ---- Quản lý sản phẩm (admin) ----
const imageUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https?:\/\//i.test(v) || v.startsWith("/"), "Ảnh phải là URL http(s) hoặc đường dẫn bắt đầu bằng /");

export const productVariantInputSchema = z.object({
  /** Có id = cập nhật biến thể sẵn có; không có = thêm mới. Biến thể không còn trong danh sách sẽ bị xóa. */
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1, "Vui lòng nhập tên phân loại").max(100),
  price: z.number().int("Giá phải là số nguyên").min(0).max(1_000_000_000),
  oldPrice: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  /** null = không giới hạn (dịch vụ). */
  stock: z.number().int().min(0).max(1_000_000).nullable().optional(),
});
export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;

const productFields = {
  name: z.string().trim().min(2, "Vui lòng nhập tên").max(200),
  brand: z.string().trim().min(1, "Vui lòng nhập thương hiệu/đơn vị").max(100),
  type: z.enum(PRODUCT_TYPES),
  species: z.enum(SPECIES),
  categoryId: z.string().uuid(),
  ageStage: z.string().trim().max(60).nullable().optional(),
  usageNeed: z.string().trim().max(60).nullable().optional(),
  emoji: z.string().trim().min(1).max(16).default("🐾"),
  images: z.array(imageUrlSchema).max(8).default([]),
  sections: z
    .array(z.object({ title: z.string().trim().min(1).max(100), body: z.string().trim().min(1).max(3000) }))
    .max(10)
    .default([]),
  active: z.boolean().default(true),
  variants: z.array(productVariantInputSchema).min(1, "Cần ít nhất một phân loại").max(20),
};

function checkVariants(
  v: { label: string; price: number; oldPrice?: number | null }[] | undefined,
  ctx: z.RefinementCtx,
) {
  if (!v) return;
  const seen = new Set<string>();
  v.forEach((x, i) => {
    const key = x.label.toLowerCase();
    if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["variants", i, "label"], message: "Tên phân loại bị trùng" });
    seen.add(key);
    if (x.oldPrice != null && x.oldPrice < x.price) {
      ctx.addIssue({ code: "custom", path: ["variants", i, "oldPrice"], message: "Giá cũ phải lớn hơn hoặc bằng giá bán" });
    }
  });
}

export const createProductSchema = z.object(productFields).superRefine((d, ctx) => checkVariants(d.variants, ctx));
export type CreateProductInput = z.input<typeof createProductSchema>;

export const updateProductSchema = z
  .object({
    name: productFields.name.optional(),
    brand: productFields.brand.optional(),
    type: productFields.type.optional(),
    species: productFields.species.optional(),
    categoryId: productFields.categoryId.optional(),
    ageStage: productFields.ageStage,
    usageNeed: productFields.usageNeed,
    emoji: z.string().trim().min(1).max(16).optional(),
    images: z.array(imageUrlSchema).max(8).optional(),
    sections: productFields.sections.removeDefault().optional(),
    active: z.boolean().optional(),
    variants: productFields.variants.optional(),
  })
  .superRefine((d, ctx) => checkVariants(d.variants, ctx));
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const adminProductQuerySchema = pageQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
  species: z.enum(SPECIES).optional(),
  type: z.enum(PRODUCT_TYPES).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
export type AdminProductQuery = z.infer<typeof adminProductQuerySchema>;
