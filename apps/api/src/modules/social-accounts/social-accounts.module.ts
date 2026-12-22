import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module.js';
import { UserModule } from '../user/user.module.js';
import { SocialAccount } from './entities/social-account.entity.js';
import { SocialAccountsController } from './social-accounts.controller.js';
import { SocialAccountsService } from './social-accounts.service.js';
import { GoogleTokenVerifier } from './providers/google-token.verifier.js';

// Phụ thuộc một chiều: social-accounts → auth, user (auth không biết gì về module này)
@Module({
  imports: [TypeOrmModule.forFeature([SocialAccount]), UserModule, AuthModule],
  controllers: [SocialAccountsController],
  providers: [SocialAccountsService, GoogleTokenVerifier],
})
export class SocialAccountsModule {}
