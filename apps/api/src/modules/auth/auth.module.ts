import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoogleTokenVerifier } from '../social-accounts/providers/google-token.verifier.js';
import { UserModule } from '../user/user.module.js';
import { AuthCookieService } from './auth-cookie.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { UserSession } from './entities/user-session.entity.js';
import { VerificationToken } from './entities/verification-token.entity.js';
import { PasswordService } from './providers/password.service.js';
import { TokenService } from './providers/token.service.js';
import { getAccessTokenTtlSeconds } from './auth-token-ttl.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: getAccessTokenTtlSeconds(
            config.get<string>('JWT_ACCESS_EXPIRES_IN'),
          ),
        },
      }),
    }),
    TypeOrmModule.forFeature([UserSession, VerificationToken]),
    UserModule,
  ],
  controllers: [AuthController],
  providers: [
    GoogleTokenVerifier,
    TokenService,
    AuthCookieService,
    AuthService,
    PasswordService,
    JwtAuthGuard,
  ],
  exports: [
    JwtModule,
    GoogleTokenVerifier,
    TokenService,
    AuthCookieService,
    JwtAuthGuard,
  ],
})
export class AuthModule {}
