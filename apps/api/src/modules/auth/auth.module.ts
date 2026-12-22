import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OtpCode, RefreshToken, User } from '../../database/entities.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { OtpService } from './otp.service.js';
import { GoogleVerifier } from './google.verifier.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, RefreshToken, OtpCode])],
  controllers: [AuthController],
  providers: [AuthService, OtpService, GoogleVerifier],
  exports: [AuthService],
})
export class AuthModule {}
