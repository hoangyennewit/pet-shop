export interface ZaloPayCreateOrderInput {
  /** Mã giao dịch phía shop: yymmdd_<mã duy nhất>, tối đa 40 ký tự. */
  appTransId: string;
  appUser: string;
  amount: number;
  description: string;
  /** Dữ liệu tùy ý của shop, ví dụ redirecturl. */
  embedData: Record<string, unknown>;
  items?: unknown[];
}
