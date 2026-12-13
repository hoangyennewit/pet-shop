export enum SocialProvider {
  GOOGLE = 'GOOGLE',
}

export const SOCIAL_MESSAGES = {
  GOOGLE_INVALID_TOKEN: 'Đăng nhập Google không hợp lệ hoặc đã hết hạn',
  GOOGLE_EMAIL_UNVERIFIED: 'Email Google chưa được xác thực',
  GOOGLE_NOT_CONFIGURED: 'Đăng nhập bằng Google hiện chưa khả dụng',
} as const;