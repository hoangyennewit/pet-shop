import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';

import { getEnv } from '../../config/env.js';
import { User } from '../../database/entities.js';
import { RefreshToken } from '../../database/entities.js';
import { OtpCode } from '../../database/entities.js';

import { UserModule } from '../user/user.module.js';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { ACCESS_TOKEN_TTL_SECONDS } from '../../common/utils/jwt.js';
import { UserSession } from './entities/user-session.entity.js';
import { VerificationToken } from './entities/verification-token.entity.js';
import { OtpService } from './otp.service.js';
import { TokenService } from './providers/token.service.js';
import { PasswordService } from './providers/password.service.js';
import { AuthCookieService } from './auth-cookie.service.js';

@Module({
  imports: [
    JwtModule.register({
      secret: getEnv().jwtSecret,
      signOptions: {
        algorithm: 'HS256',
        issuer: 'pawjoy-api',
        audience: 'pawjoy-web',
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      },
    }),
    TypeOrmModule.forFeature([
      User,
      RefreshToken,
      OtpCode,
      UserSession,
      VerificationToken,
    ]),
    UserModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
    PasswordService,
    TokenService,
    AuthCookieService
  ],
  exports: [
    AuthService,
    TokenService,
    AuthCookieService,
    JwtModule
  ],
})
export class AuthModule {}