import { extractOrderCode } from './payment.service.js';

describe('extractOrderCode', () => {
  it('đọc mã đơn trong nội dung chuyển khoản, có hoặc không có dấu gạch', () => {
    expect(extractOrderCode('CK don DH20261222-0007 cam on')).toBe('DH20261222-0007');
    expect(extractOrderCode('dh202612220007')).toBe('DH20261222-0007');
    expect(extractOrderCode('khong co ma')).toBeNull();
  });
});
