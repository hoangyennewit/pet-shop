import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from '../../database/entities.js';
import { RefreshToken } from '../../database/entities.js';
import { OtpCode } from '../../database/entities.js';

import { UserModule } from '../user/user.module.js';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { OtpService } from './otp.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      RefreshToken,
      OtpCode,
    ]),
    UserModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
  ],
  exports: [
    AuthService,
  ],
})
export class AuthModule {}