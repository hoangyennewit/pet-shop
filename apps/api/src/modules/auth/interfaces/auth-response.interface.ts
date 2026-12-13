import { AuthUser } from './auth-user.interface.js';

export interface AuthResponseBody {
  accessToken: string;
  user: AuthUser;
  refreshToken?: string;
}
