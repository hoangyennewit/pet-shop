import type { Repository } from 'typeorm';
import type { OtpCode } from '../../database/entities.js';
import type { MailService } from '../mail/mail.service.js';
import { OtpService } from './otp.service.js';
import { hashOtp } from './otp.policy.js';
import { loadEnv } from '../../config/env.js';

const SECRET = loadEnv({} as NodeJS.ProcessEnv).otpSecret;
const now = new Date('2026-12-18T10:00:00Z');

function setup(row: Partial<OtpCode> | null) {
  const repo = {
    findOne: vi.fn().mockResolvedValue(row),
    upsert: vi.fn().mockResolvedValue(undefined),
    increment: vi.fn().mockResolvedValue(undefined),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
  };
  const mail = { sendOtp: vi.fn().mockResolvedValue(undefined) };
  const service = new OtpService(repo as unknown as Repository<OtpCode>, mail as unknown as MailService);
  return { repo, mail, service };
}

describe('OtpService', () => {
  const user = { id: 'u1', email: 'a@b.vn', fullName: 'An' };

  it('issue: lưu HMAC (không lưu mã thô) và gửi mail', async () => {
    const { repo, mail, service } = setup(null);
    const res = await service.issue(user, now);
    expect(res.sent).toBe(true);
    const saved = repo.upsert.mock.calls[0][0];
    const sentCode = mail.sendOtp.mock.calls[0][2] as string;
    expect(sentCode).toMatch(/^\d{6}$/);
    expect(saved.codeHash).toBe(hashOtp(SECRET, 'u1', sentCode));
    expect(Object.values(saved)).not.toContain(sentCode);
    expect(saved.expiresAt.getTime() - now.getTime()).toBe(10 * 60_000);
  });

  it('issue: gửi lại quá sớm thì không gửi mail', async () => {
    const { mail, repo, service } = setup({ lastSentAt: now, windowStartedAt: now, sentInWindow: 1, expiresAt: new Date(now.getTime() + 600_000) });
    const res = await service.issue(user, new Date(now.getTime() + 5000));
    expect(res).toMatchObject({ sent: false, retryAfter: 55 });
    expect(mail.sendOtp).not.toHaveBeenCalled();
    expect(repo.upsert).not.toHaveBeenCalled();
  });

  it('verify: mã đúng → xóa mã, không ném lỗi', async () => {
    const row = { id: 'r1', codeHash: hashOtp(SECRET, 'u1', '123456'), attempts: 0, expiresAt: new Date(now.getTime() + 1000) };
    const { repo, service } = setup(row);
    await expect(service.verify('u1', '123456', now)).resolves.toBeUndefined();
    expect(repo.delete).toHaveBeenCalled();
  });

  it('verify: sai → OTP_INVALID và tăng số lần sai', async () => {
    const row = { id: 'r1', codeHash: hashOtp(SECRET, 'u1', '123456'), attempts: 0, expiresAt: new Date(now.getTime() + 1000) };
    const { repo, service } = setup(row);
    await expect(service.verify('u1', '000000', now)).rejects.toMatchObject({ code: 'OTP_INVALID', status: 400 });
    expect(repo.increment).toHaveBeenCalledWith({ id: 'r1' }, 'attempts', 1);
  });

  it('verify: hết hạn → OTP_EXPIRED', async () => {
    const row = { id: 'r1', codeHash: hashOtp(SECRET, 'u1', '123456'), attempts: 0, expiresAt: new Date(now.getTime() - 1) };
    const { service } = setup(row);
    await expect(service.verify('u1', '123456', now)).rejects.toMatchObject({ code: 'OTP_EXPIRED' });
  });

  it('verify: sai quá 5 lần → OTP_TOO_MANY_ATTEMPTS ngay cả khi nhập đúng', async () => {
    const row = { id: 'r1', codeHash: hashOtp(SECRET, 'u1', '123456'), attempts: 5, expiresAt: new Date(now.getTime() + 1000) };
    const { service, repo } = setup(row);
    await expect(service.verify('u1', '123456', now)).rejects.toMatchObject({ code: 'OTP_TOO_MANY_ATTEMPTS', status: 429 });
    expect(repo.delete).not.toHaveBeenCalled();
  });

  it('verify: không có mã → OTP_INVALID', async () => {
    const { service } = setup(null);
    await expect(service.verify('u1', '123456', now)).rejects.toMatchObject({ code: 'OTP_INVALID' });
  });
});
