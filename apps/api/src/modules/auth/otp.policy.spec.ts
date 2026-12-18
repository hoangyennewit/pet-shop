import {
  OTP_MAX_ATTEMPTS,
  checkBeforeVerify,
  decideResend,
  generateOtp,
  hashOtp,
  otpMatches,
} from './otp.policy.js';

const t0 = new Date('2026-12-18T10:00:00Z');
const after = (ms: number) => new Date(t0.getTime() + ms);

describe('OTP policy', () => {
  it('sinh mã đúng 6 chữ số', () => {
    for (let i = 0; i < 200; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  it('HMAC phụ thuộc secret và userId, so khớp đúng/sai', () => {
    const h = hashOtp('s'.repeat(32), 'u1', '123456');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(otpMatches('s'.repeat(32), 'u1', '123456', h)).toBe(true);
    expect(otpMatches('s'.repeat(32), 'u1', '654321', h)).toBe(false);
    expect(otpMatches('s'.repeat(32), 'u2', '123456', h)).toBe(false);
    expect(otpMatches('t'.repeat(32), 'u1', '123456', h)).toBe(false);
  });

  describe('xác minh', () => {
    it('hết hạn', () => {
      expect(checkBeforeVerify({ attempts: 0, expiresAt: after(-1) }, t0)).toBe('expired');
      expect(checkBeforeVerify({ attempts: 0, expiresAt: t0 }, t0)).toBe('expired');
    });
    it('còn hạn', () => {
      expect(checkBeforeVerify({ attempts: 0, expiresAt: after(1000) }, t0)).toBe('ok');
      expect(checkBeforeVerify({ attempts: OTP_MAX_ATTEMPTS - 1, expiresAt: after(1000) }, t0)).toBe('ok');
    });
    it('sai quá số lần cho phép', () => {
      expect(checkBeforeVerify({ attempts: OTP_MAX_ATTEMPTS, expiresAt: after(1000) }, t0)).toBe('too_many_attempts');
      // ưu tiên báo khóa thay vì hết hạn
      expect(checkBeforeVerify({ attempts: OTP_MAX_ATTEMPTS, expiresAt: after(-1000) }, t0)).toBe('too_many_attempts');
    });
  });

  describe('gửi lại', () => {
    it('lần đầu luôn được gửi', () => {
      expect(decideResend(null, t0)).toEqual({ ok: true, windowStartedAt: t0, sentInWindow: 1 });
    });
    it('chặn khi chưa đủ 60 giây và báo số giây phải chờ', () => {
      const state = { lastSentAt: t0, windowStartedAt: t0, sentInWindow: 1 };
      expect(decideResend(state, after(10_000))).toEqual({ ok: false, retryAfter: 50 });
      expect(decideResend(state, after(59_999))).toEqual({ ok: false, retryAfter: 1 });
      expect(decideResend(state, after(60_000)).ok).toBe(true);
    });
    it('tối đa 5 lần mỗi giờ', () => {
      let state = { lastSentAt: t0, windowStartedAt: t0, sentInWindow: 1 };
      for (let n = 2; n <= 5; n++) {
        const now = after((n - 1) * 61_000);
        const d = decideResend(state, now);
        expect(d.ok).toBe(true);
        if (d.ok) state = { lastSentAt: now, windowStartedAt: d.windowStartedAt, sentInWindow: d.sentInWindow };
      }
      expect(state.sentInWindow).toBe(5);
      const blocked = decideResend(state, after(6 * 61_000));
      expect(blocked.ok).toBe(false);
      if (!blocked.ok) expect(blocked.retryAfter).toBeGreaterThan(3000);
    });
    it('sang cửa sổ mới sau 1 giờ', () => {
      const state = { lastSentAt: t0, windowStartedAt: t0, sentInWindow: 5 };
      const now = after(3_600_000);
      expect(decideResend(state, now)).toEqual({ ok: true, windowStartedAt: now, sentInWindow: 1 });
    });
  });
});
