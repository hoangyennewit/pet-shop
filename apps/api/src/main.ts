import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  const config = app.get(ConfigService);

  app.use(helmet());
  app.use(cookieParser());
  app.setGlobalPrefix('v1'); // mọi route bắt đầu bằng /v1

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // bỏ trường không khai báo trong DTO
      forbidNonWhitelisted: true, // và báo lỗi nếu client gửi trường lạ
      transform: true, // chạy @Transform (chuẩn hóa email...)
    }),
  );

  // credentials: true để trình duyệt gửi/nhận cookie refresh token
  app.enableCors({
    origin: (config.get<string>('CORS_ORIGIN') ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  });

  await app.listen(config.get<number>('PORT') ?? 3001);
}
await bootstrap();