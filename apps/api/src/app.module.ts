import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler/dist/throttler.module.js';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AuthModule } from './modules/auth/auth.module.js';
import { SocialAccountsModule } from './modules/social-accounts/social-accounts.module.js';
import { UserModule } from './modules/user/user.module.js';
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

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.getOrThrow<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),
    EventEmitterModule.forRoot(),
    // Giới hạn chung 100 request/phút/IP; từng endpoint nhạy cảm đặt mức riêng bằng @Throttle
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    // Các module nghiệp vụ
    UserModule,
    AuthModule, // đăng nhập mật khẩu + bảo vệ toàn bộ route (JwtAuthGuard, RolesGuard)
    SocialAccountsModule, // đăng nhập Google
    PricingModule,
    OrderModule,
    ProductModule,
    PromotionModule,
    CatalogModule,
    CheckoutModule,
    CartModule,
    PaymentModule,
    SearchModule,
    ChatbotModule,
    SupportModule, // khách nhắn tin với nhân viên tư vấn
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
