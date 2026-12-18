import { randomInt } from 'node:crypto';
import { hmacHex, safeEqual } from '../../common/utils/crypto.js';

export const OTP_TTL_MS = 10 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_SENDS_PER_HOUR = 5;
const HOUR_MS = 60 * 60_000;

export interface OtpSendState {
  lastSentAt: Date;
  windowStartedAt: Date;
  sentInWindow: number;
}

export type ResendDecision =
  | { ok: true; windowStartedAt: Date; sentInWindow: number }
  | { ok: false; retryAfter: number };

/** Quy tắc gửi lại: cách nhau ≥ 60s và tối đa 5 lần/giờ. */
export function decideResend(state: OtpSendState | null, now: Date): ResendDecision {
  if (!state) return { ok: true, windowStartedAt: now, sentInWindow: 1 };
  const sinceLast = now.getTime() - state.lastSentAt.getTime();
  if (sinceLast < OTP_RESEND_COOLDOWN_SECONDS * 1000) {
    return { ok: false, retryAfter: Math.ceil((OTP_RESEND_COOLDOWN_SECONDS * 1000 - sinceLast) / 1000) };
  }
  const windowAge = now.getTime() - state.windowStartedAt.getTime();
  if (windowAge >= HOUR_MS) return { ok: true, windowStartedAt: now, sentInWindow: 1 };
  if (state.sentInWindow >= OTP_MAX_SENDS_PER_HOUR) {
    return { ok: false, retryAfter: Math.ceil((HOUR_MS - windowAge) / 1000) };
  }
  return { ok: true, windowStartedAt: state.windowStartedAt, sentInWindow: state.sentInWindow + 1 };
}

export type PreVerify = 'ok' | 'expired' | 'too_many_attempts';

/** Kiểm tra trước khi so khớp mã: quá số lần nhập sai thì khóa cho đến khi gửi lại. */
export function checkBeforeVerify(state: { attempts: number; expiresAt: Date }, now: Date): PreVerify {
  if (state.attempts >= OTP_MAX_ATTEMPTS) return 'too_many_attempts';
  if (state.expiresAt.getTime() <= now.getTime()) return 'expired';
  return 'ok';
}

export const generateOtp = (): string => randomInt(0, 1_000_000).toString().padStart(6, '0');

/** HMAC có gắn userId để cùng một mã của hai người dùng cho hai giá trị băm khác nhau. */
export const hashOtp = (secret: string, userId: string, code: string): string => hmacHex(secret, `${userId}:${code}`);

export const otpMatches = (secret: string, userId: string, code: string, storedHash: string): boolean =>
  safeEqual(hashOtp(secret, userId, code), storedHash);
