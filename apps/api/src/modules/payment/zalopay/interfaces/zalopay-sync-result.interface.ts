export interface ZaloPaySyncResult {
  orderId: string;
  /** PAID: đã nhận tiền. PENDING: chưa thanh toán hoặc đang xử lý. FAILED: ZaloPay báo thất bại. */
  status: 'PAID' | 'PENDING' | 'FAILED';
}
