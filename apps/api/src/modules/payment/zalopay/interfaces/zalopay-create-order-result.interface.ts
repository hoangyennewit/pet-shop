export interface ZaloPayCreateOrderResult {
  /** 1: thành công, 2: thất bại. */
  return_code: number;
  return_message: string;
  sub_return_code?: number;
  sub_return_message?: string;
  order_url?: string;
  zp_trans_token?: string;
  order_token?: string;
}
