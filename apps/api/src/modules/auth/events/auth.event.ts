export const AUTH_EVENTS = {
  USER_REGISTERED: 'user.registered',
  EMAIL_VERIFICATION_REQUESTED: 'auth.email-verification-requested',
  PASSWORD_RESET_REQUESTED: 'auth.password-reset-requested',
} as const;

export class UserRegisteredEvent {
  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly fullName: string,
  ) {}
}

// `token` là chuỗi gốc để nhúng vào link trong email.
// Chỉ module Notification được dùng, KHÔNG log giá trị này.
export class EmailVerificationRequestedEvent {
  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly fullName: string,
    public readonly token: string,
  ) {}
}

export class PasswordResetRequestedEvent {
  constructor(
    public readonly userId: string,
    public readonly email: string,
    public readonly fullName: string,
    public readonly token: string,
  ) {}
}