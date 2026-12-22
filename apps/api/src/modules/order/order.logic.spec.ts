import { calcOrderTotals } from '@pet-shop/shared';
import { formatOrderCode, mergeLines, planTransition, vnDay } from './order.logic.js';

const dest = { lat: 16.05, lng: 108.2, label: 'Đà Nẵng' };
const loc = { lat: 16.06, lng: 108.21, label: 'Bưu cục' };

describe('máy trạng thái đơn hàng', () => {
  it('pending → processing hợp lệ, không hoàn kho', () => {
    const p = planTransition('pending', 'processing', {}, null);
    expect(p).toMatchObject({ to: 'processing', restoreStock: false, courier: null, eventLocation: null });
  });

  it('chuyển sang shipping bắt buộc có vị trí', () => {
    expect(() => planTransition('processing', 'shipping', {}, null)).toThrowError(expect.objectContaining({ code: 'VALIDATION_FAILED' }));
    const p = planTransition('processing', 'shipping', { location: loc, note: 'Đã bàn giao' }, dest);
    expect(p.courier).toEqual(loc);
    expect(p.eventLocation).toEqual(loc);
    expect(p.note).toBe('Đã bàn giao');
  });

  it('delivered xóa vị trí shipper và ghi điểm giao vào sự kiện', () => {
    const p = planTransition('shipping', 'delivered', {}, dest);
    expect(p.courier).toBeNull();
    expect(p.eventLocation).toEqual(dest);
  });

  it('hủy đơn thì hoàn kho', () => {
    expect(planTransition('pending', 'cancelled', {}, null).restoreStock).toBe(true);
    expect(planTransition('processing', 'cancelled', {}, null).restoreStock).toBe(true);
  });

  it.each([
    ['pending', 'shipping'],
    ['pending', 'delivered'],
    ['processing', 'pending'],
    ['shipping', 'cancelled'],
    ['delivered', 'cancelled'],
    ['cancelled', 'pending'],
    ['pending', 'pending'],
  ] as const)('%s → %s bị từ chối (409 INVALID_TRANSITION)', (from, to) => {
    expect(() => planTransition(from, to, { location: loc }, null)).toThrowError(
      expect.objectContaining({ code: 'INVALID_TRANSITION', status: 409 }),
    );
  });
});

describe('mã đơn & gộp dòng', () => {
  it('định dạng mã DH + yyyymmdd + số thứ tự 4 chữ số', () => {
    expect(formatOrderCode('20261218', 1)).toBe('DH20261218-0001');
    expect(formatOrderCode('20261218', 12345)).toBe('DH20261218-12345');
  });

  it('ngày tính theo giờ Việt Nam (UTC+7)', () => {
    expect(vnDay(new Date('2026-12-17T18:30:00Z'))).toBe('20261218');
    expect(vnDay(new Date('2026-12-17T16:59:00Z'))).toBe('20261217');
  });

  it('gộp dòng trùng và chặn vượt 99', () => {
    const m = mergeLines([{ variantId: 'a', quantity: 2 }, { variantId: 'b', quantity: 1 }, { variantId: 'a', quantity: 3 }]);
    expect(m?.get('a')).toBe(5);
    expect(m?.get('b')).toBe(1);
    expect(mergeLines([{ variantId: 'a', quantity: 60 }, { variantId: 'a', quantity: 60 }])).toBeNull();
  });
});

describe('tính tổng đơn (calcOrderTotals)', () => {
  it('có phí ship dưới ngưỡng, miễn phí từ 500.000đ', () => {
    expect(calcOrderTotals([{ unitPrice: 100_000, quantity: 2 }])).toEqual({ subtotal: 200_000, shippingFee: 30_000, discount: 0, total: 230_000 });
    expect(calcOrderTotals([{ unitPrice: 250_000, quantity: 2 }])).toEqual({ subtotal: 500_000, shippingFee: 0, discount: 0, total: 500_000 });
    expect(calcOrderTotals([{ unitPrice: 49_000, quantity: 3 }, { unitPrice: 185_000, quantity: 1 }])).toEqual({
      subtotal: 332_000,
      shippingFee: 30_000,
      discount: 0,
      total: 362_000,
    });
  });
});
