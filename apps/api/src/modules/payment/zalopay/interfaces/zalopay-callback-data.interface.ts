/** Nội dung của trường `data` (chuỗi JSON) trong callback của ZaloPay. */
export interface ZaloPayCallbackData {
  app_id: number;
  app_trans_id: string;
  app_time: number;
  app_user: string;
  amount: number;
  embed_data: string;
  item: string;
  zp_trans_id: number;
  server_time?: number;
  channel?: number;
  merchant_user_id?: string;
  user_fee_amount?: number;
  discount_amount?: number;
}
