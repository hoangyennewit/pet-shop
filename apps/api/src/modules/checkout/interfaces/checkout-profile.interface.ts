/** Thông tin tài khoản dùng để điền sẵn vào form khi chưa có địa chỉ mặc định. */
export interface CheckoutProfile {
  fullName: string;
  phone: string | null;
  email: string;
}
