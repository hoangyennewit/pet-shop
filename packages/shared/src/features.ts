import { z } from "zod";
import type { PaymentMethod, PaymentStatus } from "./enums.js";
import type { VoucherRule } from "./pricing.js";

// ---- Mã giảm giá ----
export interface VoucherDto extends VoucherRule {
  code: string;
  name: string;
  endsAt: string;
}

// ---- Thanh toán ----
export interface PaymentInfoDto {
  orderId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  /** Chỉ có khi đơn chuyển khoản chưa trả và cửa hàng đã cấu hình tài khoản. */
  qr: { url: string; bankId: string; accountNo: string; accountName: string; content: string } | null;
  zalopayEnabled: boolean;
}

export const bankWebhookSchema = z.object({
  transactionId: z.string().min(1).max(100),
  amount: z.number().int().min(1),
  transferContent: z.string().min(1).max(500),
});
export type BankWebhookInput = z.infer<typeof bankWebhookSchema>;

export const zalopayCallbackSchema = z.object({ data: z.string().max(5000), mac: z.string().max(200), type: z.number().optional() });
export type ZalopayCallbackInput = z.infer<typeof zalopayCallbackSchema>;

// ---- Đăng nhập Google ----
export const googleLoginSchema = z.object({ idToken: z.string().min(1).max(4096) });
export type GoogleLoginInput = z.infer<typeof googleLoginSchema>;

// ---- Trợ lý AI ----
export const chatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(2000) })).max(20).default([]),
});
export type ChatInput = z.infer<typeof chatSchema>;

// ---- Nhắn tin tư vấn ----
/** Ảnh được nén ở trình duyệt trước khi gửi. */
export const MAX_SUPPORT_IMAGE_LENGTH = 90_000;

export const supportMessageSchema = z
  .object({
    body: z.string().trim().max(1000, "Tin nhắn tối đa 1000 ký tự").default(""),
    image: z
      .string()
      .max(MAX_SUPPORT_IMAGE_LENGTH, "Ảnh quá lớn")
      .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/, "Ảnh không hợp lệ")
      .optional(),
  })
  .refine((m) => m.body !== "" || m.image !== undefined, "Tin nhắn không được để trống");
export type SupportMessageInput = z.input<typeof supportMessageSchema>;

export const supportCursorSchema = z.object({ after: z.coerce.number().int().min(0).default(0) });
export const supportReadSchema = z.object({ messageId: z.number().int().min(1) });

export interface SupportMessageDto {
  id: number;
  fromStaff: boolean;
  senderName: string | null;
  body: string;
  image: string | null;
  createdAt: string;
}

export interface SupportThreadDto {
  messages: SupportMessageDto[];
  /** Chỉ có ở phía khách: số tin của nhân viên chưa đọc. */
  unread?: number;
}

export interface SupportConversationDto {
  id: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  lastMessageAt: string;
  unread: number;
}

export interface ProductSuggestionDto {
  slug: string;
  name: string;
}

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Tên danh mục tối thiểu 2 ký tự").max(100),
  emoji: z.string().trim().min(1, "Chọn một biểu tượng").max(16),
  description: z.string().trim().max(300).default(""),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;
