import { AuthUser } from './auth-user.interface.js'

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  user: AuthUser;
}