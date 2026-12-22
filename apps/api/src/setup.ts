import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { getEnv } from './config/env.js';

export const API_PREFIX = 'api/v1';

/** Cấu hình dùng chung cho main.ts và test e2e (bảo mật, CORS, prefix, filter). */
export function configureApp(app: INestApplication): void {
  const env = getEnv();
  const express = app as NestExpressApplication;
  express.disable('x-powered-by');
  if (env.trustProxy > 0) express.set('trust proxy', env.trustProxy);

  app.use(helmet());
  app.use(cookieParser());
  // Chỉ phần nhắn tin tư vấn được gửi thân lớn hơn (ảnh đã nén). Phải đăng ký trước parser chung.
  express.useBodyParser('json', {
    limit: '128kb',
    type: (req) => (req as { url?: string }).url?.startsWith(`/${API_PREFIX}/support`) ?? false,
  });
  express.useBodyParser('json', { limit: '32kb' });
  express.useBodyParser('urlencoded', { limit: '32kb', extended: false });
  app.enableCors({
    origin: env.webOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });
  app.setGlobalPrefix(API_PREFIX);
  app.useGlobalFilters(new AllExceptionsFilter());
}
