import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from './common/jwt-auth.guard.js';
import { RolesGuard } from './common/roles.guard.js';
import { getEnv } from './config/env.js';
import { dataSourceOptions } from './database/data-source.js';
import { User } from './database/entities.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { HealthController } from './modules/health/health.controller.js';
import { MailModule } from './modules/mail/mail.module.js';
import { NotificationModule } from './modules/notification/notification.module.js';
import { OrderModule } from './modules/order/order.module.js';
import { UserModule } from './modules/user/user.module.js';
import { ChatbotModule } from './modules/chatbot/chatbot.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { PromotionModule } from './modules/promotion/promotion.module.js';
import { SupportModule } from './modules/support/support.module.js';
import { CartModule } from './modules/cart/cart.module.js';
import { RecommendationModule } from './modules/recommendation/recommendation.module.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({ ...dataSourceOptions(), migrationsRun: getEnv().migrationsRun }),
    }),
    TypeOrmModule.forFeature([User]),
    ThrottlerModule.forRootAsync({
      useFactory: () => [{ name: 'default', ttl: 60_000, limit: getEnv().throttleLimit }],
    }),
    MailModule,
    AuthModule,
    UserModule,
    CatalogModule,
    NotificationModule,
    OrderModule,
    AdminModule,
    PaymentModule,
    PromotionModule,
    SupportModule,
    ChatbotModule,
    CartModule,
    RecommendationModule,
  ],
  controllers: [HealthController],
  providers: [
    // Thứ tự quan trọng: giới hạn tốc độ → xác thực → phân quyền.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
