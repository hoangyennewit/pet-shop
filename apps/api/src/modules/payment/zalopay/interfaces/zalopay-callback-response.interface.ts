/**
 * Phản hồi bắt buộc cho ZaloPay. 1: thành công, 2: giao dịch trùng (đã xử lý).
 * Mã khác (0, -1, ...) khiến ZaloPay gọi lại sau.
 */
export interface ZaloPayCallbackResponse {
  return_code: number;
  return_message: string;
}
