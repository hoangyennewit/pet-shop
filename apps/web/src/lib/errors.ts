import { ApiRequestError } from "@/lib/api/client";

const MESSAGES: Record<string, string> = {
  NETWORK_ERROR: "Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.",
  INVALID_CREDENTIALS: "Email hoặc mật khẩu không đúng.",
  EMAIL_NOT_VERIFIED: "Email chưa được xác thực.",
  ACCOUNT_LOCKED: "Tài khoản tạm thời bị khoá do đăng nhập sai nhiều lần. Vui lòng thử lại sau ít phút.",
  ACCOUNT_DISABLED: "Tài khoản đã bị khoá. Vui lòng liên hệ cửa hàng.",
  OTP_INVALID: "Mã OTP không đúng.",
  OTP_EXPIRED: "Mã OTP đã hết hạn. Hãy gửi lại mã mới.",
  OTP_TOO_MANY_ATTEMPTS: "Bạn đã nhập sai quá nhiều lần. Hãy gửi lại mã mới.",
  OTP_RESEND_TOO_SOON: "Vui lòng chờ một lát trước khi gửi lại mã.",
  OUT_OF_STOCK: "Một số sản phẩm đã hết hàng hoặc không đủ số lượng. Vui lòng kiểm tra lại giỏ hàng.",
  INVALID_TRANSITION: "Không thể chuyển đơn sang trạng thái này.",
  PRODUCT_NOT_FOUND: "Không tìm thấy sản phẩm.",
  ADDRESS_LIMIT: "Bạn chỉ lưu được tối đa 10 địa chỉ.",
  PRODUCT_HAS_ORDERS: "Sản phẩm đã có trong đơn hàng nên không thể xóa. Hãy chuyển sang trạng thái ẩn.",
  CATEGORY_PARENT_INVALID: "Danh mục cha không hợp lệ (chỉ hỗ trợ một cấp).",
  TERM_EXISTS: "Mục này đã tồn tại.",
  TERM_IN_USE: "Đang có sản phẩm dùng mục này nên không thể xóa.",
  NOT_REFUNDABLE: "Đơn này không có khoản tiền cần hoàn.",
  CATEGORY_EXISTS: "Danh mục này đã tồn tại.",
  CATEGORY_IN_USE: "Danh mục đang có sản phẩm nên không thể xóa.",
  PRODUCT_CONFLICT: "Tên phân loại hoặc đường dẫn sản phẩm bị trùng.",
  GOOGLE_UNAVAILABLE: "Cửa hàng chưa bật đăng nhập Google.",
  ZALOPAY_UNAVAILABLE: "Cửa hàng chưa bật thanh toán ZaloPay.",
  ZALOPAY_ERROR: "Không tạo được giao dịch ZaloPay. Vui lòng thử lại.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
};

export function errorMessage(e: unknown): string {
  if (e instanceof ApiRequestError) {
    if (MESSAGES[e.code]) return MESSAGES[e.code];
    if (e.status === 429) return "Bạn thao tác quá nhanh. Vui lòng thử lại sau.";
    if (e.status >= 500) return "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.";
    return e.message;
  }
  return "Đã có lỗi xảy ra, vui lòng thử lại.";
}

export function isApiError(e: unknown, code?: string): e is ApiRequestError {
  return e instanceof ApiRequestError && (code === undefined || e.code === code);
}

/** Lỗi theo từng trường, key = tên trường cấp 1. */
export type FieldErrors = Record<string, string>;

/** Chuyển details của VALIDATION_FAILED ({path,message}[]) thành lỗi theo trường. */
export function fieldErrorsFromApi(e: unknown): FieldErrors {
  const out: FieldErrors = {};
  if (!(e instanceof ApiRequestError) || e.code !== "VALIDATION_FAILED" || !Array.isArray(e.details)) return out;
  for (const d of e.details as { path?: unknown; message?: unknown }[]) {
    const path = Array.isArray(d.path) ? String(d.path[0] ?? "") : String(d.path ?? "").split(".")[0];
    if (path && typeof d.message === "string" && !out[path]) out[path] = d.message;
  }
  return out;
}

/** Kết quả safeParse của Zod → lỗi theo trường. */
export function fieldErrorsFromZod(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "");
    if (key && !out[key]) out[key] = i.message;
  }
  return out;
}
