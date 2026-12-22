import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { AppError, unauthorized } from '../../common/errors.js';
import { getEnv } from '../../config/env.js';

export interface GoogleProfile {
  sub: string;
  email: string;
  fullName: string;
}

const KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

/** Xác minh ID token do Google cấp. */
@Injectable()
export class GoogleVerifier {
  async verify(idToken: string): Promise<GoogleProfile> {
    const audience = getEnv().googleClientIds;
    if (!audience.length) throw new AppError(503, 'GOOGLE_UNAVAILABLE', 'Cửa hàng chưa bật đăng nhập Google');
    const result = await jwtVerify(idToken, KEYS, { audience, issuer: ['https://accounts.google.com', 'accounts.google.com'] }).catch(() => null);
    const { sub, email, email_verified, name } = (result?.payload ?? {}) as Record<string, unknown>;
    // Chỉ tin email Google đã xác thực, nếu không có thể bị mạo danh.
    if (typeof sub !== 'string' || typeof email !== 'string' || email_verified !== true) {
      throw unauthorized('GOOGLE_INVALID_TOKEN', 'Không xác minh được tài khoản Google');
    }
    const address = email.toLowerCase();
    return { sub, email: address, fullName: (typeof name === 'string' && name.trim() ? name.trim() : address.split('@')[0]).slice(0, 100) };
  }
}
