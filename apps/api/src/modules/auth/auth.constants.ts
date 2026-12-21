export enum VerificationTokenType {
  EMAIL_VERIFY = 'EMAIL_VERIFY',
  PASSWORD_RESET = 'PASSWORD_RESET',
}

// Cookie phiên đăng nhập (web). Mobile nhận refresh token trong body.
export const REFRESH_COOKIE_NAME = 'refresh_token';
export const REFRESH_COOKIE_PATH = '/v1/auth'; // chỉ được gửi tới các endpoint /v1/auth/*
export const ACCESS_COOKIE_NAME = 'access_token';
export const ACCESS_COOKIE_PATH = '/v1';
export const SESSION_FLAG_COOKIE_NAME = 'has_session'; // cờ không bí mật để proxy.ts của web biết
export const MOBILE_CLIENT_HEADER = 'x-client-type'; // giá trị 'mobile'

/** Thời hạn token xác thực email / đặt lại mật khẩu. */
export const VERIFICATION_TTL_MS: Record<VerificationTokenType, number> = {
  [VerificationTokenType.EMAIL_VERIFY]: 24 * 60 * 60 * 1000,
  [VerificationTokenType.PASSWORD_RESET]: 60 * 60 * 1000,
};

/**
 * Hai tab cùng làm mới token một lúc là chuyện bình thường. Trong khoảng này
 * sau khi một token vừa bị xoay vòng, việc dùng lại nó chỉ bị từ chối chứ
 * KHÔNG bị coi là bị đánh cắp.
 */
export const REFRESH_REUSE_GRACE_MS = 10_000;

export const AUTH_MESSAGES = {
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng',
  EMAIL_TAKEN: 'Email đã được sử dụng',
  ACCOUNT_BLOCKED: 'Tài khoản đã bị khóa',
  MISSING_REFRESH_TOKEN: 'Thiếu refresh token',
  INVALID_REFRESH_TOKEN: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
  INVALID_VERIFICATION_TOKEN: 'Liên kết không hợp lệ hoặc đã hết hạn',
  WRONG_CURRENT_PASSWORD: 'Mật khẩu hiện tại không đúng',
  SAME_PASSWORD: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  NO_PASSWORD_SET:
    'Tài khoản chưa có mật khẩu. Hãy dùng "Quên mật khẩu" để đặt mật khẩu',
} as const;
