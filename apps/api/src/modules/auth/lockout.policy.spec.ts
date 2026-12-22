import { LOCK_DURATION_MS, MAX_FAILED_LOGINS, afterFailedLogin, isLocked, lockRetryAfterSeconds } from './lockout.policy.js';

const now = new Date('2026-12-18T10:00:00Z');

describe('khóa tạm đăng nhập sai', () => {
  it('đếm tăng dần, chưa khóa trước lần thứ 5', () => {
    let s = { failedLogins: 0, lockedUntil: null as Date | null };
    for (let i = 1; i < MAX_FAILED_LOGINS; i++) {
      s = afterFailedLogin(s, now);
      expect(s).toEqual({ failedLogins: i, lockedUntil: null });
      expect(isLocked(s, now)).toBe(false);
    }
  });

  it('khóa 15 phút ở lần sai thứ 5', () => {
    const s = afterFailedLogin({ failedLogins: MAX_FAILED_LOGINS - 1, lockedUntil: null }, now);
    expect(s.lockedUntil?.getTime()).toBe(now.getTime() + LOCK_DURATION_MS);
    expect(isLocked(s, now)).toBe(true);
    expect(lockRetryAfterSeconds(s, now)).toBe(900);
    expect(isLocked(s, new Date(now.getTime() + LOCK_DURATION_MS))).toBe(false);
  });

  it('hết khóa thì đếm lại từ đầu', () => {
    const expired = { failedLogins: 0, lockedUntil: new Date(now.getTime() - 1000) };
    expect(afterFailedLogin(expired, now)).toEqual({ failedLogins: 1, lockedUntil: null });
  });
});
