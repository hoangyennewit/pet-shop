export interface ZaloPayPaymentLink {
  /** Địa chỉ để chuyển người dùng sang trang thanh toán của ZaloPay. */
  orderUrl: string;
  appTransId: string;
  /** Thời gian hiệu lực mặc định của đơn ZaloPay. */
  expiresInSeconds: number;
}
