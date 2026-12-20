import { PaymentMethod } from '../../payment/entities/payment.enums.js';
import { UserAddress } from '../../user/interfaces/user-address.interface.js';
import { CheckoutItem } from './checkout-item.interface.js';
import { CheckoutProfile } from './checkout-profile.interface.js';
import { CheckoutSummary } from './checkout-summary.interface.js';
import { CheckoutVoucher } from './checkout-voucher.interface.js';

/** Toàn bộ dữ liệu trang thanh toán cần khi mở trang. */
export interface CheckoutData {
  items: CheckoutItem[];
  /** Địa chỉ mặc định, null nếu người dùng chưa lưu. */
  address: UserAddress | null;
  profile: CheckoutProfile;
  vouchers: CheckoutVoucher[];
  summary: CheckoutSummary;
  paymentMethods: PaymentMethod[];
}
