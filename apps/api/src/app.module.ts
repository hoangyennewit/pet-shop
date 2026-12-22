import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

import { JwtAuthGuard } from './common/jwt-auth.guard.js';
import { RolesGuard } from './common/roles.guard.js';

import { getEnv } from './config/env.js';
import { dataSourceOptions } from './database/data-source.js';
import { User } from './database/entities.js';

import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SocialAccountsModule } from './modules/social-accounts/social-accounts.module.js';
import { UserModule } from './modules/user/user.module.js';
import { HealthController } from './modules/health/health.controller.js';
import { MailModule } from './modules/mail/mail.module.js';
import { NotificationModule } from './modules/notification/notification.module.js';

import { PricingModule } from './pricing/pricing.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { ProductModule } from './modules/product/product.module.js';
import { PromotionModule } from './modules/promotion/promotion.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CheckoutModule } from './modules/checkout/checkout.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { ChatbotModule } from './modules/chatbot/chatbot.module.js';
import { SupportModule } from './modules/support/support.module.js';

export const { ObserveModule, ObserveInstrument } =
  createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...dataSourceOptions(),
        migrationsRun: getEnv().migrationsRun,
      }),
    }),

    TypeOrmModule.forFeature([User]),

    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),

    EventEmitterModule.forRoot(),

    ThrottlerModule.forRootAsync({
      useFactory: () => [
        {
          name: 'default',
          ttl: 60_000,
          limit: getEnv().throttleLimit,
        },
      ],
    }),

    // Các module nghiệp vụ
    AuthModule,
    SocialAccountsModule,
    UserModule,
    AdminModule,

    CatalogModule,
    ProductModule,
    PromotionModule,
    PricingModule,

    CartModule,
    CheckoutModule,
    OrderModule,
    PaymentModule,

    SearchModule,
    ChatbotModule,
    SupportModule, // khách nhắn tin với nhân viên tư vấn
    MailModule,
    NotificationModule,
  ],

  controllers: [
    AppController,
    HealthController,
  ],

  providers: [
    AppService,

    // Thứ tự quan trọng: giới hạn tốc độ → xác thực → phân quyền.
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}