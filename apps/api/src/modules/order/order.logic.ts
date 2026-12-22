import {
  ORDER_STATUS_LABEL,
  canTransition,
  type GeoPointDto,
  type LocationInput,
  type OrderStatus,
} from '@pet-shop/shared';
import { AppError, conflict } from '../../common/errors.js';

export const STATUS_EVENT_TITLE: Record<OrderStatus, string> = {
  pending: 'Đặt hàng thành công',
  confirmed: 'Đơn hàng đã được xác nhận',
  processing: 'Đơn hàng đang được xử lý',
  shipping: 'Đơn hàng đang trên đường giao',
  delivered: 'Giao hàng thành công',
  cancelled: 'Đơn hàng đã được hủy',
  refunded: 'Đơn hàng đã được hoàn tiền',
};

export const statusNotification = (status: OrderStatus, code: string): { title: string; body: string } => {
  const body: Record<OrderStatus, string> = {
    pending: `Đơn hàng ${code} đã được tiếp nhận và đang chờ xác nhận.`,
    confirmed: `Đơn hàng ${code} đã được xác nhận.`,
    processing: `Đơn hàng ${code} đang được cửa hàng chuẩn bị.`,
    shipping: `Đơn hàng ${code} đã giao cho đơn vị vận chuyển, bạn có thể theo dõi vị trí trên bản đồ.`,
    delivered: `Đơn hàng ${code} đã được giao thành công. Cảm ơn bạn đã mua sắm tại PawJoy!`,
    cancelled: `Đơn hàng ${code} đã được hủy.`,
    refunded: `Đơn hàng ${code} đã được cập nhật trạng thái hoàn tiền.`,
  };
  return { title: STATUS_EVENT_TITLE[status], body: body[status] };
};

/** Ngày theo giờ Việt Nam dạng yyyymmdd. */
export function vnDay(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
  return get('year') + get('month') + get('day');
}

export const formatOrderCode = (day: string, seq: number): string =>
  `DH${day}-${String(seq).padStart(4, '0')}`;

export interface TransitionPlan {
  to: OrderStatus;
  restoreStock: boolean;
  courier: LocationInput | null;
  eventLocation: LocationInput | GeoPointDto | null;
  title: string;
  note: string | null;
}

/** Dùng duy nhất luật canTransition của shared; phí/kho do service xử lý. */
export function planTransition(
  from: OrderStatus,
  to: OrderStatus,
  input: { note?: string; location?: LocationInput },
  destination: GeoPointDto | null,
): TransitionPlan {
  if (!canTransition(from, to)) {
    throw conflict('INVALID_TRANSITION',
      `Không thể chuyển đơn từ "${ORDER_STATUS_LABEL[from]}" sang "${ORDER_STATUS_LABEL[to]}"`,
      { from, to },
    );
  }
  if (to === 'shipping' && !input.location) {
    throw new AppError(400, 'VALIDATION_FAILED', 'Dữ liệu không hợp lệ', [
      { path: 'location', message: 'Cần vị trí hiện tại khi chuyển sang đang giao' },
    ]);
  }
  return {
    to,
    restoreStock: to === 'cancelled',
    courier: to === 'shipping' ? input.location! : null,
    eventLocation: to === 'shipping' ? input.location! : to === 'delivered' ? destination : null,
    title: STATUS_EVENT_TITLE[to],
    note: input.note ?? null,
  };
}

/** Gộp dòng trùng variantId, kiểm tra số lượng nguyên dương và giới hạn. */
export function mergeLines(items: { variantId: string; quantity: number }[], max = 99): Map<string, number> | null {
  const map = new Map<string, number>();
  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) return null;
    const q = (map.get(item.variantId) ?? 0) + item.quantity;
    if (q > max) return null;
    map.set(item.variantId, q);
  }
  return map;
}