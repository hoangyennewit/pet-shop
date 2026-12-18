import { hashPassword, verifyPassword } from './password.js';

describe('password (scrypt)', () => {
  it('băm khác nhau mỗi lần (salt) nhưng đều xác minh được', async () => {
    const a = await hashPassword('Matkhau@123');
    const b = await hashPassword('Matkhau@123');
    expect(a).not.toBe(b);
    expect(a.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('Matkhau@123', a)).toBe(true);
    expect(await verifyPassword('Matkhau@123', b)).toBe(true);
  });

  it('từ chối mật khẩu sai', async () => {
    const h = await hashPassword('Matkhau@123');
    expect(await verifyPassword('matkhau@123', h)).toBe(false);
    expect(await verifyPassword('', h)).toBe(false);
  });

  it('chuỗi băm hỏng thì trả false thay vì ném lỗi', async () => {
    expect(await verifyPassword('x', 'khong-phai-hash')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$a$b$c$d$e')).toBe(false);
    expect(await verifyPassword('x', 'scrypt$16384$8$1$AAAA$')).toBe(false);
  });
});
