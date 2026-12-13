import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoogleTokenVerifier } from '../social-accounts/providers/google-token.verifier.js';
import { AuthCookieService } from './auth-cookie.service.js';
import { UserSession } from './entities/user-session.entity.js';
import { VerificationToken } from './entities/verification-token.entity.js';
import { TokenService } from './providers/token.service.js';

function getAccessTokenTtlSeconds(config: ConfigService): number {
  const value = config.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m';
  const match = /^(\d+)(s|m|h|d)$/.exec(value);
  if (!match) {
    throw new Error('JWT_ACCESS_EXPIRES_IN must use s, m, h, or d units.');
  }

  const unitSeconds: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };
  const multiplier = unitSeconds[match[2]];
  if (multiplier === undefined) {
    throw new Error('JWT_ACCESS_EXPIRES_IN must use s, m, h, or d units.');
  }

  const seconds = Number(match[1]) * multiplier;
  if (!Number.isSafeInteger(seconds) || seconds < 1) {
    throw new Error('JWT_ACCESS_EXPIRES_IN must be a positive duration.');
  }

  return seconds;
}

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: getAccessTokenTtlSeconds(config),
        },
      }),
    }),
    TypeOrmModule.forFeature([UserSession, VerificationToken]),
  ],
  providers: [GoogleTokenVerifier, TokenService, AuthCookieService],
  exports: [GoogleTokenVerifier, TokenService, AuthCookieService],
})
export class AuthModule {}
