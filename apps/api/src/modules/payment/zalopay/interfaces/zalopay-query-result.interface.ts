export interface ZaloPayQueryResult {
  /** 1: đã thanh toán, 2: thất bại, 3: đang xử lý hoặc chưa thanh toán. */
  return_code: number;
  return_message: string;
  sub_return_code?: number;
  sub_return_message?: string;
  is_processing?: boolean;
  /** Chỉ có khi thanh toán thành công. */
  amount?: number;
  zp_trans_id?: number;
}
